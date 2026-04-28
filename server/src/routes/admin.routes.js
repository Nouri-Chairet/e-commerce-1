const router = require("express").Router();
const protect = require("../middleware/protect");
const adminOnly = require("../middleware/adminOnly");
const admin = require("../controllers/admin.controller");

router.get("/test", protect, adminOnly, (req, res) => {
  res.json({ ok: true, message: "Bienvenue admin ✅", user: req.user });
});

// ✅ dashboard endpoints
router.get("/stats", protect, adminOnly, admin.stats);
router.get("/users", protect, adminOnly, admin.users);
router.get("/products", protect, adminOnly, admin.products);

module.exports = router;

