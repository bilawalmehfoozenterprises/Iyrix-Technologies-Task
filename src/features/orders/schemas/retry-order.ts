import { z } from "zod";

export const retryOrderSchema = z.object({ orderId: z.uuid() });
export type RetryOrderInput = z.infer<typeof retryOrderSchema>;
