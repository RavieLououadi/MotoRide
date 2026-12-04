const euroFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR"
});

function isValue(value) {
  return value !== null && value !== undefined && value !== "";
}

export function formatDistance(value) {
  if (!isValue(value) || !Number.isFinite(Number(value))) return "Non renseignée";
  return `${Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} km`;
}

export function formatMinutes(value) {
  if (!isValue(value) || !Number.isFinite(Number(value))) return "Non renseignée";
  return `${Math.round(Number(value))} min`;
}

export function formatEuro(value) {
  if (!isValue(value) || !Number.isFinite(Number(value))) return "Non renseigné";
  return euroFormatter.format(Number(value));
}

export function formatDateTime(value) {
  if (!value) return "Non renseignée";
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}
