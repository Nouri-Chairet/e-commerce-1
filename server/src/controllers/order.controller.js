const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

const calculateRank = (points) => {
  if (points >= 5000) return "Diamond";
  if (points >= 2000) return "Platinum";
  if (points >= 1000) return "Gold";
  if (points >= 500) return "Silver";
  return "Bronze";
};

// USER: créer commande
exports.create = async (req, res) => {
  try {
    const { items, shippingAddress, shippingPrice = 0, paymentMethod = "cod", paymentStatus = "pending" } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Panier vide." });
    }
    if (!shippingAddress?.fullName || !shippingAddress?.phone || !shippingAddress?.addressLine || !shippingAddress?.city) {
      return res.status(400).json({ message: "Adresse de livraison incomplète." });
    }

    // Recalcul serveur (sécurité): prix + stock depuis DB
    let subtotal = 0;
    const normalizedItems = [];

    for (const it of items) {
      const p = await Product.findById(it.productId);
      if (!p || !p.isActive) return res.status(400).json({ message: "Produit invalide." });

      const qty = Number(it.qty || 1);
      if (qty < 1) return res.status(400).json({ message: "Quantité invalide." });
      if (p.stock < qty) return res.status(400).json({ message: `Stock insuffisant: ${p.title}` });

      subtotal += p.price * qty;

      normalizedItems.push({
        product: p._id,
        title: p.title,
        price: p.price,
        qty,
        size: it.size || "",
        color: it.color || "",
        image: p.images?.[0]?.url || "",
      });
    }

    const total = subtotal + Number(shippingPrice || 0);

    // Décrément stock
    for (const it of normalizedItems) {
      await Product.updateOne({ _id: it.product }, { $inc: { stock: -it.qty } });
    }

    const order = await Order.create({
      user: req.user.id,
      items: normalizedItems,
      shippingAddress,
      shippingPrice: Number(shippingPrice || 0),
      subtotal,
      total,
      paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "pending" : paymentStatus,
      status: "pending",
    });

    // Award points (1 DT = 1 point)
    const pointsEarned = Math.floor(total);
    const user = await User.findById(req.user.id);
    if (user) {
      user.points += pointsEarned;
      user.rank = calculateRank(user.points);
      await user.save();
    }

    return res.status(201).json(order);
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// USER: mes commandes
exports.myOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json({ items: orders });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ADMIN: toutes les commandes
exports.listAll = async (req, res) => {
  try {
    const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
    res.json({ items: orders });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ADMIN: changer status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const orderId = req.params.id;

    console.log("Update status request:", { orderId, status, body: req.body });

    if (!orderId) {
      return res.status(400).json({ message: "ID commande manquant." });
    }

    if (!status) {
      return res.status(400).json({ message: "Statut manquant." });
    }

    const allowed = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Statut invalide. Statuts autorisés: " + allowed.join(", ") });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      console.log("Order not found:", orderId);
      return res.status(404).json({ message: "Commande introuvable." });
    }

    console.log("Order found:", order._id, "Current status:", order.status);
    order.status = status;
    const updatedOrder = await order.save();
    console.log("Order updated:", updatedOrder._id, "New status:", updatedOrder.status);

    return res.json(updatedOrder);
  } catch (err) {
    console.error("Error updating order status:", err);
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};
