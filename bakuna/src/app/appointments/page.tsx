
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  full_name: string;
  patient_id: string | null;
};

type Vaccine = {
  id: string;
  name: string;
  recommended_age: string | null;
  total_doses: number;
};

type HealthCenter = {
  id: string;
  name: string;
  address: string;
  municipality: string | null;
  province: string | null;
};

type Appointment = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  health_center_id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  notes: string | null;
};

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function AppointmentsPage() {
  const router = useRouter();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [patientId, setPatientId] = useState("");
  const [vaccineId, setVaccineId] = useState("");
  const [healthCenterId, setHealthCenterId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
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

        // 2. Get the user's own patient profiles
        const { data: patientData, error: patientError } =
          await supabase
            .from("patients")
            .select("id, full_name, patient_id")
            .eq("user_id", user.id)
            .order("full_name");

        if (patientError) throw patientError;

        // 3. Get available vaccines
        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select("id, name, recommended_age, total_doses")
            .order("name");

        if (vaccineError) throw vaccineError;

        // 4. Get health centers
        const { data: centerData, error: centerError } =
          await supabase
            .from("health_centers")
            .select("id, name, address, municipality, province")
            .order("name");

        if (centerError) throw centerError;

        // 5. Get existing appointments
        const patientIds = (patientData ?? []).map(
          (patient) => patient.id
        );

        let appointmentData: Appointment[] = [];

        if (patientIds.length > 0) {
          const { data, error: appointmentError } =
            await supabase
              .from("appointments")
              .select(`
                id,
                patient_id,
                vaccine_id,
                health_center_id,
                appointment_date,
                appointment_time,
                status,
                notes
              `)
              .in("patient_id", patientIds)
              .order("appointment_date", { ascending: true });

          if (appointmentError) throw appointmentError;

          appointmentData = data ?? [];
        }

        if (!cancelled) {
          setPatients(patientData ?? []);
          setVaccines(vaccineData ?? []);
          setCenters(centerData ?? []);
          setAppointments(appointmentData);

          if (patientData?.length === 1) {
            setPatientId(patientData[0].id);
          }
        }

      } catch (err) {
        console.error("Appointment loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load appointment information."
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

  const selectedVaccine = vaccines.find(
    (vaccine) => vaccine.id === vaccineId
  );

  const selectedCenter = centers.find(
    (center) => center.id === healthCenterId
  );

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !patientId ||
      !vaccineId ||
      !healthCenterId ||
      !appointmentDate ||
      !appointmentTime
    ) {
      setError("Please complete all required appointment fields.");
      return;
    }

    if (appointmentDate < getLocalDate()) {
      setError("Please select today or a future appointment date.");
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

      // Verify the patient belongs to this user
      const { data: patient, error: patientError } =
        await supabase
          .from("patients")
          .select("id")
          .eq("id", patientId)
          .eq("user_id", user.id)
          .single();

      if (patientError || !patient) {
        throw new Error("You are not authorized to book for this patient.");
      }

      // Verify selected vaccine exists
      const { data: vaccine, error: vaccineError } =
        await supabase
          .from("vaccines")
          .select("id")
          .eq("id", vaccineId)
          .single();

      if (vaccineError || !vaccine) {
        throw new Error("Selected vaccine is unavailable.");
      }

      // Verify selected health center exists
      const { data: center, error: centerError } =
        await supabase
          .from("health_centers")
          .select("id")
          .eq("id", healthCenterId)
          .single();

      if (centerError || !center) {
        throw new Error("Selected health center is unavailable.");
      }

      // Save appointment
      const { data: newAppointment, error: insertError } =
        await supabase
          .from("appointments")
          .insert({
            patient_id: patientId,
            vaccine_id: vaccineId,
            health_center_id: healthCenterId,
            appointment_date: appointmentDate,
            appointment_time: appointmentTime,
            status: "pending",
            notes: notes.trim() || null,
          })
          .select(`
            id,
            patient_id,
            vaccine_id,
            health_center_id,
            appointment_date,
            appointment_time,
            status,
            notes
          `)
          .single();

      if (insertError) throw insertError;

      setAppointments((previous) =>
        [...previous, newAppointment as Appointment].sort(
          (a, b) =>
            a.appointment_date.localeCompare(b.appointment_date)
        )
      );

      setSuccess(
        "Your appointment request has been submitted successfully!"
      );

      setVaccineId("");
      setHealthCenterId("");
      setAppointmentDate("");
      setAppointmentTime("");
      setNotes("");

    } catch (err) {
      console.error("Appointment booking error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your appointment."
      );
    } finally {
      setSaving(false);
    }
  }

  async function cancelAppointment(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data: updated, error: updateError } =
        await supabase
          .from("appointments")
          .update({ status: "cancelled" })
          .eq("id", id)
          .eq("status", "pending")
          .select(`
            id,
            patient_id,
            vaccine_id,
            health_center_id,
            appointment_date,
            appointment_time,
            status,
            notes
          `)
          .single();

      if (updateError) throw updateError;

      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.id === id
            ? (updated as Appointment)
            : appointment
        )
      );

      setSuccess("Your appointment has been cancelled.");

    } catch (err) {
      console.error("Appointment cancellation error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel appointment."
      );
    }
  }

  function getVaccineName(id: string) {
    return vaccines.find((v) => v.id === id)?.name ?? "Unknown vaccine";
  }

  function getPatientName(id: string) {
    return patients.find((p) => p.id === id)?.full_name ?? "Patient";
  }

  function getCenterName(id: string) {
    return centers.find((c) => c.id === id)?.name ?? "Health center";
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

  const pendingCount = appointments.filter(
    (a) => a.status.toLowerCase() === "pending"
  ).length;

  const upcomingCount = appointments.filter(
    (a) =>
      a.appointment_date >= getLocalDate() &&
      ["pending", "confirmed"].includes(a.status.toLowerCase())
  ).length;

  const completedCount = appointments.filter(
    (a) => a.status.toLowerCase() === "completed"
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading appointments...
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
            Immunization Services
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Appointment Booking
          </h1>

          <p className="mt-3 text-slate-500">
            Schedule your vaccination visit at a participating health center.
          </p>
        </section>

        {/* SUMMARY */}
        <section className="mt-8 grid gap-5 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Pending Requests</p>
            <h2 className="mt-2 text-3xl font-extrabold text-amber-600">
              {pendingCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Upcoming Visits</p>
            <h2 className="mt-2 text-3xl font-extrabold text-blue-600">
              {upcomingCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Completed Appointments</p>
            <h2 className="mt-2 text-3xl font-extrabold text-green-600">
              {completedCount}
            </h2>
          </div>

        </section>

        {/* MESSAGES */}
        {error && (
          <div role="alert" className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="mt-7 rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
            {success}
          </div>
        )}

        {/* BOOKING FORM */}
        <section className="mt-10 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm">

          <h2 className="text-xl font-extrabold">
            Book a Vaccination
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Complete the form to request an appointment.
          </p>

          {patients.length === 0 ? (
            <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
              No patient profile is linked to your account yet.
              Please contact support.
            </div>
          ) : vaccines.length === 0 || centers.length === 0 ? (
            <div className="mt-6 rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
              Vaccine or health center options are currently unavailable.
              Please try again later.
            </div>
          ) : (
            <form onSubmit={handleBooking} className="mt-7 space-y-5">

              {/* PATIENT */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Patient
                </label>

                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                >
                  <option value="">Select patient</option>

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
                  Vaccine
                </label>

                <select
                  required
                  value={vaccineId}
                  onChange={(e) => setVaccineId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                >
                  <option value="">Select vaccine</option>

                  {vaccines.map((vaccine) => (
                    <option key={vaccine.id} value={vaccine.id}>
                      {vaccine.name}
                    </option>
                  ))}
                </select>

                {selectedVaccine && (
                  <p className="mt-2 text-xs text-slate-500">
                    Recommended age: {selectedVaccine.recommended_age || "Not specified"}
                    {" | "}
                    Total doses: {selectedVaccine.total_doses}
                  </p>
                )}
              </div>

              {/* HEALTH CENTER */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Health Center
                </label>

                <select
                  required
                  value={healthCenterId}
                  onChange={(e) => setHealthCenterId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-teal-600"
                >
                  <option value="">Select health center</option>

                  {centers.map((center) => (
                    <option key={center.id} value={center.id}>
                      {center.name} – {center.municipality}, {center.province}
                    </option>
                  ))}
                </select>

                {selectedCenter && (
                  <p className="mt-2 text-xs text-slate-500">
                    Address: {selectedCenter.address}
                  </p>
                )}
              </div>

              {/* DATE AND TIME */}
              <div className="grid gap-5 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Preferred Date
                  </label>

                  <input
                    required
                    type="date"
                    min={getLocalDate()}
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Preferred Time
                  </label>

                  <input
                    required
                    type="time"
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                  />
                </div>

              </div>

              {/* NOTES */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Additional Notes (Optional)
                </label>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional information for the health center..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              <p className="text-xs leading-5 text-slate-500">
                Submitting a request does not guarantee an appointment.
                Your selected health center must confirm your booking.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-teal-700 py-4 font-bold text-white shadow-lg transition hover:bg-teal-800 disabled:opacity-50"
              >
                {saving ? "Submitting Request..." : "Request Appointment"}
              </button>

            </form>
          )}

        </section>

        {/* APPOINTMENT HISTORY */}
        <section className="mt-12">

          <h2 className="text-2xl font-extrabold">
            My Appointments
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Review your appointment requests and their status.
          </p>

          <div className="mt-6 space-y-4">

            {appointments.map((appointment) => (
              <div
                key={appointment.id}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >

                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div>
                    <h3 className="text-lg font-bold">
                      {getVaccineName(appointment.vaccine_id)}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Patient: {getPatientName(appointment.patient_id)}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      {getCenterName(appointment.health_center_id)}
                    </p>
                  </div>

                  <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    appointment.status.toLowerCase() === "confirmed"
                      ? "bg-green-50 text-green-700"
                      : appointment.status.toLowerCase() === "completed"
                      ? "bg-blue-50 text-blue-700"
                      : appointment.status.toLowerCase() === "cancelled"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-700"
                  }`}>
                    {appointment.status}
                  </span>

                </div>

                <div className="mt-5 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p>Date: {formatDate(appointment.appointment_date)}</p>
                  <p>Time: {appointment.appointment_time}</p>
                </div>

                {appointment.notes && (
                  <p className="mt-3 text-sm text-slate-500">
                    Notes: {appointment.notes}
                  </p>
                )}

                {appointment.status.toLowerCase() === "pending" && (
                  <button
                    type="button"
                    onClick={() => cancelAppointment(appointment.id)}
                    className="mt-5 text-sm font-semibold text-red-600 hover:underline"
                  >
                    Cancel Appointment
                  </button>
                )}

              </div>
            ))}

            {appointments.length === 0 && (
              <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-slate-500">
                You haven't booked any appointments yet.
              </div>
            )}

          </div>
        </section>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! All rights reserved.
        </footer>

      </div>
    </main>
  );
}
