
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  user_id: string | null;
  patient_id: string | null;
  full_name: string;
  date_of_birth: string | null;
  contact_number: string | null;
  address: string | null;
  health_center_id: string | null;
  sex: string | null;
};

type VaccinationRecord = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  health_center_id: string;
  dose_number: number;
  date_administered: string;
  batch_number: string | null;
  notes: string | null;
};

type Appointment = {
  id: string;
  patient_id: string;
  vaccine_id: string;
  health_center_id: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  notes: string | null;
};

type Lookup = {
  id: string;
  name: string;
};

export default function PatientManagementPage() {
  const router = useRouter();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] =
    useState<Patient | null>(null);

  const [workerName, setWorkerName] = useState("");
  const [healthCenterName, setHealthCenterName] = useState("");

  const [vaccinationHistory, setVaccinationHistory] =
    useState<VaccinationRecord[]>([]);
  const [appointmentHistory, setAppointmentHistory] =
    useState<Appointment[]>([]);

  const [vaccineNames, setVaccineNames] =
    useState<Record<string, string>>({});
  const [centerNames, setCenterNames] =
    useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  // LOAD PATIENTS AND STAFF INFORMATION
  useEffect(() => {
    let cancelled = false;

    async function loadPatients() {
      const supabase = createClient();

      try {
        // 1. Verify authenticated user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          router.replace("/login");
          return;
        }

        // 2. Retrieve staff profile
        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", user.id)
            .single();

        if (profileError) throw profileError;

        if (!profile) {
          throw new Error("Staff profile not found.");
        }

        // 3. Verify role
        if (
          profile.role !== "health_worker" &&
          profile.role !== "admin"
        ) {
          router.replace("/dashboard");
          return;
        }

        if (
          profile.role === "health_worker" &&
          !profile.health_center_id
        ) {
          throw new Error(
            "No health center is assigned to your account."
          );
        }

        if (cancelled) return;

        setWorkerName(profile.full_name);

        // 4. Retrieve health center
        if (profile.health_center_id) {
          const { data: center, error: centerError } =
            await supabase
              .from("health_centers")
              .select("id, name")
              .eq("id", profile.health_center_id)
              .single();

          if (centerError) throw centerError;

          if (!cancelled && center) {
            setHealthCenterName(center.name);
          }
        }

        // 5. Retrieve authorized patients
        let query = supabase
          .from("patients")
          .select(`
            id,
            user_id,
            patient_id,
            full_name,
            date_of_birth,
            contact_number,
            address,
            health_center_id,
            sex
          `)
          .order("full_name", { ascending: true });

        if (profile.role === "health_worker") {
          query = query.eq(
            "health_center_id",
            profile.health_center_id
          );
        }

        const { data, error: patientError } = await query;

        if (patientError) throw patientError;

        // 6. Retrieve vaccine names
        const { data: vaccines, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select("id, name");

        if (vaccineError) throw vaccineError;

        // 7. Retrieve health center names
        const { data: centers, error: centersError } =
          await supabase
            .from("health_centers")
            .select("id, name");

        if (centersError) throw centersError;

        if (!cancelled) {
          setPatients((data ?? []) as Patient[]);

          setVaccineNames(
            Object.fromEntries(
              (vaccines ?? []).map((v: Lookup) => [
                v.id,
                v.name,
              ])
            )
          );

          setCenterNames(
            Object.fromEntries(
              (centers ?? []).map((c: Lookup) => [
                c.id,
                c.name,
              ])
            )
          );
        }

      } catch (err) {
        console.error("Patient Management Error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load patient records."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPatients();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // SEARCH PATIENTS
  const filteredPatients = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return patients;

    return patients.filter((patient) =>
      patient.full_name.toLowerCase().includes(term) ||
      (patient.patient_id ?? "").toLowerCase().includes(term) ||
      patient.id.toLowerCase().includes(term)
    );
  }, [patients, search]);

  // FORMAT DATE
  function formatDate(date: string | null) {
    if (!date) return "Not provided";

    return new Date(date + "T00:00:00").toLocaleDateString(
      "en-PH",
      {
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  // VIEW PATIENT DETAILS AND HISTORY
  async function openPatientDetails(patient: Patient) {
    setSelectedPatient(patient);
    setVaccinationHistory([]);
    setAppointmentHistory([]);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const supabase = createClient();

      // Retrieve patient's vaccination history
      const {
        data: vaccinationData,
        error: vaccinationError,
      } = await supabase
        .from("vaccination_records")
        .select(`
          id,
          patient_id,
          vaccine_id,
          health_center_id,
          dose_number,
          date_administered,
          batch_number,
          notes
        `)
        .eq("patient_id", patient.id)
        .order("date_administered", { ascending: false });

      if (vaccinationError) throw vaccinationError;

      // Retrieve patient's appointment history
      const {
        data: appointmentData,
        error: appointmentError,
      } = await supabase
        .from("appointments")
        .select(`
          id,
          patient_id,
          vaccine_id,
          health_center_id,
          appointment_date,
          appointment_time,
          status,
          notes
        `)
        .eq("patient_id", patient.id)
        .order("appointment_date", { ascending: false });

      if (appointmentError) throw appointmentError;

      setVaccinationHistory(vaccinationData ?? []);
      setAppointmentHistory(appointmentData ?? []);

    } catch (err) {
      console.error("Patient history error:", err);

      setDetailsError(
        err instanceof Error
          ? err.message
          : "Unable to load patient history."
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading patient records...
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
            href="/health-worker"
            className="text-2xl font-extrabold text-teal-700"
          >
            BakuNa<span className="text-amber-500">!</span>
          </Link>

          <div className="text-right">
            <p className="text-sm font-bold">{workerName}</p>
            <p className="text-xs text-teal-700">
              Healthcare Worker
            </p>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* BACK BUTTON */}
        <Link
          href="/health-worker"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        {/* TITLE */}
        <section className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Healthcare Worker Portal
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Patient Management
          </h1>

          <p className="mt-3 text-slate-500">
            Search and view patient information, vaccination history,
            and appointment records.
          </p>

          {healthCenterName && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Health Center: {healthCenterName}
            </p>
          )}
        </section>

        {/* SUMMARY */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2">

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Accessible Patients
            </p>

            <h2 className="mt-2 text-3xl font-extrabold text-teal-700">
              {patients.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">
              Matching Search Results
            </p>

            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              {filteredPatients.length}
            </h2>
          </div>

        </section>

        {/* SEARCH */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">

          <label
            htmlFor="patient-search"
            className="mb-3 block font-bold text-slate-700"
          >
            Search Patient
          </label>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              🔍
            </span>

            <input
              id="patient-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name or ID..."
              className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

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

        {/* PATIENT TABLE */}
        <section className="mt-8">

          <h2 className="text-xl font-bold text-slate-900">
            Registered Patients
          </h2>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">

            <table className="w-full min-w-[750px] text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-4">Patient Name</th>
                  <th className="px-5 py-4">Patient ID</th>
                  <th className="px-5 py-4">Date of Birth</th>
                  <th className="px-5 py-4">Sex</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="hover:bg-teal-50/40"
                  >
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {patient.full_name}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {patient.patient_id || "Not assigned"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(patient.date_of_birth)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {patient.sex || "Not provided"}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openPatientDetails(patient)}
                        className="font-semibold text-teal-700 hover:underline"
                      >
                        View Details →
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredPatients.length === 0 && !error && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-slate-500"
                    >
                      No matching patient records found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>

          </div>
        </section>

        {/* PATIENT DETAILS MODAL */}
        {selectedPatient && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={() => {
              if (!detailsLoading) setSelectedPatient(null);
            }}
          >

            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-7 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >

              {/* MODAL HEADER */}
              <div className="flex items-start justify-between">

                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                    Patient Information
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold">
                    {selectedPatient.full_name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Patient ID: {selectedPatient.patient_id || selectedPatient.id}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedPatient(null)}
                  className="rounded-full px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
                  aria-label="Close patient details"
                >
                  ×
                </button>

              </div>

              {/* PERSONAL INFORMATION */}
              <section className="mt-7">

                <h3 className="text-lg font-bold text-slate-900">
                  Personal Information
                </h3>

                <div className="mt-4 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">

                  <div>
                    <p className="text-xs text-slate-500">Full Name</p>
                    <p className="mt-1 font-semibold">
                      {selectedPatient.full_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Date of Birth</p>
                    <p className="mt-1 font-semibold">
                      {formatDate(selectedPatient.date_of_birth)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Sex</p>
                    <p className="mt-1 font-semibold">
                      {selectedPatient.sex || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Contact Number</p>
                    <p className="mt-1 font-semibold">
                      {selectedPatient.contact_number || "Not provided"}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500">Address</p>
                    <p className="mt-1 font-semibold">
                      {selectedPatient.address || "Not provided"}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500">Health Center</p>
                    <p className="mt-1 font-semibold">
                      {selectedPatient.health_center_id
                        ? centerNames[selectedPatient.health_center_id] || "Not available"
                        : "Not assigned"}
                    </p>
                  </div>

                </div>
              </section>

              {detailsLoading ? (
                <div className="py-12 text-center text-sm font-semibold text-teal-700">
                  Loading vaccination and appointment history...
                </div>
              ) : (
                <>
                  {/* DETAIL ERROR */}
                  {detailsError && (
                    <div
                      role="alert"
                      className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                    >
                      {detailsError}
                    </div>
                  )}

                  {/* VACCINATION HISTORY */}
                  <section className="mt-9">

                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-lg font-bold text-slate-900">
                        Vaccination History
                      </h3>

                      <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                        {vaccinationHistory.length} records
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">

                      {vaccinationHistory.map((record) => (
                        <div
                          key={record.id}
                          className="rounded-2xl border border-slate-100 p-5"
                        >

                          <div className="flex flex-wrap items-start justify-between gap-3">

                            <div>
                              <h4 className="font-bold text-slate-900">
                                {vaccineNames[record.vaccine_id] || "Unknown vaccine"}
                              </h4>

                              <p className="mt-1 text-sm text-slate-500">
                                Dose {record.dose_number}
                              </p>
                            </div>

                            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                              Administered
                            </span>

                          </div>

                          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">

                            <div>
                              <p className="text-xs text-slate-500">
                                Date Administered
                              </p>
                              <p className="mt-1 font-medium">
                                {formatDate(record.date_administered)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Health Center
                              </p>
                              <p className="mt-1 font-medium">
                                {centerNames[record.health_center_id] || "Not available"}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Batch Number
                              </p>
                              <p className="mt-1 font-medium">
                                {record.batch_number || "Not provided"}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Notes
                              </p>
                              <p className="mt-1 font-medium">
                                {record.notes || "No additional notes"}
                              </p>
                            </div>

                          </div>

                        </div>
                      ))}

                      {vaccinationHistory.length === 0 && (
                        <div className="rounded-2xl bg-slate-50 p-7 text-center text-sm text-slate-500">
                          No vaccination records found for this patient.
                        </div>
                      )}

                    </div>
                  </section>

                  {/* APPOINTMENT HISTORY */}
                  <section className="mt-9">

                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-lg font-bold text-slate-900">
                        Appointment History
                      </h3>

                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {appointmentHistory.length} appointments
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">

                      {appointmentHistory.map((appointment) => (
                        <div
                          key={appointment.id}
                          className="rounded-2xl border border-slate-100 p-5"
                        >

                          <div className="flex flex-wrap items-start justify-between gap-3">

                            <div>
                              <h4 className="font-bold text-slate-900">
                                {vaccineNames[appointment.vaccine_id] || "Unknown vaccine"}
                              </h4>

                              <p className="mt-1 text-sm text-slate-500">
                                {formatDate(appointment.appointment_date)}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                appointment.status.toLowerCase() === "confirmed"
                                  ? "bg-blue-50 text-blue-700"
                                  : appointment.status.toLowerCase() === "completed"
                                  ? "bg-green-50 text-green-700"
                                  : appointment.status.toLowerCase() === "cancelled"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {appointment.status}
                            </span>

                          </div>

                          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">

                            <div>
                              <p className="text-xs text-slate-500">
                                Appointment Time
                              </p>
                              <p className="mt-1 font-medium">
                                {appointment.appointment_time}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Health Center
                              </p>
                              <p className="mt-1 font-medium">
                                {centerNames[appointment.health_center_id] || "Not available"}
                              </p>
                            </div>

                            <div className="sm:col-span-2">
                              <p className="text-xs text-slate-500">
                                Notes
                              </p>
                              <p className="mt-1 font-medium">
                                {appointment.notes || "No additional notes"}
                              </p>
                            </div>

                          </div>

                        </div>
                      ))}

                      {appointmentHistory.length === 0 && (
                        <div className="rounded-2xl bg-slate-50 p-7 text-center text-sm text-slate-500">
                          No appointment history found for this patient.
                        </div>
                      )}

                    </div>
                  </section>
                </>
              )}

              {/* CLOSE BUTTON */}
              <button
                onClick={() => setSelectedPatient(null)}
                disabled={detailsLoading}
                className="mt-8 w-full rounded-full bg-teal-700 py-3 font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                Close Patient Details
              </button>

            </div>
          </div>
        )}

        {/* FOOTER */}
        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
          © 2026 BakuNa! Healthcare Worker Portal
        </footer>

      </div>
    </main>
  );
}
