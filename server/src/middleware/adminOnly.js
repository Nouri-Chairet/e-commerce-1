module.exports = function adminOnly(req, res, next) {
  if (!req.user) return res.status(401).json({ message: "Non authentifié." });
  if (req.user.role !== "admin") return res.status(403).json({ message: "Accès admin refusé." });
  return next();
};
