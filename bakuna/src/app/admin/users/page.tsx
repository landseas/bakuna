
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type UserProfile = {
  id: string;
  full_name: string;
  role: string;
  health_center_id: string | null;
  created_at: string | null;
};

type HealthCenter = {
  id: string;
  name: string;
};

type UserDraft = {
  role: "public" | "health_worker";
  health_center_id: string;
};

export default function AdminUserManagementPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({});

  const [adminName, setAdminName] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD USERS AND HEALTH CENTERS
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      const supabase = createClient();

      try {
        // 1. Verify login
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login?next=/admin/users");
          return;
        }

        // 2. Verify administrator role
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

        // 3. Retrieve registered profiles
        const { data: userData, error: usersError } =
          await supabase
            .from("profiles")
            .select(`
              id,
              full_name,
              role,
              health_center_id,
              created_at
            `)
            .order("full_name");

        if (usersError) throw usersError;

        // 4. Retrieve health centers
        const { data: centerData, error: centersError } =
          await supabase
            .from("health_centers")
            .select("id, name")
            .order("name");

        if (centersError) throw centersError;

        if (cancelled) return;

        const loadedUsers = (userData ?? []) as UserProfile[];

        setUsers(loadedUsers);
        setCenters(centerData ?? []);

        // Initialize editable values
        const initialDrafts: Record<string, UserDraft> = {};

        loadedUsers.forEach((profile) => {
          initialDrafts[profile.id] = {
            role:
              profile.role === "health_worker"
                ? "health_worker"
                : "public",
            health_center_id: profile.health_center_id ?? "",
          };
        });

        setDrafts(initialDrafts);

      } catch (err) {
        console.error("User Management Error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load user accounts."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // UPDATE DRAFT
  function updateDraft(
    id: string,
    field: keyof UserDraft,
    value: string
  ) {
    setDrafts((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }));
  }

  // SAVE USER ROLE AND HEALTH CENTER
  async function saveUser(profile: UserProfile) {
    const draft = drafts[profile.id];

    if (!draft) return;

    setError("");
    setSuccess("");

    if (
      draft.role === "health_worker" &&
      !draft.health_center_id
    ) {
      setError("Please assign a health center to this healthcare worker.");
      return;
    }

    if (
      draft.health_center_id &&
      !centers.some((center) => center.id === draft.health_center_id)
    ) {
      setError("Please select a valid health center.");
      return;
    }

    setSavingId(profile.id);

    try {
      const supabase = createClient();

      // Recheck administrator before updating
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
        throw new Error("You are not authorized to manage user accounts.");
      }

      if (profile.role === "admin") {
        throw new Error("Administrator accounts cannot be modified here.");
      }

      const newHealthCenterId =
        draft.role === "health_worker"
          ? draft.health_center_id
          : null;

      const { data: updated, error: updateError } =
        await supabase
          .from("profiles")
          .update({
            role: draft.role,
            health_center_id: newHealthCenterId,
          })
          .eq("id", profile.id)
          .neq("role", "admin")
          .select(`
            id,
            full_name,
            role,
            health_center_id,
            created_at
          `)
          .single();

      if (updateError) throw updateError;

      setUsers((previous) =>
        previous.map((item) =>
          item.id === profile.id
            ? (updated as UserProfile)
            : item
        )
      );

      setSuccess(
        `${profile.full_name}'s account has been updated successfully.`
      );

    } catch (err) {
      console.error("Account update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update user account."
      );
    } finally {
      setSavingId(null);
    }
  }

  // FILTER USERS
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return users.filter((profile) => {
      const matchesSearch =
        !term ||
        profile.full_name.toLowerCase().includes(term) ||
        profile.id.toLowerCase().includes(term);

      const matchesRole =
        filter === "all" ||
        profile.role === filter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, filter]);

  const publicCount = users.filter(
    (user) => user.role === "public"
  ).length;

  const workerCount = users.filter(
    (user) => user.role === "health_worker"
  ).length;

  const adminCount = users.filter(
    (user) => user.role === "admin"
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading user accounts...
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
            User Management
          </h1>

          <p className="mt-3 text-slate-500">
            View registered accounts and manage authorized
            healthcare worker assignments.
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
        <section className="mt-8 grid gap-5 sm:grid-cols-3">

          {[
            {
              label: "Total Accounts",
              count: users.length,
              color: "text-teal-700",
            },
            {
              label: "Public Users",
              count: publicCount,
              color: "text-blue-600",
            },
            {
              label: "Healthcare Workers",
              count: workerCount,
              color: "text-green-600",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-slate-500">
                {item.label}
              </p>

              <h2 className={`mt-2 text-3xl font-extrabold ${item.color}`}>
                {item.count}
              </h2>
            </div>
          ))}

        </section>

        {/* SEARCH AND FILTER */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <label
            htmlFor="user-search"
            className="mb-3 block font-bold text-slate-700"
          >
            Search Accounts
          </label>

          <input
            id="user-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by full name or account ID..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-teal-600"
          />

          <div className="mt-5 flex flex-wrap gap-2">

            {[
              { value: "all", label: "All Accounts" },
              { value: "public", label: "Public Users" },
              { value: "health_worker", label: "Healthcare Workers" },
              { value: "admin", label: "Administrators" },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === option.value
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-teal-50"
                }`}
              >
                {option.label}
              </button>
            ))}

          </div>
        </section>

        {/* USER TABLE */}
        <section className="mt-10">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold">
              Registered Accounts
            </h2>

            <span className="text-sm text-slate-500">
              {filteredUsers.length} results
            </span>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">

            <table className="w-full min-w-[950px] text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-4">Full Name</th>
                  <th className="px-5 py-4">Account ID</th>
                  <th className="px-5 py-4">Current Role</th>
                  <th className="px-5 py-4">Assigned Health Center</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredUsers.map((profile) => {
                  const draft = drafts[profile.id];
                  const isAdmin = profile.role === "admin";
                  const isSaving = savingId === profile.id;

                  return (
                    <tr key={profile.id} className="align-top">

                      <td className="px-5 py-5 font-semibold">
                        {profile.full_name}
                        {isAdmin && (
                          <span className="mt-1 block text-xs text-purple-600">
                            Protected administrator
                          </span>
                        )}
                      </td>

                      <td className="max-w-[180px] break-all px-5 py-5 text-xs text-slate-500">
                        {profile.id}
                      </td>

                      <td className="px-5 py-5">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          isAdmin
                            ? "bg-purple-50 text-purple-700"
                            : profile.role === "health_worker"
                            ? "bg-green-50 text-green-700"
                            : "bg-blue-50 text-blue-700"
                        }`}>
                          {profile.role.replace("_", " ")}
                        </span>

                        {!isAdmin && (
                          <select
                            value={draft?.role ?? "public"}
                            onChange={(e) =>
                              updateDraft(
                                profile.id,
                                "role",
                                e.target.value
                              )
                            }
                            className="mt-3 block w-40 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs"
                          >
                            <option value="public">Public User</option>
                            <option value="health_worker">
                              Healthcare Worker
                            </option>
                          </select>
                        )}
                      </td>

                      <td className="px-5 py-5">

                        {isAdmin ? (
                          <span className="text-xs text-slate-400">
                            Protected account
                          </span>
                        ) : (
                          <>
                            <p className="mb-2 text-xs text-slate-500">
                              Current:{" "}
                              {centers.find(
                                (center) =>
                                  center.id === profile.health_center_id
                              )?.name ?? "Not assigned"}
                            </p>

                            <select
                              value={draft?.health_center_id ?? ""}
                              onChange={(e) =>
                                updateDraft(
                                  profile.id,
                                  "health_center_id",
                                  e.target.value
                                )
                              }
                              disabled={draft?.role !== "health_worker"}
                              className="w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <option value="">
                                Select health center
                              </option>

                              {centers.map((center) => (
                                <option
                                  key={center.id}
                                  value={center.id}
                                >
                                  {center.name}
                                </option>
                              ))}
                            </select>
                          </>
                        )}

                      </td>

                      <td className="px-5 py-5">
                        {!isAdmin && (
                          <button
                            disabled={isSaving}
                            onClick={() => saveUser(profile)}
                            className="rounded-full bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : "Save Changes"}
                          </button>
                        )}
                      </td>

                    </tr>
                  );
                })}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-slate-500"
                    >
                      No matching accounts found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>

          </div>
        </section>

        {/* SECURITY NOTE */}
        <div className="mt-8 rounded-2xl border border-teal-100 bg-teal-50 p-5">

          <h3 className="font-bold text-teal-900">
            Account Security
          </h3>

          <p className="mt-2 text-sm leading-6 text-teal-800">
            Administrator accounts are protected from modification
            through this page. User passwords are never displayed.
            Only authorized administrators can change staff roles
            and health center assignments.
          </p>

        </div>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Administrator Portal
        </footer>

      </div>
    </main>
  );
}
