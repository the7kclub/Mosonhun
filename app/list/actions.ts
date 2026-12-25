"use server";

import { redirect } from "next/navigation";
import { enter, leave } from "@/lib/list";

export async function signIn(_: string | null, form: FormData) {
  const result = await enter(String(form.get("password") ?? "")).catch(() => "failed" as const);
  if (result === "in") redirect("/list");
  if (result === "busy") return "Too many tries. Wait an hour and try again.";
  if (result === "failed") return "The database did not answer. Try again.";
  return "That password is not right.";
}

export async function signOut() {
  await leave();
  redirect("/list");
}
