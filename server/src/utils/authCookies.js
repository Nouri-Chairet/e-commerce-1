const jwt = require("jsonwebtoken");

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function setAuthCookie(res, token) {
  const isProd = process.env.NODE_ENV === "production";

  res.cookie("token", token, {
    httpOnly: true,
    secure: isProd,               // true en prod (HTTPS obligatoire)
    sameSite: isProd ? "strict" : "lax",  // strict en prod (même domaine)
    maxAge: 7 * 24 * 60 * 60 * 1000,     // 7 jours
    // domain: isProd ? ".yourdomain.com" : undefined,  // décommenter si sous-domaines
  });
}

function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === "production";

  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
  });
}

module.exports = { signToken, setAuthCookie, clearAuthCookie };
