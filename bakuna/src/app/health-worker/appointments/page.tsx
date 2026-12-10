
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Appointment = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  health_center_id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  notes: string | null;
  created_at: string | null;
};

type Patient = {
  id: string;
  full_name: string;
  patient_id: string | null;
};

type Vaccine = {
  id: string;
  name: string;
};

type Filter = "all" | "pending" | "confirmed" | "completed" | "cancelled";

export default function HealthcareWorkerAppointmentsPage() {
  const router = useRouter();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);

  const [workerName, setWorkerName] = useState("");
  const [healthCenterName, setHealthCenterName] = useState("");
  const [healthCenterId, setHealthCenterId] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD APPOINTMENTS
  useEffect(() => {
    let cancelled = false;

    async function loadAppointments() {
      const supabase = createClient();

      try {
        // 1. Verify logged-in user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        // 2. Get healthcare worker profile
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", user.id)
            .single();

        if (profileError) throw profileError;

        if (!profile) {
          throw new Error("Staff profile not found.");
        }

        if (
          profile.role !== "health_worker" &&
          profile.role !== "admin"
        ) {
          router.replace("/dashboard");
          return;
        }

        if (
          profile.role === "health_worker" &&
          !profile.health_center_id
        ) {
          throw new Error(
            "No health center is assigned to your account."
          );
        }

        if (cancelled) return;

        setWorkerName(profile.full_name);

        if (profile.health_center_id) {
          setHealthCenterId(profile.health_center_id);

          // 3. Get assigned health center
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
        }

        // 4. Get appointments
        let appointmentQuery = supabase
          .from("appointments")
          .select(`
            id,
            patient_id,
            vaccine_id,
            health_center_id,
            appointment_date,
            appointment_time,
            status,
            notes,
            created_at
          `)
          .order("appointment_date", { ascending: true });

        if (profile.role === "health_worker") {
          appointmentQuery = appointmentQuery.eq(
            "health_center_id",
            profile.health_center_id
          );
        }

        const {
          data: appointmentData,
          error: appointmentError,
        } = await appointmentQuery;

        if (appointmentError) throw appointmentError;

        // 5. Get patient information
        let patientQuery = supabase
          .from("patients")
          .select("id, full_name, patient_id")
          .order("full_name");

        if (profile.role === "health_worker") {
          patientQuery = patientQuery.eq(
            "health_center_id",
            profile.health_center_id
          );
        }

        const { data: patientData, error: patientError } =
          await patientQuery;

        if (patientError) throw patientError;

        // 6. Get vaccine information
        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select("id, name")
            .order("name");

        if (vaccineError) throw vaccineError;

        if (!cancelled) {
          setAppointments(appointmentData ?? []);
          setPatients(patientData ?? []);
          setVaccines(vaccineData ?? []);
        }

      } catch (err) {
        console.error("Appointment loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load appointments."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAppointments();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // LOOKUP FUNCTIONS
  function getPatientName(id: string) {
    return patients.find((patient) => patient.id === id)?.full_name
      ?? "Patient not available";
  }

  function getPatientNumber(id: string) {
    return patients.find((patient) => patient.id === id)?.patient_id
      ?? "Not assigned";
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

  // UPDATE APPOINTMENT STATUS
  async function updateStatus(
    appointmentId: string,
    newStatus: "confirmed" | "cancelled" | "completed"
  ) {
    const actionLabels = {
      confirmed: "confirm",
      cancelled: "cancel",
      completed: "mark as completed",
    };

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabels[newStatus]} this appointment?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setUpdatingId(appointmentId);

    try {
      const supabase = createClient();

      // Verify current user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      // Verify staff role and health center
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
        throw new Error("You are not authorized to manage appointments.");
      }

      if (
        profile.role === "health_worker" &&
        profile.health_center_id !== healthCenterId
      ) {
        throw new Error("You are not assigned to this health center.");
      }

      // Check current appointment
      const current = appointments.find(
        (appointment) => appointment.id === appointmentId
      );

      if (!current) {
        throw new Error("Appointment not found.");
      }

      if (
        newStatus === "confirmed" &&
        current.status.toLowerCase() !== "pending"
      ) {
        throw new Error("Only pending appointments can be confirmed.");
      }

      if (
        newStatus === "cancelled" &&
        !["pending", "confirmed"].includes(current.status.toLowerCase())
      ) {
        throw new Error("This appointment can no longer be cancelled.");
      }

      if (
        newStatus === "completed" &&
        current.status.toLowerCase() !== "confirmed"
      ) {
        throw new Error("Only confirmed appointments can be completed.");
      }

      // Update through Supabase RLS
      let updateQuery = supabase
        .from("appointments")
        .update({ status: newStatus })
        .eq("id", appointmentId);

      if (profile.role === "health_worker") {
        updateQuery = updateQuery.eq(
          "health_center_id",
          profile.health_center_id
        );
      }

      const { data, error: updateError } = await updateQuery
        .select()
        .single();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Appointment was not updated.");
      }

      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.id === appointmentId
            ? { ...appointment, status: newStatus }
            : appointment
        )
      );

      setSuccess(
        `Appointment successfully marked as ${newStatus}.`
      );

    } catch (err) {
      console.error("Appointment update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update appointment."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // SEARCH AND FILTER
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const patientName = getPatientName(
        appointment.patient_id
      ).toLowerCase();

      const vaccineName = getVaccineName(
        appointment.vaccine_id
      ).toLowerCase();

      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        patientName.includes(term) ||
        vaccineName.includes(term) ||
        appointment.id.toLowerCase().includes(term);

      const matchesFilter =
        filter === "all" ||
        appointment.status.toLowerCase() === filter;

      return matchesSearch && matchesFilter;
    });
  }, [appointments, search, filter, patients, vaccines]);

  // SUMMARY
  const pendingCount = appointments.filter(
    (a) => a.status.toLowerCase() === "pending"
  ).length;

  const confirmedCount = appointments.filter(
    (a) => a.status.toLowerCase() === "confirmed"
  ).length;

  const completedCount = appointments.filter(
    (a) => a.status.toLowerCase() === "completed"
  ).length;

  const cancelledCount = appointments.filter(
    (a) => a.status.toLowerCase() === "cancelled"
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading appointment requests...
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
            Appointment Management
          </h1>

          <p className="mt-3 text-slate-500">
            Review and manage vaccination appointment requests.
          </p>

          {healthCenterName && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Health Center: {healthCenterName}
            </p>
          )}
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

        {/* SUMMARY CARDS */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {[
            { label: "Pending", count: pendingCount, color: "text-amber-600" },
            { label: "Confirmed", count: confirmedCount, color: "text-blue-600" },
            { label: "Completed", count: completedCount, color: "text-green-600" },
            { label: "Cancelled", count: cancelledCount, color: "text-red-600" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-slate-500">
                {item.label} Appointments
              </p>

              <h2 className={`mt-2 text-3xl font-extrabold ${item.color}`}>
                {item.count}
              </h2>
            </div>
          ))}

        </section>

        {/* SEARCH AND FILTER */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <label
            htmlFor="appointment-search"
            className="mb-3 block font-bold text-slate-700"
          >
            Search Appointments
          </label>

          <input
            id="appointment-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, vaccine, or appointment ID..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
          />

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              ["all", "pending", "confirmed", "completed", "cancelled"] as Filter[]
            ).map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                  filter === status
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-teal-50"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

        </section>

        {/* APPOINTMENT LIST */}
        <section className="mt-10">

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">
              Appointment Requests
            </h2>

            <span className="text-sm text-slate-500">
              {filteredAppointments.length} results
            </span>
          </div>

          <div className="mt-5 space-y-5">

            {filteredAppointments.map((appointment) => (
              <div
                key={appointment.id}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >

                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {getPatientName(appointment.patient_id)}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Patient ID: {getPatientNumber(appointment.patient_id)}
                    </p>

                    <p className="mt-3 font-semibold text-teal-700">
                      {getVaccineName(appointment.vaccine_id)}
                    </p>
                  </div>

                  <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    appointment.status.toLowerCase() === "confirmed"
                      ? "bg-blue-50 text-blue-700"
                      : appointment.status.toLowerCase() === "completed"
                      ? "bg-green-50 text-green-700"
                      : appointment.status.toLowerCase() === "cancelled"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-700"
                  }`}>
                    {appointment.status}
                  </span>

                </div>

                <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">

                  <div>
                    <p className="text-slate-500">Appointment Date</p>
                    <p className="mt-1 font-semibold">
                      {formatDate(appointment.appointment_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Appointment Time</p>
                    <p className="mt-1 font-semibold">
                      {appointment.appointment_time}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Appointment ID</p>
                    <p className="mt-1 break-all font-medium">
                      {appointment.id}
                    </p>
                  </div>

                  <div>
                    <p className="text-slate-500">Notes</p>
                    <p className="mt-1">
                      {appointment.notes || "No additional notes"}
                    </p>
                  </div>

                </div>

                {/* ACTION BUTTONS */}
                {appointment.status.toLowerCase() !== "completed" &&
                  appointment.status.toLowerCase() !== "cancelled" && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-5">

                    {appointment.status.toLowerCase() === "pending" && (
                      <button
                        disabled={updatingId === appointment.id}
                        onClick={() =>
                          updateStatus(appointment.id, "confirmed")
                        }
                        className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                      >
                        {updatingId === appointment.id
                          ? "Updating..."
                          : "Confirm Appointment"}
                      </button>
                    )}

                    {appointment.status.toLowerCase() === "confirmed" && (
                      <button
                        disabled={updatingId === appointment.id}
                        onClick={() =>
                          updateStatus(appointment.id, "completed")
                        }
                        className="rounded-full bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        {updatingId === appointment.id
                          ? "Updating..."
                          : "Mark as Completed"}
                      </button>
                    )}

                    <button
                      disabled={updatingId === appointment.id}
                      onClick={() =>
                        updateStatus(appointment.id, "cancelled")
                      }
                      className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                  </div>
                )}

              </div>
            ))}

            {filteredAppointments.length === 0 && (
              <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-slate-500">
                No appointments found for this filter.
              </div>
            )}

          </div>
        </section>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Healthcare Worker Portal
        </footer>

      </div>
    </main>
  );
}
