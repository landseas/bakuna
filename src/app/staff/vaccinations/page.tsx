
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
  role: "public" | "health_worker" | "admin";
  health_center_id: string | null;
};

type Patient = {
  id: string;
  user_id: string;
  full_name: string;
  patient_id: string;
  date_of_birth: string;
  sex: string;
  health_center_id: string | null;
};

type Vaccine = {
  id: string;
  name: string;
  description: string | null;
  recommended_age: string | null;
  total_doses: number;
};

type HealthCenter = {
  id: string;
  name: string;
};

// Returns today's date in YYYY-MM-DD format using local time.
function getLocalDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function RecordVaccinationPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState("");

  const [patients, setPatients] = useState<Patient[]>([]);
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [healthCenters, setHealthCenters] = useState<HealthCenter[]>([]);

  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] =
    useState<Patient | null>(null);
  const [selectedVaccine, setSelectedVaccine] = useState("");

  const [doseNumber, setDoseNumber] = useState("1");
  const [dateAdministered, setDateAdministered] =
    useState(getLocalDateString());
  const [batchNumber, setBatchNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedHealthCenter, setSelectedHealthCenter] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const supabase = createClient();

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        if (!active) return;

        setUserId(authData.user.id);

        // Load staff profile.
        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, role, health_center_id")
            .eq("id", authData.user.id)
            .single();

        if (profileError || !profileData) {
          throw new Error("Unable to load your staff profile.");
        }

        if (
          profileData.role !== "health_worker" &&
          profileData.role !== "admin"
        ) {
          router.replace("/dashboard");
          return;
        }

        if (
          profileData.role === "health_worker" &&
          !profileData.health_center_id
        ) {
          throw new Error(
            "Your account is not assigned to a health center. Please contact the administrator."
          );
        }

        if (!active) return;

        setProfile(profileData);

        // Load patients visible to this staff account.
        const { data: patientData, error: patientError } =
          await supabase
            .from("patients")
            .select(
              "id, user_id, full_name, patient_id, date_of_birth, sex, health_center_id"
            )
            .order("full_name", { ascending: true });

        if (patientError) {
          throw patientError;
        }

        if (!active) return;
        setPatients(patientData ?? []);

        // Load available vaccines.
        const { data: vaccineData, error: vaccineError } =
          await supabase
            .from("vaccines")
            .select(
              "id, name, description, recommended_age, total_doses"
            )
            .order("name", { ascending: true });

        if (vaccineError) {
          throw vaccineError;
        }

        if (!active) return;
        setVaccines(vaccineData ?? []);

        // Load health centers.
        const { data: centerData, error: centerError } =
          await supabase
            .from("health_centers")
            .select("id, name")
            .order("name", { ascending: true });

        if (centerError) {
          throw centerError;
        }

        if (!active) return;
        setHealthCenters(centerData ?? []);

        // Health workers automatically use their assigned center.
        if (
          profileData.role === "health_worker" &&
          profileData.health_center_id
        ) {
          setSelectedHealthCenter(profileData.health_center_id);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vaccination data."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [router]);

  const filteredPatients = patients.filter((patient) => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) return false;

    return (
      patient.full_name.toLowerCase().includes(searchValue) ||
      patient.patient_id.toLowerCase().includes(searchValue)
    );
  });

  const currentVaccine = vaccines.find(
    (vaccine) => vaccine.id === selectedVaccine
  );

  function selectPatient(patient: Patient) {
    setSelectedPatient(patient);
    setSearch("");
    setError("");
    setSuccess("");

    if (profile?.role === "admin" && patient.health_center_id) {
      setSelectedHealthCenter(patient.health_center_id);
    } else if (profile?.role === "admin") {
      setSelectedHealthCenter("");
    }
  }

  async function saveVaccinationRecord(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!profile || !userId) {
      setError("Your staff account could not be verified.");
      return;
    }

    if (!selectedPatient) {
      setError("Please select a patient first.");
      return;
    }

    if (!selectedVaccine) {
      setError("Please select a vaccine.");
      return;
    }

    const dose = Number(doseNumber);

    if (!Number.isInteger(dose) || dose < 1) {
      setError("Please enter a valid dose number.");
      return;
    }

    if (
      currentVaccine &&
      dose > currentVaccine.total_doses
    ) {
      setError(
        `This vaccine has only ${currentVaccine.total_doses} recommended dose(s).`
      );
      return;
    }

    if (!dateAdministered) {
      setError("Please select the administration date.");
      return;
    }

    if (dateAdministered > getLocalDateString()) {
      setError("The administration date cannot be in the future.");
      return;
    }

    if (!selectedHealthCenter) {
      setError("Please select a health center.");
      return;
    }

    // Verify the health center assignment.
    if (
      profile.role === "health_worker" &&
      selectedHealthCenter !== profile.health_center_id
    ) {
      setError(
        "You can only record vaccinations under your assigned health center."
      );
      return;
    }

    if (
      profile.role === "health_worker" &&
      selectedPatient.health_center_id !== profile.health_center_id
    ) {
      setError(
        "This patient is not assigned to your health center."
      );
      return;
    }

    if (
      profile.role === "admin" &&
      selectedPatient.health_center_id &&
      selectedPatient.health_center_id !== selectedHealthCenter
    ) {
      setError(
        "The selected health center does not match this patient's assigned health center."
      );
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error: insertError } = await supabase
        .from("vaccination_records")
        .insert({
          patient_id: selectedPatient.id,
          vaccine_id: selectedVaccine,
          health_center_id: selectedHealthCenter,
          administered_by: userId,
          dose_number: dose,
          date_administered: dateAdministered,
          batch_number: batchNumber.trim() || null,
          notes: notes.trim() || null,
        });

      if (insertError) {
        throw insertError;
      }

      setSuccess(
        `Vaccination record successfully saved for ${selectedPatient.full_name}.`
      );

      // Reset form fields.
      setSelectedPatient(null);
      setSearch("");
      setSelectedVaccine("");
      setDoseNumber("1");
      setDateAdministered(getLocalDateString());
      setBatchNumber("");
      setNotes("");

      if (profile.role === "admin") {
        setSelectedHealthCenter("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the vaccination record."
      );
    } finally {
      setSaving(false);
    }
  }

  function formatDate(date: string) {
    if (!date) return "Not available";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-PH",
      {
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-medium text-teal-700">
          Loading vaccination page...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-extrabold text-teal-700">
              <BrandName />
              <span className="ml-2 text-slate-500">
                Staff Portal
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Vaccination Management
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/staff/dashboard")}
            className="rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <section>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
            Vaccination Management
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Record Vaccination
          </h2>

          <p className="mt-2 text-slate-500">
            Search for a registered patient and record an
            administered vaccine.
          </p>

          {profile?.role === "health_worker" && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Assigned Health Center:{" "}
              {healthCenters.find(
                (center) => center.id === profile.health_center_id
              )?.name ?? "Your assigned health center"}
            </p>
          )}

          {profile?.role === "admin" && (
            <p className="mt-3 text-sm font-semibold text-teal-700">
              Administrator Account
            </p>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800"
          >
            {success}
          </div>
        )}

        <form
          onSubmit={saveVaccinationRecord}
          className="mt-8 space-y-8"
        >
          {/* Patient selection */}
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">
              1. Patient Information
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Search using the patient's full name or Patient ID.
            </p>

            <div className="mt-5">
              <label
                htmlFor="patientSearch"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Search Patient
              </label>

              <input
                id="patientSearch"
                type="text"
                value={
                  selectedPatient
                    ? selectedPatient.full_name
                    : search
                }
                onChange={(event) => {
                  setSelectedPatient(null);
                  setSearch(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="Enter patient name or Patient ID..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                autoComplete="off"
              />

              {!selectedPatient && search.trim() !== "" && (
                <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                  {filteredPatients.length === 0 ? (
                    <p className="p-4 text-sm text-slate-500">
                      No matching patients found.
                    </p>
                  ) : (
                    filteredPatients.slice(0, 10).map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => selectPatient(patient)}
                        className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-teal-50"
                      >
                        <p className="font-semibold text-slate-800">
                          {patient.full_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Patient ID: {patient.patient_id}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {selectedPatient && (
              <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Selected Patient
                    </p>
                    <h4 className="mt-2 text-lg font-bold text-slate-900">
                      {selectedPatient.full_name}
                    </h4>
                    <p className="mt-1 text-sm text-slate-600">
                      Patient ID: {selectedPatient.patient_id}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPatient(null);
                      setSearch("");
                      setError("");
                    }}
                    className="text-sm font-semibold text-red-600 hover:underline"
                  >
                    Change Patient
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      Date of Birth
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {formatDate(selectedPatient.date_of_birth)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Sex</p>
                    <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                      {selectedPatient.sex || "Not available"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Vaccine details */}
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">
              2. Vaccination Details
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Enter the details of the vaccine administered.
            </p>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="vaccine"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Vaccine
                </label>

                <select
                  id="vaccine"
                  value={selectedVaccine}
                  onChange={(event) => {
                    setSelectedVaccine(event.target.value);
                    setDoseNumber("1");
                    setError("");
                  }}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="">Select a vaccine</option>
                  {vaccines.map((vaccine) => (
                    <option key={vaccine.id} value={vaccine.id}>
                      {vaccine.name}
                    </option>
                  ))}
                </select>

                {currentVaccine && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-700">
                      {currentVaccine.description ||
                        "No description available."}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Recommended Age:{" "}
                      {currentVaccine.recommended_age ||
                        "Not specified"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Recommended Total Doses:{" "}
                      {currentVaccine.total_doses}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="doseNumber"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Dose Number
                  </label>

                  <input
                    id="doseNumber"
                    type="number"
                    min="1"
                    max={currentVaccine?.total_doses || undefined}
                    value={doseNumber}
                    onChange={(event) =>
                      setDoseNumber(event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dateAdministered"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Date Administered
                  </label>

                  <input
                    id="dateAdministered"
                    type="date"
                    max={getLocalDateString()}
                    value={dateAdministered}
                    onChange={(event) =>
                      setDateAdministered(event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="batchNumber"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Batch Number
                  <span className="ml-2 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <input
                  id="batchNumber"
                  type="text"
                  value={batchNumber}
                  onChange={(event) =>
                    setBatchNumber(event.target.value)
                  }
                  placeholder="Enter vaccine batch number"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Notes
                  <span className="ml-2 font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  id="notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Add additional vaccination notes..."
                  rows={4}
                  className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>
          </section>

          {/* Health center */}
          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">
              3. Health Center
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Confirm the health center associated with this record.
            </p>

            {profile?.role === "health_worker" ? (
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  {healthCenters.find(
                    (center) =>
                      center.id === profile.health_center_id
                  )?.name ?? "Assigned Health Center"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Automatically assigned based on your staff account.
                </p>
              </div>
            ) : (
              <div className="mt-5">
                <label
                  htmlFor="healthCenter"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Select Health Center
                </label>

                <select
                  id="healthCenter"
                  value={selectedHealthCenter}
                  onChange={(event) =>
                    setSelectedHealthCenter(event.target.value)
                  }
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                >
                  <option value="">Select a health center</option>
                  {healthCenters.map((center) => (
                    <option key={center.id} value={center.id}>
                      {center.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>

          {/* Submit */}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => router.push("/staff/dashboard")}
              disabled={saving}
              className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                !selectedPatient ||
                !selectedVaccine ||
                !selectedHealthCenter
              }
              className="rounded-full bg-teal-700 px-7 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving Record..." : "Save Vaccination Record"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
