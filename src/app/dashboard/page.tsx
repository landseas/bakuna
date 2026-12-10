"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [patientId, setPatientId] = useState("");
  const [copiedPatientId, setCopiedPatientId] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();

        if (profileError || !data) {
          throw new Error("Unable to load your profile. Please try again.");
        }

        const { data: patient, error: patientError } = await supabase
          .from("patients")
          .select("id, patient_id")
          .eq("user_id", user.id)
          .single();

        if (patientError || !patient) {
          throw new Error("Unable to find your patient record.");
        }

        if (!active) return;

        setProfile(data as Profile);
        setPatientId(patient.patient_id ?? "");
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

  async function handleCopyPatientId() {
    if (!patientId) return;

    try {
      await navigator.clipboard.writeText(patientId);
      setCopiedPatientId(true);
      window.setTimeout(() => setCopiedPatientId(false), 2000);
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

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your <BrandName /> dashboard...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50 px-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
          <p role="alert" className="text-red-600">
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

  const overviewItems = [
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
      href: "/dashboard/schedule",
    },
    {
      icon: "🏥",
      title: "Free Vaccine Locator",
      description: "Discover nearby health centers.",
      href: "/dashboard/centers",
    },
    {
      icon: "📚",
      title: "Vaccine Information",
      description: "Explore reliable vaccine information.",
      href: "/dashboard/information",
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
      description: "Request a vaccination appointment at a health center.",
      href: "/appointments",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:px-6">
          <Link href="/" className="text-3xl font-extrabold">
            <BrandName />
          </Link>

          <nav
            aria-label="Dashboard navigation"
            className="order-3 flex w-full flex-wrap justify-center gap-1 sm:order-none sm:w-auto"
          >
            {[
              { label: "Records", href: "/vaccinations" },
              { label: "Schedule", href: "/dashboard/schedule" },
              { label: "Free Services", href: "/dashboard/centers" },
              { label: "Vaccine Info", href: "/dashboard/information" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-700"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <div className="hidden text-right lg:block">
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
              className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50 sm:px-4"
            >
              My Profile
            </Link>

            <button
              onClick={handleLogout}
              className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600 sm:px-4"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <section className="rounded-3xl bg-gradient-to-r from-teal-800 to-teal-600 p-8 text-white shadow-lg sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-100">
            Dashboard
          </p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Welcome back, {profile.full_name}!
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-teal-50">
            Manage your vaccination records, monitor your immunization
            schedule, and discover available vaccination services.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/vaccinations"
              className="rounded-full bg-white px-6 py-3 font-bold text-teal-800 transition hover:bg-teal-50"
            >
              View My Records →
            </Link>
            <Link
              href="/appointments"
              className="rounded-full bg-amber-400 px-6 py-3 font-bold text-teal-950 transition hover:bg-amber-300"
            >
              📅 Book an Appointment →
            </Link>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">
            Your Health Overview
          </h2>
          <p className="mt-2 text-slate-500">
            Access your personal immunization services.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {overviewItems.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-200 hover:shadow-md"
              >
                <div className="text-3xl">{item.icon}</div>
                <h3 className="mt-4 font-bold text-slate-900">{item.title}</h3>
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

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
          © 2026 <BrandName /> Your Vaccination Records. Anytime. Anywhere.
        </footer>
      </div>
    </main>
  );
}
