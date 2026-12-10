INSERT INTO public.health_centers (
  name,
  address,
  municipality,
  province,
  contact_number,
  operating_hours
)
SELECT
  seed.name,
  seed.address,
  seed.municipality,
  seed.province,
  seed.contact_number,
  seed.operating_hours
FROM (
  VALUES
    (
      'Bo. Obrero Health Center',
      'Bo. Obrero, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Lapaz Health Center',
      'Lapaz, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Tanza Health Center',
      'Tanza, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Mandurriao Health Center',
      'Mandurriao, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Molo Health Center',
      'Molo, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Jaro I Health Center',
      'Jaro, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    ),
    (
      'Jaro II Health Center',
      'Jaro, Iloilo City',
      'Iloilo City',
      'Iloilo',
      NULL::text,
      NULL::text
    )
) AS seed (
  name,
  address,
  municipality,
  province,
  contact_number,
  operating_hours
)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.health_centers AS existing
  WHERE lower(trim(existing.name)) = lower(trim(seed.name))
);
