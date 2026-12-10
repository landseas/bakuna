
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import LoadingScreen from "@/app/components/loading-screen";
import { createClient } from "@/lib/supabase/client";
import {
  findIloiloCoordinates,
  normalizeLocation,
} from "@/lib/iloilo-location";
import {
  findNearbyHealthCenters,
  iloiloCityHealthCenters,
  mergeLocatorHealthCenters,
  MAX_SEARCH_DISTANCE_KM,
  type HealthCenter,
} from "@/lib/health-centers";
import {
  saveMockAppointment,
  type StoredMockAppointment,
} from "@/lib/mock-appointments";

type Vaccine = {
  id: string;
  name: string;
  description: string | null;
  recommended_age: string | null;
  total_doses: number;
};

const mockVaccineCatalog: Vaccine[] = [
  {
    id: "mock-bcg",
    name: "BCG",
    description: null,
    recommended_age: null,
    total_doses: 1,
  },
  {
    id: "mock-hepatitis-b",
    name: "Hepatitis B",
    description: null,
    recommended_age: null,
    total_doses: 3,
  },
  {
    id: "mock-pentavalent",
    name: "Pentavalent",
    description: null,
    recommended_age: null,
    total_doses: 3,
  },
  {
    id: "mock-opv",
    name: "Oral Polio Vaccine (OPV)",
    description: null,
    recommended_age: null,
    total_doses: 3,
  },
  {
    id: "mock-pcv",
    name: "Pneumococcal Conjugate Vaccine (PCV)",
    description: null,
    recommended_age: null,
    total_doses: 3,
  },
  {
    id: "mock-mr",
    name: "Measles-Rubella (MR)",
    description: null,
    recommended_age: null,
    total_doses: 2,
  },
  {
    id: "mock-hpv",
    name: "Human Papillomavirus (HPV)",
    description: null,
    recommended_age: null,
    total_doses: 2,
  },
];

