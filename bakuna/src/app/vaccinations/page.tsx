
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  full_name: string;
  patient_id: string | null;
  date_of_birth: string | null;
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
};

type Appointment = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  notes: string | null;
};

type Vaccine = {
  id: string;
  name: string;
  total_doses: number;
};

type HealthCenter = {
  id: string;
  name: string;
  address: string;
};

export default function VaccinationRecordsPage() {
  const router = useRouter();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<VaccinationRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [centers, setCenters] = useState<HealthCenter[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      const supabase = createClient();

      try {
        // 1. Get authenticated user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        // 2. Get the user's own patient profile
        const { data: patientData, error: patientError } =
          await supabase
            .from("patients")
            .select("id, full_name, patient_id, date_of_birth")
            .eq("user_id", user.id)
            .maybeSingle();

        if (patientError) throw patientError;

        if (!patientData) {
          throw new Error(
            "Your patient profile could not be found. Please contact support."
          );
        }

        if (cancelled) return;

        setPatient(patientData);

        // 3. Retrieve the patient's vaccination records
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
              notes
            `)
            .eq("patient_id", patientData.id)
            .order("date_administered", { ascending: false });

        if (recordError) throw recordError;

        // 4. Retrieve the patient's appointments
        const { data: appointmentData, error: appointmentError } =
          await supabase
            .from("appointments")
            .select(`
              id,
              patient_id,
              vaccine_id,
              appointment_date,
              appointment_time,
              status,
              notes
            `)
            .eq("patient_id", patientData.id)
            .order("appointment_date", { ascending: true });

        if (appointmentError) throw appointmentError;

        // 5. Load vaccine information
        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select("id, name, total_doses")
            .order("name");

        if (vaccineError) throw vaccineError;

        // 6. Load health centers
        const { data: centerData, error: centerError } =
          await supabase
            .from("health_centers")
            .select("id, name, address");

        if (centerError) throw centerError;

        if (!cancelled) {
          setRecords(recordData ?? []);
          setAppointments(appointmentData ?? []);
          setVaccines(vaccineData ?? []);
          setCenters(centerData ?? []);
        }

      } catch (err) {
        console.error("Vaccination records error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load vaccination records."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Helper functions
  function getVaccineName(id: string) {
    return vaccines.find((v) => v.id === id)?.name ?? "Unknown vaccine";
  }

  function getVaccineTotalDoses(id: string) {
    return vaccines.find((v) => v.id === id)?.total_doses ?? 1;
  }

  function getCenterName(id: string) {
    return centers.find((c) => c.id === id)?.name ?? "Not available";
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

  const upcomingAppointments = appointments.filter(
    (appointment) =>
      appointment.appointment_date >=
        new Date().toISOString().split("T")[0] &&
      !["cancelled", "completed"].includes(
        appointment.status.toLowerCase()
      )
  );

  const completedAppointments = appointments.filter(
    (appointment) =>
      appointment.status.toLowerCase() === "completed"
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your vaccination records...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link href="/dashboard" className="text-2xl font-extrabold text-teal-700">
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <Link
            href="/dashboard"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            Back to Dashboard
          </Link>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* TITLE */}
        <section>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Personal Health Records
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Vaccination Records
          </h1>

          <p className="mt-3 text-slate-500">
            View your immunization history and upcoming vaccination appointments.
          </p>
        </section>

        {error && (
          <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {patient && (
          <>
            {/* PATIENT INFORMATION */}
            <section className="mt-8 rounded-3xl bg-gradient-to-r from-teal-800 to-teal-600 p-7 text-white shadow-lg">

              <p className="text-sm text-teal-100">
                Patient Profile
              </p>

              <h2 className="mt-2 text-2xl font-extrabold">
                {patient.full_name}
              </h2>

              <p className="mt-2 text-sm text-teal-100">
                Patient ID: {patient.patient_id || patient.id}
              </p>

              <p className="mt-1 text-sm text-teal-100">
                Date of Birth: {patient.date_of_birth
                  ? formatDate(patient.date_of_birth)
                  : "Not provided"}
              </p>

            </section>

            {/* SUMMARY */}
            <section className="mt-8 grid gap-5 sm:grid-cols-3">

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Recorded Doses
                </p>
                <h2 className="mt-2 text-3xl font-extrabold text-teal-700">
                  {records.length}
                </h2>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Upcoming Appointments
                </p>
                <h2 className="mt-2 text-3xl font-extrabold text-blue-600">
                  {upcomingAppointments.length}
                </h2>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">
                  Completed Appointments
                </p>
                <h2 className="mt-2 text-3xl font-extrabold text-green-600">
                  {completedAppointments.length}
                </h2>
              </div>

            </section>

            {/* VACCINATION HISTORY */}
            <section className="mt-12">

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold">
                    Vaccination History
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Your recorded and administered vaccine doses.
                  </p>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">

                <table className="w-full min-w-[750px] text-left text-sm">

                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-5 py-4">Vaccine</th>
                      <th className="px-5 py-4">Dose</th>
                      <th className="px-5 py-4">Date Administered</th>
                      <th className="px-5 py-4">Health Center</th>
                      <th className="px-5 py-4">Batch Number</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {records.map((record) => (
                      <tr key={record.id} className="hover:bg-teal-50/40">

                        <td className="px-5 py-4 font-semibold">
                          {getVaccineName(record.vaccine_id)}
                        </td>

                        <td className="px-5 py-4">
                          Dose {record.dose_number} of{" "}
                          {getVaccineTotalDoses(record.vaccine_id)}
                        </td>

                        <td className="px-5 py-4">
                          {formatDate(record.date_administered)}
                        </td>

                        <td className="px-5 py-4">
                          {getCenterName(record.health_center_id)}
                        </td>

                        <td className="px-5 py-4">
                          {record.batch_number || "Not provided"}
                        </td>

                      </tr>
                    ))}

                    {records.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                          No vaccination records have been recorded yet.
                        </td>
                      </tr>
                    )}

                  </tbody>
                </table>

              </div>
            </section>

            {/* UPCOMING APPOINTMENTS */}
            <section className="mt-12">

              <h2 className="text-2xl font-extrabold">
                Upcoming Appointments
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your scheduled vaccination visits.
              </p>

              <div className="mt-6 grid gap-5 md:grid-cols-2">

                {upcomingAppointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                  >

                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">
                        {getVaccineName(appointment.vaccine_id)}
                      </h3>

                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold capitalize text-amber-700">
                        {appointment.status}
                      </span>
                    </div>

                    <p className="mt-4 text-sm text-slate-600">
                      Date: {formatDate(appointment.appointment_date)}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      Time: {appointment.appointment_time}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      Appointment ID: {appointment.id}
                    </p>

                    {appointment.notes && (
                      <p className="mt-3 text-sm text-slate-500">
                        Notes: {appointment.notes}
                      </p>
                    )}

                  </div>
                ))}

                {upcomingAppointments.length === 0 && (
                  <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-500 md:col-span-2">
                    You have no upcoming appointments.
                  </div>
                )}

              </div>

              <Link
                href="/appointments"
                className="mt-6 inline-block rounded-full bg-teal-700 px-7 py-3 font-bold text-white transition hover:bg-teal-800"
              >
                Book an Appointment
              </Link>

            </section>

            {/* FOOTER */}
            <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
              © 2026 BakuNa! All rights reserved.
            </footer>

          </>
        )}

      </div>
    </main>
  );
}
