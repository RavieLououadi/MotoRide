const { spawn } = require("node:child_process");
const {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes
} = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Writable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

function databaseConfiguration(env = process.env) {
  const required = ["DB_HOST", "DB_USER", "DB_NAME"];
  const missing = required.filter((name) => !env[name]);
  if (env.NODE_ENV === "production" && !env.DB_PASSWORD) {
    missing.push("DB_PASSWORD");
  }
  if (env.NODE_ENV === "production" && !env.DB_SSL_CA) {
    missing.push("DB_SSL_CA");
  }
  if (missing.length) {
    throw new Error(`Configuration MySQL manquante : ${missing.join(", ")}`);
  }
  if (!/^[A-Za-z0-9_]+$/.test(env.DB_NAME)) {
    throw new Error("DB_NAME contient des caractères non autorisés.");
  }
  const port = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT invalide.");
  }
  if (
    env.NODE_ENV === "production" &&
    (!path.isAbsolute(env.DB_SSL_CA) || !fs.existsSync(env.DB_SSL_CA))
  ) {
    throw new Error("DB_SSL_CA doit désigner un certificat CA local valide.");
  }
  return {
    host: env.DB_HOST,
    port,
    user: env.DB_USER,
    password: env.DB_PASSWORD || "",
    name: env.DB_NAME,
    sslCa: env.DB_SSL_CA || "",
    encryptionKey: decodeEncryptionKey(env.BACKUP_ENCRYPTION_KEY)
  };
}

function decodeEncryptionKey(value) {
  const key = Buffer.from(value || "", "base64");
  if (!value || key.length !== 32 || key.toString("base64") !== value) {
    throw new Error("BACKUP_ENCRYPTION_KEY doit être une clé base64 de 32 octets.");
  }
  return key;
}

function generateEncryptionKey() {
  return randomBytes(32).toString("base64");
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const { captureStdout = false, ...spawnOptions } = options;
    const child = spawn(command, args, {
      windowsHide: true,
      ...spawnOptions
    });
    const stderr = [];
    const stdout = [];
    let stderrBytes = 0;

    child.stderr.on("data", (chunk) => {
      if (stderrBytes < 4096) {
        const remaining = 4096 - stderrBytes;
        stderr.push(chunk.subarray(0, remaining));
        stderrBytes += Math.min(chunk.length, remaining);
      }
    });
    if (captureStdout) {
      child.stdout.on("data", (chunk) => stdout.push(chunk));
    }
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(captureStdout ? Buffer.concat(stdout).toString("utf8") : undefined);
        return;
      }
      reject(new Error(
        `${path.basename(command)} failed with exit code ${code}: ${Buffer.concat(stderr).toString("utf8")}`
      ));
    });
  });
}

async function createCredentialsFile(config, temporaryDirectory) {
  const credentialsPath = path.join(temporaryDirectory, "mysql.cnf");
  const escape = (value) => String(value)
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r/g, "")
    .replace(/\n/g, "");
  const contents = [
    "[client]",
    `user="${escape(config.user)}"`,
    `password="${escape(config.password)}"`,
    `host="${escape(config.host)}"`,
    `port=${config.port}`,
    ...(config.sslCa ? [
      `ssl-ca="${escape(config.sslCa)}"`,
      "ssl-mode=VERIFY_IDENTITY"
    ] : []),
    "default-character-set=utf8mb4",
    ""
  ].join("\n");
  await fs.promises.writeFile(credentialsPath, contents, {
    flag: "wx",
    mode: 0o600
  });
  return credentialsPath;
}

async function withCredentials(config, action) {
  const directory = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "motoride-db-")
  );
  try {
    const credentialsPath = await createCredentialsFile(config, directory);
    await action(credentialsPath);
  } finally {
    await fs.promises.rm(directory, { recursive: true, force: true });
  }
}

