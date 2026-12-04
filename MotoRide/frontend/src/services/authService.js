
import { apiRequest } from "./api";

// Authentification
export async function login(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password
    })
  });
}

// Inscription
export async function register(userData) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(userData)
  });
}

export async function verifyEmail(token) {
  return apiRequest("/auth/email/verify", {
    method: "POST",
    body: JSON.stringify({ token })
  });
}

export async function resendVerification(email) {
  return apiRequest("/auth/email/resend", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export async function requestPasswordReset(email) {
  return apiRequest("/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export async function resetPassword(token, password) {
  return apiRequest("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ token, password })
  });
}
