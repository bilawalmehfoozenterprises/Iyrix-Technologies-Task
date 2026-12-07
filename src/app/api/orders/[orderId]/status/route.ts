import { randomUUID } from "node:crypto";
import { z } from "zod";

import { getOrderProgressForCaller } from "@/features/orders/queries/get-order-progress";

const orderIdSchema = z.uuid();
const noStoreHeaders = { "Cache-Control": "no-store" };

/** Returns fresh, caller-scoped progress so the browser never polls a cached status. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> },
): Promise<Response> {
  const { orderId } = await context.params;
  if (!orderIdSchema.safeParse(orderId).success) {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid order ID." } },
      { status: 400, headers: noStoreHeaders },
    );
  }

  try {
    const result = await getOrderProgressForCaller(orderId);
    if (result.kind === "unauthenticated") {
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "Sign in to view order progress." } },
        { status: 401, headers: noStoreHeaders },
      );
    }
    if (result.kind === "not-found") {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Order not found." } },
        { status: 404, headers: noStoreHeaders },
      );
    }
    return Response.json({ data: result.progress }, { headers: noStoreHeaders });
  } catch (error) {
    const requestId = randomUUID();
    console.error("Order progress request failed", {
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "We could not load order progress." } },
      { status: 500, headers: noStoreHeaders },
    );
  }
}
