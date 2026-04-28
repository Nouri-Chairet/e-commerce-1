require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const logger = require("./utils/logger");

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    if (!process.env.MONGO_URI) {
      logger.error("MONGO_URI n'est pas défini dans le fichier .env");
      process.exit(1);
    }

    if (!process.env.JWT_SECRET) {
      logger.error("JWT_SECRET n'est pas défini dans le fichier .env");
      process.exit(1);
    }

    if (process.env.JWT_SECRET.length < 32) {
      logger.warn("JWT_SECRET est trop court ! Utilisez au moins 32 caractères.");
    }

    await connectDB(process.env.MONGO_URI);

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
    });
  } catch (error) {
    logger.error("Erreur lors du démarrage du serveur:", error);
    process.exit(1);
  }
}

// Handle uncaught exceptions and unhandled rejections
process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Rejection:", err);
  process.exit(1);
});

start();
