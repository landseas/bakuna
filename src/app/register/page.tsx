"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

const field =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600";
const labelStyle = "mb-2 block text-sm font-semibold text-slate-700";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (
      dateOfBirth.length !== 10 ||
      dateOfBirth < "1900-01-01" ||
      dateOfBirth > today
    ) {
      setMessage("Please enter a valid date of birth.");
      return;
    }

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
      const normalizedEmail = email.trim().toLowerCase();

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            date_of_birth: dateOfBirth,
            sex,
            contact_number: contactNumber.trim(),
            address: address.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace("/dashboard");
        return;
      }

      if (!data.user) {
        throw new Error("Unable to create your account. Please try again.");
      }

      // Store the email for the OTP verification page
      sessionStorage.setItem("bakuna_verification_email", normalizedEmail);
      router.push("/verify-email");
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
          <BrandName />
        </Link>

        <div className="mt-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            Create an account
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Join <BrandName />
          </h1>
          <p className="mt-3 text-slate-500">
            Create your account to manage your vaccination records and access
            immunization services.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="fullName" className={labelStyle}>Full Name</label>
            <input
              id="fullName"
              required
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="dob" className={labelStyle}>Date of Birth</label>
            <div className="relative">
              <input
                id="dob"
                required
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                min="1900-01-01"
                max={today}
                className={`peer h-12 w-full appearance-none rounded-xl border border-slate-300 bg-white px-4 outline-none focus:border-teal-600 focus:text-slate-800 ${
                  dateOfBirth ? "text-slate-800" : "text-transparent"
                }`}
              />
              {!dateOfBirth && (
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 peer-focus:hidden">
                  mm/dd/yyyy
                </span>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="sex" className={labelStyle}>Sex</label>
            <select
              id="sex"
              required
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className={`w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600 ${
                sex ? "text-slate-800" : "text-slate-400"
              }`}
            >
              <option value="" disabled>Select your sex</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label htmlFor="contactNumber" className={labelStyle}>
              Contact Number
            </label>
            <input
              id="contactNumber"
              required
              type="tel"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="e.g. 09XXXXXXXXX"
              autoComplete="tel"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="address" className={labelStyle}>
              Residential Address
            </label>
            <textarea
              id="address"
              required
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter your complete address"
              autoComplete="street-address"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="email" className={labelStyle}>Email Address</label>
            <input
              id="email"
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              autoComplete="email"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="password" className={labelStyle}>Password</label>
            <input
              id="password"
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={field}
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className={labelStyle}>
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              required
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              autoComplete="new-password"
              className={field}
            />
          </div>

          {message && (
            <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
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