async function createBackup(outputPath, config = databaseConfiguration()) {
  const resolvedPath = path.resolve(outputPath);
  await fs.promises.mkdir(path.dirname(resolvedPath), {
    recursive: true,
    mode: 0o700
  });
  const output = fs.createWriteStream(resolvedPath, {
    flags: "wx",
    mode: 0o600
  });
  const outputClosed = new Promise((resolve) => output.once("close", resolve));
  let outputError = null;
  output.on("error", (error) => {
    outputError = error;
  });
  try {
    await withCredentials(config, async (credentialsPath) => {
      const initializationVector = randomBytes(12);
      const cipher = createCipheriv(
        "aes-256-gcm",
        config.encryptionKey,
        initializationVector
      );
      await new Promise((resolve, reject) => {
        output.write(
          Buffer.concat([Buffer.from("MOTOBK01"), initializationVector]),
          (error) => error ? reject(error) : resolve()
        );
      });
      const child = spawn("mysqldump", [
        `--defaults-extra-file=${credentialsPath}`,
        "--single-transaction",
        "--routines",
        "--triggers",
        "--events",
        "--hex-blob",
        "--no-tablespaces",
        config.name
      ], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      const errors = [];
      child.stderr.on("data", (chunk) => errors.push(chunk));
      const sink = new Writable({
        write(chunk, encoding, callback) {
          output.write(chunk, callback);
        }
      });
      const dumpCompleted = new Promise((resolve, reject) => {
        child.on("error", reject);
        child.on("close", (code) => code === 0
          ? resolve()
          : reject(new Error(
            `mysqldump failed with exit code ${code}: ${Buffer.concat(errors).toString("utf8")}`
          )));
      });
      try {
        await Promise.all([
          pipeline(child.stdout, cipher, sink),
          dumpCompleted
        ]);
      } catch (error) {
        child.kill();
        await dumpCompleted.catch(() => {});
        throw error;
      }
      await new Promise((resolve, reject) => {
        output.end(cipher.getAuthTag(), (error) => error ? reject(error) : resolve());
      });
    });
    if (outputError) throw outputError;
    const integrity = await verifyBackupIntegrity(
      resolvedPath,
      config.encryptionKey
    );
    return { path: resolvedPath, sha256: integrity.sha256 };
  } catch (error) {
    output.destroy();
    if (!output.closed) {
      await outputClosed;
    }
    await fs.promises.rm(resolvedPath, { force: true });
    throw error;
  }
}

async function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const input = fs.createReadStream(filePath);
    input.on("data", (chunk) => hash.update(chunk));
    input.on("error", reject);
    input.on("end", () => resolve(hash.digest("hex")));
  });
}

async function readBackupMetadata(backupPath) {
  const resolvedPath = path.resolve(backupPath);
  const stat = await fs.promises.stat(resolvedPath);
  if (!stat.isFile() || stat.size <= 36) {
    throw new Error("Le fichier de sauvegarde est vide ou invalide.");
  }

  const header = Buffer.alloc(20);
  const tag = Buffer.alloc(16);
  const handle = await fs.promises.open(resolvedPath, "r");
  try {
    const headerRead = await handle.read(header, 0, header.length, 0);
    const tagRead = await handle.read(tag, 0, tag.length, stat.size - tag.length);
    if (headerRead.bytesRead !== header.length || tagRead.bytesRead !== tag.length) {
      throw new Error("Fichier de sauvegarde tronqué.");
    }
  } finally {
    await handle.close();
  }
  if (header.subarray(0, 8).toString("ascii") !== "MOTOBK01") {
    throw new Error("Format de sauvegarde MotoRide inconnu.");
  }
  return { path: resolvedPath, size: stat.size, header, tag };
}

