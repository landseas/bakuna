
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
};

type VaccinationRecord = {
  id: string;
  dose_number: number;
  date_administered: string;
  batch_number: string | null;
  vaccines: {
    name: string;
  } | null;
};

type Appointment = {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: "pending" | "approved" | "completed" | "cancelled" | "rejected";
  vaccines: {
    name: string;
  } | null;
  health_centers: {
    name: string;
    address: string;
  } | null;
};

type AppointmentFilter = "all" | Appointment["status"];

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [patientId, setPatientId] = useState("");
  const [copiedPatientId, setCopiedPatientId] = useState(false);
  const [records, setRecords] = useState<VaccinationRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingAppointmentId, setCancellingAppointmentId] =
    useState<string | null>(null);
  const [appointmentFilter, setAppointmentFilter] =
    useState<AppointmentFilter>("all");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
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

        // Retrieve the user's profile
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();

        if (profileError || !data) {
          throw new Error("Unable to load your profile. Please try again.");
        }

        if (!active) return;

        setProfile(data as Profile);

        // Retrieve the user's patient record and Patient ID
        const { data: patient, error: patientError } = await supabase
          .from("patients")
          .select("id, patient_id")
          .eq("user_id", user.id)
          .single();

        if (patientError || !patient) {
          throw new Error("Unable to find your patient record.");
        }

        if (!active) return;

        setPatientId(patient.patient_id ?? "");

        // Retrieve vaccination records
        const { data: vaccinationData, error: vaccinationError } =
          await supabase
            .from("vaccination_records")
            .select(`
              id,
              dose_number,
              date_administered,
              batch_number,
              vaccines (
                name
              )
            `)
            .eq("patient_id", patient.id)
            .order("date_administered", { ascending: false });

        if (vaccinationError) {
          throw new Error(
            `Unable to load vaccination records: ${vaccinationError.message}`
          );
        }

        // Retrieve appointments
        const { data: appointmentData, error: appointmentError } =
          await supabase
            .from("appointments")
            .select(`
              id,
              appointment_date,
              appointment_time,
              status,
              vaccines (
                name
              ),
              health_centers (
                name,
                address
              )
            `)
            .eq("patient_id", patient.id)
            .order("appointment_date", { ascending: true });

        if (appointmentError) {
          throw new Error(
            `Unable to load appointments: ${appointmentError.message}`
          );
        }

        if (!active) return;

        setRecords((vaccinationData ?? []) as VaccinationRecord[]);
        setAppointments((appointmentData ?? []) as Appointment[]);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your dashboard."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  // Copy Patient ID
  async function handleCopyPatientId() {
    if (!patientId) return;

    try {
      await navigator.clipboard.writeText(patientId);
      setCopiedPatientId(true);

      setTimeout(() => {
        setCopiedPatientId(false);
      }, 2000);
    } catch {
      setError("Unable to copy Patient ID. Please try again.");
    }
  }

  async function handleLogout() {
    const supabase = createClient();

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError("Unable to log out. Please try again.");
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  async function handleCancelAppointment(appointment: Appointment) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    setActionError("");
    setCancellingAppointmentId(appointment.id);

    try {
      const supabase = createClient();

      const { data, error: cancelError } = await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", appointment.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (cancelError) {
        throw new Error(cancelError.message);
      }

      if (!data) {
        throw new Error(
          "This appointment could not be cancelled. It may no longer be pending."
        );
      }

      setAppointments((currentAppointments) =>
        currentAppointments.map((item) =>
          item.id === appointment.id
            ? { ...item, status: "cancelled" }
            : item
        )
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to cancel appointment. Please try again."
      );
    } finally {
      setCancellingAppointmentId(null);
    }
  }

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function formatTime(time: string) {
    const [hours, minutes] = time.split(":");

    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function getStatusStyle(status: Appointment["status"]) {
    switch (status) {
      case "pending":
        return "bg-amber-50 text-amber-700";
      case "approved":
        return "bg-teal-50 text-teal-700";
      case "completed":
        return "bg-blue-50 text-blue-700";
      case "cancelled":
      case "rejected":
        return "bg-red-50 text-red-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  const filteredAppointments = appointments.filter((appointment) => {
    if (appointmentFilter === "all") {
      return true;
    }

    return appointment.status === appointmentFilter;
  });

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your BakuNa! dashboard...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50 px-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
          <p className="text-red-600">
            {error || "Profile not found."}
          </p>
          <button
            onClick={handleLogout}
            className="mt-5 rounded-full bg-teal-700 px-6 py-3 text-white"
          >
            Back to Login
          </button>
        </div>
      </main>
    );
  }

  // INDIVIDUAL DASHBOARD
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-3xl font-extrabold text-teal-700">
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-bold">{profile.full_name}</p>

              <div className="mt-1 flex items-center justify-end gap-2">
                <p className="text-xs text-slate-500">
                  Patient ID: {patientId || "Not assigned"}
                </p>

                {patientId && (
                  <button
                    onClick={handleCopyPatientId}
                    className="text-xs font-semibold text-teal-700 transition hover:text-teal-900"
                    title="Copy Patient ID"
                    aria-label="Copy Patient ID"
                  >
                    {copiedPatientId ? "✓ Copied!" : "Copy"}
                  </button>
                )}
              </div>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-800">
              {profile.full_name.charAt(0).toUpperCase()}
            </div>

            <Link
              href="/profile"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
            >
              My Profile
            </Link>

            <button
              onClick={handleLogout}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* WELCOME */}
        <section className="rounded-3xl bg-gradient-to-r from-teal-800 to-teal-600 p-8 text-white shadow-lg sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-100">
            Individual Dashboard
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Welcome back, {profile.full_name}!
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-teal-50">
            Manage your vaccination records, monitor your immunization
            schedule, and discover available vaccination services.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#records"
              className="rounded-full bg-white px-6 py-3 font-bold text-teal-800 transition hover:bg-teal-50"
            >
              View My Records →
            </a>

            <Link
              href="/appointments"
              className="rounded-full bg-amber-400 px-6 py-3 font-bold text-teal-950 transition hover:bg-amber-300"
            >
              📅 Book an Appointment →
            </Link>
          </div>
        </section>

        {/* QUICK ACCESS */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">
            Your Health Overview
          </h2>

          <p className="mt-2 text-slate-500">
            Access your personal immunization services.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: "📋",
                title: "Vaccination Records",
                description: "View your immunization history.",
                href: "/vaccinations",
              },
              {
                icon: "📅",
                title: "Vaccination Schedule",
                description: "Monitor your upcoming vaccinations.",
                href: "#schedule",
              },
              {
                icon: "🏥",
                title: "Free Vaccine Locator",
                description: "Discover nearby health centers.",
                href: "#centers",
              },
              {
                icon: "📚",
                title: "Vaccine Information",
                description: "Explore reliable vaccine information.",
                href: "#information",
              },
              {
                icon: "👤",
                title: "Patient Profiles",
                description: "Manage your personal patient information.",
                href: "/patients",
              },
              {
                icon: "📝",
                title: "Book an Appointment",
                description:
                  "Request a vaccination appointment at a health center.",
                href: "/appointments",
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-md"
              >
                <div className="text-3xl">{item.icon}</div>

                <h3 className="mt-4 font-bold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {item.description}
                </p>

                <p className="mt-4 text-sm font-semibold text-teal-700">
                  Explore →
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* VACCINATION RECORDS */}
        <section id="records" className="mt-12 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                My Vaccination Records
              </h2>

              <p className="mt-2 text-slate-500">
                Your recorded immunization history.
              </p>
            </div>

            <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-700">
              {records.length} {records.length === 1 ? "Record" : "Records"}
            </span>
          </div>

          {records.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="text-5xl">💉</div>

              <h3 className="mt-4 text-lg font-bold text-slate-800">
                No vaccination records yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your vaccination history will appear here once records
                have been added and verified by an authorized healthcare worker.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {records.map((record) => (
                <div
                  key={record.id}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <h3 className="font-bold text-slate-900">
                    {record.vaccines?.name ?? "Unknown Vaccine"}
                  </h3>

                  <div className="mt-3 grid gap-2 text-sm text-slate-500 sm:grid-cols-2">
                    <p>Dose: {record.dose_number}</p>
                    <p>Date: {formatDate(record.date_administered)}</p>
                    <p>
                      Batch Number: {record.batch_number ?? "Not provided"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* VACCINATION SCHEDULE / APPOINTMENTS */}
        <section id="schedule" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Vaccination Schedule
              </h2>

              <p className="mt-2 text-slate-500">
                View your requested and scheduled vaccination appointments.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-700">
                {appointments.length}{" "}
                {appointments.length === 1
                  ? "Appointment"
                  : "Appointments"}
              </span>

              <Link
                href="/appointments"
                className="text-sm font-semibold text-teal-700 hover:text-teal-900"
              >
                + Book New
              </Link>
            </div>
          </div>

          {actionError && (
            <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {actionError}
            </p>
          )}

          {/* APPOINTMENT FILTERS */}
          {appointments.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {(
                [
                  "all",
                  "pending",
                  "approved",
                  "completed",
                  "cancelled",
                  "rejected",
                ] as AppointmentFilter[]
              ).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setAppointmentFilter(filter)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                    appointmentFilter === filter
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-teal-50"
                  }`}
                >
                  {filter === "all" ? "All" : filter}
                </button>
              ))}
            </div>
          )}

          {appointments.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="text-5xl">📅</div>

              <h3 className="mt-4 text-lg font-bold text-slate-800">
                No appointments yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your vaccination appointments will appear here once you
                submit a request through BakuNa!
              </p>

              <Link
                href="/appointments"
                className="mt-5 inline-block rounded-full bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Book an Appointment
              </Link>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-700">
                No {appointmentFilter} appointments found.
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Try selecting another filter.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {filteredAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {appointment.vaccines?.name ?? "Unknown Vaccine"}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {appointment.health_centers?.name ??
                          "Unknown Health Center"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${getStatusStyle(
                        appointment.status
                      )}`}
                    >
                      {appointment.status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-800">
                        Appointment Date
                      </p>
                      <p className="mt-1">
                        {formatDate(appointment.appointment_date)}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-800">
                        Appointment Time
                      </p>
                      <p className="mt-1">
                        {formatTime(appointment.appointment_time)}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="font-semibold text-slate-800">
                        Health Center Address
                      </p>
                      <p className="mt-1">
                        {appointment.health_centers?.address ??
                          "Address not available"}
                      </p>
                    </div>
                  </div>

                  {appointment.status === "pending" && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <button
                        onClick={() => handleCancelAppointment(appointment)}
                        disabled={
                          cancellingAppointmentId === appointment.id
                        }
                        className="rounded-full border border-red-200 px-5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {cancellingAppointmentId === appointment.id
                          ? "Cancelling..."
                          : "Cancel Appointment"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* HEALTH CENTERS */}
        <section id="centers" className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-bold text-slate-900">
            Find Free Vaccination Services
          </h2>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-8">
            <div className="text-3xl">🏥</div>

            <h3 className="mt-3 font-bold">
              Discover health centers
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Participating health centers and reported vaccine availability
              will be displayed here.
            </p>
          </div>
        </section>

        {/* INFORMATION */}
        <section id="information" className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-bold text-slate-900">
            Vaccine Information Hub
          </h2>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-8">
            <div className="text-3xl">📚</div>

            <h3 className="mt-3 font-bold">
              Learn about immunization
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Reliable vaccine information and educational resources
              will be available here.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
          © 2026 BakuNa! Your Vaccination Records. Anytime. Anywhere.
        </footer>
      </div>
    </main>
  );
}
