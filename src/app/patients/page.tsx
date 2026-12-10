
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  patient_id: string | null;
  full_name: string;
  date_of_birth: string;
  sex: string | null;
};

type FamilyRequest = {
  id: string;
  requester_patient_id: string;
  target_patient_id: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  requester?: {
    full_name: string;
    patient_id: string | null;
  };
  target?: {
    full_name: string;
    patient_id: string | null;
  };
};

type FamilyProfile = {
  full_name: string;
  patient_id: string;
  date_of_birth: string;
  sex: string | null;
};

export default function PatientsPage() {
  const router = useRouter();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [requests, setRequests] = useState<FamilyRequest[]>([]);
  const [linkedFamily, setLinkedFamily] = useState<FamilyRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [patientIdInput, setPatientIdInput] = useState("");
  const [sending, setSending] = useState(false);
  const [processingId, setProcessingId] = useState("");
  const [copiedPatientId, setCopiedPatientId] = useState(false);

  // VIEW FAMILY PROFILE STATES
  const [selectedFamilyProfile, setSelectedFamilyProfile] =
    useState<FamilyProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  // LOAD FAMILY REQUESTS
  const loadFamilyData = useCallback(async (_currentPatient: Patient) => {
    const supabase = createClient();

    const { data, error: requestError } = await supabase.rpc(
      "get_family_access_requests"
    );

    if (requestError) {
      throw new Error(requestError.message);
    }

    const enrichedRequests: FamilyRequest[] = (data || []).map(
      (request: any) => ({
        id: request.id,
        requester_patient_id: request.requester_patient_id,
        target_patient_id: request.target_patient_id,
        status: request.status,
        created_at: request.created_at,
        requester: {
          full_name: request.requester_full_name,
          patient_id: request.requester_public_patient_id,
        },
        target: {
          full_name: request.target_full_name,
          patient_id: request.target_public_patient_id,
        },
      })
    );

    setRequests(enrichedRequests);

    setLinkedFamily(
      enrichedRequests.filter((request) => request.status === "approved")
    );
  }, []);

  // LOAD LOGGED-IN PATIENT
  useEffect(() => {
    let active = true;

    async function loadPatient() {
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

        const { data, error: patientError } = await supabase
          .from("patients")
          .select("id, patient_id, full_name, date_of_birth, sex")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (patientError) {
          throw new Error(patientError.message);
        }

        if (!data) {
          throw new Error("Your patient record could not be found.");
        }

        if (!active) return;

        setPatient(data as Patient);
        await loadFamilyData(data as Patient);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load patient information."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPatient();

    return () => {
      active = false;
    };
  }, [router, loadFamilyData]);

  // COPY PATIENT ID
  async function handleCopyPatientId() {
    if (!patient?.patient_id) return;

    try {
      await navigator.clipboard.writeText(patient.patient_id);
      setCopiedPatientId(true);
      setTimeout(() => setCopiedPatientId(false), 2000);
    } catch {
      setError("Unable to copy Patient ID.");
    }
  }

  // SEND FAMILY ACCESS REQUEST
  async function handleSendRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setMessage("");

    const formattedId = patientIdInput.trim().toUpperCase();

    if (!/^BKN-\d{4}-\d{5}$/.test(formattedId)) {
      setError("Enter a valid Patient ID (example: BKN-2026-00012).");
      return;
    }

    setSending(true);

    try {
      const supabase = createClient();

      const { error: requestError } = await supabase.rpc(
        "request_family_access",
        { p_target_patient_id: formattedId }
      );

      if (requestError) {
        throw new Error(requestError.message);
      }

      setPatientIdInput("");
      setMessage("Family access request sent successfully!");

      if (patient) await loadFamilyData(patient);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send family access request."
      );
    } finally {
      setSending(false);
    }
  }

  // APPROVE OR REJECT FAMILY REQUEST
  async function handleRespond(
    requestId: string,
    decision: "approved" | "rejected"
  ) {
    setError("");
    setMessage("");
    setProcessingId(requestId);

    try {
      const supabase = createClient();

      const { error: responseError } = await supabase.rpc(
        "respond_to_family_request",
        {
          p_request_id: requestId,
          p_decision: decision,
        }
      );

      if (responseError) {
        throw new Error(responseError.message);
      }

      setMessage(
        decision === "approved"
          ? "Family access request approved."
          : "Family access request rejected."
      );

      if (patient) await loadFamilyData(patient);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process request."
      );
    } finally {
      setProcessingId("");
    }
  }

  // UNLINK FAMILY ACCOUNT
  async function handleUnlink(requestId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to unlink this family account? This will remove the connection from both accounts."
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setProcessingId(requestId);

    try {
      const supabase = createClient();

      const { error: unlinkError } = await supabase.rpc(
        "unlink_family_account",
        {
          p_request_id: requestId,
        }
      );

      if (unlinkError) {
        throw new Error(unlinkError.message);
      }

      setMessage("Family account successfully unlinked.");

      if (patient) await loadFamilyData(patient);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to unlink family account."
      );
    } finally {
      setProcessingId("");
    }
  }

  // VIEW FAMILY MEMBER PROFILE
  async function handleViewProfile(requestId: string) {
    setProfileError("");
    setSelectedFamilyProfile(null);
    setProfileLoading(true);

    try {
      const supabase = createClient();

      const { data, error: profileFetchError } = await supabase.rpc(
        "get_linked_family_profile",
        {
          p_request_id: requestId,
        }
      );

      if (profileFetchError) {
        throw new Error(profileFetchError.message);
      }

      const profile = Array.isArray(data) ? data[0] : data;

      if (!profile) {
        throw new Error("Family profile could not be found.");
      }

      setSelectedFamilyProfile(profile as FamilyProfile);
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : "Unable to load family profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  function formatDate(date: string) {
    if (!date) return "Not provided";

    return new Date(date).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function statusStyle(status: string) {
    if (status === "approved") {
      return "bg-green-50 text-green-700";
    }

    if (status === "rejected") {
      return "bg-red-50 text-red-700";
    }

    return "bg-amber-50 text-amber-700";
  }

  const incomingRequests = requests.filter(
    (request) =>
      request.target_patient_id === patient?.id &&
      request.status === "pending"
  );

  const sentRequests = requests.filter(
    (request) =>
      request.requester_patient_id === patient?.id &&
      request.status === "pending"
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading your patient information...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Patient Management
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Patient Information
          </h1>

          <p className="mt-3 text-slate-500">
            View your personal information, unique <BrandName /> Patient ID,
            and manage family access.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mt-6 rounded-2xl border border-green-100 bg-green-50 p-5 text-sm text-green-700"
          >
            {message}
          </div>
        )}

        {patient && (
          <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-3xl">
                  👤
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {patient.full_name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Individual Patient Account
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-700">
                Registered
              </span>
            </div>

            <div className="mt-7 rounded-2xl bg-teal-50 p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                Your <BrandName /> Patient ID
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="break-all text-2xl font-extrabold tracking-wide text-teal-900">
                  {patient.patient_id || "Not assigned"}
                </p>

                {patient.patient_id && (
                  <button
                    onClick={handleCopyPatientId}
                    className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-teal-700 shadow-sm hover:bg-teal-100"
                  >
                    {copiedPatientId ? "✓ Copied!" : "Copy ID"}
                  </button>
                )}
              </div>

              <p className="mt-2 text-sm text-teal-700">
                Share your Patient ID with family members who want to request
                access to your vaccination records.
              </p>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-bold text-slate-900">
                Personal Details
              </h3>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-500">Full Name</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {patient.full_name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Date of Birth</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(patient.date_of_birth)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Sex</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {patient.sex || "Not specified"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Account Type</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    Individual
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SEND FAMILY REQUEST */}
        <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
          <div className="flex items-center gap-3">
            <div className="text-3xl">👨‍👩‍👧</div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Link Family Account
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Request access to a family member's vaccination records.
              </p>
            </div>
          </div>

          <form onSubmit={handleSendRequest} className="mt-6">
            <label
              htmlFor="patientId"
              className="block text-sm font-semibold text-slate-700"
            >
              Family Member's Patient ID
            </label>

            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="patientId"
                type="text"
                value={patientIdInput}
                onChange={(e) => setPatientIdInput(e.target.value)}
                placeholder="BKN-2026-00012"
                maxLength={15}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm uppercase outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                required
              />

              <button
                type="submit"
                disabled={sending}
                className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? "Sending..." : "Send Request"}
              </button>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Enter the Patient ID of a registered BakuNa! account. The
              account holder must approve your request before you can access
              their records.
            </p>
          </form>
        </section>

        {/* INCOMING REQUESTS */}
        <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-xl font-bold text-slate-900">
            Incoming Requests
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Family members requesting access to your records.
          </p>

          <div className="mt-5 space-y-4">
            {incomingRequests.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                You don't have any pending family requests.
              </p>
            ) : (
              incomingRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-2xl border border-slate-100 p-5"
                >
                  <p className="font-bold text-slate-800">
                    {request.requester?.full_name || "Family member"}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Patient ID: {request.requester?.patient_id || "Unavailable"}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Requested on {formatDate(request.created_at)}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={() => handleRespond(request.id, "approved")}
                      disabled={processingId === request.id}
                      className="rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {processingId === request.id ? "Processing..." : "Approve"}
                    </button>

                    <button
                      onClick={() => handleRespond(request.id, "rejected")}
                      disabled={processingId === request.id}
                      className="rounded-full border border-red-200 px-5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* SENT REQUESTS */}
        <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-xl font-bold text-slate-900">
            Sent Requests
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Requests you have sent to other family members.
          </p>

          <div className="mt-5 space-y-3">
            {sentRequests.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                You haven't sent any pending requests.
              </p>
            ) : (
              sentRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-5"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {request.target?.full_name || "Family member"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Requested on {formatDate(request.created_at)}
                    </p>
                  </div>

                  <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700">
                    Pending
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* LINKED FAMILY ACCOUNTS */}
        <section className="mt-8 rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
          <h2 className="text-xl font-bold text-slate-900">
            Linked Family Accounts
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Family accounts with approved access.
          </p>

          <div className="mt-5 space-y-3">
            {linkedFamily.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                No linked family accounts yet.
              </p>
            ) : (
              linkedFamily.map((request) => {
                const isRequester =
                  request.requester_patient_id === patient?.id;

                const familyMember = isRequester
                  ? request.target
                  : request.requester;

                return (
                  <div
                    key={request.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-5"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {familyMember?.full_name || "Family member"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Patient ID: {familyMember?.patient_id || "Unavailable"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-4 py-2 text-xs font-semibold ${statusStyle(
                          request.status
                        )}`}
                      >
                        Linked
                      </span>

                      <button
                        onClick={() => handleViewProfile(request.id)}
                        disabled={profileLoading}
                        className="rounded-full bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
                      >
                        {profileLoading ? "Loading..." : "View Profile"}
                      </button>

                      <button
                        onClick={() => handleUnlink(request.id)}
                        disabled={processingId === request.id}
                        className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {processingId === request.id ? "Unlinking..." : "Unlink"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* FAMILY PROFILE MODAL */}
        {(selectedFamilyProfile || profileLoading || profileError) && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-5"
            onClick={() => {
              if (!profileLoading) {
                setSelectedFamilyProfile(null);
                setProfileError("");
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="family-profile-title"
              className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2
                  id="family-profile-title"
                  className="text-xl font-bold text-slate-900"
                >
                  Family Member Profile
                </h2>

                <button
                  onClick={() => {
                    setSelectedFamilyProfile(null);
                    setProfileError("");
                  }}
                  disabled={profileLoading}
                  aria-label="Close profile"
                  className="rounded-full px-3 py-1 text-xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
                >
                  ×
                </button>
              </div>

              {profileLoading ? (
                <p className="mt-8 text-center text-sm text-teal-700">
                  Loading family profile...
                </p>
              ) : profileError ? (
                <p
                  role="alert"
                  className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >
                  {profileError}
                </p>
              ) : selectedFamilyProfile ? (
                <>
                  <div className="mt-6 flex flex-col items-center rounded-2xl bg-teal-50 p-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-3xl">
                      👤
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900">
                      {selectedFamilyProfile.full_name}
                    </h3>

                    <p className="mt-1 text-sm font-semibold text-teal-700">
                      {selectedFamilyProfile.patient_id}
                    </p>
                  </div>

                  <div className="mt-6 space-y-5">
                    <div>
                      <p className="text-sm text-slate-500">Full Name</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedFamilyProfile.full_name}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Patient ID</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedFamilyProfile.patient_id}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Date of Birth</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDate(selectedFamilyProfile.date_of_birth)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Sex</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedFamilyProfile.sex || "Not specified"}
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        <footer className="py-10 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </footer>
      </div>
    </main>
  );
}
