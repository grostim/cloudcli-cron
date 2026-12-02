import type { CreateTaskRequest } from "../../shared/contracts.js";
import type {
  DailyRecurrenceDefinition,
  MonthlyRecurrenceDefinition,
  OneTimeRecurrenceDefinition,
  RecurrenceDefinition,
  ScheduleType,
  WeekdayName,
  WeekdaysRecurrenceDefinition,
  WeeklyRecurrenceDefinition,
  WorkspaceTask
} from "../../shared/model.js";
import { nextOccurrenceForRecurrence, validateRecurrenceDefinition } from "../../server/recurrence.js";
import {
  formatRecurrenceSummaryLocal,
  createTranslator,
  detectInitialLanguage,
  type Language,
  type Translator
} from "../i18n.js";

export interface TaskFormHandlers {
  onSubmit(request: Omit<CreateTaskRequest, "workspacePath">): void;
  onCancelEdit(): void;
}

export type TaskFormLanguage = Language | "auto";

function resolveLanguage(language: TaskFormLanguage = "auto"): Translator {
  const resolved: Language = language === "auto" ? detectInitialLanguage() : language;
  return createTranslator(resolved);
}

const WEEKDAYS: WeekdayName[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday"
];

function recurrenceFields(task: WorkspaceTask | null, translate: Translator): string {
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const recurrence = task?.recurrence;
  const scheduleType = recurrence?.scheduleType ?? "daily";
  const timezone = recurrence?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const localTime =
    recurrence &&
    "localTime" in recurrence &&
    typeof recurrence.localTime === "string"
      ? recurrence.localTime
      : "09:00";
  const runAt = recurrence?.scheduleType === "one_time" ? recurrence.runAt : "";
  const weekdays = recurrence?.scheduleType === "weekdays" ? recurrence.weekdays : ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const dayOfWeek = recurrence?.scheduleType === "weekly" ? recurrence.dayOfWeek : "monday";
  const dayOfMonth = recurrence?.scheduleType === "monthly" ? recurrence.dayOfMonth : 1;

  return `
    <div class="wsp-field">
      <label for="wsp-schedule-type">${t("task.timing.type.label")}</label>
      <select id="wsp-schedule-type" name="scheduleType">
        <option value="one_time"${scheduleType === "one_time" ? " selected" : ""}>${t("task.timing.one_time")}</option>
        <option value="daily"${scheduleType === "daily" ? " selected" : ""}>${t("task.timing.daily")}</option>
        <option value="weekdays"${scheduleType === "weekdays" ? " selected" : ""}>${t("task.timing.weekdays")}</option>
        <option value="weekly"${scheduleType === "weekly" ? " selected" : ""}>${t("task.timing.weekly")}</option>
        <option value="monthly"${scheduleType === "monthly" ? " selected" : ""}>${t("task.timing.monthly")}</option>
      </select>
      <p>${t("task.timing.type.help")}</p>
    </div>
    <div class="wsp-field">
      <label for="wsp-timezone">${t("task.timing.timezone.label")}</label>
      <input id="wsp-timezone" name="timezone" value="${timezone}" placeholder="Europe/Paris">
      <p>${t("task.timing.timezone.help")}</p>
    </div>
    <div class="wsp-field" data-schedule-scope="timed">
      <label for="wsp-local-time">${t("task.timing.localTime.label")}</label>
      <input id="wsp-local-time" name="localTime" value="${localTime}" placeholder="09:00" inputmode="numeric">
      <p>${t("task.timing.localTime.help")}</p>
    </div>
    <div class="wsp-field" data-schedule-scope="one_time">
      <label for="wsp-run-at">${t("task.timing.runAt.label")}</label>
      <input id="wsp-run-at" name="runAt" value="${runAt}" placeholder="2026-04-26T09:00:00.000Z">
      <p>${t("task.timing.runAt.help")}</p>
    </div>
    <div class="wsp-field wsp-field-span-2" data-schedule-scope="weekdays">
      <label>${t("task.timing.weekdays.label")}</label>
      <div class="wsp-checkbox-group">
        ${WEEKDAYS.map((weekday) => `
          <label class="wsp-checkbox">
            <input type="checkbox" name="weekday" value="${weekday}"${weekdays.includes(weekday) ? " checked" : ""}>
            <span>${weekday.slice(0, 3)}</span>
          </label>
        `).join("")}
      </div>
      <p>${t("task.timing.weekdays.help")}</p>
    </div>
    <div class="wsp-field" data-schedule-scope="weekly">
      <label for="wsp-day-of-week">${t("task.timing.dayOfWeek.label")}</label>
      <select id="wsp-day-of-week" name="dayOfWeek">
        ${WEEKDAYS.map((weekday) => `
          <option value="${weekday}"${dayOfWeek === weekday ? " selected" : ""}>${t(`weekday.${weekday}`)}</option>
        `).join("")}
      </select>
      <p>${t("task.timing.dayOfWeek.help")}</p>
    </div>
    <div class="wsp-field" data-schedule-scope="monthly">
      <label for="wsp-day-of-month">${t("task.timing.dayOfMonth.label")}</label>
      <input id="wsp-day-of-month" name="dayOfMonth" value="${dayOfMonth}" type="number" min="1" max="31">
      <p>${t("task.timing.dayOfMonth.help")}</p>
    </div>
  `;
}

