
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [accountType, setAccountType] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();

      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email ?? "");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select(
          "full_name, account_type, date_of_birth, sex, contact_number, address"
        )
        .eq("id", user.id)
        .single();

      if (profileError) {
        setError("Unable to load your profile.");
        setLoading(false);
        return;
      }

      setFullName(data.full_name ?? "");
      setAccountType(data.account_type ?? "");
      setDateOfBirth(data.date_of_birth ?? "");
      setSex(data.sex ?? "");
      setContactNumber(data.contact_number ?? "");
      setAddress(data.address ?? "");

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          date_of_birth: dateOfBirth || null,
          sex: sex || null,
          contact_number: contactNumber.trim() || null,
          address: address.trim() || null,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      setMessage("Your profile has been updated successfully!");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your profile...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">

      <div className="mx-auto max-w-3xl">

        <Link href="/dashboard" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Back to Dashboard
        </Link>

        <div className="mt-6 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-10">

          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
              Account Settings
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
              My Personal Profile
            </h1>

            <p className="mt-3 text-slate-500">
              Manage your personal information and contact details.
            </p>
          </div>

          <div className="mt-8 flex items-center gap-4 rounded-2xl bg-teal-50 p-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-2xl font-bold text-white">
              {fullName.charAt(0).toUpperCase() || "U"}
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                {fullName || "Your Name"}
              </h2>
              <p className="text-sm text-slate-600">
                {accountType === "parent"
                  ? "Parent / Guardian Account"
                  : "Individual Account"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-8 space-y-6">

            <div>
              <h3 className="mb-5 text-lg font-bold text-slate-900">
                Personal Information
              </h3>

              <div className="space-y-4">

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Full Name
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    type="text"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Email Address
                  </label>
                  <input
                    value={email}
                    readOnly
                    type="email"
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-slate-500"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Your registered email is managed through account settings.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Sex
                  </label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  >
                    <option value="">Select an option</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="mb-5 text-lg font-bold text-slate-900">
                Contact Information
              </h3>

              <div className="space-y-4">

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Contact Number
                  </label>
                  <input
                    type="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="e.g. 09XXXXXXXXX"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Residential Address
                  </label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter your complete address"
                    className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>

              </div>
            </div>

            {message && (
              <p role="status" className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
                {message}
              </p>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-teal-700 px-8 py-3 font-bold text-white transition hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <Link
                href="/dashboard"
                className="rounded-full border border-slate-300 px-8 py-3 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </Link>
            </div>

          </form>

        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </p>

      </div>
    </main>
  );
}
