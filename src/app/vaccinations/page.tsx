
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Patient = {
  id: string;
  full_name: string;
  patient_id: string;
  relationship: "You" | "Family account";
};

type FamilyAccessRequest = {
  id: string;
  requester_patient_id: string;
  target_patient_id: string;
  status: string;
  requester_full_name: string;
  requester_public_patient_id: string;
  target_full_name: string;
  target_public_patient_id: string;
};

type VaccineInfo = {
  id: string;
  name: string;
  description: string | null;
  recommended_age: string | null;
  total_doses: number | null;
};

type HealthCenterInfo = {
  id: string;
  name: string;
};

type RawVaccinationRecord = {
  id: string;
  vaccine_id: string;
  health_center_id: string | null;
  dose_number: number;
  date_administered: string | null;
  batch_number: string | null;
  notes: string | null;
};

type VaccinationRecord = RawVaccinationRecord & {
  vaccine: VaccineInfo | null;
  health_center_name: string | null;
};

export default function VaccinationsPage() {
  const router = useRouter();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [records, setRecords] = useState<VaccinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState("");

  // Load the current account and its approved family connections.
  useEffect(() => {
    let active = true;

    async function loadPatients() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: ownPatient, error: patientError } =
          await supabase
            .from("patients")
            .select("id, full_name, patient_id")
            .eq("user_id", user.id)
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle();

        if (!active) return;

        if (patientError) {
          setError(patientError.message);
          return;
        }

        if (!ownPatient) {
          setPatients([]);
          return;
        }

        const patientList: Patient[] = [
          {
            id: ownPatient.id,
            full_name: ownPatient.full_name,
            patient_id: ownPatient.patient_id,
            relationship: "You",
          },
        ];

        // Retrieve family requests involving the current account.
        const { data: familyRequests, error: familyError } =
          await supabase.rpc("get_family_access_requests");

        if (!active) return;

        if (familyError) {
          setError(
            "Your account was loaded, but family connections could not be retrieved: " +
              familyError.message
          );
        } else {
          const requests =
            (familyRequests ?? []) as FamilyAccessRequest[];

          const addedPatientIds = new Set<string>([ownPatient.id]);

          for (const request of requests) {
            if (request.status !== "approved") continue;

            let familyPatient: Patient | null = null;

            if (request.requester_patient_id === ownPatient.id) {
              familyPatient = {
                id: request.target_patient_id,
                full_name: request.target_full_name,
                patient_id: request.target_public_patient_id,
                relationship: "Family account",
              };
            } else if (
              request.target_patient_id === ownPatient.id
            ) {
              familyPatient = {
                id: request.requester_patient_id,
                full_name: request.requester_full_name,
                patient_id: request.requester_public_patient_id,
                relationship: "Family account",
              };
            }

            if (
              familyPatient &&
              !addedPatientIds.has(familyPatient.id)
            ) {
              patientList.push(familyPatient);
              addedPatientIds.add(familyPatient.id);
            }
          }
        }

        if (!active) return;

        setPatients(patientList);
        setSelectedPatient(patientList[0].id);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load patient information."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPatients();

    return () => {
      active = false;
    };
  }, [router]);

  // Load vaccination records for the selected account.
  useEffect(() => {
    let active = true;

    async function loadRecords() {
      if (!selectedPatient) {
        setRecords([]);
        setRecordsLoading(false);
        return;
      }

      setRecordsLoading(true);
      setError("");

      try {
        const supabase = createClient();

        const { data, error: recordsError } = await supabase
          .from("vaccination_records")
          .select(`
            id,
            vaccine_id,
            health_center_id,
            dose_number,
            date_administered,
            batch_number,
            notes
          `)
          .eq("patient_id", selectedPatient)
          .order("date_administered", {
            ascending: false,
            nullsFirst: false,
          });

        if (!active) return;

        if (recordsError) {
          setError(recordsError.message);
          setRecords([]);
          return;
        }

        const rawRecords =
          (data ?? []) as RawVaccinationRecord[];

        if (rawRecords.length === 0) {
          setRecords([]);
          return;
        }

        // Get related vaccine and health center information.
        const vaccineIds = [
          ...new Set(
            rawRecords.map((record) => record.vaccine_id)
          ),
        ];

        const healthCenterIds = [
          ...new Set(
            rawRecords
              .map((record) => record.health_center_id)
              .filter((id): id is string => id !== null)
          ),
        ];

        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select(
              "id, name, description, recommended_age, total_doses"
            )
            .in("id", vaccineIds);

        if (!active) return;

        if (vaccineError) {
          setError(vaccineError.message);
          setRecords([]);
          return;
        }

        let healthCenterData: HealthCenterInfo[] = [];

        if (healthCenterIds.length > 0) {
          const {
            data,
            error: healthCenterError,
          } = await supabase
            .from("health_centers")
            .select("id, name")
            .in("id", healthCenterIds);

          if (!active) return;

          if (healthCenterError) {
            setError(healthCenterError.message);
            setRecords([]);
            return;
          }

          healthCenterData = (data ??
            []) as HealthCenterInfo[];
        }

        const vaccineMap = new Map(
          ((vaccineData ?? []) as VaccineInfo[]).map(
            (vaccine) => [vaccine.id, vaccine]
          )
        );

        const healthCenterMap = new Map(
          healthCenterData.map(
            (center) => [center.id, center.name]
          )
        );

        const enrichedRecords: VaccinationRecord[] =
          rawRecords.map((record) => ({
            ...record,
            vaccine:
              vaccineMap.get(record.vaccine_id) ?? null,
            health_center_name: record.health_center_id
              ? healthCenterMap.get(
                  record.health_center_id
                ) ?? null
              : null,
          }));

        if (!active) return;

        setRecords(enrichedRecords);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vaccination records."
        );
        setRecords([]);
      } finally {
        if (active) {
          setRecordsLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      active = false;
    };
  }, [selectedPatient]);

  function formatDate(date: string | null) {
    if (!date) return "Not recorded";

    return new Date(date + "T00:00:00").toLocaleDateString(
      "en-PH",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-teal-50">
        <p className="font-semibold text-teal-700">
          Loading vaccination records...
        </p>
      </main>
    );
  }

  const selectedPatientName = patients.find(
    (patient) => patient.id === selectedPatient
  )?.full_name;

  const differentVaccines = new Set(
    records.map((record) => record.vaccine_id)
  ).size;

  const latestVaccination = records.find(
    (record) => record.date_administered
  )?.date_administered;

  const selectedPatientInfo = patients.find(
    (patient) => patient.id === selectedPatient
  );

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-teal-700 hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <header className="mt-7">
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Digital Immunization Records
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            My Vaccination Records
          </h1>

          <p className="mt-3 text-slate-500">
            View your vaccination history and monitor your immunization
            records.
          </p>
        </header>

        {/* PATIENT SELECTOR */}
        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <label
            htmlFor="patient"
            className="mb-3 block text-sm font-bold text-slate-700"
          >
            Select Patient
          </label>

          {patients.length > 0 ? (
            <>
              <select
                id="patient"
                value={selectedPatient}
                onChange={(e) =>
                  setSelectedPatient(e.target.value)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none focus:border-teal-600 sm:max-w-md"
              >
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.full_name} ({patient.relationship})
                  </option>
                ))}
              </select>

              {selectedPatientInfo && (
                <p className="mt-3 text-xs text-slate-500">
                  Patient ID: {selectedPatientInfo.patient_id}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-600">
              No patient profile was found for your account. Please check
              your account registration or contact your administrator.
            </p>
          )}

          {patients.length > 1 && (
            <p className="mt-3 text-xs text-slate-500">
              You can also view records of your approved linked family
              accounts.
            </p>
          )}
        </section>

        {/* SUMMARY CARDS */}
        <section className="mt-6 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">💉</span>
            <p className="mt-4 text-sm text-slate-500">
              Total Recorded Doses
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
              {records.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">🛡️</span>
            <p className="mt-4 text-sm text-slate-500">
              Different Vaccines Received
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-teal-700">
              {differentVaccines}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <span className="text-3xl">📅</span>
            <p className="mt-4 text-sm text-slate-500">
              Latest Vaccination
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900">
              {latestVaccination
                ? formatDate(latestVaccination)
                : "No records"}
            </h2>
          </div>
        </section>

        {/* VACCINATION HISTORY */}
        <section className="mt-10">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Vaccination History
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {selectedPatientName
                ? `Vaccination records for ${selectedPatientName}.`
                : "Select a patient to view their records."}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {recordsLoading ? (
            <div className="mt-5 rounded-2xl bg-white p-10 text-center">
              <p className="text-teal-700">Loading records...</p>
            </div>
          ) : patients.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <h3 className="text-lg font-bold text-slate-800">
                Patient profile unavailable
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your account does not currently have a patient profile
                associated with it.
              </p>
            </div>
          ) : records.length === 0 && !error ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="text-5xl">💉</div>

              <h3 className="mt-4 text-lg font-bold text-slate-800">
                No vaccination records yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your vaccination history will appear here once an
                authorized healthcare worker records your administered
                vaccines.
              </p>

              <p className="mt-4 text-xs text-slate-400">
                Vaccination records cannot be added directly by public
                users.
              </p>
            </div>
          ) : records.length > 0 ? (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Vaccine</th>
                    <th className="px-5 py-4">Dose</th>
                    <th className="px-5 py-4">
                      Date Administered
                    </th>
                    <th className="px-5 py-4">Health Center</th>
                    <th className="px-5 py-4">Batch Number</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {record.vaccine?.name ||
                            "Unknown vaccine"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {record.vaccine?.description ||
                            "No description available"}
                        </p>

                        {record.vaccine && (
                          <p className="mt-1 text-xs text-slate-400">
                            {record.vaccine.total_doses !== null
                              ? `${record.vaccine.total_doses} total doses`
                              : "Total doses not specified"}
                            {record.vaccine.recommended_age
                              ? ` • Recommended age: ${record.vaccine.recommended_age}`
                              : ""}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        Dose {record.dose_number}
                      </td>

                      <td className="px-5 py-4">
                        {formatDate(record.date_administered)}
                      </td>

                      <td className="px-5 py-4">
                        {record.health_center_name ||
                          "Not specified"}
                      </td>

                      <td className="px-5 py-4">
                        {record.batch_number || "Not recorded"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>

        <footer className="mt-16 py-8 text-center text-xs text-slate-400">
          © 2026 <BrandName /> All rights reserved.
        </footer>
      </div>
    </main>
  );
}
