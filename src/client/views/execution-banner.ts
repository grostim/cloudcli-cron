import type { ExecutionProfileRequest } from "../../shared/contracts.js";
import type { ExecutionCapability, ExecutionProfile } from "../../shared/model.js";
import { createTranslator, detectInitialLanguage, type Language, type Translator } from "../i18n.js";

export interface ExecutionBannerHandlers {
  onSave(request: Omit<ExecutionProfileRequest, "workspacePath">): void;
}

export type ExecutionBannerLanguage = Language | "auto";

function resolveLanguage(language: ExecutionBannerLanguage = "auto"): Translator {
  const resolved: Language = language === "auto" ? detectInitialLanguage() : language;
  return createTranslator(resolved);
}

interface ExecutionPreset {
  key: string;
  labelKey: string;
  command: string;
  args: string[];
  timeoutMs: number;
  noteKey: string;
}

const EXECUTION_PRESETS: ExecutionPreset[] = [
  {
    key: "codex",
    labelKey: "execution.preset.codex",
    command: "codex",
    args: [
      "-a",
      "never",
      "exec",
      "--skip-git-repo-check",
      "--sandbox",
      "workspace-write"
    ],
    timeoutMs: 300000,
    noteKey: "execution.preset.codex.note"
  },
  {
    key: "claude_code",
    labelKey: "execution.preset.claude_code",
    command: "claude",
    args: [
      "-p",
      "{{prompt}}",
      "--output-format",
      "text",
      "--dangerously-skip-permissions"
    ],
    timeoutMs: 300000,
    noteKey: "execution.preset.claude_code.note"
  },
  {
    key: "gemini_cli",
    labelKey: "execution.preset.gemini_cli",
    command: "gemini",
    args: [
      "-p",
      "{{prompt}}",
      "--output-format",
      "text",
      "--yolo"
    ],
    timeoutMs: 300000,
    noteKey: "execution.preset.gemini_cli.note"
  }
];

function statusLabel(translate: Translator, status: ExecutionCapability["status"]): string {
  switch (status) {
    case "ready":
      return translate("execution.status.ready");
    case "invalid":
      return translate("execution.status.actionNeeded");
    case "unsupported":
      return translate("execution.status.unsupported");
    default:
      return translate("execution.status.needsConfig");
  }
}