async function verifyBackupIntegrity(backupPath, encryptionKey) {
  const metadata = await readBackupMetadata(backupPath);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey,
    metadata.header.subarray(8, 20)
  );
  decipher.setAuthTag(metadata.tag);
  const discard = new Writable({
    write(chunk, encoding, callback) {
      callback();
    }
  });
  await pipeline(
    fs.createReadStream(metadata.path, {
      start: metadata.header.length,
      end: metadata.size - metadata.tag.length - 1
    }),
    decipher,
    discard
  );
  return { ...metadata, sha256: await hashFile(metadata.path) };
}

async function decryptBackupToTemporarySql(backupPath, encryptionKey) {
  const verified = await readBackupMetadata(backupPath);
  const temporaryDirectory = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "motoride-restore-")
  );
  const sqlPath = path.join(temporaryDirectory, "restore.sql");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey,
    verified.header.subarray(8, 20)
  );
  decipher.setAuthTag(verified.tag);

  try {
    await pipeline(
      fs.createReadStream(verified.path, {
        start: verified.header.length,
        end: verified.size - verified.tag.length - 1
      }),
      decipher,
      fs.createWriteStream(sqlPath, { flags: "wx", mode: 0o600 })
    );
    return { ...verified, sqlPath, temporaryDirectory };
  } catch (error) {
    await fs.promises.rm(temporaryDirectory, { recursive: true, force: true });
    throw error;
  }
}

async function pipeSqlFile(filePath, database, credentialsPath) {
  const child = spawn("mysql", [
    `--defaults-extra-file=${credentialsPath}`,
    `--database=${database}`
  ], { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
  const errors = [];
  child.stderr.on("data", (chunk) => errors.push(chunk));
  const completion = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => code === 0
      ? resolve()
      : reject(new Error(`mysql script failed: ${Buffer.concat(errors).toString("utf8")}`)));
  });
  await Promise.all([
    pipeline(fs.createReadStream(filePath), child.stdin),
    completion
  ]);
}

function validateRestoreTarget(database, confirmation) {
  if (
    typeof database !== "string" ||
    !/^[A-Za-z0-9_]+$/.test(database) ||
    confirmation !== database
  ) {
    throw new Error(
      "Pour restaurer, le nom de la base doit être valide et confirmé à l'identique."
    );
  }
}

async function restoreBackup(
  backupPath,
  targetDatabase,
  confirmation,
  config = databaseConfiguration()
) {
  validateRestoreTarget(targetDatabase, confirmation);
  const verified = await decryptBackupToTemporarySql(
    backupPath,
    config.encryptionKey
  );
  try {
    await withCredentials(config, (credentialsPath) =>
      pipeSqlFile(verified.sqlPath, targetDatabase, credentialsPath)
    );
  } finally {
    await fs.promises.rm(verified.temporaryDirectory, {
      recursive: true,
      force: true
    });
  }
}

