export function resolveApiBaseUrl(value, isProduction) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("VITE_API_BASE_URL doit être une URL absolue valide.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const isLoopback = hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname === "::1" ||
    /^127(?:\.\d{1,3}){3}$/.test(hostname);

  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname.replace(/\/+$/, "") !== "/api"
  ) {
    throw new Error("VITE_API_BASE_URL doit cibler l'API MotoRide sous /api.");
  }

  if (
    isProduction &&
    (url.protocol !== "https:" || isLoopback)
  ) {
    throw new Error("VITE_API_BASE_URL doit utiliser une URL HTTPS de production.");
  }

  return url.toString().replace(/\/+$/, "");
}
