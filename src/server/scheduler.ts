import { randomUUID } from "node:crypto";
import type {
  CreateTaskRequest,
  ExecutionProfileRequest,
  UpdateTaskRequest,
  WorkspaceStateResponse
} from "../shared/contracts.js";
import type {
  ExecutionCapability,
  ExecutionProfile,
  RunStatus,
  ScheduledRun,
  WorkspaceLedger,
  WorkspaceTask
} from "../shared/model.js";
import { RUN_HISTORY_LIMIT } from "../shared/model.js";
import { normalizeWorkspacePath } from "../shared/workspace.js";
import {
  computeTaskNextRun,
  formatRecurrenceSummary,
  occurrenceKeyForTask,
  validateRecurrenceDefinition
} from "./recurrence.js";
import { LocalExecutionAdapter } from "./execution-adapter.js";
import {
  createExecutionProfile,
  effectiveExecutionProfile,
  normalizeExecutionProfile,
  resolveExecutionCapability
} from "./settings.js";
import { listWorkspaceLedgers, loadWorkspaceLedger, saveWorkspaceLedger } from "./storage.js";

const EXECUTION_GRACE_WINDOW_MS = 90_000;

function nowIso(): string {
  return new Date().toISOString();
}

function sortRunsDesc(runs: ScheduledRun[]): ScheduledRun[] {
  return [...runs].sort((left, right) => right.scheduledFor.localeCompare(left.scheduledFor));
}

function trimRuns(runs: ScheduledRun[]): ScheduledRun[] {
  return sortRunsDesc(runs).slice(0, RUN_HISTORY_LIMIT);
}

function taskWithComputedFields(task: WorkspaceTask, afterIso?: string): WorkspaceTask {
  return {
    ...task,
    recurrenceSummary: formatRecurrenceSummary(task.recurrence),
    nextRunAt: computeTaskNextRun(task, afterIso)
  };
}

function createRun(task: WorkspaceTask, scheduledFor: string, status: RunStatus, outcomeSummary: string): ScheduledRun {
  return {
    id: randomUUID(),
    occurrenceKey: occurrenceKeyForTask(task.id, scheduledFor),
    taskId: task.id,
    workspaceKey: task.workspaceKey,
    scheduledFor,
    startedAt: status === "running" ? nowIso() : null,
    finishedAt: status === "running" ? null : nowIso(),
    status,
    outcomeSummary,
    failureReason: status === "failed" || status === "missed" ? outcomeSummary : null,
    retryOfRunId: null,
    executionRequest: null
  };
}

function createRunningRun(task: WorkspaceTask, scheduledFor: string): ScheduledRun {
  return {
    id: randomUUID(),
    occurrenceKey: occurrenceKeyForTask(task.id, scheduledFor),
    taskId: task.id,
    workspaceKey: task.workspaceKey,
    scheduledFor,
    startedAt: nowIso(),
    finishedAt: null,
    status: "running",
    outcomeSummary: "Command started.",
    failureReason: null,
    retryOfRunId: null,
    executionRequest: null
  };
}

function isOutsideExecutionGraceWindow(scheduledFor: string, referenceIso: string): boolean {
  const scheduledAt = Date.parse(scheduledFor);
  const referenceAt = Date.parse(referenceIso);
  if (Number.isNaN(scheduledAt) || Number.isNaN(referenceAt)) {
    return true;
  }
  return referenceAt - scheduledAt > EXECUTION_GRACE_WINDOW_MS;
}

/** A run that was recorded, and its final state once the command is over. */
export interface StartedRun {
  run: ScheduledRun;
  finished: Promise<ScheduledRun>;
}

export class SchedulerService {
  private readonly executionAdapter: LocalExecutionAdapter;
  private readonly inFlightOccurrences = new Set<string>();

  /** The last ledger operation queued per workspace; see `withLock`. */
  private readonly locks = new Map<string, Promise<unknown>>();

  constructor(executionAdapter = new LocalExecutionAdapter()) {
    this.executionAdapter = executionAdapter;
  }

  /**
   * Runs one load-change-save of a workspace's ledger at a time. Interleaved,
   * the last one to save silently undoes what the others changed. Never await
   * a command inside: the workspace would be blocked for as long as it runs.
   */
  private withLock<T>(workspacePath: string, action: () => Promise<T>): Promise<T> {
    const key = normalizeWorkspacePath(workspacePath);
    const result = (this.locks.get(key) ?? Promise.resolve()).then(action);
    this.locks.set(key, result.catch(() => undefined));
    return result;
  }

