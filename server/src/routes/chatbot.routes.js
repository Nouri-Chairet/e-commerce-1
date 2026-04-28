const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const chatbot = require("../controllers/chatbot.controller");

const chatbotLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many chatbot requests. Please try again in a few minutes." },
});

router.post("/message", chatbotLimiter, chatbot.sendMessage);

module.exports = router;
