import type { RecurrenceDefinition } from "../shared/model.js";

export type Language = "en" | "zh";

export interface MessageParams {
  name?: string;
  timezone?: string;
  localTime?: string;
  dayOfMonth?: number;
  day?: string;
  [key: string]: string | number | undefined;
}

type Message = (params: MessageParams) => string;
type Dict = Record<string, Message>;

const en: Dict = {
  // Branding / header
  "plugin.title": () => "Scheduled Prompt",
  "header.subtitle.workspace": () => "Create, review, and monitor scheduled prompts for the active workspace.",
  "header.subtitle.global": () => "Monitor scheduled jobs across all known workspaces.",
  "header.workspaceChip.global": () => "Global overview",
  "header.workspaceChip.none": () => "No workspace selected",

  // Tabs
  "tab.global": () => "Global",
  "tab.workspace": () => "Workspace",

  // Banners
  "banner.actionRequired": () => "Action required",
  "banner.saved": () => "Saved",
  "banner.loading": () => "Loading",
  "banner.loading.text": () => "Refreshing workspace schedules and run history.",
  "banner.capability.default": () => "Open a workspace to configure scheduled prompts.",

  // Success / error toasts (server errors pass through untranslated)
  "success.scheduleCreated": (p) => `Schedule "${p.name}" created.`,
  "success.scheduleUpdated": (p) => `Schedule "${p.name}" updated.`,
  "success.scheduleDeleted": () => "Schedule deleted.",
  "success.executionSaved": () => "Execution settings saved.",
  "success.paused": (p) => `Schedule "${p.name}" paused.`,
  "success.resumed": (p) => `Schedule "${p.name}" resumed.`,
  "success.duplicated": (p) => `Schedule "${p.name}" duplicated.`,
  "success.manualRunFinished": () => "Manual run finished.",
  "success.retryFinished": () => "Retry finished.",
  "success.globalRunNow": (p) => `Manual run finished for "${p.name}".`,
  "success.globalPaused": (p) => `Schedule "${p.name}" paused.`,
  "success.globalResumed": (p) => `Schedule "${p.name}" resumed.`,
  "success.globalRetry": (p) => `Retry finished for "${p.name}".`,
  "error.loadWorkspace": () => "Failed to load workspace state.",
  "error.saveTask": () => "Failed to save task.",
  "error.saveExecution": () => "Failed to save execution settings.",
  "error.deleteTask": () => "Failed to delete task.",
  "error.pauseTask": () => "Failed to pause task.",
  "error.resumeTask": () => "Failed to resume task.",
  "error.duplicateTask": () => "Failed to duplicate task.",
  "error.startManualRun": () => "Failed to start manual run.",
  "error.retryRun": () => "Failed to retry run.",
  "error.globalAction": () => "Failed to perform the global action.",
  "error.loadGlobal": () => "Failed to load global dashboard.",
  "error.missingRetryTarget": () => "Missing retry target.",

  // Task form
  "task.heading.edit": () => "Edit Schedule",
  "task.heading.create": () => "Create Schedule",
  "task.sub.edit": () => "Update the prompt or cadence, then save the schedule.",
  "task.sub.create": () => "Define the prompt, cadence, and timezone for this workspace.",
  "task.panel.prompt": () => "Prompt",
  "task.field.name": () => "Name",
  "task.name.placeholder": () => "Morning summary",
  "task.name.help": () => "Short label shown in the schedule list.",
  "task.field.prompt": () => "Prompt",
  "task.prompt.placeholder": () => "Summarize the workspace and highlight blockers.",
  "task.prompt.help": () => "The exact prompt sent when the job runs.",
  "task.panel.timing": () => "Timing",
  "task.panel.validation": () => "Validation",
  "task.validation.note": () => "Saving creates or updates the job immediately in this workspace.",
  "task.button.save": () => "Save Schedule",
  "task.button.create": () => "Create Schedule",
  "task.button.cancel": () => "Cancel",
  "task.form.failed": () => "Task form failed to render",
  "task.form.feedbackFailed": () => "Task form feedback elements failed to render",
  "task.preview.complete": () => "Complete the name and prompt to preview this schedule.",
  "task.preview.unavailable": () => "Preview unavailable.",
  "task.preview.nextRun": (p) => `${p.day} | Next run: ${p.time}`,
  "task.preview.nextRun.unavailable": (p) => `${p.day} | Next run: unavailable`,
  "task.error.required": () => "Name and prompt are required.",
  "task.error.invalid": () => "Invalid schedule.",

  // Task form: timing fields
  "task.timing.type.label": () => "Schedule Type",
  "task.timing.type.help": () => "Choose when this prompt should run in the current workspace.",
  "task.timing.one_time": () => "One-time",
  "task.timing.daily": () => "Daily",
  "task.timing.weekdays": () => "Selected weekdays",
  "task.timing.weekly": () => "Weekly",
  "task.timing.monthly": () => "Monthly",
  "task.timing.timezone.label": () => "Timezone",
  "task.timing.timezone.help": () => "IANA timezone used to compute the next run.",
  "task.timing.localTime.label": () => "Local Time",
  "task.timing.localTime.help": () => "24-hour local time for recurring schedules.",
  "task.timing.runAt.label": () => "Run At",
  "task.timing.runAt.help": () => "Absolute ISO timestamp for a single execution.",
  "task.timing.weekdays.label": () => "Weekdays",
  "task.timing.weekdays.help": () => "Only the checked days will trigger this prompt.",
  "task.timing.dayOfWeek.label": () => "Day Of Week",
  "task.timing.dayOfWeek.help": () => "The run happens every week on this weekday.",
  "task.timing.dayOfMonth.label": () => "Day Of Month",
  "task.timing.dayOfMonth.help": () => "If the day does not exist in a month, it clamps to the last day.",

  // Recurrence summary (mirrors server formatRecurrenceSummary)
  "task.recurrence.one_time": (p) => `One-time at ${p.time} (${p.timezone})`,
  "task.recurrence.daily": (p) => `Daily at ${p.localTime} (${p.timezone})`,
  "task.recurrence.weekdays": (p) => `${p.days} at ${p.localTime} (${p.timezone})`,
  "task.recurrence.weekly": (p) => `Every ${p.day} at ${p.localTime} (${p.timezone})`,
  "task.recurrence.monthly": (p) => `Monthly on day ${p.dayOfMonth} at ${p.localTime} (${p.timezone})`,
  "task.recurrence.unknown": () => "Unknown recurrence",

  // Weekday names
  "weekday.monday": () => "Monday",
  "weekday.tuesday": () => "Tuesday",
  "weekday.wednesday": () => "Wednesday",
  "weekday.thursday": () => "Thursday",
  "weekday.friday": () => "Friday",
  "weekday.saturday": () => "Saturday",
  "weekday.sunday": () => "Sunday",

  // Execution banner
  "execution.heading": () => "Execution",
  "execution.sub": () => "Configure the local command that will receive each scheduled prompt.",
  "execution.status.ready": () => "Ready",
  "execution.status.actionNeeded": () => "Action Needed",
  "execution.status.unsupported": () => "Unsupported",
  "execution.status.needsConfig": () => "Needs Config",
  "execution.preset.label": () => "Preset",
  "execution.preset.custom": () => "Custom",
  "execution.preset.help": () => "Select a preset to prefill a known local CLI configuration.",
  "execution.preset.codex": () => "Codex",
  "execution.preset.claude_code": () => "Claude Code",
  "execution.preset.gemini_cli": () => "Gemini CLI",
  "execution.preset.codex.note": () => "Uses stdin for the scheduled prompt. Suitable for fully local Codex automation.",
  "execution.preset.claude_code.note": () => "Sends the prompt as a direct CLI argument and disables permission prompts for headless runs.",
  "execution.preset.gemini_cli.note": () => "Runs Gemini in headless mode with the prompt passed as an argument.",
  "execution.field.command": () => "Command",
  "execution.field.command.help": () => "Executable name or absolute path launched inside the workspace.",
  "execution.field.args": () => "Arguments",
  "execution.field.args.help": () =>
    'One argument per line. The prompt is always sent on stdin. Available templates: <code>{{prompt}}</code>, <code>{{workspacePath}}</code>, <code>{{taskName}}</code>, <code>{{taskId}}</code>, <code>{{scheduledFor}}</code>.',
  "execution.field.timeout": () => "Timeout (ms)",
  "execution.field.timeout.help": () => "Maximum run duration before the command is terminated.",
  "execution.presetBehavior": () => "Preset behavior",
  "execution.customConfig": () => "Custom configuration.",
  "execution.runtimeContract": () => "Runtime contract",
  "execution.runtimeContract.stdin": () =>
    'The prompt is passed on <code>stdin</code> unless your command or args contain <code>{{prompt}}</code>, in which case the template is expanded inline.',
  "execution.runtimeContract.env": () =>
    'Environment variables include <code>SCHEDULED_PROMPT</code>, <code>SCHEDULED_WORKSPACE_PATH</code>, <code>SCHEDULED_TASK_NAME</code>, <code>SCHEDULED_TASK_ID</code>, and <code>SCHEDULED_FOR</code>.',
  "execution.button.save": () => "Save Execution Settings",
  "execution.form.failed": () => "Execution form failed to render",
  "execution.presetFields.failed": () => "Execution preset fields failed to render",

  // Schedule list
  "schedule.heading": () => "Schedules",
  "schedule.empty": () => "No scheduled prompts yet.",
  "schedule.enabled": () => "Enabled",
  "schedule.paused": () => "Paused",
  "schedule.nextRun": (p) => `Next run: ${p.time}`,
  "schedule.nextRun.none": () => "Next run: Not scheduled",
  "schedule.lastStatus": (p) => `Last status: ${p.status}`,
  "schedule.lastStatus.none": () => "Last status: None yet",
  "schedule.justSaved": () => "Saved just now.",
  "schedule.button.edit": () => "Edit",
  "schedule.button.pause": () => "Pause",
  "schedule.button.resume": () => "Resume",
  "schedule.button.duplicate": () => "Duplicate",
  "schedule.button.runNow": () => "Run Now",
  "schedule.button.delete": () => "Delete",
  "schedule.confirmDelete": (p) => `Delete schedule "${p.name}"?`,

  // Run history
  "runs.heading": () => "Recent Runs",
  "runs.empty": () => "No runs recorded yet.",
  "runs.scheduledFor": (p) => `Scheduled for: ${p.time}`,
  "runs.failure": (p) => `Failure: ${p.reason}`,
  "runs.button.retry": () => "Retry",
  "runstatus.scheduled": () => "Scheduled",
  "runstatus.running": () => "Running",
  "runstatus.succeeded": () => "Succeeded",
  "runstatus.failed": () => "Failed",
  "runstatus.missed": () => "Missed",
  "runstatus.canceled": () => "Canceled",

  // Global dashboard
  "global.heading": () => "Global Dashboard",
  "global.sub": () => "See all scheduled jobs across known workspaces.",
  "global.refresh": () => "Refresh",
  "global.refreshing": () => "Refreshing...",
  "global.loading": () => "Loading global dashboard...",
  "global.notLoaded": () => "No global snapshot loaded yet.",
  "global.filter.status": () => "Status",
  "global.filter.status.all": () => "All statuses",
  "global.filter.status.problem": () => "Problem jobs",
  "global.filter.status.healthy": () => "Healthy",
  "global.filter.status.paused": () => "Paused",
  "global.filter.status.running": () => "Running",
  "global.filter.status.failed": () => "Failed",
  "global.filter.status.missed": () => "Missed",
  "global.filter.status.never_run": () => "Never run",
  "global.filter.workspace": () => "Workspace",
  "global.filter.workspace.all": () => "All workspaces",
  "global.filter.sort": () => "Sort",
  "global.filter.sort.urgency": () => "Urgency",
  "global.filter.sort.next_run": () => "Next run",
  "global.filter.sort.workspace": () => "Workspace",
  "global.filter.sort.name": () => "Name",
  "global.summary.totalJobs": () => "Total jobs",
  "global.summary.activeJobs": () => "Active jobs",
  "global.summary.pausedJobs": () => "Paused jobs",
  "global.summary.problemJobs": () => "Problem jobs",
  "global.summary.degradedWorkspaces": () => "Degraded workspaces",
  "global.partialData": () => "Partial data",
  "global.partialData.default": () => "One or more workspaces could not be read completely.",
  "global.empty": () => "No scheduled jobs found across known workspaces.",
  "global.meta.nextRun": (p) => `Next run: ${p.time}`,
  "global.meta.notScheduled": (p) => `Next run: ${p.value}`,
  "global.meta.workspace": (p) => `Workspace: ${p.value}`,
  "global.meta.path": (p) => `Path: ${p.value}`,
  "global.meta.lastFinished": (p) => `Last finished: ${p.value}`,
  "global.meta.needsAttention": () => "Needs attention",
  "global.button.openWorkspace": () => "Open Workspace",
  "global.button.working": () => "Working...",
  "global.action.run_now": () => "Run Now",
  "global.action.pause": () => "Pause",
  "global.action.resume": () => "Resume",
  "global.action.retry": () => "Retry",

  // Global status chips / availability
  "global.status.never_run": () => "never run",
  "global.status.running": () => "running",
  "global.status.succeeded": () => "succeeded",
  "global.status.failed": () => "failed",
  "global.status.missed": () => "missed",
  "global.status.paused": () => "paused",
  "global.availability.available": () => "available",
  "global.availability.partial": () => "partial",
  "global.availability.unavailable": () => "unavailable",

  // Language switcher
  "lang.switch.title": () => "Language",
  "lang.en": () => "English",
  "lang.zh": () => "中文"
};

