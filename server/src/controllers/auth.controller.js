const User = require("../models/User");
const { signToken, setAuthCookie, clearAuthCookie } = require("../utils/authCookies");

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Champs manquants." });
    }

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: "Email déjà utilisé." });

    const user = await User.create({ name, email, password });

    const token = signToken({ id: user._id, role: user.role });
    setAuthCookie(res, token);

    return res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role, points: user.points, rank: user.rank },
    });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: "Champs manquants." });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: { $regex: new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });

    if (!user) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    const token = signToken({ id: user._id, role: user.role });
    setAuthCookie(res, token);

    return res.json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role, points: user.points, rank: user.rank },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

exports.logout = async (req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true, message: "Déconnecté ✅" });
};

exports.me = async (req, res) => {
  return res.json({ user: req.user });
};

