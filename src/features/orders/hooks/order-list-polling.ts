export const ORDER_LIST_POLL_INTERVAL_MS = 10_000;

type PollTimer = number | ReturnType<typeof globalThis.setInterval>;
type PollScheduler = {
  setInterval(callback: () => void, intervalMs: number): PollTimer;
  clearInterval(timerId: PollTimer): void;
};

const defaultScheduler: PollScheduler = {
  setInterval: (callback, intervalMs) => globalThis.setInterval(callback, intervalMs),
  clearInterval: (timerId) => globalThis.clearInterval(timerId),
};

/**
 * Refreshes the current server-rendered list only while orders are still running.
 * The injected scheduler lets tests verify the interval without waiting ten seconds.
 */
export function scheduleOrderListRefresh(
  hasProcessingOrders: boolean,
  refresh: () => void,
  scheduler: PollScheduler = defaultScheduler,
  intervalMs = ORDER_LIST_POLL_INTERVAL_MS,
): () => void {
  if (!hasProcessingOrders) return () => {};

  const intervalId = scheduler.setInterval(refresh, intervalMs);
  return () => scheduler.clearInterval(intervalId);
}