const zh: Dict = {
  "plugin.title": () => "定时任务",
  "header.subtitle.workspace": () => "为当前工作区创建、查看并监控定时任务。",
  "header.subtitle.global": () => "跨所有已知工作区监控定时任务。",
  "header.workspaceChip.global": () => "全局概览",
  "header.workspaceChip.none": () => "未选择工作区",

  "tab.global": () => "全局",
  "tab.workspace": () => "工作区",

  "banner.actionRequired": () => "需要处理",
  "banner.saved": () => "已保存",
  "banner.loading": () => "加载中",
  "banner.loading.text": () => "正在刷新工作区的定时任务与运行历史。",
  "banner.capability.default": () => "打开一个工作区以配置定时任务。",

  "success.scheduleCreated": (p) => `定时任务「${p.name}」已创建。`,
  "success.scheduleUpdated": (p) => `定时任务「${p.name}」已更新。`,
  "success.scheduleDeleted": () => "定时任务已删除。",
  "success.executionSaved": () => "执行设置已保存。",
  "success.paused": (p) => `定时任务「${p.name}」已暂停。`,
  "success.resumed": (p) => `定时任务「${p.name}」已恢复。`,
  "success.duplicated": (p) => `定时任务「${p.name}」已复制。`,
  "success.manualRunFinished": () => "手动运行已完成。",
  "success.retryFinished": () => "重试已完成。",
  "success.globalRunNow": (p) => `「${p.name}」手动运行已完成。`,
  "success.globalPaused": (p) => `定时任务「${p.name}」已暂停。`,
  "success.globalResumed": (p) => `定时任务「${p.name}」已恢复。`,
  "success.globalRetry": (p) => `「${p.name}」重试已完成。`,
  "error.loadWorkspace": () => "加载工作区状态失败。",
  "error.saveTask": () => "保存任务失败。",
  "error.saveExecution": () => "保存执行设置失败。",
  "error.deleteTask": () => "删除任务失败。",
  "error.pauseTask": () => "暂停任务失败。",
  "error.resumeTask": () => "恢复任务失败。",
  "error.duplicateTask": () => "复制任务失败。",
  "error.startManualRun": () => "启动手动运行失败。",
  "error.retryRun": () => "重试运行失败。",
  "error.globalAction": () => "执行全局操作失败。",
  "error.loadGlobal": () => "加载全局看板失败。",
  "error.missingRetryTarget": () => "缺少重试目标。",

  "task.heading.edit": () => "编辑定时任务",
  "task.heading.create": () => "创建定时任务",
  "task.sub.edit": () => "更新提示词或执行频率，然后保存。",
  "task.sub.create": () => "为当前工作区定义提示词、频率及时区。",
  "task.panel.prompt": () => "提示词",
  "task.field.name": () => "名称",
  "task.name.placeholder": () => "每日早间摘要",
  "task.name.help": () => "显示在定时任务列表中的简短标签。",
  "task.field.prompt": () => "提示词",
  "task.prompt.placeholder": () => "总结工作区并突出阻塞问题。",
  "task.prompt.help": () => "任务运行时会原样发送的提示词。",
  "task.panel.timing": () => "时间安排",
  "task.panel.validation": () => "校验",
  "task.validation.note": () => "保存后立即在当前工作区创建或更新任务。",
  "task.button.save": () => "保存定时任务",
  "task.button.create": () => "创建定时任务",
  "task.button.cancel": () => "取消",
  "task.form.failed": () => "定时任务表单渲染失败",
  "task.form.feedbackFailed": () => "定时任务反馈区域渲染失败",
  "task.preview.complete": () => "填写名称和提示词后即可预览此计划。",
  "task.preview.unavailable": () => "预览不可用。",
  "task.preview.nextRun": (p) => `${p.day} | 下次运行：${p.time}`,
  "task.preview.nextRun.unavailable": (p) => `${p.day} | 下次运行：不可用`,
  "task.error.required": () => "名称和提示词为必填项。",
  "task.error.invalid": () => "无效的定时任务。",

  "task.timing.type.label": () => "计划类型",
  "task.timing.type.help": () => "选择此提示词在当前工作区的运行时间。",
  "task.timing.one_time": () => "一次性",
  "task.timing.daily": () => "每天",
  "task.timing.weekdays": () => "指定星期",
  "task.timing.weekly": () => "每周",
  "task.timing.monthly": () => "每月",
  "task.timing.timezone.label": () => "时区",
  "task.timing.timezone.help": () => "用于计算下次运行时间的 IANA 时区。",
  "task.timing.localTime.label": () => "本地时间",
  "task.timing.localTime.help": () => "周期性计划的 24 小时本地时间。",
  "task.timing.runAt.label": () => "运行时间",
  "task.timing.runAt.help": () => "单次执行的绝对 ISO 时间戳。",
  "task.timing.weekdays.label": () => "星期",
  "task.timing.weekdays.help": () => "仅勾选的日期会触发此提示词。",
  "task.timing.dayOfWeek.label": () => "星期几",
  "task.timing.dayOfWeek.help": () => "任务每周在此星期几运行。",
  "task.timing.dayOfMonth.label": () => "每月第几天",
  "task.timing.dayOfMonth.help": () => "若该月没有此日期，则取该月最后一天。",

  "task.recurrence.one_time": (p) => `${p.time} 一次性 (${p.timezone})`,
  "task.recurrence.daily": (p) => `每天 ${p.localTime} (${p.timezone})`,
  "task.recurrence.weekdays": (p) => `${p.days} ${p.localTime} (${p.timezone})`,
  "task.recurrence.weekly": (p) => `每周${p.day} ${p.localTime} (${p.timezone})`,
  "task.recurrence.monthly": (p) => `每月 ${p.dayOfMonth} 日 ${p.localTime} (${p.timezone})`,
  "task.recurrence.unknown": () => "未知周期",

  "weekday.monday": () => "星期一",
  "weekday.tuesday": () => "星期二",
  "weekday.wednesday": () => "星期三",
  "weekday.thursday": () => "星期四",
  "weekday.friday": () => "星期五",
  "weekday.saturday": () => "星期六",
  "weekday.sunday": () => "星期日",

  "execution.heading": () => "执行",
  "execution.sub": () => "配置将接收每个定时提示词的本地命令。",
  "execution.status.ready": () => "就绪",
  "execution.status.actionNeeded": () => "需要处理",
  "execution.status.unsupported": () => "不支持",
  "execution.status.needsConfig": () => "需要配置",
  "execution.preset.label": () => "预设",
  "execution.preset.custom": () => "自定义",
  "execution.preset.help": () => "选择一个预设以填充已知的本地 CLI 配置。",
  "execution.preset.codex": () => "Codex",
  "execution.preset.claude_code": () => "Claude Code",
  "execution.preset.gemini_cli": () => "Gemini CLI",
  "execution.preset.codex.note": () => "通过 stdin 传入定时提示词。适用于完全本地的 Codex 自动化。",
  "execution.preset.claude_code.note": () => "将提示词作为直接 CLI 参数传入，并为无头运行禁用权限提示。",
  "execution.preset.gemini_cli.note": () => "以无头模式运行 Gemini，提示词通过参数传入。",
  "execution.field.command": () => "命令",
  "execution.field.command.help": () => "在工作区内启动的可执行文件名或绝对路径。",
  "execution.field.args": () => "参数",
  "execution.field.args.help": () =>
    '每行一个参数。提示词始终通过 stdin 发送。可用模板：<code>{{prompt}}</code>、<code>{{workspacePath}}</code>、<code>{{taskName}}</code>、<code>{{taskId}}</code>、<code>{{scheduledFor}}</code>。',
  "execution.field.timeout": () => "超时（毫秒）",
  "execution.field.timeout.help": () => "命令被终止前的最大运行时长。",
  "execution.presetBehavior": () => "预设行为",
  "execution.customConfig": () => "自定义配置。",
  "execution.runtimeContract": () => "运行时约定",
  "execution.runtimeContract.stdin": () =>
    '除非命令或参数中包含 <code>{{prompt}}</code>（此时模板会被内联展开），否则提示词通过 <code>stdin</code> 传入。',
  "execution.runtimeContract.env": () =>
    '环境变量包括 <code>SCHEDULED_PROMPT</code>、<code>SCHEDULED_WORKSPACE_PATH</code>、<code>SCHEDULED_TASK_NAME</code>、<code>SCHEDULED_TASK_ID</code> 以及 <code>SCHEDULED_FOR</code>。',
  "execution.button.save": () => "保存执行设置",
  "execution.form.failed": () => "执行表单渲染失败",
  "execution.presetFields.failed": () => "执行预设字段渲染失败",

  "schedule.heading": () => "定时任务",
  "schedule.empty": () => "暂无定时任务。",
  "schedule.enabled": () => "已启用",
  "schedule.paused": () => "已暂停",
  "schedule.nextRun": (p) => `下次运行：${p.time}`,
  "schedule.nextRun.none": () => "下次运行：未安排",
  "schedule.lastStatus": (p) => `上次状态：${p.status}`,
  "schedule.lastStatus.none": () => "上次状态：暂无",
  "schedule.justSaved": () => "刚刚保存。",
  "schedule.button.edit": () => "编辑",
  "schedule.button.pause": () => "暂停",
  "schedule.button.resume": () => "恢复",
  "schedule.button.duplicate": () => "复制",
  "schedule.button.runNow": () => "立即运行",
  "schedule.button.delete": () => "删除",
  "schedule.confirmDelete": (p) => `删除定时任务「${p.name}」？`,

  "runs.heading": () => "最近运行",
  "runs.empty": () => "暂无运行记录。",
  "runs.scheduledFor": (p) => `计划于：${p.time}`,
  "runs.failure": (p) => `失败原因：${p.reason}`,
  "runs.button.retry": () => "重试",
  "runstatus.scheduled": () => "已排定",
  "runstatus.running": () => "运行中",
  "runstatus.succeeded": () => "成功",
  "runstatus.failed": () => "失败",
  "runstatus.missed": () => "已错过",
  "runstatus.canceled": () => "已取消",

  "global.heading": () => "全局看板",
  "global.sub": () => "查看已知工作区中的所有定时任务。",
  "global.refresh": () => "刷新",
  "global.refreshing": () => "正在刷新...",
  "global.loading": () => "正在加载全局看板...",
  "global.notLoaded": () => "尚未加载全局快照。",
  "global.filter.status": () => "状态",
  "global.filter.status.all": () => "全部状态",
  "global.filter.status.problem": () => "问题任务",
  "global.filter.status.healthy": () => "正常",
  "global.filter.status.paused": () => "已暂停",
  "global.filter.status.running": () => "运行中",
  "global.filter.status.failed": () => "失败",
  "global.filter.status.missed": () => "已错过",
  "global.filter.status.never_run": () => "从未运行",
  "global.filter.workspace": () => "工作区",
  "global.filter.workspace.all": () => "全部工作区",
  "global.filter.sort": () => "排序",
  "global.filter.sort.urgency": () => "紧迫度",
  "global.filter.sort.next_run": () => "下次运行",
  "global.filter.sort.workspace": () => "工作区",
  "global.filter.sort.name": () => "名称",
  "global.summary.totalJobs": () => "任务总数",
  "global.summary.activeJobs": () => "活跃任务",
  "global.summary.pausedJobs": () => "已暂停任务",
  "global.summary.problemJobs": () => "问题任务",
  "global.summary.degradedWorkspaces": () => "降级工作区",
  "global.partialData": () => "数据不完整",
  "global.partialData.default": () => "一个或多个工作区无法被完整读取。",
  "global.empty": () => "在已知工作区中未找到定时任务。",
  "global.meta.nextRun": (p) => `下次运行：${p.time}`,
  "global.meta.notScheduled": (p) => `下次运行：${p.value}`,
  "global.meta.workspace": (p) => `工作区：${p.value}`,
  "global.meta.path": (p) => `路径：${p.value}`,
  "global.meta.lastFinished": (p) => `上次完成：${p.value}`,
  "global.meta.needsAttention": () => "需要关注",
  "global.button.openWorkspace": () => "打开工作区",
  "global.button.working": () => "处理中...",
  "global.action.run_now": () => "立即运行",
  "global.action.pause": () => "暂停",
  "global.action.resume": () => "恢复",
  "global.action.retry": () => "重试",

  "global.status.never_run": () => "从未运行",
  "global.status.running": () => "运行中",
  "global.status.succeeded": () => "成功",
  "global.status.failed": () => "失败",
  "global.status.missed": () => "已错过",
  "global.status.paused": () => "已暂停",
  "global.availability.available": () => "可用",
  "global.availability.partial": () => "部分可用",
  "global.availability.unavailable": () => "不可用",

  "lang.switch.title": () => "语言",
  "lang.en": () => "English",
  "lang.zh": () => "中文"
};

