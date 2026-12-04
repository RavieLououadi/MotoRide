import assert from "node:assert/strict";
import test from "node:test";
import {
  canRequestRoute,
  canSearchAddress
} from "../src/services/locationServices.js";

test("address search is blocked until external-provider consent is given", () => {
  assert.equal(canSearchAddress(false, "Paris, France"), false);
  assert.equal(canSearchAddress(true, " Pa "), false);
  assert.equal(canSearchAddress(true, "Paris"), true);
});

test("route calculation is blocked until consent and both endpoints exist", () => {
  const depart = { latitude: 48.8, longitude: 2.3 };
  const destination = { latitude: 48.9, longitude: 2.4 };

  assert.equal(canRequestRoute(false, depart, destination), false);
  assert.equal(canRequestRoute(true, depart, null), false);
  assert.equal(canRequestRoute(true, depart, destination), true);
});
