"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

function LoginPage() {
  const searchParams = useSearchParams();
  const next =
    searchParams.get("redirect") ||
    searchParams.get("next") ||
    "/";
  const authError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(
    authError === "authentication_failed"
      ? "Authentication could not be completed. Please try again."
      : "",
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) window.location.assign(next);
    });
  }, [next]);

  async function handleGoogleSignIn() {
    setLoading(true);
    setMessage("");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!supabaseUrl) {
      setLoading(false);
      setMessage("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }

    try {
      const healthCheck = await fetch(`${supabaseUrl}/auth/v1/settings`, {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
        },
        cache: "no-store",
      });

      if (!healthCheck.ok) {
        throw new Error("unavailable");
      }
    } catch {
      setLoading(false);
      setMessage(
        "Google sign-in is unavailable because your Supabase project cannot be reached. The project may be paused or deleted; verify the NEXT_PUBLIC_SUPABASE_URL in .env.local.",
      );
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      setLoading(false);
      setMessage(
        error.message.toLowerCase().includes("unsupported provider")
          ? "Google sign-in is not enabled in this Supabase project. Open Authentication → Providers → Google, enable it, and add the Google OAuth Client ID and secret."
          : error.message,
      );
    }
  }

  async function handleEmailAuth(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    if (mode === "signup") {
      if (!username.trim() || !firstName.trim()) {
        setLoading(false);
        setMessage("Username and first name are required.");
        return;
      }

      if (password !== confirmPassword) {
        setLoading(false);
        setMessage("Passwords do not match.");
        return;
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          data: {
            username: username.trim(),
            first_name: firstName.trim(),
            last_name: lastName.trim() || null,
          },
        },
      });

      if (error) {
        setMessage(error.message);
      } else {
        setMessage("Check your email to confirm your account, then sign in.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setMessage(error.message);
      } else {
        window.location.assign(next);
      }
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-6 py-12 text-[#292929]">
      <div className="mx-auto max-w-md">
        <header className="mb-10 text-center">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.28em] text-[#663540]">
            My Closet
          </p>
          <h1 className="font-serif text-4xl leading-tight">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
        </header>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="flex w-full items-center justify-center rounded border border-[#DEDCD5] bg-white px-4 py-3 text-sm font-medium transition hover:border-[#A5A9B0] disabled:cursor-wait disabled:opacity-60"
        >
          Continue with Google
        </button>

        <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-widest text-[#A5A9B0]">
          <div className="h-px flex-1 bg-[#DEDCD5]" />
          or
          <div className="h-px flex-1 bg-[#DEDCD5]" />
        </div>

        <form onSubmit={handleEmailAuth} className="flex flex-col gap-4">
          {mode === "signup" && (
            <>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Username
                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  autoComplete="username"
                  className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm font-medium">
                  First name
                  <input
                    type="text"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    required
                    autoComplete="given-name"
                    className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium">
                  <span>
                    Last name{" "}
                    <span className="font-normal text-[#A5A9B0]">(optional)</span>
                  </span>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    autoComplete="family-name"
                    className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
                  />
                </label>
              </div>
            </>
          )}

          <label className="flex flex-col gap-2 text-sm font-medium">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
            />
          </label>

          {mode === "signup" && (
            <>
              <label className="flex flex-col gap-2 text-sm font-medium">
                Confirm Password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="rounded border border-[#DEDCD5] bg-white px-3 py-3 outline-none transition focus:border-[#273044]"
                />
              </label>
            </>
          )}

          {message && (
            <p
              role="status"
              className="border-l-2 border-[#663540] py-1 pl-3 text-sm text-[#663540]"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded bg-[#273044] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#292929] disabled:cursor-wait disabled:opacity-60"
          >
            {loading
              ? "Please wait…"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A5A9B0]">
          {mode === "signin" ? "New to My Closet?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setMessage("");
            }}
            className="font-medium text-[#273044] underline underline-offset-4"
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </main>
  );
}

export default function LoginPageWrapper() {
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}
