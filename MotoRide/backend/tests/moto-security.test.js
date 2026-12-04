const assert = require("node:assert/strict");
const test = require("node:test");
const {
  matchesDocumentSignature
} = require("../src/middlewares/upload.middleware");
const rideRepository = require("../src/repositories/ride.repository");
const motoService = require("../src/services/moto.service");

function fakePool({ motoRows, updateRows }) {
  const calls = [];
  const connection = {
    async beginTransaction() { calls.push("begin"); },
    async commit() { calls.push("commit"); },
    async rollback() { calls.push("rollback"); },
    release() { calls.push("release"); },
    async execute(sql, params) {
      calls.push({ sql, params });
      if (sql.includes("FROM conducteur")) return [[{ id_conducteur: 11 }]];
      if (sql.includes("FROM course")) return [[]];
      if (sql.includes("FROM moto")) return [motoRows];
      if (sql.includes("UPDATE course")) return [{ affectedRows: updateRows }];
      assert.fail(`Unexpected SQL in test: ${sql}`);
    }
  };
  return {
    calls,
    pool: { async getConnection() { return connection; } }
  };
}

test("moto documents require matching PDF, PNG, or JPEG file signatures", () => {
  assert.equal(matchesDocumentSignature("application/pdf", Buffer.from("%PDF-1.7")), true);
  assert.equal(
    matchesDocumentSignature("image/png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    true
  );
  assert.equal(matchesDocumentSignature("image/jpeg", Buffer.from([255, 216, 255, 0])), true);
  assert.equal(matchesDocumentSignature("application/pdf", Buffer.from("not a pdf")), false);
  assert.equal(matchesDocumentSignature("image/png", Buffer.from("%PDF-")), false);
});

test("course acceptance stores the driver's approved motorcycle in one transaction", async () => {
  const { pool, calls } = fakePool({
    motoRows: [{ id_moto: 19 }],
    updateRows: 1
  });

  const result = await rideRepository.acceptRide(72, 11, pool);

  assert.deepEqual(result, { id_moto: 19 });
  assert.equal(calls[0], "begin");
  assert.equal(calls.at(-2), "commit");
  const update = calls.find((call) => call.sql?.includes("UPDATE course"));
  assert.deepEqual(update.params, [11, 19, 72]);
  assert.match(update.sql, /statut = 'DEMANDEE'/);
});

test("a driver without an approved motorcycle cannot accept a ride", async () => {
  const { pool, calls } = fakePool({ motoRows: [], updateRows: 0 });

  await assert.rejects(rideRepository.acceptRide(72, 11, pool), {
    code: "NO_APPROVED_MOTO"
  });

  test("admin motorcycle approval rejects malformed vehicle fields", async () => {
    await assert.rejects(
      motoService.validateMotoRequest(1, {
        marque: { injected: true },
        modele: "Model",
        immatriculation: "###",
        annee: 2025,
        couleur: "Noir"
      }),
      { status: 400 }
    );
  });
  assert.ok(calls.includes("rollback"));
  assert.ok(!calls.some((call) => call.sql?.includes("UPDATE course")));
});
