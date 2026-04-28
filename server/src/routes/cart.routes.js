const router = require("express").Router();
const cart = require("../controllers/cart.controller");
const protect = require("../middleware/protect");

router.get("/", protect, cart.getCart);
router.post("/add", protect, cart.addItem);
router.patch("/item", protect, cart.setQty);
router.delete("/clear", protect, cart.clear);

module.exports = router;
