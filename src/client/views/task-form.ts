import { DateTime } from "luxon";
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
import { formatRecurrenceSummary, nextOccurrenceForRecurrence, validateRecurrenceDefinition } from "../../server/recurrence.js";

export interface TaskFormHandlers {
  onSubmit(request: Omit<CreateTaskRequest, "workspacePath">): void;
  onCancelEdit(): void;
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

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function recurrenceFields(task: WorkspaceTask | null): string {
  const recurrence = task?.recurrence;
  const scheduleType = recurrence?.scheduleType ?? "daily";
  const timezone = recurrence?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const localTime =
    recurrence &&
    "localTime" in recurrence &&
    typeof recurrence.localTime === "string"
      ? recurrence.localTime
      : "09:00";
  const runAt = recurrence?.scheduleType === "one_time"
    ? DateTime.fromISO(recurrence.runAt, { zone: timezone })
    : DateTime.now().setZone(timezone).plus({ hours: 1 }).startOf("hour");
  const weekdays = recurrence?.scheduleType === "weekdays" ? recurrence.weekdays : ["monday", "tuesday", "wednesday", "thursday", "friday"];
  const dayOfWeek = recurrence?.scheduleType === "weekly" ? recurrence.dayOfWeek : "monday";
  const dayOfMonth = recurrence?.scheduleType === "monthly" ? recurrence.dayOfMonth : 1;

  return `
    <div class="wsp-field">
      <label for="wsp-schedule-type">Repeat</label>
      <select id="wsp-schedule-type" name="scheduleType">
        <option value="one_time"${scheduleType === "one_time" ? " selected" : ""}>Once</option>
        <option value="daily"${scheduleType === "daily" ? " selected" : ""}>Every day</option>
        <option value="weekdays"${scheduleType === "weekdays" ? " selected" : ""}>On chosen days</option>
        <option value="weekly"${scheduleType === "weekly" ? " selected" : ""}>Every week</option>
        <option value="monthly"${scheduleType === "monthly" ? " selected" : ""}>Every month</option>
      </select>
    </div>
    <div class="wsp-field" data-schedule-scope="timed">
      <label for="wsp-local-time">At</label>
      <input id="wsp-local-time" name="localTime" type="time" value="${localTime}">
    </div>
    <div class="wsp-field" data-schedule-scope="one_time">
      <label for="wsp-run-at">On</label>
      <input id="wsp-run-at" name="runAt" type="datetime-local" value="${runAt.toFormat("yyyy-LL-dd'T'HH:mm")}">
    </div>
    <div class="wsp-field wsp-field-span-2" data-schedule-scope="weekdays">
      <label>Days</label>
      <div class="wsp-checkbox-group">
        ${WEEKDAYS.map((weekday) => `
          <label class="wsp-checkbox">
            <input type="checkbox" name="weekday" value="${weekday}"${weekdays.includes(weekday) ? " checked" : ""}>
            <span>${titleCase(weekday.slice(0, 3))}</span>
          </label>
        `).join("")}
      </div>
    </div>
    <div class="wsp-field" data-schedule-scope="weekly">
      <label for="wsp-day-of-week">Day</label>
      <select id="wsp-day-of-week" name="dayOfWeek">
        ${WEEKDAYS.map((weekday) => `
          <option value="${weekday}"${dayOfWeek === weekday ? " selected" : ""}>${titleCase(weekday)}</option>
        `).join("")}
      </select>
    </div>
    <div class="wsp-field" data-schedule-scope="monthly">
      <label for="wsp-day-of-month">Day of the month</label>
      <input id="wsp-day-of-month" name="dayOfMonth" value="${dayOfMonth}" type="number" min="1" max="31">
    </div>
    <details class="wsp-field-span-2">
      <summary>Name and timezone</summary>
      <div class="wsp-form-grid">
        <div class="wsp-field">
          <label for="wsp-name">Name</label>
          <input id="wsp-name" name="name" placeholder="Taken from the prompt">
        </div>
        <div class="wsp-field">
          <label for="wsp-timezone">Timezone</label>
          <input id="wsp-timezone" name="timezone" placeholder="Europe/Paris">
        </div>
      </div>
    </details>
  `;
}

const DEFAULT_NAME_LENGTH = 50;

/** A schedule needs a name in the lists, but not one the user has to think up. */
function nameFromPrompt(prompt: string): string {
  const firstLine = prompt.split("\n")[0]!.trim();
  return firstLine.length > DEFAULT_NAME_LENGTH ? `${firstLine.slice(0, DEFAULT_NAME_LENGTH).trimEnd()}…` : firstLine;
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
        // The picker gives a wall-clock time; stored is the instant it means there.
        runAt: DateTime.fromISO(String(formData.get("runAt") ?? "").trim(), { zone: timezone }).toUTC().toISO() ?? ""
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

function summarizeDraft(recurrence: RecurrenceDefinition): string {
  const nextRunAt = nextOccurrenceForRecurrence(recurrence);
  if (!nextRunAt) {
    throw new Error("That time is already past.");
  }
  return `${formatRecurrenceSummary(recurrence)}. Next run: ${new Date(nextRunAt).toLocaleString()}`;
}

export function renderTaskForm(task: WorkspaceTask | null, handlers: TaskFormHandlers): HTMLElement {
  const section = document.createElement("section");
  section.className = "task-form";
  section.innerHTML = `
    <form class="wsp-form wsp-panel">
      <div class="wsp-section-heading">
        <h2>${task ? "Edit schedule" : "New schedule"}</h2>
      </div>
      <div class="wsp-field">
        <label for="wsp-prompt">What should Claude do?</label>
        <textarea id="wsp-prompt" name="prompt" rows="5" required placeholder="Summarize yesterday's commits and list what is still open."></textarea>
      </div>
      <div class="wsp-form-grid">
        ${recurrenceFields(task)}
      </div>
      <p class="wsp-feedback" data-testid="task-form-feedback" role="alert"></p>
      <p class="wsp-preview-note" data-testid="task-form-preview"></p>
      <div class="wsp-form-actions">
        <button type="submit">${task ? "Save" : "Schedule"}</button>
        ${task ? '<button type="button" data-testid="cancel-edit" class="wsp-secondary-button">Cancel</button>' : ""}
      </div>
    </form>
  `;
  // As properties, not markup: a prompt may hold quotes or angle brackets.
  section.querySelector<HTMLTextAreaElement>('[name="prompt"]')!.value = task?.prompt ?? "";
  section.querySelector<HTMLInputElement>('[name="name"]')!.value = task?.name ?? "";
  section.querySelector<HTMLInputElement>('[name="timezone"]')!.value =
    task?.recurrence.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

  const form = section.querySelector("form");
  if (!form) {
    throw new Error("Task form failed to render");
  }

  const feedback = section.querySelector<HTMLElement>('[data-testid="task-form-feedback"]');
  const preview = section.querySelector<HTMLElement>('[data-testid="task-form-preview"]');
  const cancel = section.querySelector<HTMLButtonElement>('[data-testid="cancel-edit"]');

  if (!feedback || !preview) {
    throw new Error("Task form feedback elements failed to render");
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
    try {
      const recurrence = buildRecurrence(formData);
      validateRecurrenceDefinition(recurrence);
      preview.textContent = summarizeDraft(recurrence);
      return recurrence;
    } catch (error) {
      preview.textContent = "";
      feedback.textContent = error instanceof Error ? error.message : "Invalid schedule.";
      return null;
    }
  };

  form.addEventListener("input", () => {
    refreshPreview();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const prompt = String(formData.get("prompt") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim() || nameFromPrompt(prompt);

    // First, since it clears the feedback line.
    const recurrence = refreshPreview();
    if (!recurrence) {
      return;
    }
    if (!prompt) {
      feedback.textContent = "Write what Claude should do.";
      return;
    }

    handlers.onSubmit({ name, prompt, recurrence });
  });

  cancel?.addEventListener("click", () => handlers.onCancelEdit());
  refreshPreview();

  return section;
}
