import {
  distanceInKilometers,
  findIloiloCoordinates,
  normalizeLocation,
} from "./iloilo-location";

export const MAX_SEARCH_DISTANCE_KM = 20;

export type HealthCenter = {
  id: string;
  name: string;
  address: string;
  municipality: string | null;
  province: string | null;
  contact_number: string | null;
  operating_hours: string | null;
  source?: "iloilo-city-directory";
};

export const iloiloCityHealthCenters: HealthCenter[] = [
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

export function mergeLocatorHealthCenters(
  registeredCenters: HealthCenter[]
): HealthCenter[] {
  const registeredNames = new Set(
    registeredCenters.map((center) => normalizeLocation(center.name))
  );

  return [
    ...registeredCenters,
    ...iloiloCityHealthCenters.filter(
      (center) => !registeredNames.has(normalizeLocation(center.name))
    ),
  ];
}

export function findNearbyHealthCenters<T extends HealthCenter>(
  healthCenters: T[],
  location: string
) {
  const searchCoordinates = findIloiloCoordinates(location);
  if (!searchCoordinates) return [];

  return healthCenters.flatMap((center) => {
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
}
