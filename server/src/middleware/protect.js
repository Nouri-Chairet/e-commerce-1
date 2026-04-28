const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async function protect(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ message: "Non authentifié." });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "Utilisateur introuvable." });

    req.user = { 
      id: user._id, 
      name: user.name, 
      email: user.email, 
      role: user.role,
      points: user.points,
      rank: user.rank
    };
    next(); // ✅ next DOIT être appelé ici
  } catch (err) {
    return res.status(401).json({ message: "Token invalide ou expiré." });
  }
};
