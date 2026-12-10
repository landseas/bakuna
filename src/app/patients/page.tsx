
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  patient_id: string | null;
  full_name: string;
  date_of_birth: string;
  sex: string | null;
};

export default function PatientsPage() {
  const router = useRouter();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedPatientId, setCopiedPatientId] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPatient() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        // Retrieve the user's personal patient record
        const { data, error: patientError } = await supabase
          .from("patients")
          .select("id, patient_id, full_name, date_of_birth, sex")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (patientError) {
          throw new Error(
            `Unable to load your patient information: ${patientError.message}`
          );
        }

        if (!data) {
          throw new Error(
            "Your patient record could not be found. Please contact the administrator."
          );
        }

        if (!active) return;

        setPatient(data as Patient);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your patient information."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPatient();

    return () => {
      active = false;
    };
  }, [router]);

  // Copy Patient ID
  async function handleCopyPatientId() {
    if (!patient?.patient_id) return;

    try {
      await navigator.clipboard.writeText(patient.patient_id);
      setCopiedPatientId(true);

      setTimeout(() => {
        setCopiedPatientId(false);
      }, 2000);
    } catch {
      setError("Unable to copy Patient ID. Please try again.");
    }
  }

  function formatDate(date: string) {
    if (!date) return "Not provided";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your patient information...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-5xl">

        {/* BACK TO DASHBOARD */}
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        {/* PAGE HEADER */}
        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Patient Management
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Patient Information
          </h1>

          <p className="mt-3 text-slate-500">
            View your personal information and unique <BrandName /> Patient ID.
          </p>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* PERSONAL PATIENT INFORMATION */}
        {patient && (
          <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-3xl">
                  👤
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {patient.full_name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Individual Patient Account
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-700">
                Registered
              </span>
            </div>

            {/* PATIENT ID */}
            <div className="mt-7 rounded-2xl bg-teal-50 p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Your <BrandName /> Patient ID
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="break-all text-2xl font-extrabold tracking-wide text-teal-900">
                  {patient.patient_id || "Not assigned"}
                </p>

                {patient.patient_id && (
                  <button
                    onClick={handleCopyPatientId}
                    className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow-sm transition hover:bg-teal-100"
                    title="Copy Patient ID"
                    aria-label="Copy Patient ID"
                  >
                    {copiedPatientId ? "✓ Copied!" : "Copy ID"}
                  </button>
                )}
              </div>

              <p className="mt-2 text-sm text-teal-700">
                Keep your Patient ID available when requesting family access
                or receiving assistance from a participating health center.
              </p>
            </div>

            {/* PERSONAL DETAILS */}
            <div className="mt-8">
              <h3 className="text-lg font-bold text-slate-900">
                Personal Details
              </h3>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">

                <div>
                  <p className="text-sm text-slate-500">
                    Full Name
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {patient.full_name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Date of Birth
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(patient.date_of_birth)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Sex
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    {patient.sex || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Account Type
                  </p>

                  <p className="mt-1 font-semibold text-slate-800">
                    Individual
                  </p>
                </div>

              </div>
            </div>
          </section>
        )}

        {/* FAMILY ACCESS */}
        <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">

          <div className="flex items-center gap-3">
            <div className="text-3xl">👨‍👩‍👧</div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Family Access
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Connect your account with a family member.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-slate-50 p-6">
            <h3 className="font-bold text-slate-800">
              Manage Family Access
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              Parents and guardians will be able to request access to a
              family member's vaccination records using their Patient ID.
              The patient must approve the request before access is granted.
            </p>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <span className="text-lg">ℹ️</span>

              <p className="text-sm leading-6 text-amber-800">
                Family linking is not available yet. This feature will be
                enabled once the family access system is set up.
              </p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="py-10 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </footer>

      </div>
    </main>
  );
}
