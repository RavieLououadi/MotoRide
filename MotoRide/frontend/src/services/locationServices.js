export function canSearchAddress(enabled, query) {
  return enabled && typeof query === "string" && query.trim().length >= 3;
}

export function canRequestRoute(enabled, depart, destination) {
  return Boolean(enabled && depart && destination);
}
