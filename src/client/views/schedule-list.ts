import type { WorkspaceTask } from "../../shared/model.js";
import { createTranslator, detectInitialLanguage, formatRecurrenceSummaryLocal, type Language, type Translator } from "../i18n.js";

export interface ScheduleListHandlers {
  onEdit(taskId: string): void;
  onDelete(taskId: string): void;
  onPause(taskId: string): void;
  onResume(taskId: string): void;
  onDuplicate(taskId: string): void;
  onRunNow(taskId: string): void;
}

export type ScheduleListLanguage = Language | "auto";

function resolveLanguage(language: ScheduleListLanguage = "auto"): Translator {
  const resolved: Language = language === "auto" ? detectInitialLanguage() : language;
  return createTranslator(resolved);
}

function confirmDelete(taskName: string, translate: Translator): boolean {
  if (typeof globalThis.confirm !== "function") {
    return true;
  }

  return globalThis.confirm(translate("schedule.confirmDelete", { name: taskName }));
}

function runStatusLabel(translate: Translator, status: WorkspaceTask["lastRunStatus"]): string {
  if (!status) {
    return translate("schedule.lastStatus.none");
  }
  const localized =
    status === "scheduled" ? translate("runstatus.scheduled")
    : status === "running" ? translate("runstatus.running")
    : status === "succeeded" ? translate("runstatus.succeeded")
    : status === "failed" ? translate("runstatus.failed")
    : status === "missed" ? translate("runstatus.missed")
    : status === "canceled" ? translate("runstatus.canceled")
    : status;
  return translate("schedule.lastStatus", { status: localized });
}

export function renderScheduleList(
  tasks: WorkspaceTask[],
  handlers: ScheduleListHandlers,
  highlightedTaskId: string | null = null,
  language: ScheduleListLanguage = "auto"
): HTMLElement {
  const translate = resolveLanguage(language);
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const section = document.createElement("section");
  section.className = "schedule-list";
  section.innerHTML = `<h2>${t("schedule.heading")}</h2>`;

  if (!tasks.length) {
    const empty = document.createElement("p");
    empty.textContent = t("schedule.empty");
    section.append(empty);
    return section;
  }

  const list = document.createElement("ul");
  for (const task of tasks) {
    const item = document.createElement("li");
    if (task.id === highlightedTaskId) {
      item.setAttribute("data-highlighted", "true");
      item.style.outline = "2px solid var(--wsp-success)";
      item.style.outlineOffset = "2px";
    }
    const summary = formatRecurrenceSummaryLocal(task.recurrence, translate);
    const nextRun = task.nextRunAt ? t("schedule.nextRun", { time: task.nextRunAt }) : t("schedule.nextRun.none");
    item.innerHTML = `
      <div class="wsp-task-head">
        <div>
          <strong>${task.name}</strong>
          <p>${summary}</p>
        </div>
        <span class="wsp-status-chip">${task.enabled ? t("schedule.enabled") : t("schedule.paused")}</span>
      </div>
      <div class="wsp-task-meta">
        <span>${nextRun}</span>
        <span>${runStatusLabel(translate, task.lastRunStatus)}</span>
        ${task.id === highlightedTaskId ? `<span>${t("schedule.justSaved")}</span>` : ""}
      </div>
    `;

    const controls = document.createElement("div");
    controls.className = "wsp-inline-actions";
    const edit = document.createElement("button");
    edit.textContent = t("schedule.button.edit");
    edit.addEventListener("click", () => handlers.onEdit(task.id));
    controls.append(edit);

    const toggle = document.createElement("button");
    toggle.textContent = task.enabled ? t("schedule.button.pause") : t("schedule.button.resume");
    toggle.addEventListener("click", () => (task.enabled ? handlers.onPause(task.id) : handlers.onResume(task.id)));
    controls.append(toggle);

    const duplicate = document.createElement("button");
    duplicate.textContent = t("schedule.button.duplicate");
    duplicate.addEventListener("click", () => handlers.onDuplicate(task.id));
    controls.append(duplicate);

    const runNow = document.createElement("button");
    runNow.textContent = t("schedule.button.runNow");
    runNow.addEventListener("click", () => handlers.onRunNow(task.id));
    controls.append(runNow);

    const remove = document.createElement("button");
    remove.textContent = t("schedule.button.delete");
    remove.addEventListener("click", () => {
      if (!confirmDelete(task.name, translate)) {
        return;
      }
      handlers.onDelete(task.id);
    });
    controls.append(remove);

    item.append(controls);
    list.append(item);
  }

  section.append(list);
  return section;
}