function buildRecurrence(formData: FormData): RecurrenceDefinition {
  const scheduleType = String(formData.get("scheduleType") ?? "daily") as ScheduleType;
  const timezone = String(formData.get("timezone") ?? "").trim();
  const localTime = String(formData.get("localTime") ?? "").trim();

  switch (scheduleType) {
    case "one_time":
      return {
        scheduleType,
        timezone,
        runAt: String(formData.get("runAt") ?? "").trim()
      } satisfies OneTimeRecurrenceDefinition;
    case "daily":
      return { scheduleType, timezone, localTime } satisfies DailyRecurrenceDefinition;
    case "weekdays":
      return {
        scheduleType,
        timezone,
        localTime,
        weekdays: formData.getAll("weekday")
          .map((entry) => String(entry).trim())
          .filter(Boolean) as WeekdayName[]
      } satisfies WeekdaysRecurrenceDefinition;
    case "weekly":
      return {
        scheduleType,
        timezone,
        localTime,
        dayOfWeek: String(formData.get("dayOfWeek") ?? "").trim() as WeekdayName
      } satisfies WeeklyRecurrenceDefinition;
    case "monthly":
      return {
        scheduleType,
        timezone,
        localTime,
        dayOfMonth: Number(formData.get("dayOfMonth") ?? 1),
        monthlyOverflowPolicy: "clamp_to_last_day"
      } satisfies MonthlyRecurrenceDefinition;
    default:
      throw new Error("Unsupported schedule type");
  }
}

function summarizeDraft(recurrence: RecurrenceDefinition, translate: Translator): string {
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const summary = formatRecurrenceSummaryLocal(recurrence, translate);
  const nextRunAt = nextOccurrenceForRecurrence(recurrence);
  return nextRunAt
    ? t("task.preview.nextRun", { day: summary, time: nextRunAt })
    : t("task.preview.nextRun.unavailable", { day: summary });
}

