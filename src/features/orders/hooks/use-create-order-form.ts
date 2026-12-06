"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";
import { createOrderAction, type CreateOrderActionResult } from "@/features/orders/actions/create-order";

type OrderFormValues = {
  domain: string;
  provider: "" | "google" | "microsoft";
  mailboxCount: string;
};

type FieldErrors = Partial<Record<keyof OrderFormValues, string>>;

type PendingSubmission = {
  key: string;
  fingerprint: string;
};

const INITIAL_VALUES: OrderFormValues = {
  domain: "",
  provider: "",
  mailboxCount: "1",
};

const SAFE_RETRY_MESSAGE = "We could not confirm whether your order was saved. Retry to check safely.";

function requestFingerprint(values: OrderFormValues): string {
  return JSON.stringify([
    values.domain.trim().toLowerCase(),
    values.provider,
    Number(values.mailboxCount),
  ]);
}

function getActionMessage(result: Exclude<CreateOrderActionResult, { ok: true }>): string {
  return "message" in result ? result.message : "Review the highlighted fields and try again.";
}

/**
 * Keeps form values and server feedback on the sheet after a failed submission.
 * A retry with unchanged values reuses its key if the result was uncertain; a
 * changed request gets a fresh key so it can create a separate order safely.
 */
export function useCreateOrderForm() {
  const router = useRouter();
  const [values, setValues] = useState<OrderFormValues>(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const pendingSubmission = useRef<PendingSubmission | null>(null);

  function updateValue<Field extends keyof OrderFormValues>(field: Field, value: OrderFormValues[Field]) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormMessage(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fingerprint = requestFingerprint(values);
    const key = pendingSubmission.current?.fingerprint === fingerprint
      ? pendingSubmission.current.key
      : crypto.randomUUID();
    pendingSubmission.current = { key, fingerprint };
    setFieldErrors({});
    setFormMessage(null);

    startTransition(async () => {
      try {
        const result = await createOrderAction({
          ...values,
          mailboxCount: values.mailboxCount,
          idempotencyKey: key,
        });

        if (result.ok) {
          pendingSubmission.current = null;
          toast.add({
            id: crypto.randomUUID(),
            title: "Order created",
            description: `${result.order.reference} is now being prepared.`,
            type: "success",
          });
          router.push(`/orders/${encodeURIComponent(result.order.id)}`);
          return;
        }

        if (result.code !== "INTERNAL_ERROR") {
          pendingSubmission.current = null;
        }

        setFieldErrors(result.code === "VALIDATION_ERROR" ? result.fieldErrors : {});
        setFormMessage(getActionMessage(result));
      } catch {
        setFormMessage(SAFE_RETRY_MESSAGE);
      }
    });
  }

  return {
    values,
    fieldErrors,
    formMessage,
    isPending,
    updateValue,
    handleSubmit,
  };
}