  async loadWorkspaceState(workspacePath: string, capability: ExecutionCapability): Promise<WorkspaceStateResponse> {
    const ledger = await this.refreshWorkspaceLedger(workspacePath);
    return {
      capability,
      executionProfile: ledger.executionProfile,
      tasks: ledger.tasks,
      runs: sortRunsDesc(ledger.runs)
    };
  }

  async listRuns(workspacePath: string, limit = RUN_HISTORY_LIMIT): Promise<ScheduledRun[]> {
    const ledger = await this.refreshWorkspaceLedger(workspacePath);
    return sortRunsDesc(ledger.runs).slice(0, limit);
  }

  async createTask(request: CreateTaskRequest): Promise<WorkspaceTask> {
    return this.withLock(request.workspacePath, async () => {
      validateRecurrenceDefinition(request.recurrence);
      const ledger = await loadWorkspaceLedger(request.workspacePath);
      const createdAt = nowIso();

      const task: WorkspaceTask = taskWithComputedFields(
        {
          id: randomUUID(),
          workspaceKey: ledger.workspaceKey,
          workspacePath: normalizeWorkspacePath(request.workspacePath),
          name: request.name.trim(),
          prompt: request.prompt.trim(),
          recurrence: request.recurrence,
          recurrenceSummary: "",
          enabled: true,
          nextRunAt: null,
          lastRunStatus: null,
          createdAt,
          updatedAt: createdAt
        },
        createdAt
      );

      ledger.tasks.push(task);
      await saveWorkspaceLedger(ledger);
      return task;
    });
  }

