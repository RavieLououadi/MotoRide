import { getRideStatusLabel, normalizeRideStatus } from "../services/rideStatus";

export default function RideStatusBadge({ status }) {
  const normalizedStatus = normalizeRideStatus(status);

  return (
    <span
      className={`ride-status ride-status--${normalizedStatus.toLowerCase()}`}
      aria-label={`Statut : ${getRideStatusLabel(normalizedStatus)}`}
    >
      {getRideStatusLabel(normalizedStatus)}
    </span>
  );
}
