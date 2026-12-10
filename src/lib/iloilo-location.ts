export type Coordinates = {
  latitude: number;
  longitude: number;
};

type LocalArea = Coordinates & {
  aliases: string[];
};

const localAreas: LocalArea[] = [
  { aliases: ["bo obrero", "barrio obrero"], latitude: 10.6962448, longitude: 122.5852556 },
  { aliases: ["jaro"], latitude: 10.7243999, longitude: 122.5573288 },
  { aliases: ["la paz", "lapaz"], latitude: 10.711746, longitude: 122.5706379 },
  { aliases: ["mandurriao"], latitude: 10.7172331, longitude: 122.5370737 },
  { aliases: ["molo"], latitude: 10.6970423, longitude: 122.5440681 },
  { aliases: ["tanza"], latitude: 10.6917619, longitude: 122.5589302 },
  { aliases: ["arevalo", "city proper", "lapuz"], latitude: 10.6921209, longitude: 122.5737518 },
  { aliases: ["ajuy"], latitude: 11.1713335, longitude: 123.0199077 },
  { aliases: ["alimodian"], latitude: 10.8167199, longitude: 122.4317369 },
  { aliases: ["anilao"], latitude: 10.9789447, longitude: 122.7511638 },
  { aliases: ["badiangan"], latitude: 10.9863355, longitude: 122.5367496 },
  { aliases: ["balasan"], latitude: 11.472018, longitude: 123.0887179 },
  { aliases: ["banate"], latitude: 11.0013359, longitude: 122.8186296 },
  { aliases: ["barotac nuevo"], latitude: 10.893967, longitude: 122.7033863 },
  { aliases: ["barotac viejo"], latitude: 11.043514, longitude: 122.8514783 },
  { aliases: ["batad"], latitude: 11.4180961, longitude: 123.1099182 },
  { aliases: ["bingawan"], latitude: 11.233264, longitude: 122.5669641 },
  { aliases: ["cabatuan"], latitude: 10.8798603, longitude: 122.4819482 },
  { aliases: ["calinog"], latitude: 11.1225175, longitude: 122.5380249 },
  { aliases: ["carles"], latitude: 11.5735531, longitude: 123.133556 },
  { aliases: ["concepcion"], latitude: 11.2147066, longitude: 123.1087513 },
  { aliases: ["dingle"], latitude: 11.0000758, longitude: 122.6717839 },
  { aliases: ["duenas"], latitude: 11.0651622, longitude: 122.6182682 },
  { aliases: ["dumangas"], latitude: 10.8215809, longitude: 122.712398 },
  { aliases: ["estancia"], latitude: 11.4560924, longitude: 123.1510998 },
  { aliases: ["guimbal"], latitude: 10.6615215, longitude: 122.3228567 },
  { aliases: ["igbaras"], latitude: 10.7166948, longitude: 122.2651213 },
  { aliases: ["janiuay"], latitude: 10.949146, longitude: 122.5019623 },
  { aliases: ["lambunao"], latitude: 11.0553435, longitude: 122.4746304 },
  { aliases: ["leganes"], latitude: 10.785528, longitude: 122.5888137 },
  { aliases: ["lemery"], latitude: 11.225827, longitude: 122.9274305 },
  { aliases: ["leon"], latitude: 10.7806107, longitude: 122.3873916 },
  { aliases: ["maasin"], latitude: 10.8908217, longitude: 122.4332818 },
  { aliases: ["miagao"], latitude: 10.6410895, longitude: 122.2355455 },
  { aliases: ["mina"], latitude: 10.9300742, longitude: 122.5742724 },
  { aliases: ["new lucena"], latitude: 10.8776999, longitude: 122.596704 },
  { aliases: ["oton"], latitude: 10.693053, longitude: 122.4782709 },
  { aliases: ["pavia"], latitude: 10.7748057, longitude: 122.5419293 },
  { aliases: ["pototan"], latitude: 10.9421197, longitude: 122.6358296 },
  { aliases: ["san dionisio"], latitude: 11.2711575, longitude: 123.0949468 },
  { aliases: ["san enrique"], latitude: 11.0724172, longitude: 122.6558905 },
  { aliases: ["san joaquin"], latitude: 10.5867556, longitude: 122.142027 },
  { aliases: ["san miguel"], latitude: 10.7814116, longitude: 122.465155 },
  { aliases: ["san rafael"], latitude: 11.1759039, longitude: 122.8283624 },
  { aliases: ["santa barbara", "sta barbara"], latitude: 10.8272815, longitude: 122.5317361 },
  { aliases: ["sara"], latitude: 11.2566801, longitude: 123.0143933 },
  { aliases: ["tigbauan"], latitude: 10.6744469, longitude: 122.3761115 },
  { aliases: ["tubungan"], latitude: 10.7653357, longitude: 122.318261 },
  { aliases: ["zarraga"], latitude: 10.8223786, longitude: 122.6095819 },
  { aliases: ["passi city", "passi"], latitude: 11.1052002, longitude: 122.6417155 },
  { aliases: ["iloilo city"], latitude: 10.6921209, longitude: 122.5737518 },
];

export function normalizeLocation(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function findIloiloCoordinates(location: string): Coordinates | null {
  const normalizedLocation = normalizeLocation(location);
  if (!normalizedLocation) return null;

  const addressSegments = location
    .split(/[,\n]/)
    .map(normalizeLocation)
    .filter(Boolean);

  const exactMatch = localAreas.find((area) =>
    area.aliases.some((alias) =>
      addressSegments.includes(normalizeLocation(alias))
    )
  );
  if (exactMatch) {
    return {
      latitude: exactMatch.latitude,
      longitude: exactMatch.longitude,
    };
  }

  const match = localAreas.find((area) =>
    area.aliases.some((alias) =>
      ` ${normalizedLocation} `.includes(` ${normalizeLocation(alias)} `)
    )
  );

  return match
    ? { latitude: match.latitude, longitude: match.longitude }
    : null;
}

export function distanceInKilometers(
  first: Coordinates,
  second: Coordinates
) {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(second.latitude - first.latitude);
  const longitudeDifference = toRadians(second.longitude - first.longitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(first.latitude)) *
      Math.cos(toRadians(second.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}
