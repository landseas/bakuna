
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AdminProfile = {
  full_name: string;
  role: string;
};

type HealthCenter = {
  id: string;
  name: string;
  municipality: string | null;
  province: string | null;
};

type Statistics = {
  users: number;
  patients: number;
  workers: number;
  centers: number;
  vaccines: number;
  appointments: number;
  records: number;
};

const initialStats: Statistics = {
  users: 0,
  patients: 0,
  workers: 0,
  centers: 0,
  vaccines: 0,
  appointments: 0,
  records: 0,
};

export default function AdminDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [stats, setStats] = useState<Statistics>(initialStats);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadAdminDashboard() {
      const supabase = createClient();

      try {
        // 1. Check whether a login session exists
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        // No active session: return to login
        if (!session) {
          router.replace("/login?next=/admin");
          return;
        }

        // 2. Verify authenticated user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          await supabase.auth.signOut();
          router.replace("/login?next=/admin");
          return;
        }

        // 3. Retrieve administrator profile
        const { data: admin, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

        if (profileError) {
          throw new Error(
            `Unable to retrieve administrator profile: ${profileError.message}`
          );
        }

        // 4. Check administrator role
        if (!admin || admin.role !== "admin") {
          if (!cancelled) {
            setAccessDenied(true);
            setLoading(false);
          }
          return;
        }

        if (cancelled) return;

        setProfile(admin);

        // 5. Retrieve platform statistics
        const [
          users,
          patients,
          workers,
          centers,
          vaccines,
          appointments,
          records,
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("patients")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("role", "health_worker"),

          supabase
            .from("health_centers")
            .select("id, name, municipality, province")
            .order("name"),

          supabase
            .from("vaccines")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("appointments")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("vaccination_records")
            .select("id", { count: "exact", head: true }),
        ]);

        const results = [
          users,
          patients,
          workers,
          centers,
          vaccines,
          appointments,
          records,
        ];

        const failed = results.find((result) => result.error);

        if (failed?.error) {
          throw new Error(
            `Unable to load platform statistics: ${failed.error.message}`
          );
        }

        if (cancelled) return;

        setStats({
          users: users.count ?? 0,
          patients: patients.count ?? 0,
          workers: workers.count ?? 0,
          centers: centers.data?.length ?? 0,
          vaccines: vaccines.count ?? 0,
          appointments: appointments.count ?? 0,
          records: records.count ?? 0,
        });

        setCenters(centers.data ?? []);

      } catch (err) {
        console.error("Admin Dashboard Error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load administrator dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAdminDashboard();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // LOGOUT
  async function handleLogout() {
    const supabase = createClient();

    await supabase.auth.signOut();

    router.replace("/login");
    router.refresh();
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading Administrator Dashboard...
        </p>
      </main>
    );
  }

  // ACCESS DENIED
  if (accessDenied) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">

          <div className="text-5xl">🔒</div>

          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            Access Denied
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            This page is only accessible to authorized BakuNa!
            administrators.
          </p>

          <Link
            href="/dashboard"
            className="mt-6 inline-block rounded-full bg-teal-700 px-6 py-3 font-bold text-white hover:bg-teal-800"
          >
            Back to Dashboard
          </Link>

        </div>
      </main>
    );
  }

  // ERROR SCREEN
  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow">

          <h1 className="text-xl font-bold text-slate-900">
            Administrator Dashboard
          </h1>

          <p className="mt-4 text-sm text-red-600">
            {error || "Unable to load administrator profile."}
          </p>

          <button
            onClick={() => router.replace("/login")}
            className="mt-6 rounded-full bg-teal-700 px-6 py-3 font-bold text-white"
          >
            Return to Login
          </button>

        </div>
      </main>
    );
  }

  // DASHBOARD STATISTICS
  const cards = [
    {
      title: "Registered Users",
      count: stats.users,
      icon: "👥",
      description: "Total registered accounts",
    },
    {
      title: "Patients",
      count: stats.patients,
      icon: "🩺",
      description: "Patient profiles",
    },
    {
      title: "Healthcare Workers",
      count: stats.workers,
      icon: "👩‍⚕️",
      description: "Registered healthcare staff",
    },
    {
      title: "Health Centers",
      count: stats.centers,
      icon: "🏥",
      description: "Participating facilities",
    },
    {
      title: "Vaccines",
      count: stats.vaccines,
      icon: "💉",
      description: "Available vaccine catalog",
    },
    {
      title: "Appointments",
      count: stats.appointments,
      icon: "📅",
      description: "Total appointment requests",
    },
    {
      title: "Vaccination Records",
      count: stats.records,
      icon: "📋",
      description: "Recorded vaccine administrations",
    },
  ];

  const modules = [
    {
      title: "User Management",
      description: "View public users and manage authorized staff accounts.",
      icon: "👥",
      href: "/admin/users",
    },
    {
      title: "Health Center Management",
      description: "Manage health centers and healthcare worker assignments.",
      icon: "🏥",
      href: "/admin/health-centers",
    },
    {
      title: "Vaccine Management",
      description: "Manage vaccine names, recommended ages, and doses.",
      icon: "💉",
      href: "/admin/vaccines",
    },
    {
      title: "Patient Management",
      description: "Monitor patient registrations and health center assignments.",
      icon: "🩺",
      href: "/admin/patients",
    },
    {
      title: "Appointment Management",
      description: "Monitor appointments across all health centers.",
      icon: "📅",
      href: "/admin/appointments",
    },
    {
      title: "Vaccination Records",
      description: "Monitor vaccination records across the platform.",
      icon: "📋",
      href: "/admin/vaccination-records",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link
            href="/"
            className="text-3xl font-extrabold text-teal-700"
          >
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="flex items-center gap-4">

            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold">
                {profile.full_name}
              </p>

              <p className="text-xs font-semibold text-teal-700">
                Administrator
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
        <section className="rounded-3xl bg-gradient-to-r from-slate-900 to-teal-800 p-8 text-white shadow-lg sm:p-10">

          <p className="text-sm font-semibold uppercase tracking-widest text-teal-200">
            Platform Administration
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Welcome, {profile.full_name}!
          </h1>

          <p className="mt-3 text-slate-200">
            Manage BakuNa! users, healthcare workers, health centers,
            vaccines, appointments, and vaccination records.
          </p>

        </section>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* PLATFORM OVERVIEW */}
        <section className="mt-10">

          <h2 className="text-2xl font-bold">
            Platform Overview
          </h2>

          <p className="mt-2 text-slate-500">
            Overview of BakuNa! platform activity.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {cards.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >

                <span className="text-3xl">
                  {card.icon}
                </span>

                <p className="mt-4 text-sm text-slate-500">
                  {card.title}
                </p>

                <h3 className="mt-1 text-3xl font-extrabold text-slate-900">
                  {card.count}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  {card.description}
                </p>

              </div>
            ))}

          </div>
        </section>

        {/* HEALTH CENTERS */}
        <section className="mt-12">

          <h2 className="text-2xl font-bold">
            Participating Health Centers
          </h2>

          <div className="mt-6 grid gap-5 md:grid-cols-2">

            {centers.map((center) => (
              <div
                key={center.id}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >

                <div className="flex items-center gap-3">

                  <span className="text-3xl">🏥</span>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {center.name}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {center.municipality || ""}
                      {center.province
                        ? `, ${center.province}`
                        : ""}
                    </p>
                  </div>

                </div>

              </div>
            ))}

            {centers.length === 0 && (
              <p className="rounded-xl bg-white p-6 text-slate-500">
                No health centers found.
              </p>
            )}

          </div>
        </section>

        {/* MANAGEMENT MODULES */}
        <section className="mt-12">

          <h2 className="text-2xl font-bold">
            Management Modules
          </h2>

          <p className="mt-2 text-slate-500">
            Administrative tools for managing the BakuNa! platform.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {modules.map((module) => (
              <Link
                key={module.title}
                href={module.href}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-md"
              >

                <span className="text-3xl">
                  {module.icon}
                </span>

                <h3 className="mt-4 font-bold text-slate-900">
                  {module.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {module.description}
                </p>

                <p className="mt-4 text-sm font-bold text-teal-700">
                  Open Module →
                </p>

              </Link>
            ))}

          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Administrator Portal
        </footer>

      </div>
    </main>
  );
}
