"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.error || "Could not create your account.");
      setLoading(false);
      return;
    }

    const signInResult = await signIn("credentials", {
      username: form.username,
      password: form.password,
      redirect: false,
    });

    setLoading(false);

    if (signInResult?.error) {
      router.push("/signin");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <h1 className="auth-title">Create Account</h1>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="username">
            Username
            <input
              id="username"
              name="username"
              value={form.username}
              onChange={updateField}
              className="input"
              autoComplete="username"
              required
            />
          </label>
          <label className="field-label" htmlFor="email">
            Email
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={updateField}
              className="input"
              autoComplete="email"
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
              autoComplete="new-password"
              required
            />
          </label>
          {message ? <p className="form-error">{message}</p> : null}
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Sign up"}
          </button>
        </form>
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-200" />
          <span className="text-xs font-semibold uppercase text-zinc-500">
            or
          </span>
          <div className="h-px flex-1 bg-zinc-200" />
        </div>
        <button
          className="btn-secondary w-full"
          type="button"
          onClick={() => signIn("google", { callbackUrl: "/" })}
        >
          Sign up with Google
        </button>
        <p className="mt-5 text-sm text-zinc-600">
          Already have an account?{" "}
          <Link className="text-teal-700 underline" href="/signin">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