const DICTS: Record<Language, Dict> = { en, zh };

function detectBrowserLanguage(): Language {
  try {
    const raw = (typeof navigator !== "undefined" && navigator.language) || "en";
    return raw.toLowerCase().startsWith("zh") ? "zh" : "en";
  } catch {
    return "en";
  }
}

function makeTranslator(language: Language, dict: Dict) {
  return (key: string, params: MessageParams = {}): string => {
    const message = dict[key];
    if (message) {
      return message(params);
    }
    const fallback = DICTS[language === "zh" ? "en" : "zh"][key];
    return fallback ? fallback(params) : key;
  };
}

export interface Translator {
  (key: string, params?: MessageParams): string;
  readonly lang: Language;
}

export function createTranslator(language: Language): Translator {
  const translator = makeTranslator(language, DICTS[language]) as Translator;
  Object.defineProperty(translator, "lang", { value: language, enumerable: false });
  return translator;
}

const LANGUAGE_STORAGE_KEY = "cloudcli.scheduledPrompt.language";

export function detectInitialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === "en" || stored === "zh") {
      return stored;
    }
  } catch {
    // Storage unavailable (SSR or privacy mode) — fall back to the browser language.
  }
  return detectBrowserLanguage();
}

export function persistLanguage(language: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage failures; the preference simply won't persist.
  }
}

