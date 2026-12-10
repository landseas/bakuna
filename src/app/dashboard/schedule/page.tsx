"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import LoadingScreen from "@/app/components/loading-screen";
import { createClient } from "@/lib/supabase/client";
import {
  getMockAppointments,
  updateMockAppointmentStatus,
} from "@/lib/mock-appointments";

type Appointment = {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: "pending" | "approved" | "completed" | "cancelled" | "rejected";
  vaccines: {
    name: string;
  }[] | null;
  health_centers: {
    name: string;
    address: string;
  }[] | null;
  isLocalMock?: true;
};

type AppointmentFilter = "all" | Appointment["status"];

export default function SchedulePage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingAppointmentId, setCancellingAppointmentId] = useState<
    string | null
  >(null);
  const [appointmentFilter, setAppointmentFilter] =
    useState<AppointmentFilter>("all");

  useEffect(() => {
    let active = true;

    async function loadSchedule() {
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

        setUserId(user.id);
        const mockAppointments = getMockAppointments(user.id);

        const { data: patient, error: patientError } = await supabase
          .from("patients")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (patientError) {
          throw new Error(
            `Unable to load your patient record: ${patientError.message}`
          );
        }

        let persistedAppointments: Appointment[] = [];

        if (patient) {
          const { data, error: appointmentsError } = await supabase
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

          if (appointmentsError) {
            throw new Error(
              `Unable to load appointments: ${appointmentsError.message}`
            );
          }

          persistedAppointments = (data ?? []) as Appointment[];
        } else if (mockAppointments.length === 0) {
          throw new Error("Unable to find your patient record.");
        }

        if (!active) return;

        setAppointments(
          [...persistedAppointments, ...mockAppointments].sort(
            (first, second) =>
              first.appointment_date.localeCompare(
                second.appointment_date
              ) ||
              first.appointment_time.localeCompare(second.appointment_time)
          )
        );
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your schedule."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSchedule();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleCancelAppointment(appointment: Appointment) {
    if (
      !window.confirm("Are you sure you want to cancel this appointment?")
    ) {
      return;
    }

    setActionError("");
    setCancellingAppointmentId(appointment.id);

    try {
      if (appointment.isLocalMock) {
        updateMockAppointmentStatus(userId, appointment.id, "cancelled");
      } else {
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

  const filteredAppointments = appointments.filter(
    (appointment) =>
      appointmentFilter === "all" ||
      appointment.status === appointmentFilter
  );

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-800">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Immunization
            </p>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
              Vaccination Schedule
            </h1>
            <p className="mt-3 text-slate-500">
              View and manage your requested vaccination appointments.
            </p>
          </div>
          <Link
            href="/appointments"
            className="rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            + Book an Appointment
          </Link>
        </header>

        {error ? (
          <p
            role="alert"
            className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        ) : (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">
                Your Appointments
              </h2>
              <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-700">
                {appointments.length}{" "}
                {appointments.length === 1 ? "Appointment" : "Appointments"}
              </span>
            </div>

            {actionError && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700"
              >
                {actionError}
              </p>
            )}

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
                    aria-pressed={appointmentFilter === filter}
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
                  Your vaccination appointments will appear here after you
                  submit a request.
                </p>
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
                  <article
                    key={appointment.id}
                    className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          {appointment.vaccines?.[0]?.name ?? "Unknown Vaccine"}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {appointment.health_centers?.[0]?.name ??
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
                          {appointment.health_centers?.[0]?.address ??
                            "Address not available"}
                        </p>
                      </div>
                    </div>

                    {appointment.status === "pending" && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <button
                          onClick={() =>
                            handleCancelAppointment(appointment)
                          }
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
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
          © 2026 <BrandName /> Your Vaccination Records. Anytime. Anywhere.
        </footer>
      </div>
    </main>
  );
}
