const Product = require("../models/Product");
const slugify = require("../utils/slugify");

// Escape regex special characters to prevent ReDoS
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ✅ PUBLIC - list products
exports.list = async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice, size, color, page = 1, limit = 12 } = req.query;

    const filter = { isActive: true };

    if (q) filter.title = { $regex: escapeRegex(q), $options: "i" };
    if (category) filter.category = category;

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (size) filter.sizes = size;
    if (color) filter.colors = color;

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);

    res.json({ items, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ✅ PUBLIC - product details by slug
exports.getBySlug = async (req, res) => {
  try {
    const item = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!item) return res.status(404).json({ message: "Produit introuvable." });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ✅ ADMIN - get product by ID (for editing)
exports.getById = async (req, res) => {
  try {
    const item = await Product.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Produit introuvable." });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ✅ ADMIN - create
exports.create = async (req, res) => {
  try {
    const { title, description, price, oldPrice, category, tags, sizes, colors, stock, images } = req.body || {};
    if (!title || price == null || stock == null) {
      return res.status(400).json({ message: "title, price, stock sont obligatoires." });
    }

    const baseSlug = slugify(title);
    let slug = baseSlug;

    // éviter collision slug
    let i = 1;
    while (await Product.findOne({ slug })) {
      slug = `${baseSlug}-${i++}`;
    }

    const product = await Product.create({
      title,
      slug,
      description: description || "",
      price: Number(price),
      oldPrice: oldPrice != null ? Number(oldPrice) : null,
      category: category || "general",
      tags: Array.isArray(tags) ? tags : [],
      sizes: Array.isArray(sizes) ? sizes : [],
      colors: Array.isArray(colors) ? colors : [],
      stock: Number(stock),
      images: Array.isArray(images) ? images : [],
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ✅ ADMIN - update
exports.update = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Produit introuvable." });

    const up = req.body || {};

    // si title change => slug change
    if (up.title && up.title !== product.title) {
      const baseSlug = slugify(up.title);
      let slug = baseSlug;
      let i = 1;
      while (await Product.findOne({ slug, _id: { $ne: product._id } })) {
        slug = `${baseSlug}-${i++}`;
      }
      product.slug = slug;
      product.title = up.title;
    }

    if (up.description != null) product.description = up.description;
    if (up.price != null) product.price = Number(up.price);
    if (up.oldPrice !== undefined) product.oldPrice = up.oldPrice === null ? null : Number(up.oldPrice);
    if (up.category != null) product.category = up.category;
    if (up.tags != null) product.tags = Array.isArray(up.tags) ? up.tags : product.tags;
    if (up.sizes != null) product.sizes = Array.isArray(up.sizes) ? up.sizes : product.sizes;
    if (up.colors != null) product.colors = Array.isArray(up.colors) ? up.colors : product.colors;
    if (up.stock != null) product.stock = Number(up.stock);
    if (up.images != null) product.images = Array.isArray(up.images) ? up.images : product.images;
    if (up.isActive != null) product.isActive = Boolean(up.isActive);

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};

// ✅ ADMIN - delete (hard)
exports.remove = async (req, res) => {
  try {
    const productId = req.params.id;
    
    if (!productId) {
      return res.status(400).json({ message: "ID produit manquant." });
    }

    const product = await Product.findByIdAndDelete(productId);
    if (!product) {
      return res.status(404).json({ message: "Produit introuvable." });
    }

    return res.json({ 
      ok: true, 
      message: "Produit supprimé ✅"
    });
  } catch (err) {
    return res.status(500).json({ message: "Erreur serveur.", error: err.message });
  }
};
