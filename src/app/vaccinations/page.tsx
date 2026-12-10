
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  full_name: string;
  patient_type: "self" | "dependent";
};

type VaccinationRecord = {
  id: string;
  dose_number: number;
  date_administered: string | null;
  next_due_date: string | null;
  health_center_name: string | null;
  verification_status: "pending" | "verified" | "rejected";
  vaccines: {
    vaccine_name: string;
    target_disease: string | null;
  }[] | null;
};

export default function VaccinationsPage() {
  const router = useRouter();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [records, setRecords] = useState<VaccinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPatients() {
      const supabase = createClient();

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: patientError } = await supabase
        .from("patients")
        .select("id, full_name, patient_type")
        .order("created_at", { ascending: true });

      if (patientError) {
        setError(patientError.message);
        setLoading(false);
        return;
      }

      setPatients(data ?? []);

      if (data && data.length > 0) {
        setSelectedPatient(data[0].id);
      }

      setLoading(false);
    }

    loadPatients();
  }, [router]);

  useEffect(() => {
    async function loadRecords() {
      if (!selectedPatient) {
        setRecords([]);
        return;
      }

      setRecordsLoading(true);
      setError("");

      const supabase = createClient();

      const { data, error: recordsError } = await supabase
        .from("vaccination_records")
        .select(`
          id,
          dose_number,
          date_administered,
          next_due_date,
          health_center_name,
          verification_status,
          vaccines (
            vaccine_name,
            target_disease
          )
        `)
        .eq("patient_id", selectedPatient)
        .order("date_administered", { ascending: false, nullsFirst: false });

      if (recordsError) {
        setError(recordsError.message);
        setRecords([]);
      } else {
        setRecords(data ?? []);
      }

      setRecordsLoading(false);
    }

    loadRecords();
  }, [selectedPatient]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading vaccination records...
        </p>
      </main>
    );
  }

  const verifiedCount = records.filter(
    (record) => record.verification_status === "verified"
  ).length;

  const pendingCount = records.filter(
    (record) => record.verification_status === "pending"
  ).length;

  const selectedPatientName =
    patients.find((patient) => patient.id === selectedPatient)?.full_name;

  function formatDate(date: string | null) {
    if (!date) return "Not yet recorded";

    return new Date(date + "T00:00:00").toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Digital Immunization Records
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Vaccination Records
          </h1>

          <p className="mt-3 text-slate-500">
            View your vaccination history and monitor your immunization records.
          </p>
        </header>

        {/* PATIENT SELECTOR */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <label
            htmlFor="patient"
            className="mb-3 block text-sm font-bold text-slate-700"
          >
            Select Patient
          </label>

          {patients.length > 0 ? (
            <select
              id="patient"
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600 sm:max-w-md"
            >
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.full_name} (
                  {patient.patient_type === "self" ? "Self" : "Dependent"})
                </option>
              ))}
            </select>
          ) : (
            <div className="text-sm text-slate-600">
              You don&apos;t have a patient profile yet.{" "}
              <Link
                href="/patients"
                className="font-semibold text-teal-700 hover:underline"
              >
                Create a patient profile
              </Link>
            </div>
          )}
        </section>

        {/* SUMMARY CARDS */}
        <section className="mt-6 grid gap-5 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">💉</span>
            <p className="mt-4 text-sm text-slate-500">
              Total Recorded Doses
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              {records.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">🛡️</span>
            <p className="mt-4 text-sm text-slate-500">
              Verified Records
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-teal-700">
              {verifiedCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">⏳</span>
            <p className="mt-4 text-sm text-slate-500">
              Pending Verification
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-amber-600">
              {pendingCount}
            </h2>
          </div>

        </section>

        {/* RECORD HISTORY */}
        <section className="mt-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Vaccination History
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {selectedPatientName
                ? `Vaccination records for ${selectedPatientName}.`
                : "Select a patient to view their records."}
            </p>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {recordsLoading ? (
            <div className="mt-5 rounded-2xl bg-white p-10 text-center">
              <p className="text-teal-700">Loading records...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="text-5xl">💉</div>

              <h3 className="mt-4 text-lg font-bold text-slate-800">
                No vaccination records yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your vaccination history will appear here once an
                authorized healthcare worker records and verifies
                your administered vaccines.
              </p>

              <p className="mt-4 text-xs text-slate-400">
                Vaccination records cannot be added directly by public users.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Vaccine</th>
                    <th className="px-5 py-4">Dose</th>
                    <th className="px-5 py-4">Date Administered</th>
                    <th className="px-5 py-4">Next Due Date</th>
                    <th className="px-5 py-4">Health Center</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {record.vaccines?.[0]?.vaccine_name ||
                            "Unknown vaccine"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {record.vaccines?.[0]?.target_disease ||
                            "No description"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        Dose {record.dose_number}
                      </td>

                      <td className="px-5 py-4">
                        {formatDate(record.date_administered)}
                      </td>

                      <td className="px-5 py-4">
                        {formatDate(record.next_due_date)}
                      </td>

                      <td className="px-5 py-4">
                        {record.health_center_name || "Not specified"}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            record.verification_status === "verified"
                              ? "bg-teal-50 text-teal-700"
                              : record.verification_status === "pending"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {record.verification_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="mt-16 py-8 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </footer>

      </div>
    </main>
  );
}