async function verifyBackup(
  backupPath,
  config = databaseConfiguration(),
  ...migrationPaths
) {
  const verified = await decryptBackupToTemporarySql(
    backupPath,
    config.encryptionKey
  );
  const scratchDatabase =
    `motoride_restore_check_${Date.now()}_${randomBytes(4).toString("hex")}`;
  const quotedScratch = `\`${scratchDatabase}\``;

  try {
    await withCredentials(config, async (credentialsPath) => {
      const baseArgs = [`--defaults-extra-file=${credentialsPath}`];
      let created = false;
      try {
        await run("mysql", [
          ...baseArgs,
          "--execute",
          `CREATE DATABASE ${quotedScratch} CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`
        ]);
        created = true;
        await pipeSqlFile(verified.sqlPath, scratchDatabase, credentialsPath);

        for (const migrationPath of migrationPaths) {
          await pipeSqlFile(path.resolve(migrationPath), scratchDatabase, credentialsPath);
        }

        const count = await run("mysql", [
          ...baseArgs,
          "--batch",
          "--skip-column-names",
          `--database=${scratchDatabase}`,
          "--execute",
          "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()"
        ], { captureStdout: true });
        if (!Number.isInteger(Number(count.trim())) || Number(count) < 1) {
          throw new Error("La restauration ne contient aucune table.");
        }
        if (migrationPaths.some((migrationPath) =>
          path.basename(migrationPath) === "2026-11-07-add-profile-photo.sql"
        )) {
          const profilePhotoChecks = await run("mysql", [
            ...baseArgs,
            "--batch",
            "--skip-column-names",
            `--database=${scratchDatabase}`,
            "--execute",
            `SELECT COUNT(*) FROM information_schema.columns
              WHERE table_schema = DATABASE()
                AND table_name = 'utilisateur'
                AND column_name = 'photo_profil'`
          ], { captureStdout: true });
          if (Number(profilePhotoChecks.trim()) !== 1) {
            throw new Error("La migration photo_profil n'a pas créé la colonne attendue.");
          }
        }
        if (migrationPaths.some((migrationPath) =>
          path.basename(migrationPath) === "2026-11-09-auth-and-ride-security.sql"
        )) {
          const migrationChecks = await run("mysql", [
          ...baseArgs,
            "--batch",
            "--skip-column-names",
            `--database=${scratchDatabase}`,
            "--execute",
            `SELECT
               (SELECT COUNT(*) FROM information_schema.columns
                WHERE table_schema = DATABASE()
                  AND ((table_name = 'utilisateur' AND column_name IN ('email_verified', 'session_version'))
                    OR (table_name = 'course' AND column_name = 'id_moto')))
               + (SELECT COUNT(*) FROM information_schema.tables
                  WHERE table_schema = DATABASE() AND table_name = 'account_token')`
          ], { captureStdout: true });
          if (Number(migrationChecks.trim()) !== 4) {
            throw new Error("La migration n'a pas créé les champs et tables attendus.");
          }
        }
      } finally {
        if (created) {
          await run("mysql", [
            ...baseArgs,
          "--execute",
          `DROP DATABASE ${quotedScratch}`
          ]);
        }
      }
    });
  } finally {
    await fs.promises.rm(verified.temporaryDirectory, {
      recursive: true,
      force: true
    });
  }

  return { verified: true };
}

async function main(args) {
  if (args[0] === "keygen") {
    console.log(generateEncryptionKey());
    return;
  }

  if (args[0] === "backup") {
    const destination = args[1] ||
      path.join(os.homedir(), ".motoride", "backups",
        `${databaseConfiguration().name}-${new Date().toISOString().replace(/[:.]/g, "-")}.sql.enc`);
    const backup = await createBackup(destination);
    console.log(`Sauvegarde créée : ${backup.path}`);
    console.log(`SHA-256 : ${backup.sha256}`);
    return;
  }

  if (args[0] === "restore-check" && args[1]) {
    const migrations = args.slice(2);
    await verifyBackup(args[1], databaseConfiguration(), ...migrations);
    console.log(migrations.length
      ? "Restauration et migrations vérifiées dans une base temporaire isolée."
      : "Restauration de contrôle vérifiée dans une base temporaire isolée.");
    return;
  }

  if (
    args[0] === "restore" &&
    args[1] &&
    args[2] &&
    args[3] === `--confirm-target=${args[2]}`
  ) {
    await restoreBackup(args[1], args[2], args[2]);
    console.log("Restauration terminée dans la base explicitement confirmée.");
    return;
  }

  throw new Error(
    "Usage : node scripts/database-backup.js keygen | backup [fichier.sql.enc] | restore-check <fichier.sql.enc> [migration.sql ...] | restore <fichier.sql.enc> <base> --confirm-target=<base>"
  );
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  createBackup,
  decodeEncryptionKey,
  decryptBackupToTemporarySql,
  databaseConfiguration,
  hashFile,
  generateEncryptionKey,
  restoreBackup,
  verifyBackupIntegrity,
  validateRestoreTarget,
  verifyBackup
};