type AppointmentHealthCenter = HealthCenter & {
  canBookOnline: boolean;
  mockVaccines: Vaccine[];
};

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getRandomMockVaccines(vaccines: Vaccine[]) {
  const shuffledVaccines = [...(vaccines.length > 0 ? vaccines : mockVaccineCatalog)];

  for (let index = shuffledVaccines.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledVaccines[index], shuffledVaccines[randomIndex]] = [
      shuffledVaccines[randomIndex],
      shuffledVaccines[index],
    ];
  }

  const sampleSize = Math.min(
    shuffledVaccines.length,
    2 + Math.floor(Math.random() * 3)
  );
  return shuffledVaccines.slice(0, sampleSize);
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
  const [userId, setUserId] = useState("");

  const [healthCenters, setHealthCenters] = useState<
    AppointmentHealthCenter[]
  >(() =>
    iloiloCityHealthCenters.map((center) => ({
      ...center,
      canBookOnline: false,
      mockVaccines: [],
    }))
  );

  const [selectedVaccine, setSelectedVaccine] = useState("");
  const [selectedCenter, setSelectedCenter] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [searchedLocation, setSearchedLocation] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");

  const [today, setToday] = useState("");
  const searchCoordinates = findIloiloCoordinates(searchedLocation);
  const nearbyCenters = findNearbyHealthCenters(
    healthCenters,
    searchedLocation
  ).sort((first, second) => first.distanceKm - second.distanceKm);
  const availableVaccines = selectedCenter
    ? healthCenters.find((center) => center.id === selectedCenter)
        ?.mockVaccines ?? []
    : [];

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

        setUserId(user.id);

        const savedAddress =
          typeof user.user_metadata.address === "string"
            ? user.user_metadata.address
            : "";
        setHomeAddress(savedAddress);
        setLocationQuery(savedAddress);
        setSearchedLocation(savedAddress);
        setHealthCenters(
          iloiloCityHealthCenters.map((center) => ({
            ...center,
            canBookOnline: false,
            mockVaccines: getRandomMockVaccines([]),
          }))
        );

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

        // Load the patient record before optional catalog data so a catalog
        // failure cannot leave the appointment form without its patient ID.
        const { data: existingPatient, error: patientError } = await supabase
          .from("patients")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (patientError) {
          throw new Error("Unable to load your patient profile.");
        }

        let patientId = existingPatient?.id;

        if (!patientId) {
          const metadata = user.user_metadata;
          const fullName =
            typeof metadata.full_name === "string"
              ? metadata.full_name.trim()
              : "";
          const dateOfBirth =
            typeof metadata.date_of_birth === "string"
              ? metadata.date_of_birth
              : "";
          const sex = typeof metadata.sex === "string" ? metadata.sex : "";

          if (!fullName || !dateOfBirth || !sex) {
            throw new Error(
              "Your account is missing the details needed to create a patient record. Update your profile or contact your health center."
            );
          }

          const { data: createdPatient, error: createPatientError } =
            await supabase
              .from("patients")
              .insert({
                user_id: user.id,
                full_name: fullName,
                date_of_birth: dateOfBirth,
                sex,
              })
              .select("id")
              .single();

          if (createPatientError) {
            const { data: patientAfterInsert, error: retryPatientError } =
              await supabase
                .from("patients")
                .select("id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (retryPatientError) {
              throw new Error(
                `Unable to create your patient record: ${retryPatientError.message}`
              );
            }

            if (!patientAfterInsert) {
              throw new Error(
                `Unable to create your patient record: ${createPatientError.message}`
              );
            }

            patientId = patientAfterInsert.id;
          } else {
            patientId = createdPatient.id;
          }
        }

        setPatientId(patientId);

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

        const registeredCenters = centerResult.data ?? [];
        const availableVaccines = vaccineResult.data ?? [];
        const registeredIds = new Set(
          registeredCenters.map((center) => center.id)
        );
        setHealthCenters([
          ...mergeLocatorHealthCenters(registeredCenters).map((center) => ({
            ...center,
            canBookOnline: registeredIds.has(center.id),
            mockVaccines: getRandomMockVaccines(availableVaccines),
          })),
        ]);

        if (centerResult.error) {
          throw new Error("Unable to load the health center list.");
        }

        if (vaccineResult.error) {
          throw new Error("Unable to load the vaccine list.");
        }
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

  function applyLocationSearch(location: string) {
    setSearchedLocation(location.trim());
    setSelectedCenter("");
    setSelectedVaccine("");
    setErrorMessage("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (
      !selectedVaccine ||
      !selectedCenter ||
      !selectedDate ||
      !selectedTime
    ) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    const center = healthCenters.find(
      (healthCenter) => healthCenter.id === selectedCenter
    );
    if (!center) {
      setErrorMessage(
        "Please choose a health center from the nearby results."
      );
      return;
    }

    const vaccine = availableVaccines.find(
      (availableVaccine) => availableVaccine.id === selectedVaccine
    );
    if (!vaccine) {
      setErrorMessage(
        "Please choose a vaccine available at the selected health center."
      );
      return;
    }

    if (selectedDate < getLocalDate()) {
      setErrorMessage("Please select today or a future date.");
      return;
    }

    if (!center.canBookOnline || selectedVaccine.startsWith("mock-")) {
      if (!userId) {
        setErrorMessage("Your account is still loading. Please try again.");
        return;
      }

      try {
        const appointment: StoredMockAppointment = {
          id: `local-${window.crypto.randomUUID()}`,
          appointment_date: selectedDate,
          appointment_time: selectedTime,
          status: "pending",
          vaccines: [{ name: vaccine.name }],
          health_centers: [
            { name: center.name, address: center.address },
          ],
          isLocalMock: true,
        };
        saveMockAppointment(userId, appointment);
        setSuccessMessage("Appointment added to your vaccination schedule.");
        setSelectedVaccine("");
        setSelectedDate("");
        setSelectedTime("");
        setNotes("");
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to add this appointment to your schedule."
        );
      }
      return;
    }

    if (!patientId) {
      setErrorMessage(
        "No patient record is linked to your account. Refresh the page, or contact your health center if this continues."
      );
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
    return <LoadingScreen />;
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
          <h1 className="text-3xl font-bold text-amber-500">
            Book an Appointment
          </h1>
          <p className="mt-2 text-gray-600">
            Request a vaccination appointment at your preferred health center.
          </p>
        </div>

        {/* Appointment form */}
        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Search location */}
            <div>
              <label
                htmlFor="appointmentLocation"
                className="mb-2 block text-sm font-semibold text-teal-700"
              >
                Search location
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="appointmentLocation"
                  type="search"
                  value={locationQuery}
                  onChange={(event) => setLocationQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyLocationSearch(locationQuery);
                    }
                  }}
                  placeholder="Enter an Iloilo district or municipality"
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
                <button
                  type="button"
                  onClick={() => applyLocationSearch(locationQuery)}
                  className="rounded-lg bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800"
                >
                  Search
                </button>
                {homeAddress &&
                  normalizeLocation(locationQuery) !==
                    normalizeLocation(homeAddress) && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocationQuery(homeAddress);
                        applyLocationSearch(homeAddress);
                      }}
                      className="rounded-lg border border-teal-700 px-5 py-3 font-semibold text-teal-700 hover:bg-teal-50"
                    >
                      Use my saved address
                    </button>
                  )}
              </div>

              <p className="mt-2 text-sm text-gray-500">
                {homeAddress
                  ? "Results start with your saved address. Search another supported Iloilo location to find nearby centers."
                  : "Search a supported Iloilo district or municipality to find nearby centers."}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Results show centers within {MAX_SEARCH_DISTANCE_KM} km,
                nearest first. Your address is not sent to an external
                geocoder.
              </p>
            </div>

            {/* Health Center */}
            <div>
              <label
                htmlFor="healthCenter"
                className="mb-2 block text-sm font-semibold text-teal-700"
              >
                Select Health Center{" "}
                <span className="text-red-500">*</span>
              </label>

              <select
                id="healthCenter"
                value={selectedCenter}
                onChange={(event) => {
                  setSelectedCenter(event.target.value);
                  setSelectedVaccine("");
                }}
                disabled={nearbyCenters.length === 0}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">
                  {!searchedLocation.trim()
                    ? "Search for a location first"
                    : !searchCoordinates
                      ? "Enter a supported Iloilo location"
                      : nearbyCenters.length === 0
                        ? "No centers found nearby"
                        : "Choose a health center"}
                </option>
                {nearbyCenters.map(({ center, distanceKm }) => (
                  <option
                    key={center.id}
                    value={center.id}
                  >
                    {center.name} - {center.address} (
                    {distanceKm.toFixed(1)} km)
                  </option>
                ))}
              </select>

              {!searchedLocation.trim() ? (
                <p className="mt-2 text-sm text-gray-500">
                  Enter a location to see nearby health centers.
                </p>
              ) : !searchCoordinates ? (
                <p className="mt-2 text-sm text-gray-500">
                  We couldn&apos;t estimate the distance for that location.
                  Search an Iloilo district or municipality supported by the
                  locator.
                </p>
              ) : nearbyCenters.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">
                  No locator health centers were found within{" "}
                  {MAX_SEARCH_DISTANCE_KM} km. Try another location.
                </p>
              ) : null}

            </div>

            {/* Vaccine */}
            <div>
              <label
                htmlFor="vaccine"
                className="mb-2 block text-sm font-semibold text-teal-700"
              >
                Select Vaccine <span className="text-red-500">*</span>
              </label>

              <select
                id="vaccine"
                value={selectedVaccine}
                onChange={(e) => setSelectedVaccine(e.target.value)}
                disabled={!selectedCenter || availableVaccines.length === 0}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">
                  {selectedCenter
                    ? "Choose a vaccine"
                    : "Choose a health center first"}
                </option>
                {availableVaccines.map((vaccine) => (
                  <option key={vaccine.id} value={vaccine.id}>
                    {vaccine.name}
                  </option>
                ))}
              </select>

              {selectedCenter &&
                (availableVaccines.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-500">
                    No vaccine options are assigned to this center yet.
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-gray-500">
                    Demo availability only: these sample vaccine options are
                    not live inventory. Please confirm availability with the
                    health center.
                  </p>
                ))}
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="appointmentDate"
                  className="mb-2 block text-sm font-semibold text-teal-700"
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
                className="mb-2 block text-sm font-semibold text-teal-700"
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
                    href="/dashboard/schedule"
                    className="font-semibold underline"
                  >
                    View Vaccination Schedule
                  </Link>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={
                submitting ||
                availableVaccines.length === 0 ||
                nearbyCenters.length === 0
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
