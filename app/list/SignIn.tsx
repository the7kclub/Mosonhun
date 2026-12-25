"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export default function SignIn() {
  const [error, action, busy] = useActionState(signIn, null);
  return (
    <form action={action} className="list-in">
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
      <button type="submit" disabled={busy}>
        {busy ? "Opening" : "Open the list"}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
