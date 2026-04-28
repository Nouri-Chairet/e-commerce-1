const router = require("express").Router();
const auth = require("../controllers/auth.controller");
const protect = require("../middleware/protect");

router.post("/register", auth.register);
router.post("/login", auth.login);
router.post("/logout", auth.logout);
router.get("/me", protect, auth.me);

module.exports = router;
