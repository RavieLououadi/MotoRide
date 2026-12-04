const assert = require("node:assert/strict");
const { createCipheriv, randomBytes } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  decodeEncryptionKey,
  generateEncryptionKey,
  validateRestoreTarget,
  verifyBackupIntegrity
} = require("../scripts/database-backup");

test("backup encryption keys must be canonical base64 for 32 bytes", () => {
  const valid = Buffer.alloc(32, 7).toString("base64");
  assert.equal(decodeEncryptionKey(valid).length, 32);
  assert.throws(() => decodeEncryptionKey(""), /32 octets/);
  assert.throws(() => decodeEncryptionKey("not-a-key"), /32 octets/);
});

test("key generation returns a fresh canonical base64 key without writing a file", () => {
  const first = generateEncryptionKey();
  const second = generateEncryptionKey();
  assert.equal(Buffer.from(first, "base64").length, 32);
  assert.equal(Buffer.from(first, "base64").toString("base64"), first);
  assert.notEqual(first, second);
});

test("restoring requires exact confirmation of a valid database name", () => {
  assert.doesNotThrow(() => validateRestoreTarget("motoride_restore", "motoride_restore"));
  assert.throws(() => validateRestoreTarget("motoride_restore", "moto_ride"));
  assert.throws(() => validateRestoreTarget("moto-ride", "moto-ride"));
});

test("backup integrity verification detects ciphertext and authentication-tag changes", async (t) => {
  const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "motoride-integrity-test-"));
  t.after(() => fs.promises.rm(directory, { recursive: true, force: true }));
  const key = Buffer.alloc(32, 19);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    Buffer.from("MOTOBK01"),
    iv,
    cipher.update("synthetic SQL payload used only for the format test"),
    cipher.final(),
    cipher.getAuthTag()
  ]);
  const backupPath = path.join(directory, "fixture.sql.enc");
  await fs.promises.writeFile(backupPath, encrypted);

  const verified = await verifyBackupIntegrity(backupPath, key);
  assert.equal(verified.sha256.length, 64);
  assert.equal(verified.size, encrypted.length);

  for (const byteIndex of [22, encrypted.length - 1]) {
    const changed = Buffer.from(encrypted);
    changed[byteIndex] ^= 0x01;
    await fs.promises.writeFile(backupPath, changed);
    await assert.rejects(verifyBackupIntegrity(backupPath, key));
  }
});
