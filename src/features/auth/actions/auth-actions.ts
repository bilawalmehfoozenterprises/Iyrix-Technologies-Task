"use server";

import { redirect } from "next/navigation";

import { findUserCredentialByEmail } from "@/dal/auth";
import { orderListPath, revokeCurrentSession, startSession } from "@/server/auth/session";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { z } from "zod";

const DUMMY_PASSWORD_HASH = hashPassword("no-account-uses-this-password");
const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(1).max(128),
});

export async function signIn(formData: FormData): Promise<void> {
  const parsedCredentials = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsedCredentials.success) redirect("/sign-in?error=invalid");
  const credentials = parsedCredentials.data;

  const user = await findUserCredentialByEmail(credentials.email);
  const passwordMatches = verifyPassword(
    credentials.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !passwordMatches) {
    redirect("/sign-in?error=credentials");
  }

  await startSession(user.id);
  redirect(`${orderListPath(user.role)}?signedIn=1`);
}

export async function signOut(): Promise<void> {
  await revokeCurrentSession();
  redirect("/sign-in");
}
