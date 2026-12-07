import assert from "node:assert/strict";
import test from "node:test";

import { ORDER_LIST_POLL_INTERVAL_MS, scheduleOrderListRefresh } from "./order-list-polling";

test("refreshes every ten seconds while processing orders exist and clears the timer", () => {
  let scheduledRefresh: (() => void) | undefined;
  let scheduledDelay = 0;
  let clearedId: number | ReturnType<typeof setInterval> | undefined;
  const timerId = 1;
  let refreshCount = 0;
  const scheduler = {
    setInterval(callback: () => void, delay: number) {
      scheduledRefresh = callback;
      scheduledDelay = delay;
      return timerId;
    },
    clearInterval(id: number | ReturnType<typeof setInterval>) {
      clearedId = id;
    },
  };

  const stop = scheduleOrderListRefresh(true, () => refreshCount++, scheduler);
  assert.equal(scheduledDelay, ORDER_LIST_POLL_INTERVAL_MS);
  scheduledRefresh?.();
  assert.equal(refreshCount, 1);
  stop();
  assert.equal(clearedId, timerId);
});

test("does not schedule a timer when no orders are processing", () => {
  let scheduled = false;
  const scheduler = {
    setInterval() {
      scheduled = true;
      return 1;
    },
    clearInterval() {},
  };

  const stop = scheduleOrderListRefresh(false, () => {}, scheduler);
  stop();
  assert.equal(scheduled, false);
});
