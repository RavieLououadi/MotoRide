export const RIDE_STATUSES = [
  { key: "DEMANDEE", label: "Demandée" },
  { key: "ACCEPTEE", label: "Acceptée" },
  { key: "EN_COURS", label: "En cours" },
  { key: "TERMINEE", label: "Terminée" },
  { key: "ANNULEE", label: "Annulée" }
];

export function normalizeRideStatus(status) {
  if (["ANNULEE_PAR_CLIENT", "ANNULEE_PAR_CONDUCTEUR"].includes(status)) {
    return "ANNULEE";
  }

  return RIDE_STATUSES.some((item) => item.key === status)
    ? status
    : "DEMANDEE";
}

export function getRideStatusLabel(status) {
  const normalizedStatus = normalizeRideStatus(status);
  return RIDE_STATUSES.find((item) => item.key === normalizedStatus)?.label
    || "Demandée";
}
