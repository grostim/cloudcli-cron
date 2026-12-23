import { DEFAULT_EXECUTION } from "../shared/model.js";
import type { ExecutionCapability, ExecutionProfile } from "../shared/model.js";

const LEGACY_CODEX_ARGS = [
  "exec",
  "--skip-git-repo-check",
  "--sandbox",
  "workspace-write",
  "--ask-for-approval",
  "never"
] as const;

const NORMALIZED_CODEX_ARGS = [
  "-a",
  "never",
  "exec",
  "--skip-git-repo-check",
  "--sandbox",
  "workspace-write"
] as const;

function sameArgs(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

export function createExecutionProfile(input: {
  workspaceKey: string;
  command: string;
  args: string[];
  timeoutMs?: number;
}): ExecutionProfile {
  const command = input.command.trim();
  const args = input.args.map((entry) => entry.trim()).filter(Boolean);
  return {
    workspaceKey: input.workspaceKey,
    command,
    args,
    timeoutMs: input.timeoutMs ?? DEFAULT_EXECUTION.timeoutMs,
    mode: "local_command",
    lastValidatedAt: new Date().toISOString(),
    validationStatus: command ? "ready" : "invalid"
  };
}

export function normalizeExecutionProfile(profile: ExecutionProfile | null): ExecutionProfile | null {
  if (!profile) {
    return null;
  }

  const command = profile.command.trim();
  const args = profile.args.map((entry) => entry.trim()).filter(Boolean);

  if (command === "codex" && sameArgs(args, LEGACY_CODEX_ARGS)) {
    return {
      ...profile,
      command,
      args: [...NORMALIZED_CODEX_ARGS],
      lastValidatedAt: new Date().toISOString(),
      validationStatus: "ready"
    };
  }

  return {
    ...profile,
    command,
    args
  };
}

/** The workspace's own settings, or Claude Code when it has none. */
export function effectiveExecutionProfile(workspaceKey: string, profile: ExecutionProfile | null): ExecutionProfile {
  return normalizeExecutionProfile(profile) ?? createExecutionProfile({ workspaceKey, ...DEFAULT_EXECUTION });
}

export function resolveExecutionCapability(profile: ExecutionProfile | null): ExecutionCapability {
  const normalizedProfile = normalizeExecutionProfile(profile);
  if (!normalizedProfile) {
    return {
      status: "ready",
      message: "Schedules run with Claude Code."
    };
  }

  if (normalizedProfile.mode !== "local_command") {
    return {
      status: "unsupported",
      message: "Automatic execution is unavailable for this deployment mode."
    };
  }

  if (!normalizedProfile.command) {
    return {
      status: "invalid",
      message: "Local execution settings are incomplete."
    };
  }

  return {
    status: "ready",
    message: `Local execution is ready via "${normalizedProfile.command}".`
  };
}
