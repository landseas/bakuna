
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

export default function VerifyEmailPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const storedEmail = sessionStorage.getItem(
      "bakuna_verification_email"
    );

    if (!storedEmail) {
      router.replace("/register");
      return;
    }

    setEmail(storedEmail);
  }, [router]);

  async function handleVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!/^\d{8}$/.test(otp)) {
      setError("Please enter a valid 8-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "signup",
      });

      if (verifyError) throw verifyError;

      sessionStorage.removeItem("bakuna_verification_email");

      setMessage("Email verified successfully! Redirecting...");

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid or expired verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setMessage("");
    setError("");
    setResending(true);

    try {
      const supabase = createClient();

      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
      });

      if (resendError) throw resendError;

      setOtp("");
      setMessage("A new verification code has been sent to your email.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend the verification code. Please try again."
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-white px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-xl sm:p-10">

        <Link href="/" className="text-3xl font-extrabold text-teal-700">
          <BrandName />
        </Link>

        <div className="mt-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-3xl">
            ✉️
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-teal-700">
            Email Verification
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Verify Your Email
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            We've sent an 8-digit verification code to:
          </p>

          <p className="mt-2 break-all font-semibold text-teal-700">
            {email}
          </p>

          <p className="mt-4 text-sm text-slate-500">
            Enter the code below to verify your <BrandName /> account.
          </p>
        </div>

        <form onSubmit={handleVerify} className="mt-8 space-y-5">
          <div>
            <label className="mb-3 block text-left text-sm font-semibold text-slate-700">
              Verification Code
            </label>

            <input
              required
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={otp}
              onChange={(e) => {
                const value = e.target.value
                  .replace(/\D/g, "")
                  .slice(0, 8);

                setOtp(value);
                setError("");
              }}
              placeholder="00000000"
              className="w-full rounded-xl border border-slate-300 px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="rounded-xl bg-teal-50 p-3 text-sm text-teal-800"
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || otp.length !== 8 || !email}
            className="w-full rounded-full bg-teal-700 py-4 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>
        </form>

        <div className="mt-7">
          <p className="text-sm text-slate-500">
            Didn't receive the code?
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending || !email}
            className="mt-2 font-bold text-teal-700 hover:underline disabled:opacity-50"
          >
            {resending ? "Sending..." : "Resend Verification Code"}
          </button>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <Link
            href="/register"
            className="text-sm font-semibold text-slate-500 hover:text-teal-700"
          >
            Back to Registration
          </Link>
        </div>

      </div>
    </main>
  );
}
