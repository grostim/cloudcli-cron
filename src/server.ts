import { startHttpServer } from "./server/http.js";
import { SchedulerService } from "./server/scheduler.js";

const scheduler = new SchedulerService();

async function main(): Promise<void> {
  await scheduler.recoverInterruptedRuns();
  const server = await startHttpServer(scheduler);
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Unable to determine server port");
  }

  setInterval(() => {
    scheduler.tickWithoutDispatcher().catch((error) => {
      process.stderr.write(`Schedule check failed: ${error instanceof Error ? error.message : String(error)}\n`);
    });
  }, 15_000).unref();

  process.stdout.write(`${JSON.stringify({ ready: true, port: address.port })}\n`);
}

void main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
