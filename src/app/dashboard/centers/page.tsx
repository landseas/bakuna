import Link from "next/link";
import BrandName from "@/app/components/brand-name";

export default function CentersPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-800">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Community Services
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Find Free Vaccination Services
          </h1>
          <p className="mt-3 text-slate-500">
            Find participating health centers and available vaccination
            services.
          </p>
        </header>

        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
          <div className="text-4xl">🏥</div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Health centers
          </h2>
          <p className="mt-2 max-w-2xl leading-7 text-slate-600">
            Participating health centers and reported vaccine availability will
            appear here when service listings are available.
          </p>
        </section>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
          © 2026 <BrandName /> Your Vaccination Records. Anytime. Anywhere.
        </footer>
      </div>
    </main>
  );
}
