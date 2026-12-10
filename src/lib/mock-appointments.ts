export type AppointmentStatus =
  | "pending"
  | "approved"
  | "completed"
  | "cancelled"
  | "rejected";

export type StoredMockAppointment = {
  id: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  vaccines: { name: string }[];
  health_centers: { name: string; address: string }[];
  isLocalMock: true;
};

const appointmentStatuses: AppointmentStatus[] = [
  "pending",
  "approved",
  "completed",
  "cancelled",
  "rejected",
];

function isNamedList(
  value: unknown,
  requireAddress: boolean
): value is { name: string; address?: string }[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        "name" in item &&
        typeof item.name === "string" &&
        (!requireAddress ||
          ("address" in item && typeof item.address === "string"))
    )
  );
}

function isStoredMockAppointment(
  value: unknown
): value is StoredMockAppointment {
  if (typeof value !== "object" || value === null) return false;

  const appointment = value as Record<string, unknown>;
  return (
    typeof appointment.id === "string" &&
    typeof appointment.appointment_date === "string" &&
    typeof appointment.appointment_time === "string" &&
    appointmentStatuses.some((status) => status === appointment.status) &&
    appointment.isLocalMock === true &&
    isNamedList(appointment.vaccines, false) &&
    isNamedList(appointment.health_centers, true)
  );
}

function getStorageKey(userId: string) {
  return `bakuna:mock-appointments:${userId}`;
}

export function getMockAppointments(userId: string): StoredMockAppointment[] {
  if (typeof window === "undefined") return [];

  const stored = window.localStorage.getItem(getStorageKey(userId));
  if (!stored) return [];

  const parsed: unknown = JSON.parse(stored);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(isStoredMockAppointment)
  ) {
    throw new Error("Saved appointment data is invalid.");
  }

  return parsed;
}

export function saveMockAppointment(
  userId: string,
  appointment: StoredMockAppointment
) {
  if (typeof window === "undefined") {
    throw new Error("Appointments can only be saved in a browser.");
  }

  const appointments = getMockAppointments(userId);
  window.localStorage.setItem(
    getStorageKey(userId),
    JSON.stringify([...appointments, appointment])
  );
}

export function updateMockAppointmentStatus(
  userId: string,
  appointmentId: string,
  status: AppointmentStatus
) {
  if (typeof window === "undefined") {
    throw new Error("Appointments can only be updated in a browser.");
  }

  const appointments = getMockAppointments(userId);
  let found = false;
  const updatedAppointments = appointments.map((appointment) => {
    if (appointment.id !== appointmentId) return appointment;
    found = true;
    return { ...appointment, status };
  });

  if (!found) {
    throw new Error("The saved appointment could not be found.");
  }

  window.localStorage.setItem(
    getStorageKey(userId),
    JSON.stringify(updatedAppointments)
  );
}
