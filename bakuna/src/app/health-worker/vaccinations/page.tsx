
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  patient_id: string | null;
  full_name: string;
};

type Vaccine = {
  id: string;
  name: string;
  description: string | null;
  recommended_age: string | null;
  total_doses: number;
};

type VaccinationRecord = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  health_center_id: string;
  administered_by: string | null;
  dose_number: number;
  date_administered: string;
  batch_number: string | null;
  notes: string | null;
  created_at: string | null;
};

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function HealthcareWorkerVaccinationsPage() {
  const router = useRouter();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [records, setRecords] = useState<VaccinationRecord[]>([]);

  const [workerName, setWorkerName] = useState("");
  const [healthCenterName, setHealthCenterName] = useState("");
  const [healthCenterId, setHealthCenterId] = useState("");

  const [patientId, setPatientId] = useState("");
  const [vaccineId, setVaccineId] = useState("");
  const [doseNumber, setDoseNumber] = useState("1");
  const [dateAdministered, setDateAdministered] =
    useState(getLocalDate());
  const [batchNumber, setBatchNumber] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD DASHBOARD DATA
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      const supabase = createClient();

      try {
        // 1. Verify authenticated user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        // 2. Retrieve staff profile
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", user.id)
            .single();

        if (profileError) throw profileError;

        if (
          !profile ||
          (profile.role !== "health_worker" &&
            profile.role !== "admin")
        ) {
          router.replace("/dashboard");
          return;
        }

        if (!profile.health_center_id) {
          throw new Error(
            "Your account has no assigned health center."
          );
        }

        if (cancelled) return;

        setWorkerName(profile.full_name);
        setHealthCenterId(profile.health_center_id);

        // 3. Retrieve assigned health center
        const { data: center, error: centerError } =
          await supabase
            .from("health_centers")
            .select("name")
            .eq("id", profile.health_center_id)
            .single();

        if (centerError) throw centerError;

        if (!cancelled) {
          setHealthCenterName(center.name);
        }

        // 4. Retrieve patients assigned to this center
        const { data: patientData, error: patientError } =
          await supabase
            .from("patients")
            .select("id, patient_id, full_name")
            .eq("health_center_id", profile.health_center_id)
            .order("full_name");

        if (patientError) throw patientError;

        // 5. Retrieve vaccine catalog
        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select(
              "id, name, description, recommended_age, total_doses"
            )
            .order("name");

        if (vaccineError) throw vaccineError;

        // 6. Retrieve existing vaccination records
        const { data: recordData, error: recordError } =
          await supabase
            .from("vaccination_records")
            .select(`
              id,
              patient_id,
              vaccine_id,
              health_center_id,
              administered_by,
              dose_number,
              date_administered,
              batch_number,
              notes,
              created_at
            `)
            .eq("health_center_id", profile.health_center_id)
            .order("date_administered", { ascending: false });

        if (recordError) throw recordError;

        if (!cancelled) {
          setPatients(patientData ?? []);
          setVaccines(vaccineData ?? []);
          setRecords(recordData ?? []);
        }

      } catch (err) {
        console.error("Vaccination loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load vaccination information."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // SELECTED ITEMS
  const selectedPatient = patients.find(
    (patient) => patient.id === patientId
  );

  const selectedVaccine = vaccines.find(
    (vaccine) => vaccine.id === vaccineId
  );

  // RECORD VACCINATION
  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!patientId || !vaccineId || !healthCenterId) {
      setError("Please select a patient and vaccine.");
      return;
    }

    if (!selectedPatient || !selectedVaccine) {
      setError("Invalid patient or vaccine selection.");
      return;
    }

    const dose = Number(doseNumber);

    if (
      !Number.isInteger(dose) ||
      dose < 1 ||
      dose > selectedVaccine.total_doses
    ) {
      setError("Please select a valid dose number.");
      return;
    }

    if (!dateAdministered) {
      setError("Please select the administration date.");
      return;
    }

    if (dateAdministered > getLocalDate()) {
      setError("Administration date cannot be in the future.");
      return;
    }

    // Check for an existing dose entry
    const duplicate = records.some(
      (record) =>
        record.patient_id === patientId &&
        record.vaccine_id === vaccineId &&
        record.dose_number === dose
    );

    if (duplicate) {
      setError(
        `Dose ${dose} of ${selectedVaccine.name} is already recorded for this patient.`
      );
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      // Verify current session
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      // Verify staff role and assigned center again
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, health_center_id")
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        throw new Error("Unable to verify staff permissions.");
      }

      if (
        profile.role !== "health_worker" &&
        profile.role !== "admin"
      ) {
        throw new Error("You are not authorized to record vaccinations.");
      }

      if (
        !profile.health_center_id ||
        profile.health_center_id !== healthCenterId
      ) {
        throw new Error("Your health center assignment has changed.");
      }

      // Verify that the patient belongs to this center
      const { data: verifiedPatient, error: verifyError } =
        await supabase
          .from("patients")
          .select("id")
          .eq("id", patientId)
          .eq("health_center_id", healthCenterId)
          .single();

      if (verifyError || !verifiedPatient) {
        throw new Error(
          "This patient is not assigned to your health center."
        );
      }

      // Insert official vaccination record
      const { data: newRecord, error: insertError } =
        await supabase
          .from("vaccination_records")
          .insert({
            patient_id: patientId,
            vaccine_id: vaccineId,
            health_center_id: healthCenterId,
            administered_by: user.id,
            dose_number: dose,
            date_administered: dateAdministered,
            batch_number: batchNumber.trim() || null,
            notes: notes.trim() || null,
          })
          .select(`
            id,
            patient_id,
            vaccine_id,
            health_center_id,
            administered_by,
            dose_number,
            date_administered,
            batch_number,
            notes,
            created_at
          `)
          .single();

      if (insertError) throw insertError;

      // Update displayed records
      setRecords((previous) => [
        newRecord as VaccinationRecord,
        ...previous,
      ]);

      setSuccess(
        `Vaccination successfully recorded for ${selectedPatient.full_name}.`
      );

      // Reset form
      setPatientId("");
      setVaccineId("");
      setDoseNumber("1");
      setDateAdministered(getLocalDate());
      setBatchNumber("");
      setNotes("");

    } catch (err) {
      console.error("Vaccination recording error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save vaccination record."
      );
    } finally {
      setSaving(false);
    }
  }

  // HELPER FUNCTIONS
  function getPatientName(id: string) {
    return patients.find((patient) => patient.id === id)?.full_name
      ?? "Patient not available";
  }

  function getVaccineName(id: string) {
    return vaccines.find((vaccine) => vaccine.id === id)?.name
      ?? "Vaccine not available";
  }

  function formatDate(date: string) {
    return new Date(date + "T00:00:00").toLocaleDateString(
      "en-PH",
      {
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading vaccination records...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link
            href="/health-worker"
            className="text-2xl font-extrabold text-teal-700"
          >
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="text-right">
            <p className="text-sm font-bold">{workerName}</p>
            <p className="text-xs text-teal-700">
              Healthcare Worker
            </p>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* BACK LINK */}
        <Link
          href="/health-worker"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        {/* TITLE */}
        <section className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Healthcare Worker Portal
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Vaccination Recording
          </h1>

          <p className="mt-3 text-slate-500">
            Record vaccines administered to patients at your health center.
          </p>

          <p className="mt-3 text-sm font-semibold text-teal-700">
            Health Center: {healthCenterName}
          </p>
        </section>

        {/* SUMMARY */}
        <section className="mt-8 grid gap-5 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Accessible Patients
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-teal-700">
              {patients.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Available Vaccines
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-blue-600">
              {vaccines.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Recorded Vaccinations
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-green-600">
              {records.length}
            </h2>
          </div>

        </section>

        {/* ERROR AND SUCCESS */}
        {error && (
          <div
            role="alert"
            className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-7 rounded-xl bg-teal-50 p-4 text-sm text-teal-800"
          >
            {success}
          </div>
        )}

        {/* RECORD VACCINATION FORM */}
        <section className="mt-10 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm">

          <h2 className="text-xl font-extrabold">
            Record Administered Vaccine
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Enter the details of a vaccine that has actually been administered.
          </p>

          {patients.length === 0 ? (
            <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
              No patients are assigned to this health center.
              Please check patient assignments.
            </div>
          ) : vaccines.length === 0 ? (
            <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
              No vaccines are currently available in the vaccine catalog.
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >

              {/* PATIENT */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Select Patient
                </label>

                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                >
                  <option value="">Choose a patient</option>

                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.full_name}
                      {patient.patient_id
                        ? ` (${patient.patient_id})`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* VACCINE */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Select Vaccine
                </label>

                <select
                  required
                  value={vaccineId}
                  onChange={(e) => {
                    setVaccineId(e.target.value);
                    setDoseNumber("1");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                >
                  <option value="">Choose a vaccine</option>

                  {vaccines.map((vaccine) => (
                    <option key={vaccine.id} value={vaccine.id}>
                      {vaccine.name}
                    </option>
                  ))}
                </select>

                {selectedVaccine && (
                  <p className="mt-2 text-xs text-slate-500">
                    Recommended age:{" "}
                    {selectedVaccine.recommended_age || "Not specified"}
                    {" | "}
                    Total doses: {selectedVaccine.total_doses}
                  </p>
                )}
              </div>

              {/* DOSE AND DATE */}
              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Dose Number
                  </label>

                  <select
                    required
                    value={doseNumber}
                    onChange={(e) => setDoseNumber(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                  >
                    {Array.from(
                      {
                        length: selectedVaccine?.total_doses ?? 1,
                      },
                      (_, index) => index + 1
                    ).map((dose) => (
                      <option key={dose} value={dose}>
                        Dose {dose}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Date Administered
                  </label>

                  <input
                    required
                    type="date"
                    max={getLocalDate()}
                    value={dateAdministered}
                    onChange={(e) =>
                      setDateAdministered(e.target.value)
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                  />
                </div>

              </div>

              {/* BATCH NUMBER */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Vaccine Batch Number
                  <span className="ml-1 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="Enter vaccine batch number"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* NOTES */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Additional Notes
                  <span className="ml-1 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional vaccination information..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              <p className="text-xs leading-5 text-slate-500">
                Only record a dose after it has actually been administered.
                Saving this form creates an official vaccination record.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-teal-700 py-4 font-bold text-white shadow-lg transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving Vaccination..."
                  : "Save Vaccination Record"}
              </button>

            </form>
          )}

        </section>

        {/* RECENT VACCINATION RECORDS */}
        <section className="mt-12">

          <h2 className="text-2xl font-extrabold">
            Recent Vaccination Records
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Vaccinations recorded at your assigned health center.
          </p>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">

            <table className="w-full min-w-[750px] text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-4">Patient</th>
                  <th className="px-5 py-4">Vaccine</th>
                  <th className="px-5 py-4">Dose</th>
                  <th className="px-5 py-4">Date Administered</th>
                  <th className="px-5 py-4">Batch Number</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-teal-50/40">

                    <td className="px-5 py-4 font-semibold">
                      {patients.find(
                        (patient) => patient.id === record.patient_id
                      )?.full_name ?? "Patient not available"}
                    </td>

                    <td className="px-5 py-4">
                      {vaccines.find(
                        (vaccine) => vaccine.id === record.vaccine_id
                      )?.name ?? "Vaccine not available"}
                    </td>

                    <td className="px-5 py-4">
                      Dose {record.dose_number}
                    </td>

                    <td className="px-5 py-4">
                      {formatDate(record.date_administered)}
                    </td>

                    <td className="px-5 py-4">
                      {record.batch_number || "Not provided"}
                    </td>

                  </tr>
                ))}

                {records.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-slate-500"
                    >
                      No vaccination records found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>

          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Healthcare Worker Portal
        </footer>

      </div>
    </main>
  );
}
