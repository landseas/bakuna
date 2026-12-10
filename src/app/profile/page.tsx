
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        const metadata = user.user_metadata;
        const metadataFullName =
          typeof metadata.full_name === "string" ? metadata.full_name : "";
        const metadataDateOfBirth =
          typeof metadata.date_of_birth === "string"
            ? metadata.date_of_birth
            : "";
        const metadataSex =
          typeof metadata.sex === "string" ? metadata.sex : "";
        const metadataContactNumber =
          typeof metadata.contact_number === "string"
            ? metadata.contact_number
            : "";
        const metadataAddress =
          typeof metadata.address === "string" ? metadata.address : "";

        setEmail(user.email ?? "");
        setFullName(metadataFullName);
        setDateOfBirth(metadataDateOfBirth);
        setSex(metadataSex);
        setContactNumber(metadataContactNumber);
        setAddress(metadataAddress);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile. Please try again."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your profile...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">

      <div className="mx-auto max-w-3xl">

        <Link href="/dashboard" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Back to Dashboard
        </Link>

        <div className="mt-6 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-10">

          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Account Settings
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
              My Personal Profile
            </h1>

            <p className="mt-3 text-slate-500">
              Your personal and contact information from account creation.
            </p>
          </div>

          <div className="mt-8 flex items-center gap-4 rounded-2xl bg-teal-50 p-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-2xl font-bold text-white">
              {fullName.charAt(0).toUpperCase() || "U"}
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                {fullName || "Your Name"}
              </h2>
              <p className="text-sm text-slate-600">
                {email}
              </p>
            </div>
          </div>

          <section className="mt-8">
            <h3 className="mb-5 text-lg font-bold text-slate-900">
              Personal Information
            </h3>

            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Full Name</dt>
                <dd className="mt-1 font-semibold text-slate-800">
                  {fullName || "Not provided"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Email Address</dt>
                <dd className="mt-1 break-all font-semibold text-slate-800">
                  {email || "Not provided"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Date of Birth</dt>
                <dd className="mt-1 font-semibold text-slate-800">
                  {dateOfBirth || "Not provided"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Sex</dt>
                <dd className="mt-1 font-semibold text-slate-800">
                  {sex || "Not provided"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Contact Number</dt>
                <dd className="mt-1 font-semibold text-slate-800">
                  {contactNumber || "Not provided"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm text-slate-500">Residential Address</dt>
                <dd className="mt-1 break-words whitespace-pre-wrap font-semibold text-slate-800">
                  {address || "Not provided"}
                </dd>
              </div>
            </dl>
          </section>

          {error && (
            <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </p>

      </div>
    </main>
  );
}
