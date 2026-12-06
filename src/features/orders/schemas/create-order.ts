import { z } from "zod";

const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export const createOrderSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(253)
    .refine((value) => {
      const labels = value.split(".");
      return labels.length >= 2 && labels.every((label) => domainLabel.test(label));
    }, "Enter a valid domain, such as example.com."),
  provider: z.enum(["google", "microsoft"]),
  mailboxCount: z.coerce.number().int().min(1).max(50),
  idempotencyKey: z.uuid(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
