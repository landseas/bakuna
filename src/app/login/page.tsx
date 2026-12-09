
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      // Authenticate user
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError) {
        throw loginError;
      }

      // Retrieve the user's account type
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("account_type, full_name")
        .eq("id", data.user.id)
        .single();

      if (profileError) {
        throw new Error(
          "Your account was authenticated, but your profile could not be loaded."
        );
      }

      setMessage(
        `Welcome back, ${profile.full_name}! You are logged in as ${
          profile.account_type === "parent"
            ? "Parent / Guardian"
            : "Individual"
        }.`
      );

      // Save the account type for the next dashboard step
      sessionStorage.setItem(
        "bakuna_account_type",
        profile.account_type
      );

      router.replace("/dashboard");
      router.refresh()

      // Dashboard routing will be added when we build the dashboards.

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 px-5 py-12">

      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-xl sm:p-10">

        <Link href="/" className="text-3xl font-extrabold tracking-tight text-teal-700">
          BakuNa<span className="text-amber-500">!</span>
        </Link>

        <div className="mt-9">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Welcome Back
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Log in to BakuNa!
          </h1>

          <p className="mt-3 leading-6 text-slate-500">
            Access your vaccination records and stay updated
            with your immunization schedules.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="password"
                className="text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <Link
                href="/forgot-password"
                className="text-sm font-semibold text-teal-700 hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 pr-20 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-teal-700 hover:text-teal-900"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-teal-700 py-4 font-bold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Log In"}
          </button>

        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-slate-500">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="font-bold text-teal-700 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <div className="mt-9 border-t border-slate-100 pt-6 text-center">
          <Link
            href="/"
            className="text-sm font-medium text-slate-500 hover:text-teal-700"
          >
            ← Back to Home
          </Link>

          <p className="mt-5 text-xs text-slate-400">
            © 2026 BakuNa! All rights reserved.
          </p>
        </div>

      </div>
    </main>
  );
}
