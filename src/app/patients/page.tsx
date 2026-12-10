
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  full_name: string;
  date_of_birth: string;
  sex: string | null;
  patient_type: "self" | "dependent";
  relationship: string | null;
};

type AccountType = "individual" | "parent";

export default function PatientsPage() {
  const router = useRouter();

  const [accountType, setAccountType] = useState<AccountType | "">("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("");
  const [relationship, setRelationship] = useState("");

  const [formType, setFormType] = useState<"self" | "dependent">("self");

  async function loadPatients() {
    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      setError("Unable to retrieve your account information.");
      setLoading(false);
      return;
    }

    setAccountType(profile.account_type as AccountType);

    const { data, error: patientError } = await supabase
      .from("patients")
      .select(
        "id, full_name, date_of_birth, sex, patient_type, relationship"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (patientError) {
      setError(patientError.message);
    } else {
      setPatients((data ?? []) as Patient[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPatients();
  }, []);

  async function handleAddPatient(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    if (!fullName.trim()) {
      setError("Please enter the patient's full name.");
      setSaving(false);
      return;
    }

    if (!dateOfBirth) {
      setError("Please enter the patient's date of birth.");
      setSaving(false);
      return;
    }

    if (formType === "dependent" && accountType !== "parent") {
      setError(
        "Only Parent / Guardian accounts can add dependent profiles."
      );
      setSaving(false);
      return;
    }

    if (
      formType === "self" &&
      patients.some((patient) => patient.patient_type === "self")
    ) {
      setError("You already have a personal patient profile.");
      setSaving(false);
      return;
    }

    if (formType === "dependent" && !relationship) {
      setError("Please select your relationship to the dependent.");
      setSaving(false);
      return;
    }

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { error: insertError } = await supabase
        .from("patients")
        .insert({
          user_id: user.id,
          full_name: fullName.trim(),
          date_of_birth: dateOfBirth,
          sex: sex || null,
          patient_type: formType,
          relationship:
            formType === "dependent" ? relationship : null,
        });

      if (insertError) {
        throw insertError;
      }

      setMessage(
        formType === "self"
          ? "Your personal patient profile was created successfully!"
          : "Dependent profile was added successfully!"
      );

      setFullName("");
      setDateOfBirth("");
      setSex("");
      setRelationship("");
      setFormType("self");

      await loadPatients();
    } catch (err) {
      console.error("Patient creation error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to create patient profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading patient profiles...
        </p>
      </main>
    );
  }

  const hasSelfProfile = patients.some(
    (patient) => patient.patient_type === "self"
  );

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Patient Management
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Patient Profiles
          </h1>

          <p className="mt-3 text-slate-500">
            Manage your personal information and dependent profiles
            through BakuNa!
          </p>
        </header>

        {/* ACCOUNT TYPE */}
        <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50 p-5">
          <p className="font-bold text-teal-900">
            {accountType === "parent"
              ? "Parent / Guardian Account"
              : "Individual Account"}
          </p>

          <p className="mt-1 text-sm text-teal-800">
            {accountType === "parent"
              ? "Manage your own patient profile and add dependent profiles for your children."
              : "Create and manage your own personal patient profile."}
          </p>
        </div>

        {/* REGISTERED PATIENTS */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">
            Registered Patients
          </h2>

          {patients.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <div className="text-4xl">👤</div>

              <h3 className="mt-3 font-bold text-slate-800">
                No patient profiles yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Create a patient profile to get started.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {patients.map((patient) => (
                <div
                  key={patient.id}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-2xl">
                        {patient.patient_type === "self" ? "👤" : "👶"}
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          {patient.full_name}
                        </h3>

                        <p className="text-xs text-slate-500">
                          {patient.patient_type === "self"
                            ? "Personal Profile"
                            : `Dependent · ${patient.relationship || "Child"}`}
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                      Registered
                    </span>
                  </div>

                  <div className="mt-5 space-y-2 text-sm text-slate-600">
                    <p>
                      <strong>Date of Birth:</strong>{" "}
                      {patient.date_of_birth}
                    </p>

                    <p>
                      <strong>Sex:</strong>{" "}
                      {patient.sex || "Not specified"}
                    </p>
                  </div>

                  <p className="mt-5 text-xs text-slate-400">
                    Patient ID: {patient.id}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ADD PATIENT FORM */}
        <section className="mt-10 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-xl font-bold text-slate-900">
            Add Patient Profile
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Enter the patient's information below.
          </p>

          <form onSubmit={handleAddPatient} className="mt-7 space-y-5">

            {/* PROFILE TYPE */}
            {accountType === "parent" && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Profile Type
                </label>

                <select
                  value={formType}
                  onChange={(e) => {
                    setFormType(
                      e.target.value as "self" | "dependent"
                    );
                    setRelationship("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                >
                  <option value="self">My Personal Profile</option>
                  <option value="dependent">Child Dependent Profile</option>
                </select>
              </div>
            )}

            {accountType === "individual" && (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                This profile will be registered under your own account.
              </div>
            )}

            {/* FULL NAME */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Patient Full Name
              </label>

              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                type="text"
                placeholder="Enter full name"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
              />
            </div>

            {/* DATE OF BIRTH */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Date of Birth
              </label>

              <input
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                type="date"
                max={new Date().toISOString().split("T")[0]}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
              />
            </div>

            {/* SEX */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Sex
              </label>

              <select
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
              >
                <option value="">Select an option</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>
              </select>
            </div>

            {/* RELATIONSHIP */}
            {formType === "dependent" && accountType === "parent" && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Relationship to Dependent
                </label>

                <select
                  required
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                >
                  <option value="">Select relationship</option>
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Legal Guardian">Legal Guardian</option>
                </select>
              </div>
            )}

            {/* FEEDBACK */}
            {message && (
              <p
                role="status"
                className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800"
              >
                {message}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={
                saving ||
                (formType === "self" && hasSelfProfile)
              }
              className="w-full rounded-full bg-teal-700 py-4 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving Patient..."
                : hasSelfProfile && formType === "self"
                  ? "Personal Profile Already Exists"
                  : "Add Patient Profile"}
            </button>

          </form>
        </section>

        <footer className="py-10 text-center text-xs text-slate-400">
          © 2026 BakuNa! All rights reserved.
        </footer>

      </div>
    </main>
  );
}