export function otherLanguage(language: Language): Language {
  return language === "zh" ? "en" : "zh";
}

/**
 * Render a localized recurrence summary from a recurrence definition.
 * Mirrors the server's `formatRecurrenceSummary` so stored (English) summaries
 * are not surfaced verbatim in the active UI language.
 */
export function formatRecurrenceSummaryLocal(
  recurrence: RecurrenceDefinition,
  translate: Translator
): string {
  const t = (key: string, params?: MessageParams): string => translate(key, params);
  switch (recurrence.scheduleType) {
    case "one_time": {
      const time = `${recurrence.runAt.slice(0, 10)} ${recurrence.runAt.slice(11, 16)}`;
      return t("task.recurrence.one_time", { time, timezone: recurrence.timezone });
    }
    case "daily":
      return t("task.recurrence.daily", { localTime: recurrence.localTime, timezone: recurrence.timezone });
    case "weekdays":
      return t("task.recurrence.weekdays", {
        days: recurrence.weekdays.map((day) => t(`weekday.${day}`)).join(", "),
        localTime: recurrence.localTime,
        timezone: recurrence.timezone
      });
    case "weekly":
      return t("task.recurrence.weekly", {
        day: t(`weekday.${recurrence.dayOfWeek}`),
        localTime: recurrence.localTime,
        timezone: recurrence.timezone
      });
    case "monthly":
      return t("task.recurrence.monthly", {
        dayOfMonth: recurrence.dayOfMonth,
        localTime: recurrence.localTime,
        timezone: recurrence.timezone
      });
    default:
      return t("task.recurrence.unknown");
  }
}