function splitArgs(raw: string): string[] {
  return raw
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function presetKeyForProfile(profile: ExecutionProfile | null): string {
  if (!profile) {
    return "";
  }
  const matched = EXECUTION_PRESETS.find((preset) =>
    preset.command === profile.command &&
    preset.timeoutMs === profile.timeoutMs &&
    preset.args.length === profile.args.length &&
    preset.args.every((entry, index) => entry === profile.args[index])
  );
  return matched?.key ?? "";
}

export function renderExecutionBanner(
  capability: ExecutionCapability,
  profile: ExecutionProfile | null,
  handlers: ExecutionBannerHandlers,
  language: ExecutionBannerLanguage = "auto"
): HTMLElement {
  const translate = resolveLanguage(language);
  const t = (key: string, params?: Parameters<Translator>[1]): string => translate(key, params);
  const selectedPresetKey = presetKeyForProfile(profile);
  const section = document.createElement("section");
  section.className = `execution-banner status-${capability.status}`;
  section.innerHTML = `
    <div class="wsp-section-heading">
      <h2>${t("execution.heading")}</h2>
      <p>${t("execution.sub")}</p>
    </div>
    <div class="wsp-status-chip">${statusLabel(translate, capability.status)}</div>
    <p>${capability.message}</p>
    <form class="wsp-form">
      <div class="wsp-field">
        <label for="wsp-exec-preset">${t("execution.preset.label")}</label>
        <select id="wsp-exec-preset" name="preset">
          <option value="">${t("execution.preset.custom")}</option>
          ${EXECUTION_PRESETS.map((preset) => `<option value="${preset.key}"${selectedPresetKey === preset.key ? " selected" : ""}>${t(preset.labelKey)}</option>`).join("")}
        </select>
        <p>${t("execution.preset.help")}</p>
      </div>
      <div class="wsp-form-grid">
        <div class="wsp-field wsp-field-span-2">
          <label for="wsp-exec-command">${t("execution.field.command")}</label>
          <input
            id="wsp-exec-command"
            name="command"
            value="${profile?.command ?? ""}"
            placeholder="codex"
            required
          >
          <p>${t("execution.field.command.help")}</p>
        </div>
        <div class="wsp-field wsp-field-span-2">
          <label for="wsp-exec-args">${t("execution.field.args")}</label>
          <textarea
            id="wsp-exec-args"
            name="args"
            rows="5"
            placeholder="exec&#10;--json"
          >${(profile?.args ?? []).join("\n")}</textarea>
          <p>${t("execution.field.args.help")}</p>
        </div>
        <div class="wsp-field">
          <label for="wsp-exec-timeout">${t("execution.field.timeout")}</label>
          <input
            id="wsp-exec-timeout"
            name="timeoutMs"
            type="number"
            min="1000"
            step="1000"
            value="${profile?.timeoutMs ?? 300000}"
          >
          <p>${t("execution.field.timeout.help")}</p>
        </div>
      </div>
      <div class="wsp-preview" data-testid="execution-preset-note">
        <strong>${EXECUTION_PRESETS.find((preset) => preset.key === selectedPresetKey)?.labelKey ? t(EXECUTION_PRESETS.find((preset) => preset.key === selectedPresetKey)!.labelKey!) : t("execution.presetBehavior")}</strong>
        <div>${EXECUTION_PRESETS.find((preset) => preset.key === selectedPresetKey)?.noteKey ? t(EXECUTION_PRESETS.find((preset) => preset.key === selectedPresetKey)!.noteKey!) : t("execution.customConfig")}</div>
      </div>
      <div class="wsp-preview">
        <strong>${t("execution.runtimeContract")}</strong>
        <div>${t("execution.runtimeContract.stdin")}</div>
        <div>${t("execution.runtimeContract.env")}</div>
      </div>
      <div class="wsp-form-actions">
        <button type="submit">${t("execution.button.save")}</button>
      </div>
    </form>
  `;

  const form = section.querySelector("form");
  const presetSelect = section.querySelector<HTMLSelectElement>('[name="preset"]');
  const commandInput = section.querySelector<HTMLInputElement>('[name="command"]');
  const argsInput = section.querySelector<HTMLTextAreaElement>('[name="args"]');
  const timeoutInput = section.querySelector<HTMLInputElement>('[name="timeoutMs"]');
  const presetNote = section.querySelector<HTMLElement>('[data-testid="execution-preset-note"]');
  if (!form) {
    throw new Error(t("execution.form.failed"));
  }
  if (!presetSelect || !commandInput || !argsInput || !timeoutInput || !presetNote) {
    throw new Error(t("execution.presetFields.failed"));
  }

  const applyPreset = (presetKey: string): void => {
    const preset = EXECUTION_PRESETS.find((entry) => entry.key === presetKey);
    if (!preset) {
      presetNote.innerHTML = `<strong>${t("execution.presetBehavior")}</strong><div>${t("execution.customConfig")}</div>`;
      return;
    }

    commandInput.value = preset.command;
    argsInput.value = preset.args.join("\n");
    timeoutInput.value = String(preset.timeoutMs);
    presetNote.innerHTML = `<strong>${t(preset.labelKey)}</strong><div>${t(preset.noteKey)}</div>`;
  };

  presetSelect.addEventListener("change", () => {
    applyPreset(presetSelect.value);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    handlers.onSave({
      command: String(formData.get("command") ?? "").trim(),
      args: splitArgs(String(formData.get("args") ?? "")),
      timeoutMs: Number(formData.get("timeoutMs") ?? 300000)
    });
  });

  return section;
}
