
import Link from "next/link";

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
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link href="/" className="text-3xl font-extrabold tracking-tight text-teal-700">
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#home" className="hover:text-teal-700">Home</a>
            <a href="#about" className="hover:text-teal-700">About</a>
            <a href="#features" className="hover:text-teal-700">Features</a>
            <a href="#users" className="hover:text-teal-700">Who We Serve</a>
          </div>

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

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:py-32">

          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow-sm">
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

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Your vaccination records, schedules, and access to free
              immunization services — all in one convenient digital platform.
              Take control of your health with BakuNa!
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/register"
                className="rounded-full bg-teal-700 px-8 py-4 font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:-translate-y-1 hover:bg-teal-800"
              >
                Get Started →
              </Link>

              <a
                href="#about"
                className="rounded-full border border-slate-300 bg-white px-8 py-4 font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700"
              >
                Learn More
              </a>
            </div>

            <p className="mt-6 text-sm text-slate-500">
              Making vaccination records more accessible, organized, and convenient.
            </p>
          </div>

          {/* HERO VISUAL */}
          <div className="relative">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-teal-200/40 blur-3xl"></div>

            <div className="relative rounded-[2rem] border border-teal-100 bg-white p-8 shadow-2xl shadow-teal-900/10">

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Your Health, Simplified
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-slate-900">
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
                    <p className="font-bold text-teal-900">
                      Vaccination Records
                    </p>
                    <p className="mt-1 text-sm text-teal-700">
                      Your immunization history in one place
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 p-5">
                  <span className="text-2xl">📅</span>
                  <p className="mt-3 font-bold text-slate-800">
                    Vaccine Schedules
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Stay on track
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-5">
                  <span className="text-2xl">🏥</span>
                  <p className="mt-3 font-bold text-slate-800">
                    Health Centers
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Find nearby services
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-100 p-4">
                <div className="rounded-full bg-amber-50 p-3 text-xl">
                  🔔
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Never miss a vaccination
                  </p>
                  <p className="text-xs text-slate-500">
                    Get timely schedule reminders
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">

          <p className="font-bold uppercase tracking-[0.2em] text-teal-700">
            About BakuNa!
          </p>

          <h2 className="mt-4 text-4xl font-extrabold text-slate-900">
            A smarter way to manage vaccination records.
          </h2>

          <p className="mt-7 text-lg leading-8 text-slate-600">
            BakuNa! is a web-based vaccination management system designed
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

            <h2 className="mt-4 text-4xl font-extrabold text-slate-900">
              Vaccination management for everyone.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-slate-500">
              Whether you are managing your own health records,
              caring for your children, or providing healthcare services,
              BakuNa! helps make immunization management easier.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-3">

            {audiences.map((audience) => (
              <div
                key={audience.title}
                className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"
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
      <section id="features" className="px-6 py-24">

        <div className="mx-auto max-w-7xl">

          <div className="text-center">
            <p className="font-bold uppercase tracking-[0.2em] text-teal-700">
              Our Features
            </p>

            <h2 className="mt-4 text-4xl font-extrabold text-slate-900">
              Everything you need in one place.
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-slate-500">
              Explore the tools designed to simplify vaccination
              monitoring and improve access to immunization services.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-3xl border border-slate-100 p-8 transition hover:border-teal-200 hover:bg-teal-50/50"
              >
                <div className="inline-flex rounded-2xl bg-teal-50 p-4 text-3xl">
                  {feature.icon}
                </div>

                <h3 className="mt-6 text-xl font-bold text-slate-900">
                  {feature.title}
                </h3>

                <p className="mt-3 leading-7 text-slate-500">
                  {feature.description}
                </p>
              </div>
            ))}

          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="px-6 pb-24">

        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-teal-800 px-8 py-16 text-center text-white md:px-20">

          <h2 className="text-4xl font-extrabold">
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
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 bg-slate-50 px-6 py-10">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">

          <div>
            <h2 className="text-2xl font-extrabold text-teal-700">
              BakuNa!
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Your Vaccination Records. Anytime. Anywhere.
            </p>
          </div>

          <p className="text-sm text-slate-500">
            © 2026 BakuNa! All rights reserved.
          </p>

        </div>
      </footer>

    </main>
  );
}
