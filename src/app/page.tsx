
import Link from "next/link";
import LandingNavigation from "@/app/components/landing-navigation";
import FeatureCard from "@/app/components/feature-card";
import BrandName from "@/app/components/brand-name";
import BrandLogo from "@/app/components/brand-logo";

const features = [
  {
    icon: "📋",
    title: "Digital Vaccination Records",
    description:
      "Securely access and manage your vaccination history anytime, anywhere.",
  },
  {
    icon: "📅",
    title: "Personalized Schedules",
    description:
      "Keep track of completed, upcoming, and overdue vaccinations.",
  },
  {
    icon: "🏥",
    title: "Free Vaccine Locator",
    description:
      "Discover nearby health centers offering free vaccination services.",
  },
  {
    icon: "🔔",
    title: "Smart Reminders",
    description:
      "Stay informed about upcoming vaccine doses and appointments.",
  },
  {
    icon: "🩺",
    title: "Vaccine Information Hub",
    description:
      "Learn about vaccines, their benefits, possible side effects, and the diseases they prevent.",
  },
  {
    icon: "📍",
    title: "Appointment Scheduling",
    description:
      "Find available vaccination services and schedule appointments at participating health centers.",
  },
];

const audiences = [
  {
    title: "Individuals",
    description:
      "Manage your personal vaccination records and stay updated with your immunization schedule.",
    icon: "👤",
  },
  {
    title: "Parents & Guardians",
    description:
      "Manage your own records and keep track of your children's vaccination history and schedules.",
    icon: "👨‍👩‍👧",
  },
  {
    title: "Healthcare Facilities",
    description:
      "Access patient records, monitor immunization progress, and coordinate vaccination services.",
    icon: "🏥",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-slate-800">

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">

          <Link href="/" aria-label="bakUna! home" className="inline-flex items-center">
            <BrandLogo className="h-auto w-36 sm:w-40" />
          </Link>

          <LandingNavigation />

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-full px-5 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50 sm:block"
            >
              Log In
            </Link>

            <Link
              href="/register"
              className="rounded-full bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800"
            >
              Get Started
            </Link>
          </div>

        </div>
      </nav>

      {/* HERO SECTION */}
      <section id="home" className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-white to-cyan-50">

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-12 md:grid-cols-2 md:py-16">

          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-teal-500"></span>
              Accessible Vaccination for Everyone
            </div>

            <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              Every vaccine.
              <br />
              Every individual.
              <br />
              <span className="text-teal-700">One platform.</span>
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
              Your vaccination records, schedules, and access to free
              immunization services — all in one convenient digital platform.
              Take control of your health with <BrandName />.
            </p>

            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="rounded-full bg-teal-700 px-8 py-4 font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:-translate-y-1 hover:bg-teal-800"
              >
                Get Started →
              </Link>

              <a
                href="#about"
                className="rounded-full border border-amber-500 bg-white px-8 py-4 font-semibold text-amber-500 transition hover:border-teal-600 hover:text-teal-700"
              >
                Learn More
              </a>
            </div>

            <p className="mt-4 text-sm text-slate-500">

            </p>
          </div>

          {/* HERO VISUAL */}
          <div className="relative">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-teal-200/40 blur-3xl"></div>

            <div className="relative rounded-[2rem] border border-teal-100 bg-white p-8 shadow-2xl shadow-teal-900/10">

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-teal-700">
                    Your Health, Simplified
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-amber-500">
                    Immunization Hub
                  </h3>
                </div>
                <div className="rounded-2xl bg-teal-50 p-4 text-3xl">
                  🩺
                </div>
              </div>

              <div className="mt-8 rounded-2xl bg-teal-50 p-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-white p-3 text-2xl shadow-sm">
                    💉
                  </div>
                  <div>
                    <p className="text-base font-bold text-teal-900">
                      Vaccination Records
                    </p>
                    <p className="mt-1 text-sm text-teal-700">
                      Your immunization history in one place
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-teal-50 p-5">
                  <span className="text-2xl">📅</span>
                  <p className="mt-3 text-base font-bold text-teal-900">
                    Vaccine Schedules
                  </p>
                  <p className="mt-1 text-xs text-teal-700">
                    Stay on track
                  </p>
                </div>

                <div className="rounded-2xl bg-teal-50 p-5">
                  <span className="text-2xl">🏥</span>
                  <p className="mt-3 text-base font-bold text-teal-900">
                    Health Centers
                  </p>
                  <p className="mt-1 text-xs text-teal-700">
                    Find nearby services
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50 p-4">
                <div className="rounded-full bg-amber-50 p-3 text-xl">
                  🔔
                </div>
                <div>
                  <p className="text-sm font-bold text-teal-900">
                    Never miss a vaccination
                  </p>
                  <p className="text-xs text-teal-700">
                    Get timely schedule reminders
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="relative isolate overflow-hidden px-6 py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover"
          style={{
            backgroundImage: "url('/measlesvaccine.jpg')",
            backgroundPosition: "center 20%",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-slate-950/70"
        />

        <div className="relative mx-auto max-w-4xl text-center">

          <p className="font-bold uppercase tracking-[0.2em] text-teal-200">
            About <BrandName tone="light" />
          </p>

          <h2 className="mt-4 text-4xl font-extrabold text-amber-500">
            A smarter way to manage vaccination records.
          </h2>

          <p className="mt-7 text-lg leading-8 text-slate-100">
            <BrandName tone="light" /> is a web-based vaccination management system designed
            to connect individuals, families, and healthcare facilities
            through a centralized digital database. By improving access
            to vaccination records and information about free immunization
            services, the platform aims to make vaccination management
            more accessible and efficient.
          </p>

        </div>
      </section>

      {/* AUDIENCE SECTION */}
      <section id="users" className="bg-slate-50 px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-bold uppercase tracking-[0.2em] text-teal-700">
              Who We Serve
            </p>

            <h2 className="mt-4 text-4xl font-extrabold text-amber-500">
              Vaccination management for everyone.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-slate-500">
              Whether you are managing your own health records,
              caring for your children, or providing healthcare services,
              <BrandName /> helps make immunization management easier.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-3">

            {audiences.map((audience) => (
              <div
                key={audience.title}
                className="rounded-3xl border border-teal-100 bg-teal-50 p-8 shadow-sm transition hover:-translate-y-2 hover:bg-teal-100 hover:shadow-xl"
              >
                <div className="text-5xl">{audience.icon}</div>

                <h3 className="mt-6 text-xl font-bold text-slate-900">
                  {audience.title}
                </h3>

                <p className="mt-4 leading-7 text-slate-500">
                  {audience.description}
                </p>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="bg-[#00786f] px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-bold uppercase tracking-[0.2em] text-teal-100">
              Our Features
            </p>

            <h2 className="mt-4 text-4xl font-extrabold text-amber-400">
              Everything you need in one place.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-teal-50">
              Explore the tools designed to simplify vaccination
              monitoring and improve access to immunization services.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {features.map((feature, index) => (
              <FeatureCard
                key={feature.title}
                {...feature}
                index={index}
              />
            ))}

          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="px-6 pt-24 pb-24">

        <div
          className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-cover px-8 py-16 text-center text-white md:px-20"
          style={{
            backgroundImage: "url('/UN0723240.jpeg.webp')",
            backgroundPosition: "center 90%",
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 z-0 bg-slate-950/60"
          />

          <div className="relative z-10">
            <h2 className="text-4xl font-extrabold text-amber-500">
              Your health deserves better access.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl leading-7 text-teal-100">
              Start managing your vaccination records and discover
              a more convenient way to stay informed about immunization.
            </p>

            <Link
              href="/register"
              className="mt-9 inline-block rounded-full bg-white px-9 py-4 font-bold text-teal-800 transition hover:bg-teal-50"
            >
              Create Your Account →
            </Link>
          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 bg-slate-50 px-6 py-10">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">

          <div>
            <h2 className="text-2xl font-extrabold text-teal-700">
              <BrandName />
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your Vaccination Records. Anytime. Anywhere.
            </p>
          </div>

          <p className="text-sm text-slate-500">
            © 2026 <BrandName /> All rights reserved.
          </p>

        </div>
      </footer>

    </main>
  );
}
