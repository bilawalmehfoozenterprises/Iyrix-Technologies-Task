import assert from "node:assert/strict";
import test from "node:test";

import { shouldPollOrderProgress } from "./order-progress";

test("order progress polling continues only for pending and provisioning orders", () => {
  assert.equal(shouldPollOrderProgress("PENDING"), true);
  assert.equal(shouldPollOrderProgress("PROVISIONING"), true);
  assert.equal(shouldPollOrderProgress("ACTIVE"), false);
  assert.equal(shouldPollOrderProgress("FAILED"), false);
});
