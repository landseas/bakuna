
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type WorkerProfile = {
  full_name: string;
  role: string;
  health_center_id: string | null;
};

type HealthCenter = {
  name: string;
  address: string;
  municipality: string | null;
  province: string | null;
};

export default function HealthcareWorkerDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [center, setCenter] = useState<HealthCenter | null>(null);

  const [patientCount, setPatientCount] = useState(0);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const [recordCount, setRecordCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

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

        const { data: worker, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", user.id)
            .single();

        if (profileError || !worker) {
          throw new Error(
            `Profile error: ${profileError?.message || "Profile not found."}`
          );
        }

        if (
          worker.role !== "health_worker" &&
          worker.role !== "admin"
        ) {
          router.replace("/dashboard");
          return;
        }

        if (cancelled) return;

        setProfile(worker);

        if (worker.health_center_id) {
          const { data: healthCenter, error: centerError } =
            await supabase
              .from("health_centers")
              .select("name, address, municipality, province")
              .eq("id", worker.health_center_id)
              .single();

          if (centerError) throw centerError;

          if (!cancelled) setCenter(healthCenter);

          const [patients, appointments, records] =
            await Promise.all([
              supabase
                .from("patients")
                .select("id", { count: "exact", head: true })
                .eq("health_center_id", worker.health_center_id),

              supabase
                .from("appointments")
                .select("id", { count: "exact", head: true })
                .eq("health_center_id", worker.health_center_id),

              supabase
                .from("vaccination_records")
                .select("id", { count: "exact", head: true })
                .eq("health_center_id", worker.health_center_id),
            ]);

          if (patients.error) throw patients.error;
          if (appointments.error) throw appointments.error;
          if (records.error) throw records.error;

          if (!cancelled) {
            setPatientCount(patients.count ?? 0);
            setAppointmentCount(appointments.count ?? 0);
            setRecordCount(records.count ?? 0);
          }
        }

      } catch (err) {
        console.error("Dashboard error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading Healthcare Worker Dashboard...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50 p-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow">
          <p className="text-red-600">
            {error || "Unable to load dashboard."}
          </p>
          <Link
            href="/login"
            className="mt-4 inline-block font-bold text-teal-700"
          >
            Back to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link href="/" className="text-3xl font-extrabold text-teal-700">
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold">
                {profile.full_name}
              </p>
              <p className="text-xs text-teal-700">
                {profile.role === "admin" ? "Administrator" : "Healthcare Worker"}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-red-50 hover:text-red-600"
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
            Healthcare Worker Portal
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Welcome, {profile.full_name}!
          </h1>

          <p className="mt-3 text-teal-50">
            Manage patient information, vaccination records,
            and appointments.
          </p>

          {center && (
            <div className="mt-6 rounded-xl bg-white/10 p-4">
              <p className="text-xs uppercase tracking-wider text-teal-100">
                Assigned Health Center
              </p>

              <p className="mt-1 text-lg font-bold">
                {center.name}
              </p>

              <p className="mt-1 text-sm text-teal-100">
                {center.address}, {center.municipality}, {center.province}
              </p>
            </div>
          )}

          {!center && profile.role === "admin" && (
            <p className="mt-5 rounded-xl bg-white/10 p-4 text-sm">
              Administrator account – no individual health center assigned.
            </p>
          )}

        </section>

        {/* OVERVIEW */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold">
            Health Center Overview
          </h2>

          <p className="mt-2 text-slate-500">
            Overview of records accessible to your account.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">

            {[
              {
                icon: "👥",
                title: "Registered Patients",
                count: patientCount,
              },
              {
                icon: "📅",
                title: "Appointments",
                count: appointmentCount,
              },
              {
                icon: "💉",
                title: "Vaccination Records",
                count: recordCount,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <span className="text-3xl">{item.icon}</span>

                <p className="mt-4 text-sm text-slate-500">
                  {item.title}
                </p>

                <h3 className="mt-1 text-3xl font-extrabold text-slate-900">
                  {item.count}
                </h3>
              </div>
            ))}

          </div>
        </section>

        {/* MANAGEMENT TOOLS */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold">
            Management Tools
          </h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {[
              {
                icon: "👥",
                title: "Patient Management",
                description: "Search and view registered patient profiles.",
                href: "/health-worker/patients",
              },
              {
                icon: "💉",
                title: "Vaccination Records",
                description: "Record and manage administered vaccines.",
                href: "/health-worker/vaccinations",
              },
              {
                icon: "📅",
                title: "Appointments",
                description: "Review and manage vaccination bookings.",
                href: "/health-worker/appointments",
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-md"
              >
                <span className="text-3xl">{item.icon}</span>

                <h3 className="mt-4 font-bold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {item.description}
                </p>

                <p className="mt-4 text-sm font-bold text-teal-700">
                  Open Module →
                </p>
              </Link>
            ))}

          </div>
        </section>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Healthcare Worker Portal
        </footer>

      </div>
    </main>
  );
}
