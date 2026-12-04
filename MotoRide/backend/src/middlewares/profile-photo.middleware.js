const multer = require("multer");

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp"
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024,
    files: 1,
    fields: 0
  },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error("Choisissez une image JPG, PNG ou WebP.");
      error.status = 400;
      callback(error);
      return;
    }

    callback(null, true);
  }
}).single("photo");

function uploadProfilePhoto(req, res, next) {
  upload(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    const status = error.code === "LIMIT_FILE_SIZE"
      ? 413
      : error.status || 400;

    return res.status(status).json({
      message: status === 413
        ? "La photo ne doit pas dépasser 4 Mo."
        : error.message || "Erreur lors de l'envoi de la photo."
    });
  });
}

module.exports = uploadProfilePhoto;
