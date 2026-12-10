
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type HealthCenter = {
  id: string;
  name: string;
  address: string;
  municipality: string | null;
  province: string | null;
  contact_number: string | null;
  operating_hours: string | null;
  created_at: string | null;
};

type CenterForm = {
  name: string;
  address: string;
  municipality: string;
  province: string;
  contact_number: string;
  operating_hours: string;
};

const emptyForm: CenterForm = {
  name: "",
  address: "",
  municipality: "",
  province: "",
  contact_number: "",
  operating_hours: "",
};

export default function HealthCenterManagementPage() {
  const router = useRouter();

  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [adminName, setAdminName] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState<CenterForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD HEALTH CENTERS
  useEffect(() => {
    let cancelled = false;

    async function loadCenters() {
      const supabase = createClient();

      try {
        // Verify authenticated user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login?next=/admin/health-centers");
          return;
        }

        // Verify administrator role
        const { data: admin, error: adminError } =
          await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

        if (adminError) throw adminError;

        if (!admin || admin.role !== "admin") {
          throw new Error(
            "Access denied. Administrator privileges are required."
          );
        }

        if (cancelled) return;

        setAdminName(admin.full_name);

        // Retrieve health centers
        const { data, error: centerError } =
          await supabase
            .from("health_centers")
            .select(`
              id,
              name,
              address,
              municipality,
              province,
              contact_number,
              operating_hours,
              created_at
            `)
            .order("name");

        if (centerError) throw centerError;

        if (!cancelled) {
          setCenters(data ?? []);
        }

      } catch (err) {
        console.error("Health Center Management Error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load health centers."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCenters();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // FORM INPUT HANDLER
  function updateField(
    field: keyof CenterForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // OPEN ADD FORM
  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // OPEN EDIT FORM
  function openEditForm(center: HealthCenter) {
    setEditingId(center.id);

    setForm({
      name: center.name,
      address: center.address,
      municipality: center.municipality ?? "",
      province: center.province ?? "",
      contact_number: center.contact_number ?? "",
      operating_hours: center.operating_hours ?? "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // SAVE HEALTH CENTER
  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.address.trim()) {
      setError("Health center name and address are required.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      // Reverify administrator
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const { data: admin, error: adminError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (adminError || admin?.role !== "admin") {
        throw new Error("You are not authorized to manage health centers.");
      }

      const centerData = {
        name: form.name.trim(),
        address: form.address.trim(),
        municipality: form.municipality.trim() || null,
        province: form.province.trim() || null,
        contact_number: form.contact_number.trim() || null,
        operating_hours: form.operating_hours.trim() || null,
      };

      if (editingId) {
        // Update existing health center
        const { data, error: updateError } =
          await supabase
            .from("health_centers")
            .update(centerData)
            .eq("id", editingId)
            .select(`
              id,
              name,
              address,
              municipality,
              province,
              contact_number,
              operating_hours,
              created_at
            `)
            .single();

        if (updateError) throw updateError;

        setCenters((previous) =>
          previous.map((center) =>
            center.id === editingId ? data : center
          )
        );

        setSuccess("Health center updated successfully.");

      } else {
        // Insert new health center
        const { data, error: insertError } =
          await supabase
            .from("health_centers")
            .insert(centerData)
            .select(`
              id,
              name,
              address,
              municipality,
              province,
              contact_number,
              operating_hours,
              created_at
            `)
            .single();

        if (insertError) throw insertError;

        setCenters((previous) =>
          [...previous, data].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );

        setSuccess("New health center added successfully.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

    } catch (err) {
      console.error("Health center save error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save health center."
      );
    } finally {
      setSaving(false);
    }
  }

  // SEARCH CENTERS
  const filteredCenters = centers.filter((center) => {
    const term = search.trim().toLowerCase();

    return (
      !term ||
      center.name.toLowerCase().includes(term) ||
      center.address.toLowerCase().includes(term) ||
      (center.municipality ?? "").toLowerCase().includes(term) ||
      (center.province ?? "").toLowerCase().includes(term)
    );
  });

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading health centers...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">

      {/* HEADER */}
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link
            href="/admin"
            className="text-2xl font-extrabold text-teal-700"
          >
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="text-right">
            <p className="text-sm font-bold">{adminName}</p>
            <p className="text-xs font-semibold text-teal-700">
              Administrator
            </p>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* BACK LINK */}
        <Link
          href="/admin"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>

        {/* TITLE */}
        <section className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Platform Administration
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Health Center Management
          </h1>

          <p className="mt-3 text-slate-500">
            Add, view, and update participating BakuNa! health centers.
          </p>
        </section>

        {/* MESSAGES */}
        {error && (
          <div
            role="alert"
            className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-7 rounded-xl bg-teal-50 p-4 text-sm text-teal-800"
          >
            {success}
          </div>
        )}

        {/* SUMMARY */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2">

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Registered Health Centers
            </p>

            <h2 className="mt-2 text-3xl font-extrabold text-teal-700">
              {centers.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Matching Search Results
            </p>

            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              {filteredCenters.length}
            </h2>
          </div>

        </section>

        {/* SEARCH AND ADD */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="flex-1">
              <label
                htmlFor="center-search"
                className="mb-3 block font-bold"
              >
                Search Health Centers
              </label>

              <input
                id="center-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or location..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
              />
            </div>

            <button
              onClick={openAddForm}
              className="rounded-full bg-teal-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              + Add Health Center
            </button>

          </div>

        </section>

        {/* ADD / EDIT FORM */}
        {showForm && (
          <section className="mt-8 rounded-3xl border border-teal-100 bg-white p-7 shadow-sm">

            <h2 className="text-xl font-extrabold">
              {editingId ? "Edit Health Center" : "Add New Health Center"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Enter the official information of the health facility.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-7 grid gap-5 sm:grid-cols-2"
            >

              {/* NAME */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Health Center Name *
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Enter health center name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* ADDRESS */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Complete Address *
                </label>

                <input
                  required
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  placeholder="Enter complete address"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* MUNICIPALITY */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Municipality
                </label>

                <input
                  value={form.municipality}
                  onChange={(e) =>
                    updateField("municipality", e.target.value)
                  }
                  placeholder="Enter municipality"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* PROVINCE */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Province
                </label>

                <input
                  value={form.province}
                  onChange={(e) => updateField("province", e.target.value)}
                  placeholder="Enter province"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* CONTACT */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Contact Number
                </label>

                <input
                  type="tel"
                  value={form.contact_number}
                  onChange={(e) =>
                    updateField("contact_number", e.target.value)
                  }
                  placeholder="Enter contact number"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* OPERATING HOURS */}
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Operating Hours
                </label>

                <input
                  value={form.operating_hours}
                  onChange={(e) =>
                    updateField("operating_hours", e.target.value)
                  }
                  placeholder="e.g. Monday-Friday, 8 AM-5 PM"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
                />
              </div>

              {/* BUTTONS */}
              <div className="flex flex-wrap gap-3 sm:col-span-2">

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-teal-700 px-7 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Health Center"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setForm(emptyForm);
                  }}
                  className="rounded-full border border-slate-300 px-7 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

              </div>

            </form>
          </section>
        )}

        {/* HEALTH CENTER LIST */}
        <section className="mt-10">

          <h2 className="text-xl font-extrabold">
            Registered Health Centers
          </h2>

          <div className="mt-5 grid gap-5 md:grid-cols-2">

            {filteredCenters.map((center) => (
              <div
                key={center.id}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >

                <div className="flex items-start justify-between gap-3">

                  <div className="flex items-start gap-3">

                    <span className="text-3xl">🏥</span>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        {center.name}
                      </h3>

                      <p className="mt-2 text-sm text-slate-500">
                        {center.address}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {center.municipality || ""}
                        {center.province ? `, ${center.province}` : ""}
                      </p>
                    </div>

                  </div>

                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">

                  <p>
                    <span className="text-slate-500">Contact: </span>
                    {center.contact_number || "Not provided"}
                  </p>

                  <p>
                    <span className="text-slate-500">Operating Hours: </span>
                    {center.operating_hours || "Not provided"}
                  </p>

                </div>

                <button
                  onClick={() => openEditForm(center)}
                  className="mt-5 font-semibold text-teal-700 hover:underline"
                >
                  Edit Health Center →
                </button>

              </div>
            ))}

            {filteredCenters.length === 0 && (
              <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-slate-500 md:col-span-2">
                No matching health centers found.
              </div>
            )}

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
