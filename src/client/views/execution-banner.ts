import type { ExecutionProfileRequest } from "../../shared/contracts.js";
import { DEFAULT_EXECUTION } from "../../shared/model.js";
import type { ExecutionCapability, ExecutionProfile } from "../../shared/model.js";

export interface ExecutionBannerHandlers {
  onSave(request: Omit<ExecutionProfileRequest, "workspacePath">): void;
}

interface ExecutionPreset {
  key: string;
  label: string;
  command: string;
  args: string[];
  timeoutMs: number;
  note: string;
}

const EXECUTION_PRESETS: ExecutionPreset[] = [
  {
    key: "claude_edits",
    label: "Claude Code: can edit files (default)",
    ...DEFAULT_EXECUTION,
    note: "Edits files on its own. Commands your permission rules do not allow are refused, since nobody is there to answer."
  },
  {
    key: "codex",
    label: "Codex",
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
    note: "Uses stdin for the scheduled prompt. Suitable for fully local Codex automation."
  },
  {
    key: "claude_code",
    label: "Claude Code: full access",
    command: "claude",
    args: [
      "-p",
      "{{prompt}}",
      "--output-format",
      "text",
      "--dangerously-skip-permissions"
    ],
    timeoutMs: DEFAULT_EXECUTION.timeoutMs,
    note: "Runs any command without asking. Only for prompts and projects you trust."
  },
  {
    key: "gemini_cli",
    label: "Gemini CLI",
    command: "gemini",
    args: [
      "-p",
      "{{prompt}}",
      "--output-format",
      "text",
      "--yolo"
    ],
    timeoutMs: 300000,
    note: "Runs Gemini in headless mode with the prompt passed as an argument."
  }
];

function statusLabel(status: ExecutionCapability["status"]): string {
  switch (status) {
    case "ready":
      return "Ready";
    case "invalid":
      return "Action Needed";
    case "unsupported":
      return "Unsupported";
    default:
      return "Needs Config";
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
    return EXECUTION_PRESETS[0]!.key;
  }
  const matched = EXECUTION_PRESETS.find((preset) =>
    preset.command === profile.command &&
    preset.args.length === profile.args.length &&
    preset.args.every((entry, index) => entry === profile.args[index])
  );
  return matched?.key ?? "";
}

export function renderExecutionBanner(
  capability: ExecutionCapability,
  profile: ExecutionProfile | null,
  handlers: ExecutionBannerHandlers
): HTMLElement {
  const selectedPresetKey = presetKeyForProfile(profile);
  const section = document.createElement("section");
  section.className = `execution-banner status-${capability.status}`;
  const selectedPreset = EXECUTION_PRESETS.find((preset) => preset.key === selectedPresetKey);
  const shown = profile ?? DEFAULT_EXECUTION;
  section.innerHTML = `
    <div class="wsp-section-heading">
      <h2>Runs with</h2>
    </div>
    ${capability.status === "ready" ? "" : `<div class="wsp-status-chip">${statusLabel(capability.status)}</div><p data-testid="execution-message"></p>`}
    <form class="wsp-form">
      <div class="wsp-field">
        <select name="preset" aria-label="Runs with">
          ${EXECUTION_PRESETS.map((preset) => `<option value="${preset.key}"${selectedPresetKey === preset.key ? " selected" : ""}>${preset.label}</option>`).join("")}
          <option value=""${selectedPresetKey === "" ? " selected" : ""}>Custom command</option>
        </select>
        <p data-testid="execution-preset-note"></p>
      </div>
      <details${selectedPresetKey === "" ? " open" : ""}>
        <summary>Advanced</summary>
        <div class="wsp-form-grid">
          <div class="wsp-field wsp-field-span-2">
            <label for="wsp-exec-command">Command</label>
            <input id="wsp-exec-command" name="command" required>
          </div>
          <div class="wsp-field wsp-field-span-2">
            <label for="wsp-exec-args">Arguments</label>
            <textarea id="wsp-exec-args" name="args" rows="5"></textarea>
            <p>One per line. The prompt is sent on stdin, or in place of <code>{{prompt}}</code>.</p>
          </div>
          <div class="wsp-field">
            <label for="wsp-exec-timeout">Stop after (ms)</label>
            <input id="wsp-exec-timeout" name="timeoutMs" type="number" min="1000" step="1000">
          </div>
        </div>
      </details>
      <div class="wsp-form-actions">
        <button type="submit" class="wsp-secondary-button">Save</button>
      </div>
    </form>
  `;
  // As properties, not markup: stored settings may hold quotes or angle brackets.
  const message = section.querySelector<HTMLElement>('[data-testid="execution-message"]');
  if (message) {
    message.textContent = capability.message;
  }

  const form = section.querySelector("form");
  const presetSelect = section.querySelector<HTMLSelectElement>('[name="preset"]');
  const commandInput = section.querySelector<HTMLInputElement>('[name="command"]');
  const argsInput = section.querySelector<HTMLTextAreaElement>('[name="args"]');
  const timeoutInput = section.querySelector<HTMLInputElement>('[name="timeoutMs"]');
  const presetNote = section.querySelector<HTMLElement>('[data-testid="execution-preset-note"]');
  if (!form) {
    throw new Error("Execution form failed to render");
  }
  if (!presetSelect || !commandInput || !argsInput || !timeoutInput || !presetNote) {
    throw new Error("Execution preset fields failed to render");
  }

  commandInput.value = shown.command;
  argsInput.value = shown.args.join("\n");
  timeoutInput.value = String(shown.timeoutMs);
  presetNote.textContent = selectedPreset?.note ?? "Runs the command below in the project folder.";
  const advanced = section.querySelector("details");

  const applyPreset = (presetKey: string): void => {
    const preset = EXECUTION_PRESETS.find((entry) => entry.key === presetKey);
    if (!preset) {
      presetNote.textContent = "Runs the command below in the project folder.";
      if (advanced) {
        advanced.open = true;
      }
      return;
    }

    commandInput.value = preset.command;
    argsInput.value = preset.args.join("\n");
    timeoutInput.value = String(preset.timeoutMs);
    presetNote.textContent = preset.note;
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
      timeoutMs: Number(formData.get("timeoutMs") ?? DEFAULT_EXECUTION.timeoutMs)
    });
  });

  return section;
}
