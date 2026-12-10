
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [accountType, setAccountType] = useState("individual");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            account_type: accountType,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) throw error;

      if (data.session) {
        setMessage("Account created successfully! You can now log in.");
      } else {
        setMessage(
          "Registration submitted! Please check your email for the verification link."
        );
      }

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-white px-5 py-12">
      <div className="w-full max-w-xl rounded-3xl border border-slate-100 bg-white p-8 shadow-xl sm:p-10">

        <Link href="/" className="text-3xl font-extrabold text-teal-700">
          BakuNa<span className="text-amber-500">!</span>
        </Link>

        <div className="mt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            Create an account
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Join BakuNa!
          </h1>
          <p className="mt-3 text-slate-500">
            Create your account to manage vaccination records and access
            immunization services.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">

          <div>
            <label className="mb-3 block font-semibold text-slate-700">
              Choose your account type
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType("individual")}
                className={`rounded-2xl border p-5 text-left ${
                  accountType === "individual"
                    ? "border-teal-600 bg-teal-50 ring-2 ring-teal-600"
                    : "border-slate-200"
                }`}
              >
                <span className="text-3xl">👤</span>
                <p className="mt-3 font-bold text-slate-800">Individual</p>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your own records.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccountType("parent")}
                className={`rounded-2xl border p-5 text-left ${
                  accountType === "parent"
                    ? "border-teal-600 bg-teal-50 ring-2 ring-teal-600"
                    : "border-slate-200"
                }`}
              >
                <span className="text-3xl">👨‍👩‍👧</span>
                <p className="mt-3 font-bold text-slate-800">
                  Parent / Guardian
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your own and your children's records.
                </p>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Full Name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              type="text"
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Email Address
            </label>
            <input
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="example@email.com"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <input
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              minLength={8}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Confirm Password
            </label>
            <input
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              type="password"
              minLength={8}
              placeholder="Confirm your password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
            />
          </div>

          {message && (
            <p role="status" className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-teal-700 py-4 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-teal-700 hover:underline">
            Log In
          </Link>
        </p>

      </div>
    </main>
  );
}
