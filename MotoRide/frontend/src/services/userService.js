
import { apiRequest } from "./api";

// ==========================================
// 1. RÉCUPÉRER LE PROFIL
// ==========================================

export async function getProfile(token) {
  return apiRequest(
    "/users/me",
    {
      method: "GET"
    },
    token
  );
}

// ==========================================
// 2. MODIFIER LES INFORMATIONS PERSONNELLES
// ==========================================

export async function updateProfile(profileData, token) {
  return apiRequest(
    "/users/me",
    {
      method: "PATCH",
      body: JSON.stringify(profileData)
    },
    token
  );
}

export async function uploadProfilePhoto(file, token) {
  const formData = new FormData();
  formData.append("photo", file);

  return apiRequest(
    "/users/me/photo",
    {
      method: "POST",
      body: formData
    },
    token
  );
}

export async function removeProfilePhoto(token) {
  return apiRequest(
    "/users/me/photo",
    {
      method: "DELETE"
    },
    token
  );
}

// ==========================================
// 3. MODIFIER LE NUMÉRO DE PERMIS
// ==========================================

export async function updateDriverLicense(numeroPermis, token) {
  return apiRequest(
    "/users/driver/license",
    {
      method: "PATCH",
      body: JSON.stringify({
        numero_permis: numeroPermis
      })
    },
    token
  );
}

// ==========================================
// 4. MODIFIER LA DISPONIBILITÉ
// ==========================================

export async function updateDriverAvailability(disponibilite, token) {
  return apiRequest(
    "/users/driver/availability",
    {
      method: "PATCH",
      body: JSON.stringify({
        disponibilite
      })
    },
    token
  );
}
