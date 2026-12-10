
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";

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
  address: string;
  municipality: string | null;
  province: string | null;
  contact_number: string | null;
  operating_hours: string | null;
};

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [isParent, setIsParent] = useState(false);
  const [patientId, setPatientId] = useState("");

  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [healthCenters, setHealthCenters] = useState<HealthCenter[]>([]);

  const [selectedVaccine, setSelectedVaccine] = useState("");
  const [selectedCenter, setSelectedCenter] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");

  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(getLocalDate());

    async function loadPage() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        // Get the user's account type.
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("account_type")
          .eq("id", user.id)
          .single();

        if (profileError) {
          throw new Error("Unable to load your account information.");
        }

        if (profile.account_type === "parent") {
          setIsParent(true);
          return;
        }

        // Get the patient's record connected to this account.
        const { data: patient, error: patientError } = await supabase
          .from("patients")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (patientError) {
          throw new Error("Unable to load your patient profile.");
        }

        if (!patient) {
          throw new Error(
            "Your patient record could not be found. Please contact your health center."
          );
        }

        setPatientId(patient.id);

        // Load available vaccines and health centers.
        const [vaccineResult, centerResult] = await Promise.all([
          supabase
            .from("vaccines")
            .select(
              "id, name, description, recommended_age, total_doses"
            )
            .order("name"),

          supabase
            .from("health_centers")
            .select(
              "id, name, address, municipality, province, contact_number, operating_hours"
            )
            .order("name"),
        ]);

        if (vaccineResult.error) {
          throw new Error("Unable to load the vaccine list.");
        }

        if (centerResult.error) {
          throw new Error("Unable to load the health center list.");
        }

        setVaccines(vaccineResult.data ?? []);
        setHealthCenters(centerResult.data ?? []);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Something went wrong while loading the page."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPage();
  }, [router, supabase]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!patientId) {
      setErrorMessage("Your patient profile is not available.");
      return;
    }

    if (
      !selectedVaccine ||
      !selectedCenter ||
      !selectedDate ||
      !selectedTime
    ) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (selectedDate < getLocalDate()) {
      setErrorMessage("Please select today or a future date.");
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("appointments").insert({
        patient_id: patientId,
        vaccine_id: selectedVaccine,
        health_center_id: selectedCenter,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        status: "pending",
        notes: notes.trim() || null,
      });

      if (error) {
        throw error;
      }

      setSuccessMessage(
        "Your appointment request has been submitted! Please wait for the health center to review and respond to your request."
      );

      setSelectedVaccine("");
      setSelectedCenter("");
      setSelectedDate("");
      setSelectedTime("");
      setNotes("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit your appointment request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading appointment form...</p>
      </main>
    );
  }

  if (isParent) {
    return (
      <main className="min-h-screen bg-gray-50 px-6 py-12">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="mb-3 text-2xl font-bold text-gray-800">
            Appointment Booking
          </h1>
          <p className="mb-6 text-gray-600">
            Appointment booking for parent accounts is not yet available.
            Please check back once patient profiles for children have been
            implemented.
          </p>
          <Link
            href="/dashboard"
            className="inline-block rounded-lg bg-teal-600 px-6 py-3 font-medium text-white hover:bg-teal-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        {/* Back navigation */}
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          ← Back to Dashboard
        </Link>

        {/* Page heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-600">
            <BrandName />
          </p>
          <h1 className="text-3xl font-bold text-gray-900">
            Book an Appointment
          </h1>
          <p className="mt-2 text-gray-600">
            Request a vaccination appointment at your preferred health center.
          </p>
        </div>

        {/* Appointment form */}
        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Vaccine */}
            <div>
              <label
                htmlFor="vaccine"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Select Vaccine <span className="text-red-500">*</span>
              </label>

              <select
                id="vaccine"
                value={selectedVaccine}
                onChange={(e) => setSelectedVaccine(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Choose a vaccine</option>
                {vaccines.map((vaccine) => (
                  <option key={vaccine.id} value={vaccine.id}>
                    {vaccine.name}
                  </option>
                ))}
              </select>

              {vaccines.length === 0 && (
                <p className="mt-2 text-sm text-gray-500">
                  No vaccines are currently listed.
                </p>
              )}
            </div>

            {/* Health Center */}
            <div>
              <label
                htmlFor="healthCenter"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Select Health Center{" "}
                <span className="text-red-500">*</span>
              </label>

              <select
                id="healthCenter"
                value={selectedCenter}
                onChange={(e) => setSelectedCenter(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Choose a health center</option>
                {healthCenters.map((center) => (
                  <option key={center.id} value={center.id}>
                    {center.name} - {center.address}
                  </option>
                ))}
              </select>

              {healthCenters.length === 0 && (
                <p className="mt-2 text-sm text-gray-500">
                  No health centers are currently listed.
                </p>
              )}
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="appointmentDate"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Preferred Date <span className="text-red-500">*</span>
                </label>

                <input
                  id="appointmentDate"
                  type="date"
                  value={selectedDate}
                  min={today}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label
                  htmlFor="appointmentTime"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Preferred Time <span className="text-red-500">*</span>
                </label>

                <input
                  id="appointmentTime"
                  type="time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>
            </div>

            <p className="text-sm text-gray-500">
              Your selected date and time are preferences. The health center
              must review and approve your request before the appointment is
              confirmed.
            </p>

            {/* Additional Notes */}
            <div>
              <label
                htmlFor="notes"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Additional Notes{" "}
                <span className="font-normal text-gray-400">(Optional)</span>
              </label>

              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Add any information you would like the health center to know..."
                className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                {successMessage}
                <div className="mt-3">
                  <Link
                    href="/dashboard"
                    className="font-semibold underline"
                  >
                    Return to Dashboard
                  </Link>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={
                submitting ||
                vaccines.length === 0 ||
                healthCenters.length === 0
              }
              className="w-full rounded-lg bg-teal-600 px-6 py-3 font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {submitting ? "Submitting Request..." : "Submit Appointment Request"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-gray-500">
          Need help? Contact your preferred health center for assistance.
        </p>
      </div>
    </main>
  );
}
