const router = require("express").Router();
const product = require("../controllers/product.controller");
const protect = require("../middleware/protect");
const adminOnly = require("../middleware/adminOnly");

// Public
router.get("/", product.list);

// Admin (must be before /:slug to avoid conflicts)
router.get("/admin/:id", protect, adminOnly, product.getById);
router.post("/", protect, adminOnly, product.create);
router.put("/:id", protect, adminOnly, product.update);
router.delete("/:id", protect, adminOnly, product.remove);

// Public (must be last)
router.get("/:slug", product.getBySlug);

module.exports = router;
