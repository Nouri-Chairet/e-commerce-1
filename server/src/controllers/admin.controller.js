const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");

// GET /api/admin/stats
exports.stats = async (req, res) => {
  try {
    const [usersCount, productsCount, activeProductsCount, ordersCount] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments(),
    ]);

    // orders by status
    const byStatusAgg = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const byStatus = byStatusAgg.reduce((acc, it) => {
      acc[it._id] = it.count;
      return acc;
    }, {});

    // revenue (sum totals) on non-cancelled
    const revenueAgg = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: null, revenue: { $sum: "$total" } } },
    ]);

    const revenue = revenueAgg?.[0]?.revenue || 0;

    return res.json({
      usersCount,
      productsCount,
      activeProductsCount,
      ordersCount,
      revenue,
      byStatus,
    });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// GET /api/admin/users  (clients + nb commandes + total dépensé)
exports.users = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });

    const ordersAgg = await Order.aggregate([
      { $group: { _id: "$user", ordersCount: { $sum: 1 }, totalSpent: { $sum: "$total" } } },
    ]);

    const map = new Map(ordersAgg.map((x) => [String(x._id), x]));

    const items = users.map((u) => {
      const extra = map.get(String(u._id)) || { ordersCount: 0, totalSpent: 0 };
      return {
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
        ordersCount: extra.ordersCount,
        totalSpent: extra.totalSpent,
      };
    });

    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// GET /api/admin/products  (tous produits même inactifs)
exports.products = async (req, res) => {
  try {
    const items = await Product.find().sort({ createdAt: -1 });
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};
