const Cart = require("../models/Cart");
const Product = require("../models/Product");

function makeKey(productId, size = "", color = "") {
  return `${productId}_${size}_${color}`.toLowerCase();
}

// GET /api/cart  => panier actuel + détails produits
exports.getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
    if (!cart) return res.json({ items: [], subtotal: 0 });

    const items = cart.items
      .filter((it) => it.product && it.product.isActive)
      .map((it) => ({
        key: makeKey(it.product._id, it.size, it.color),
        productId: it.product._id,
        slug: it.product.slug,
        title: it.product.title,
        price: it.product.price,
        stock: it.product.stock,
        image: it.product.images?.[0]?.url || "",
        qty: it.qty,
        size: it.size,
        color: it.color,
      }));

    const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
    return res.json({ items, subtotal });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// POST /api/cart/add
// body: { productId, qty?, size?, color? }
exports.addItem = async (req, res) => {
  try {
    const { productId, qty = 1, size = "", color = "" } = req.body || {};
    if (!productId) return res.status(400).json({ message: "productId obligatoire." });

    const product = await Product.findById(productId);
    if (!product || !product.isActive) return res.status(404).json({ message: "Produit introuvable." });

    const q = Math.max(1, Number(qty));
    if (product.stock < q) return res.status(400).json({ message: "Stock insuffisant." });

    const cart = (await Cart.findOne({ user: req.user.id })) || (await Cart.create({ user: req.user.id, items: [] }));

    const key = makeKey(productId, size, color);
    const idx = cart.items.findIndex((it) => makeKey(it.product, it.size, it.color) === key);

    if (idx >= 0) {
      const newQty = cart.items[idx].qty + q;
      if (product.stock < newQty) return res.status(400).json({ message: "Stock insuffisant." });
      cart.items[idx].qty = newQty;
    } else {
      cart.items.push({ product: productId, qty: q, size, color });
    }

    await cart.save();
    return res.status(201).json({ ok: true, message: "Ajouté au panier ✅" });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// PATCH /api/cart/item
// body: { productId, size?, color?, qty }
exports.setQty = async (req, res) => {
  try {
    const { productId, qty, size = "", color = "" } = req.body || {};
    if (!productId || qty == null) return res.status(400).json({ message: "productId et qty obligatoires." });

    const product = await Product.findById(productId);
    if (!product || !product.isActive) return res.status(404).json({ message: "Produit introuvable." });

    const q = Number(qty);
    if (q < 0) return res.status(400).json({ message: "qty invalide." });
    if (q > 0 && product.stock < q) return res.status(400).json({ message: "Stock insuffisant." });

    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ message: "Panier introuvable." });

    const key = makeKey(productId, size, color);
    const idx = cart.items.findIndex((it) => makeKey(it.product, it.size, it.color) === key);
    if (idx < 0) return res.status(404).json({ message: "Item introuvable dans le panier." });

    if (q === 0) cart.items.splice(idx, 1);
    else cart.items[idx].qty = q;

    await cart.save();
    return res.json({ ok: true, message: "Panier mis à jour ✅" });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// DELETE /api/cart/clear
exports.clear = async (req, res) => {
  try {
    await Cart.deleteOne({ user: req.user.id });
    return res.json({ ok: true, message: "Panier vidé ✅" });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};
