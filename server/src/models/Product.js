const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },

    description: { type: String, default: "" },

    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: null },

    category: { type: String, default: "general", trim: true },
    tags: [{ type: String, trim: true }],

    sizes: [{ type: String, trim: true }],   // ex: ["S","M","L"]
    colors: [{ type: String, trim: true }],  // ex: ["Black","Pink"]

    stock: { type: Number, required: true, min: 0 },

    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: "" }, // Cloudinary id
      },
    ],

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
