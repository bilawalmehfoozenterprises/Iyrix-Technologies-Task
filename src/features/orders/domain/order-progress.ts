import { z } from "zod";

export const orderProgressSchema = z.object({
  status: z.enum(["PENDING", "PROVISIONING", "ACTIVE", "FAILED"]),
  mailboxCount: z.number().int().positive(),
  readyCount: z.number().int().nonnegative(),
  mailboxes: z.array(z.object({
    ordinal: z.number().int().positive(),
    status: z.enum(["PENDING", "PROVISIONING", "ACTIVE", "FAILED"]),
  })),
});

export type OrderProgress = z.infer<typeof orderProgressSchema>;

/** Returns whether more mailbox work can still change the order's progress. */
export function shouldPollOrderProgress(status: OrderProgress["status"]): boolean {
  return status === "PENDING" || status === "PROVISIONING";
}
