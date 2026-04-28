const router = require("express").Router();
const upload = require("../middleware/upload");
const protect = require("../middleware/protect");
const adminOnly = require("../middleware/adminOnly");
const logger = require("../utils/logger");

// Helper to get base URL (works behind Nginx proxy)
function getBaseUrl(req) {
  // Use environment variable if set (recommended for production)
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }

  // Behind a proxy, use X-Forwarded headers
  const proto = req.get("X-Forwarded-Proto") || req.protocol || "http";
  const host = req.get("X-Forwarded-Host") || req.get("host") || "localhost:5000";
  return `${proto}://${host}`;
}

// multiple: "images" => champ form-data
router.post(
  "/product-images",
  protect,
  adminOnly,
  upload.array("images", 6), // max 6 images
  (req, res) => {
    try {
      const files = req.files || [];
      if (files.length === 0) {
        return res.status(400).json({ message: "Aucun fichier uploadé." });
      }

      const baseUrl = getBaseUrl(req);

      const data = files.map((f) => ({
        url: `${baseUrl}/uploads/${f.filename}`,
        publicId: f.filename,
      }));

      res.status(201).json({ images: data });
    } catch (err) {
      logger.error("Upload error:", err);
      res.status(500).json({ message: "Erreur upload images." });
    }
  },
  // Error handler for multer
  (err, req, res, next) => {
    if (err) {
      logger.error("Multer error:", err);
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Fichier trop volumineux (max 5MB)." });
      }
      if (err.message) {
        return res.status(400).json({ message: err.message });
      }
      return res.status(400).json({ message: "Erreur lors de l'upload." });
    }
    next();
  }
);

module.exports = router;