export function renderTaskForm(
  task: WorkspaceTask | null,
  handlers: TaskFormHandlers,
  language: TaskFormLanguage = "auto"
): HTMLElement {
  const translate = resolveLanguage(language);
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const section = document.createElement("section");
  section.className = "task-form";
  section.innerHTML = `
    <div class="wsp-section-heading">
      <h2>${task ? t("task.heading.edit") : t("task.heading.create")}</h2>
      <p>${task ? t("task.sub.edit") : t("task.sub.create")}</p>
    </div>
    <form class="wsp-form">
      <div class="wsp-panel">
        <div class="wsp-panel-title">${t("task.panel.prompt")}</div>
        <div class="wsp-field">
          <label for="wsp-name">${t("task.field.name")}</label>
          <input id="wsp-name" name="name" value="${task?.name ?? ""}" required placeholder="${t("task.name.placeholder")}">
          <p>${t("task.name.help")}</p>
        </div>
        <div class="wsp-field">
          <label for="wsp-prompt">${t("task.field.prompt")}</label>
          <textarea id="wsp-prompt" name="prompt" rows="6" required placeholder="${t("task.prompt.placeholder")}">${task?.prompt ?? ""}</textarea>
          <p>${t("task.prompt.help")}</p>
        </div>
      </div>

      <div class="wsp-panel">
        <div class="wsp-panel-title">${t("task.panel.timing")}</div>
        <div class="wsp-form-grid">
          ${recurrenceFields(task, translate)}
        </div>
      </div>

      <div class="wsp-panel">
        <div class="wsp-panel-title">${t("task.panel.validation")}</div>
        <p class="wsp-feedback" data-testid="task-form-feedback" role="alert"></p>
        <div class="wsp-preview" data-testid="task-form-preview"></div>
        <p class="wsp-preview-note">${t("task.validation.note")}</p>
      </div>

      <div class="wsp-form-actions">
        <button type="submit">${task ? t("task.button.save") : t("task.button.create")}</button>
        ${task ? `<button type="button" data-testid="cancel-edit" class="wsp-secondary-button">${t("task.button.cancel")}</button>` : ""}
      </div>
    </form>
  `;

  const form = section.querySelector("form");
  if (!form) {
    throw new Error(t("task.form.failed"));
  }

  const feedback = section.querySelector<HTMLElement>('[data-testid="task-form-feedback"]');
  const preview = section.querySelector<HTMLElement>('[data-testid="task-form-preview"]');
  const cancel = section.querySelector<HTMLButtonElement>('[data-testid="cancel-edit"]');

  if (!feedback || !preview) {
    throw new Error(t("task.form.feedbackFailed"));
  }

  const syncVisibility = (): void => {
    const scheduleType = String(new FormData(form).get("scheduleType") ?? "daily") as ScheduleType;
    const toggle = (scope: string, visible: boolean): void => {
      form.querySelectorAll<HTMLElement>(`[data-schedule-scope="${scope}"]`).forEach((node) => {
        node.hidden = !visible;
      });
    };

    toggle("timed", scheduleType !== "one_time");
    toggle("one_time", scheduleType === "one_time");
    toggle("weekdays", scheduleType === "weekdays");
    toggle("weekly", scheduleType === "weekly");
    toggle("monthly", scheduleType === "monthly");
  };

  const refreshPreview = (): RecurrenceDefinition | null => {
    syncVisibility();
    feedback.textContent = "";
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const prompt = String(formData.get("prompt") ?? "").trim();

    if (!name || !prompt) {
      preview.textContent = t("task.preview.complete");
      return null;
    }

    try {
      const recurrence = buildRecurrence(formData);
      validateRecurrenceDefinition(recurrence);
      preview.textContent = summarizeDraft(recurrence, translate);
      return recurrence;
    } catch (error) {
      preview.textContent = t("task.preview.unavailable");
      feedback.textContent = error instanceof Error ? error.message : t("task.error.invalid");
      return null;
    }
  };

  form.addEventListener("input", () => {
    refreshPreview();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const prompt = String(formData.get("prompt") ?? "").trim();

    if (!name || !prompt) {
      feedback.textContent = t("task.error.required");
      return;
    }

    const recurrence = refreshPreview();
    if (!recurrence) {
      return;
    }

    handlers.onSubmit({ name, prompt, recurrence });
  });

  cancel?.addEventListener("click", () => handlers.onCancelEdit());
  refreshPreview();

  return section;
}
