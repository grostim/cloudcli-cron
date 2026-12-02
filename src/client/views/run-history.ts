import type { ScheduledRun } from "../../shared/model.js";
import { createTranslator, detectInitialLanguage, type Language, type Translator } from "../i18n.js";

export interface RunHistoryHandlers {
  onRetry(runId: string): void;
}

export type RunHistoryLanguage = Language | "auto";

function resolveLanguage(language: RunHistoryLanguage = "auto"): Translator {
  const resolved: Language = language === "auto" ? detectInitialLanguage() : language;
  return createTranslator(resolved);
}

function statusLabel(translate: Translator, status: ScheduledRun["status"]): string {
  switch (status) {
    case "scheduled":
      return translate("runstatus.scheduled");
    case "running":
      return translate("runstatus.running");
    case "succeeded":
      return translate("runstatus.succeeded");
    case "failed":
      return translate("runstatus.failed");
    case "missed":
      return translate("runstatus.missed");
    default:
      return translate("runstatus.canceled");
  }
}

export function renderRunHistory(
  runs: ScheduledRun[],
  handlers: RunHistoryHandlers,
  language: RunHistoryLanguage = "auto"
): HTMLElement {
  const translate = resolveLanguage(language);
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const section = document.createElement("section");
  section.className = "run-history";
  section.innerHTML = `<h2>${t("runs.heading")}</h2>`;

  if (!runs.length) {
    const empty = document.createElement("p");
    empty.textContent = t("runs.empty");
    section.append(empty);
    return section;
  }

  const list = document.createElement("ul");
  for (const run of runs) {
    const item = document.createElement("li");
    const head = document.createElement("div");
    head.className = "wsp-run-head";

    const title = document.createElement("strong");
    title.textContent = statusLabel(translate, run.status);
    head.append(title);

    const chip = document.createElement("span");
    chip.className = "wsp-status-chip";
    chip.textContent = statusLabel(translate, run.status);
    head.append(chip);

    const meta = document.createElement("div");
    meta.className = "wsp-run-meta";

    const outcome = document.createElement("span");
    outcome.textContent = run.outcomeSummary;
    meta.append(outcome);

    const scheduled = document.createElement("span");
    scheduled.textContent = t("runs.scheduledFor", { time: run.scheduledFor });
    meta.append(scheduled);

    if (run.failureReason) {
      const failure = document.createElement("span");
      failure.textContent = t("runs.failure", { reason: run.failureReason });
      meta.append(failure);
    }

    item.append(head, meta);

    if (run.status === "failed" || run.status === "missed") {
      const actions = document.createElement("div");
      actions.className = "wsp-inline-actions";
      const retry = document.createElement("button");
      retry.textContent = t("runs.button.retry");
      retry.addEventListener("click", () => handlers.onRetry(run.id));
      actions.append(retry);
      item.append(actions);
    }

    list.append(item);
  }
  section.append(list);
  return section;
}
