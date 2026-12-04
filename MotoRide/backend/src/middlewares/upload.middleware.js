
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("node:crypto");

// ==========================================
// 1. DOSSIER DE STOCKAGE
// ==========================================

const uploadDirectory = path.join(__dirname, "../uploads/motos");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// ==========================================
// 2. TYPES DE FICHIERS AUTORISÉS
// ==========================================

const allowedTypes = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"]
};

// ==========================================
// 3. STOCKAGE DES FICHIERS
// ==========================================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    cb(null, `${file.fieldname}-${randomUUID()}${extension}`);
  }
});

// ==========================================
// 4. VÉRIFICATION DES FICHIERS
// ==========================================

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const mimeTypes = allowedTypes[extension];

  if (!mimeTypes || !mimeTypes.includes(file.mimetype)) {
    return cb(
      new Error("Format refusé : seuls les PDF, JPG et PNG sont acceptés.")
    );
  }

  cb(null, true);
};

// ==========================================
// 5. CONFIGURATION MULTER
// ==========================================

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 3,
    fields: 0
  }
}).fields([
  { name: "carte_grise", maxCount: 1 },
  { name: "permis", maxCount: 1 },
  { name: "assurance", maxCount: 1 }
]);

function matchesDocumentSignature(mimeType, header) {
  if (mimeType === "application/pdf") {
    return header.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mimeType === "image/png") {
    return header.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
  }
  if (mimeType === "image/jpeg") {
    return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }
  return false;
}

// ==========================================
// 6. NETTOYAGE EN CAS D'ERREUR
// ==========================================

function uploadMotoDocuments(req, res, next) {
  multerUpload(req, res, (error) => {
    const cleanup = async () => {
      const uploadedFiles = Object.values(req.files || {}).flat();
      await Promise.all(uploadedFiles.map(async (file) => {
        if (file.path) {
          await fs.promises.rm(file.path, { force: true });
        }
      }));
    };

    if (error) {
      cleanup()
        .then(() => res.status(400).json({
          message: error.message || "Erreur lors de l'envoi des documents."
        }))
        .catch(next);
      return;
    }

    (async () => {
      const files = Object.values(req.files || {}).flat();
      if (files.length !== 3) {
        throw new Error("La carte grise, le permis et l'attestation d'assurance sont obligatoires.");
      }

      for (const file of files) {
        const handle = await fs.promises.open(file.path, "r");
        const header = Buffer.alloc(8);
        try {
          await handle.read(header, 0, header.length, 0);
        } finally {
          await handle.close();
        }
        if (!matchesDocumentSignature(file.mimetype, header)) {
          throw new Error("Le contenu d'un document ne correspond pas à son format.");
        }
      }
    })()
      .then(() => next())
      .catch(async (validationError) => {
        await cleanup();
        return res.status(400).json({ message: validationError.message });
      });
  });
}

module.exports = uploadMotoDocuments;
module.exports.matchesDocumentSignature = matchesDocumentSignature;
