
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
  account_type: "individual" | "parent";
};

export default function DashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, account_type")
        .eq("id", user.id)
        .single();

      if (profileError || !data) {
        setError("Unable to load your profile. Please try again.");
        setLoading(false);
        return;
      }

      setProfile(data as Profile);
      setLoading(false);
    }

    loadDashboard();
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
          Loading your BakuNa! dashboard...
        </p>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50 px-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
          <p className="text-red-600">{error || "Profile not found."}</p>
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

  if (profile.account_type === "parent") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50 px-5">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
          <div className="text-5xl">👨‍👩‍👧</div>
          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Welcome, {profile.full_name}!
          </h1>
          <p className="mt-3 text-slate-500">
            Your Parent / Guardian account is active. The family dashboard
            and child profile management are coming in our next development phase.
          </p>
          <button
            onClick={handleLogout}
            className="mt-6 rounded-full bg-teal-700 px-7 py-3 font-semibold text-white"
          >
            Log Out
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link href="/" className="text-3xl font-extrabold text-teal-700">
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold">{profile.full_name}</p>
              <p className="text-xs text-slate-500">Individual Account</p>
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

          <a
            href="#records"
            className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-teal-800 transition hover:bg-teal-50"
          >
            View My Records →
          </a>
        </section>

        {/* QUICK ACCESS */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">
            Your Health Overview
          </h2>
          <p className="mt-2 text-slate-500">
            Access your personal immunization services.
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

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
            ].map((item) => (
              <a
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
              </a>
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
            <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700">
              Records not yet connected
            </span>
          </div>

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
        </section>

        {/* SCHEDULE */}
        <section id="schedule" className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-bold text-slate-900">
            Vaccination Schedule
          </h2>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-8">
            <div className="text-3xl">📅</div>
            <h3 className="mt-3 font-bold">Your schedule will appear here</h3>
            <p className="mt-2 text-sm text-slate-500">
              Upcoming and overdue vaccinations will be displayed
              once your records and applicable immunization guidelines
              are integrated.
            </p>
          </div>
        </section>

        {/* HEALTH CENTERS */}
        <section id="centers" className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-bold text-slate-900">
            Find Free Vaccination Services
          </h2>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-8">
            <div className="text-3xl">🏥</div>
            <h3 className="mt-3 font-bold">Discover health centers</h3>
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
            <h3 className="mt-3 font-bold">Learn about immunization</h3>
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
