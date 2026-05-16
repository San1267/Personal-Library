"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function SigninForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({
    username: "",
    password: "",
  });
  const [message, setMessage] = useState(
    searchParams.get("error") ? "Invalid login. Please try again." : "",
  );
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleCredentialsLogin(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const result = await signIn("credentials", {
      username: form.username,
      password: form.password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setMessage("Invalid username, email, or password.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <h1 className="auth-title">Sign In</h1>
        <form className="space-y-4" onSubmit={handleCredentialsLogin}>
          <label className="field-label" htmlFor="username">
            Username or email
            <input
              id="username"
              name="username"
              value={form.username}
              onChange={updateField}
              className="input"
              autoComplete="username email"
              required
            />
          </label>
          <label className="field-label" htmlFor="password">
            Password
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={updateField}
              className="input"
              autoComplete="current-password"
              required
            />
          </label>
          {message ? <p className="form-error">{message}</p> : null}
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in with password"}
          </button>
        </form>
        <button
          className="btn-secondary mt-3 w-full"
          type="button"
          onClick={() => signIn("google", { callbackUrl: "/" })}
        >
          Sign in with Google
        </button>
        <p className="mt-5 text-sm text-zinc-600">
          Need an account?{" "}
          <Link className="text-teal-700 underline" href="/signup">
            Sign up
          </Link>
        </p>
      </section>
    </main>
  );
}
