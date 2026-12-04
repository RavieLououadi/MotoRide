import assert from "node:assert/strict";
import test from "node:test";
import { resolveApiBaseUrl } from "../src/services/api-config.js";
import { apiRequest } from "../src/services/api.js";

test("accepts HTTPS production API URLs ending in /api", () => {
  assert.equal(
    resolveApiBaseUrl("https://api.motoride.example/api/", true),
    "https://api.motoride.example/api"
  );
});

test("rejects insecure, local, malformed, or non-API production URLs", () => {
  for (const url of [
    "http://api.motoride.example/api",
    "https://localhost/api",
    "https://127.0.0.2/api",
    "https://[::1]/api",
    "https://api.motoride.example",
    "https://user:password@api.motoride.example/api",
    "https://api.motoride.example/api?key=value"
  ]) {
    assert.throws(() => resolveApiBaseUrl(url, true));
  }
});

test("retains HTTP localhost support only for development", () => {
  assert.equal(
    resolveApiBaseUrl("http://127.0.0.1:3000/api", false),
    "http://127.0.0.1:3000/api"
  );
});

test("reports an unavailable web server with its HTTP status", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 521,
    json: async () => {
      throw new SyntaxError("Response is not JSON");
    }
  });

  try {
    await assert.rejects(
      apiRequest("/auth/login", { method: "POST" }),
      /indisponible \(HTTP 521\)/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("distinguishes an unreachable API from invalid login credentials", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };

  try {
    await assert.rejects(
      apiRequest("/auth/login", { method: "POST" }),
      /serveur MotoRide est injoignable/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
