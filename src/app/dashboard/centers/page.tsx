"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandName from "@/app/components/brand-name";
import { createClient } from "@/lib/supabase/client";
import {
  distanceInKilometers,
  findIloiloCoordinates,
  normalizeLocation,
} from "@/lib/iloilo-location";

const MAX_SEARCH_DISTANCE_KM = 20;

type HealthCenter = {
  id: string;
  name: string;
  address: string;
  municipality: string | null;
  province: string | null;
  contact_number: string | null;
  operating_hours: string | null;
  source?: "iloilo-city-directory";
};

const iloiloCityHealthCenters: HealthCenter[] = [
  {
    id: "iloilo-bo-obrero-health-center",
    name: "Bo. Obrero Health Center",
    address: "Bo. Obrero, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-lapaz-health-center",
    name: "Lapaz Health Center",
    address: "Lapaz, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-tanza-health-center",
    name: "Tanza Health Center",
    address: "Tanza, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-mandurriao-health-center",
    name: "Mandurriao Health Center",
    address: "Mandurriao, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-molo-health-center",
    name: "Molo Health Center",
    address: "Molo, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-jaro-one-health-center",
    name: "Jaro I Health Center",
    address: "Jaro, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
  {
    id: "iloilo-jaro-two-health-center",
    name: "Jaro II Health Center",
    address: "Jaro, Iloilo City",
    municipality: "Iloilo City",
    province: "Iloilo",
    contact_number: null,
    operating_hours: null,
    source: "iloilo-city-directory",
  },
];

export default function CentersPage() {
  const router = useRouter();
  const [centers, setCenters] = useState<HealthCenter[]>([]);
  const [homeAddress, setHomeAddress] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [searchedLocation, setSearchedLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCenters() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          router.replace("/login");
          return;
        }

        const metadataAddress =
          typeof user.user_metadata.address === "string"
            ? user.user_metadata.address
            : "";
        setHomeAddress(metadataAddress);
        setLocationQuery(metadataAddress);
        setSearchedLocation(metadataAddress);

        const { data, error: centersError } = await supabase
          .from("health_centers")
          .select(
            "id, name, address, municipality, province, contact_number, operating_hours"
          )
          .order("name");

        if (centersError) throw centersError;

        const registeredCenters = data ?? [];
        const registeredNames = new Set(
          registeredCenters.map((center) => normalizeLocation(center.name))
        );
        setCenters([
          ...registeredCenters,
          ...iloiloCityHealthCenters.filter(
            (center) => !registeredNames.has(normalizeLocation(center.name))
          ),
        ]);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load vaccination service locations."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCenters();
  }, [router]);

  const searchCoordinates = findIloiloCoordinates(searchedLocation);
  const measuredCenters = centers.flatMap((center) => {
    if (!searchCoordinates) return [];

    const centerCoordinates = findIloiloCoordinates(
      `${center.name}, ${center.address}, ${center.municipality ?? ""}, ${center.province ?? ""}`
    );
    if (!centerCoordinates) return [];

    const distanceKm = distanceInKilometers(
      searchCoordinates,
      centerCoordinates
    );

    return distanceKm <= MAX_SEARCH_DISTANCE_KM
      ? [{ center, distanceKm }]
      : [];
  });
  const unmeasurableCenterCount = centers.filter(
    (center) =>
      !findIloiloCoordinates(
        `${center.name}, ${center.address}, ${center.municipality ?? ""}, ${center.province ?? ""}`
      )
  ).length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-teal-700">
          Loading vaccination services...
        </p>
      </main>
    );
  }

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
          <h1 className="mt-2 text-3xl font-extrabold text-amber-500">
            Find Free Vaccination Services
          </h1>
          <p className="mt-3 text-slate-500">
            Find participating health centers matching your saved home address
            or search another location.
          </p>
        </header>

        <section className="mt-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <label
            htmlFor="location"
            className="block text-sm font-bold text-amber-500"
          >
            Search location
          </label>
          <form
            className="mt-2 flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setSearchedLocation(locationQuery);
            }}
          >
            <input
              id="location"
              type="search"
              value={locationQuery}
              onChange={(event) => setLocationQuery(event.target.value)}
              placeholder="Enter an Iloilo district or municipality"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800"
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
                    setSearchedLocation(homeAddress);
                  }}
                  className="rounded-xl border border-teal-700 px-5 py-3 font-semibold text-teal-700 hover:bg-teal-50"
                >
                  Use my saved address
                </button>
              )}
          </form>
          <p className="mt-2 text-sm text-slate-500">
            {homeAddress
              ? "Search starts with your saved residential address. Enter another Iloilo district or municipality and click Search to explore nearby services."
              : "No saved residential address was found. Enter an Iloilo district or municipality and click Search."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Results use approximate local area coordinates and a 20 km
            straight-line radius. Your address is not sent to an external
            geocoder.
          </p>
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-bold text-amber-500">
              Health centers
            </h2>
            {!error && searchCoordinates && centers.length > 0 && (
              <p className="text-sm text-slate-500">
                {measuredCenters.length}{" "}
                {measuredCenters.length === 1 ? "location" : "locations"}{" "}
                within {MAX_SEARCH_DISTANCE_KM} km (approx.)
              </p>
            )}
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          ) : centers.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-800">
                No health centers are listed yet.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Participating locations will appear here when they are added.
              </p>
            </div>
          ) : !searchedLocation.trim() ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-800">
                Enter a location to find nearby health centers.
              </p>
            </div>
          ) : !searchCoordinates ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-800">
                We couldn&apos;t estimate the distance for “{searchedLocation}”.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Include a supported Iloilo district or municipality, such as
                Iloilo City, Jaro, Pavia, or Oton.
              </p>
            </div>
          ) : measuredCenters.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold text-slate-800">
                No listed locations are within {MAX_SEARCH_DISTANCE_KM} km of
                “{searchedLocation}”.
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Try another supported Iloilo district or municipality.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {measuredCenters.map(({ center, distanceKm }) => (
                <article
                  key={center.id}
                  className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="text-3xl"
                    >
                      🏥
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-slate-900">
                        {center.name}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        {center.address}
                        {center.municipality || center.province
                          ? `, ${[center.municipality, center.province]
                              .filter(Boolean)
                              .join(", ")}`
                          : ""}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-teal-700">
                        Approximately {distanceKm.toFixed(1)} km away
                      </p>
                      {center.source === "iloilo-city-directory" && (
                        <p className="mt-2 text-xs text-slate-500">
                          Listed by the Iloilo City Government
                        </p>
                      )}
                      {center.contact_number && (
                        <p className="mt-3 text-sm">
                          <span className="font-semibold text-slate-700">
                            Contact:{" "}
                          </span>
                          <a
                            href={`tel:${center.contact_number}`}
                            className="text-teal-700 hover:underline"
                          >
                            {center.contact_number}
                          </a>
                        </p>
                      )}
                      {center.operating_hours && (
                        <p className="mt-2 text-sm text-slate-600">
                          <span className="font-semibold text-slate-700">
                            Hours:{" "}
                          </span>
                          {center.operating_hours}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {searchCoordinates && unmeasurableCenterCount > 0 && (
            <p className="mt-4 text-sm text-amber-700">
              {unmeasurableCenterCount}{" "}
              {unmeasurableCenterCount === 1 ? "location" : "locations"}{" "}
              couldn&apos;t be measured with the local area lookup and were
              excluded.
            </p>
          )}
          {measuredCenters.some(
            ({ center }) => center.source === "iloilo-city-directory"
          ) && (
            <p className="mt-4 text-sm text-slate-500">
              The{" "}
              <a
                href="https://iloilocity.gov.ph/iloilo-city-government-directory/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-teal-700 hover:underline"
              >
                official city directory
              </a>{" "}
              lists these branches but does not publish vaccination schedules,
              contact numbers, or operating hours. Please confirm details with
              the health center before visiting.
            </p>
          )}
          <p className="mt-4 text-xs text-slate-400">
            Approximate coordinates ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-600"
            >
              OpenStreetMap contributors
            </a>
            .
          </p>
        </section>

        <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500">
          © 2026 <BrandName /> Your Vaccination Records. Anytime. Anywhere.
        </footer>
      </div>
    </main>
  );
}