  async updateTask(taskId: string, request: UpdateTaskRequest): Promise<WorkspaceTask> {
    return this.withLock(request.workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(request.workspacePath);
      const task = ledger.tasks.find((entry) => entry.id === taskId);
      if (!task) {
        throw new Error("Task not found");
      }

      if (request.recurrence) {
        validateRecurrenceDefinition(request.recurrence);
        task.recurrence = request.recurrence;
      }
      if (request.name !== undefined) {
        task.name = request.name.trim();
      }
      if (request.prompt !== undefined) {
        task.prompt = request.prompt.trim();
      }
      if (request.enabled !== undefined) {
        task.enabled = request.enabled;
      }

      task.updatedAt = nowIso();
      const updated = taskWithComputedFields(task, task.updatedAt);
      Object.assign(task, updated);
      await saveWorkspaceLedger(ledger);
      return task;
    });
  }

  async deleteTask(taskId: string, workspacePath: string): Promise<void> {
    return this.withLock(workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(workspacePath);
      ledger.tasks = ledger.tasks.filter((task) => task.id !== taskId);
      await saveWorkspaceLedger(ledger);
    });
  }

  async pauseTask(taskId: string, workspacePath: string): Promise<WorkspaceTask> {
    return this.updateTask(taskId, { workspacePath, enabled: false });
  }

  async resumeTask(taskId: string, workspacePath: string): Promise<WorkspaceTask> {
    return this.updateTask(taskId, { workspacePath, enabled: true });
  }

  async duplicateTask(taskId: string, workspacePath: string): Promise<WorkspaceTask> {
    return this.withLock(workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(workspacePath);
      const source = ledger.tasks.find((task) => task.id === taskId);
      if (!source) {
        throw new Error("Task not found");
      }

      const copy = taskWithComputedFields(
        {
          ...source,
          id: randomUUID(),
          name: `${source.name} (Copy)`,
          createdAt: nowIso(),
          updatedAt: nowIso(),
          lastRunStatus: null
        },
        nowIso()
      );

      ledger.tasks.push(copy);
      await saveWorkspaceLedger(ledger);
      return copy;
    });
  }

  /** Starts a task now and answers at once; the command can take many minutes. */
  async startManualRun(taskId: string, workspacePath: string): Promise<StartedRun> {
    return this.withLock(workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(workspacePath);
      const task = ledger.tasks.find((entry) => entry.id === taskId);
      if (!task) {
        throw new Error("Task not found");
      }
      return this.startRun(ledger, task, nowIso(), { manual: true });
    });
  }

  async createManualRun(taskId: string, workspacePath: string): Promise<ScheduledRun> {
    return (await this.startManualRun(taskId, workspacePath)).finished;
  }

  /** Starts a failed or missed run again and answers at once. */
  async startRetry(runId: string, workspacePath: string): Promise<StartedRun> {
    return this.withLock(workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(workspacePath);
      const existing = ledger.runs.find((run) => run.id === runId);
      if (!existing) {
        throw new Error("Run not found");
      }
      const task = ledger.tasks.find((entry) => entry.id === existing.taskId);
      if (!task) {
        throw new Error("Task not found");
      }
      return this.startRun(ledger, task, nowIso(), { manual: true, retryOfRunId: existing.id });
    });
  }

  async retryRun(runId: string, workspacePath: string): Promise<ScheduledRun> {
    return (await this.startRetry(runId, workspacePath)).finished;
  }

  async saveExecutionProfile(request: ExecutionProfileRequest): Promise<ExecutionProfile> {
    return this.withLock(request.workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(request.workspacePath);
      ledger.executionProfile = createExecutionProfile({
        workspaceKey: ledger.workspaceKey,
        command: request.command,
        args: request.args,
        timeoutMs: request.timeoutMs
      });
      await saveWorkspaceLedger(ledger);
      return ledger.executionProfile;
    });
  }

  async refreshWorkspaceLedger(workspacePath: string): Promise<WorkspaceLedger> {
    return this.withLock(workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(workspacePath);
      let changed = false;
      const normalizedProfile = normalizeExecutionProfile(ledger.executionProfile);
      if (JSON.stringify(normalizedProfile) !== JSON.stringify(ledger.executionProfile)) {
        ledger.executionProfile = normalizedProfile;
        changed = true;
      }
      for (const task of ledger.tasks) {
        // An occurrence that is due but not picked up yet stays: moving on to the
        // next one here made opening this page skip the run.
        const isDue = task.enabled && task.nextRunAt !== null && task.nextRunAt <= nowIso();
        const nextRunAt = isDue ? task.nextRunAt : computeTaskNextRun(task, nowIso());
        if (task.nextRunAt !== nextRunAt || task.recurrenceSummary !== formatRecurrenceSummary(task.recurrence)) {
          task.nextRunAt = nextRunAt;
          task.recurrenceSummary = formatRecurrenceSummary(task.recurrence);
          changed = true;
        }
      }
      if (changed) {
        await saveWorkspaceLedger(ledger);
      }
      return ledger;
    });
  }

  /** Starts every due occurrence, and resolves once those runs are over. */
  async tickWithoutDispatcher(): Promise<void> {
    const started: Promise<ScheduledRun>[] = [];
    for (const { workspaceKey, workspacePath } of await listWorkspaceLedgers()) {
      await this.withLock(workspacePath, async () => {
        // Read again under the lock: the listing may already be out of date.
        const ledger = (await listWorkspaceLedgers()).find((entry) => entry.workspaceKey === workspaceKey);
        if (ledger) {
          started.push(...await this.startDueRuns(ledger));
        }
      });
    }
    await Promise.all(started);
  }

  /** Closes the runs a restart cut off, which would otherwise show as running forever. */
  async recoverInterruptedRuns(): Promise<void> {
    for (const { workspaceKey, workspacePath } of await listWorkspaceLedgers()) {
      await this.withLock(workspacePath, async () => {
        const ledger = (await listWorkspaceLedgers()).find((entry) => entry.workspaceKey === workspaceKey);
        const interrupted = ledger?.runs.filter((run) => run.status === "running") ?? [];
        if (!ledger || interrupted.length === 0) {
          return;
        }
        for (const run of interrupted) {
          run.status = "failed";
          run.finishedAt = nowIso();
          run.outcomeSummary = "Interrupted: CloudCLI was restarted during this run.";
          run.failureReason = run.outcomeSummary;
          const task = ledger.tasks.find((entry) => entry.id === run.taskId);
          if (task?.lastRunStatus === "running") {
            task.lastRunStatus = "failed";
          }
        }
        await saveWorkspaceLedger(ledger);
      });
    }
  }

  private async startDueRuns(ledger: WorkspaceLedger): Promise<Promise<ScheduledRun>[]> {
    const started: Promise<ScheduledRun>[] = [];
    const tickStartedAt = nowIso();
    const capability = resolveExecutionCapability(ledger.executionProfile);
    let changed = false;
    for (const task of ledger.tasks) {
      while (task.enabled && task.nextRunAt && task.nextRunAt <= tickStartedAt) {
        const scheduledFor = task.nextRunAt;
        const occurrenceKey = occurrenceKeyForTask(task.id, scheduledFor);
        changed = true;

        if (this.inFlightOccurrences.has(occurrenceKey) || ledger.runs.some((run) => run.occurrenceKey === occurrenceKey)) {
          task.nextRunAt = computeTaskNextRun(task, scheduledFor);
        } else if (capability.status !== "ready") {
          this.recordMissedRun(ledger, task, scheduledFor, capability.message);
        } else if (isOutsideExecutionGraceWindow(scheduledFor, tickStartedAt)) {
          this.recordMissedRun(ledger, task, scheduledFor, "Automatic execution was unavailable at the scheduled time.");
        } else {
          started.push((await this.startRun(ledger, task, scheduledFor)).finished);
        }
      }
    }
    if (changed) {
      await saveWorkspaceLedger(ledger);
    }
    return started;
  }

  private recordMissedRun(ledger: WorkspaceLedger, task: WorkspaceTask, scheduledFor: string, reason: string): void {
    const missedRun = createRun(task, scheduledFor, "missed", reason);
    missedRun.failureReason = reason;
    ledger.runs = trimRuns([missedRun, ...ledger.runs]);
    task.lastRunStatus = "missed";
    task.nextRunAt = computeTaskNextRun(task, scheduledFor);
  }

  /** Records a run and launches its command. Call with the workspace locked. */
  private async startRun(
    ledger: WorkspaceLedger,
    task: WorkspaceTask,
    scheduledFor: string,
    options?: { manual?: boolean; retryOfRunId?: string | null }
  ): Promise<StartedRun> {
    const occurrenceKey = occurrenceKeyForTask(task.id, scheduledFor);
    if (this.inFlightOccurrences.has(occurrenceKey)) {
      throw new Error("This occurrence is already running.");
    }
    if (!options?.manual) {
      task.nextRunAt = computeTaskNextRun(task, scheduledFor);
    }

    const profile = effectiveExecutionProfile(ledger.workspaceKey, ledger.executionProfile);
    const capability = resolveExecutionCapability(profile);
    if (capability.status !== "ready") {
      const status: RunStatus = options?.manual ? "failed" : "missed";
      const blocked = createRun(
        task,
        scheduledFor,
        status,
        options?.manual ? `Manual execution could not start. ${capability.message}` : capability.message
      );
      blocked.retryOfRunId = options?.retryOfRunId ?? null;
      ledger.runs = trimRuns([blocked, ...ledger.runs]);
      task.lastRunStatus = status;
      await saveWorkspaceLedger(ledger);
      return { run: blocked, finished: Promise.resolve(blocked) };
    }

    const run = createRunningRun(task, scheduledFor);
    run.retryOfRunId = options?.retryOfRunId ?? null;
    run.executionRequest = this.executionAdapter.createRequest(task, profile, scheduledFor);
    ledger.runs = trimRuns([run, ...ledger.runs]);
    task.lastRunStatus = "running";
    await saveWorkspaceLedger(ledger);

    this.inFlightOccurrences.add(occurrenceKey);
    const finished = this.finishRun({ ...task }, profile, { ...run }).finally(() => {
      this.inFlightOccurrences.delete(occurrenceKey);
    });
    // Whoever only wants the start never looks at this promise.
    finished.catch((error) => console.error("Could not record a scheduled run:", error));
    return { run, finished };
  }

  private async finishRun(task: WorkspaceTask, profile: ExecutionProfile, run: ScheduledRun): Promise<ScheduledRun> {
    try {
      const result = await this.executionAdapter.execute(
        task,
        profile,
        run.scheduledFor,
        this.executionAdapter.createRequest(task, profile, run.scheduledFor)
      );
      run.status = result.status;
      run.outcomeSummary = result.outcomeSummary;
      run.failureReason = result.failureReason;
      run.executionRequest = result.executionRequest;
    } catch (error) {
      run.status = "failed";
      run.outcomeSummary = error instanceof Error ? error.message : "Local command execution failed.";
      run.failureReason = run.outcomeSummary;
    }
    run.finishedAt = nowIso();

    // Into the ledger as it is now: schedules may have been edited, paused or
    // deleted while the command was running.
    return this.withLock(task.workspacePath, async () => {
      const ledger = await loadWorkspaceLedger(task.workspacePath);
      ledger.runs = trimRuns([run, ...ledger.runs.filter((entry) => entry.id !== run.id)]);
      const current = ledger.tasks.find((entry) => entry.id === task.id);
      if (current) {
        current.lastRunStatus = run.status;
      }
      await saveWorkspaceLedger(ledger);
      return run;
    });
  }
}
