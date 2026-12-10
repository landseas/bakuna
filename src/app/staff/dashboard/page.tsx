
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
  role: "public" | "health_worker" | "admin";
  health_center_id: string | null;
};

type Appointment = {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: "pending" | "approved" | "completed" | "cancelled" | "rejected";
  patients: { full_name: string } | null;
  vaccines: { name: string }[] | null;
  health_centers: { name: string }[] | null;
};

export default function StaffDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [totalPatients, setTotalPatients] = useState(0);
  const [completedVaccinations, setCompletedVaccinations] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const pendingAppointments = appointments.filter(
    (appointment) => appointment.status === "pending"
  );

  const approvedAppointments = appointments.filter(
    (appointment) => appointment.status === "approved"
  );

  useEffect(() => {
    async function loadDashboard() {
      try {
        const supabase = createClient();

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        // Load the user's profile
        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", authData.user.id)
            .single();

        if (profileError || !profileData) {
          throw new Error("Unable to load your staff profile.");
        }

        if (
          profileData.role !== "health_worker" &&
          profileData.role !== "admin"
        ) {
          router.replace("/dashboard");
          return;
        }

        if (
          profileData.role === "health_worker" &&
          !profileData.health_center_id
        ) {
          throw new Error(
            "Your account is not assigned to a health center. Please contact the administrator."
          );
        }

        setProfile(profileData);

        // Create the appointment query
        let appointmentQuery = supabase
          .from("appointments")
          .select(`
            id,
            appointment_date,
            appointment_time,
            status,
            patients ( full_name ),
            vaccines ( name ),
            health_centers ( name )
          `)
          .order("appointment_date", { ascending: true });

        // Health workers only load appointments from their assigned center.
        // Admins can view all appointments allowed by RLS.
        if (profileData.role === "health_worker") {
          appointmentQuery = appointmentQuery.eq(
            "health_center_id",
            profileData.health_center_id!
          );
        }

        const { data: appointmentData, error: appointmentError } =
          await appointmentQuery;

        if (appointmentError) {
          throw appointmentError;
        }

        setAppointments(
          (appointmentData ?? []) as unknown as Appointment[]
        );

        // Count patients
        let patientQuery = supabase
          .from("patients")
          .select("id", { count: "exact", head: true });

        if (profileData.role === "health_worker") {
          patientQuery = patientQuery.eq(
            "health_center_id",
            profileData.health_center_id!
          );
        }

        const { count: patientCount, error: patientError } =
          await patientQuery;

        if (patientError) {
          throw patientError;
        }

        setTotalPatients(patientCount ?? 0);

        // Count completed vaccination records
        let vaccinationQuery = supabase
          .from("vaccination_records")
          .select("id", { count: "exact", head: true });

        if (profileData.role === "health_worker") {
          vaccinationQuery = vaccinationQuery.eq(
            "health_center_id",
            profileData.health_center_id!
          );
        }

        const { count: vaccinationCount, error: vaccinationError } =
          await vaccinationQuery;

        if (vaccinationError) {
          throw vaccinationError;
        }

        setCompletedVaccinations(vaccinationCount ?? 0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  async function updateAppointmentStatus(
    appointmentId: string,
    newStatus: "approved" | "rejected"
  ) {
    const action = newStatus === "approved" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this appointment?`)) {
      return;
    }

    setActionLoading(appointmentId);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data, error: updateError } = await supabase
        .from("appointments")
        .update({ status: newStatus })
        .eq("id", appointmentId)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (updateError) {
        throw updateError;
      }

      if (!data) {
        throw new Error(
          "This appointment could not be updated. It may no longer be pending or you may not have permission."
        );
      }

      setAppointments((current) =>
        current.map((appointment) =>
          appointment.id === appointmentId
            ? { ...appointment, status: newStatus }
            : appointment
        )
      );

      setSuccess(`Appointment successfully ${newStatus}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the appointment."
      );
    } finally {
      setActionLoading(null);
    }
  }

  function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatTime(time: string) {
    return new Date(`1970-01-01T${time}`).toLocaleTimeString("en-PH", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-medium text-teal-700">
          Loading staff dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-extrabold text-teal-700">
              <BrandName />
              <span className="ml-2 text-slate-500">Staff Portal</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Healthcare Worker Dashboard
            </p>
          </div>

          <button
            onClick={async () => {
              const supabase = createClient();
              await supabase.auth.signOut();
              router.replace("/login");
              router.refresh();
            }}
            className="rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Log Out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <section>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Staff Overview
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Welcome, {profile?.full_name}!
          </h2>

          <p className="mt-2 text-slate-500">
            Manage appointment requests and vaccination services.
          </p>

          {profile?.role === "health_worker" && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Assigned Health Center ID: {profile.health_center_id}
            </p>
          )}

          {profile?.role === "admin" && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Administrator Account
            </p>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800"
          >
            {success}
          </div>
        )}

        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Patients
            </p>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {totalPatients}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Pending Appointments
            </p>
            <p className="mt-3 text-3xl font-extrabold text-amber-600">
              {pendingAppointments.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Approved Appointments
            </p>
            <p className="mt-3 text-3xl font-extrabold text-blue-600">
              {approvedAppointments.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Vaccination Records
            </p>
            <p className="mt-3 text-3xl font-extrabold text-teal-700">
              {completedVaccinations}
            </p>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Appointment Requests
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Review and manage pending appointment requests.
              </p>
            </div>

            <span className="rounded-full bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
              {pendingAppointments.length} Pending
            </span>
          </div>

          {pendingAppointments.length === 0 ? (
            <div className="mt-6 rounded-xl bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-700">
                No pending appointment requests.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                New requests will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {pendingAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">
                        {appointment.patients?.full_name ?? "Unknown Patient"}
                      </h4>

                      <p className="mt-1 text-sm text-teal-700">
                        {appointment.vaccines?.[0]?.name ?? "Unknown Vaccine"}
                      </p>

                      <p className="mt-2 text-sm text-slate-500">
                        {appointment.health_centers?.[0]?.name ?? "Health Center"}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        {formatDate(appointment.appointment_date)} at{" "}
                        {formatTime(appointment.appointment_time)}
                      </p>
                    </div>

                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold capitalize text-amber-700">
                      {appointment.status}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      onClick={() =>
                        updateAppointmentStatus(
                          appointment.id,
                          "approved"
                        )
                      }
                      disabled={actionLoading === appointment.id}
                      className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {actionLoading === appointment.id
                        ? "Updating..."
                        : "Approve"}
                    </button>

                    <button
                      onClick={() =>
                        updateAppointmentStatus(
                          appointment.id,
                          "rejected"
                        )
                      }
                      disabled={actionLoading === appointment.id}
                      className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
