const router = require("express").Router();
const order = require("../controllers/order.controller");
const protect = require("../middleware/protect");
const adminOnly = require("../middleware/adminOnly");

// user
router.post("/", protect, order.create);
router.get("/mine", protect, order.myOrders);

// admin
router.get("/", protect, adminOnly, order.listAll);
router.patch("/:id/status", protect, adminOnly, order.updateStatus);

module.exports = router;
