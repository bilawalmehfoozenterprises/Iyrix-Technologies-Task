"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";

type AuthToastProps = {
  notice: "sign-in-error" | "sign-in-success" | null;
};

/**
 * Shows one short sign-in result message after the server redirects.
 * The notice stays in the URL only until the toast appears, so a later refresh
 * does not repeat an old success or failure message.
 */
export function AuthToast({ notice }: AuthToastProps) {
  const pathname = usePathname();
  const router = useRouter();
  const announcedNotice = useRef<AuthToastProps["notice"]>(null);

  useEffect(() => {
    if (!notice || announcedNotice.current === notice) return;
    announcedNotice.current = notice;

    if (notice === "sign-in-error") {
      toast.add({
        id: "sign-in-error",
        title: "Sign-in failed",
        description: "Check your email and password and try again.",
        type: "error",
      });
    } else {
      toast.add({
        id: "sign-in-success",
        title: "Signed in",
        description: "You are now signed in.",
        type: "success",
      });
    }

    router.replace(pathname, { scroll: false });
  }, [notice, pathname, router]);

  return null;
}
