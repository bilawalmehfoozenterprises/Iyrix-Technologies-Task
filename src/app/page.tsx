import { redirect } from "next/navigation";

import { getCurrentCaller, orderListPath } from "@/server/auth/session";

export default async function Home() {
  const caller = await getCurrentCaller();
  if (caller) redirect(orderListPath(caller.role));
  redirect("/sign-in");
}
