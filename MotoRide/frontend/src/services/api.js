
import { resolveApiBaseUrl } from "./api-config.js";

const DEVELOPMENT_API_URL = "http://127.0.0.1:3000/api";
const configuredApiUrl =
  import.meta.env?.VITE_API_BASE_URL || DEVELOPMENT_API_URL;

export const API_BASE_URL = resolveApiBaseUrl(
  configuredApiUrl,
  import.meta.env?.PROD || false
);
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export function getProfilePhotoUrl(photoPath) {
  if (typeof photoPath === "string" && photoPath.startsWith("blob:")) {
    return photoPath;
  }

  if (typeof photoPath !== "string" || !photoPath.startsWith("/uploads/profiles/")) {
    return "";
  }

  return `${API_ORIGIN}${photoPath}`;
}

export async function apiRequest(
  endpoint,
  options = {},
  token = null
) {
  const headers = {
    ...options.headers
  };

  // Ne pas imposer JSON lorsque le corps contient des fichiers
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] =
      headers["Content-Type"] || "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        ...options,
        headers
      }
    );
  } catch {
    throw new Error(
      "Le serveur MotoRide est injoignable. Vérifiez votre connexion et réessayez."
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message || (
        response.status === 521
          ? "Le serveur MotoRide est momentanément indisponible (HTTP 521). Réessayez plus tard."
          : `Le serveur MotoRide a répondu avec une erreur (HTTP ${response.status}).`
      )
    );
  }

  return data;
}
