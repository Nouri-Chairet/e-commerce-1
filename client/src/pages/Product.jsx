import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "../context/Api";
import { useCart } from "../context/CartContext";
import { ShoppingBag, ChevronLeft, Plus, Minus, Check, AlertCircle } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [slug]);

  async function loadProduct() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/products/${slug}`);
      setProduct(res.data);
      // Auto-select first size and color if available
      if (res.data.sizes?.length > 0) {
        setSelectedSize(res.data.sizes[0]);
      }
      if (res.data.colors?.length > 0) {
        setSelectedColor(res.data.colors[0]);
      }
    } catch (e) {
      setError(e?.response?.data?.message || "Produit introuvable");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddToCart() {
    if (product.stock === 0) return;

    // Validate size if sizes are available
    if (product.sizes?.length > 0 && !selectedSize) {
      setError("Veuillez sélectionner une taille");
      return;
    }

    setAdding(true);
    setError("");
    try {
      await addToCart(product._id, quantity, {
        size: selectedSize,
        color: selectedColor,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 3000);
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors de l'ajout au panier");
    } finally {
      setAdding(false);
    }
  }

  function incrementQty() {
    if (quantity < product.stock) {
      setQuantity((q) => q + 1);
    }
  }

  function decrementQty() {
    if (quantity > 1) {
      setQuantity((q) => q - 1);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="aspect-square bg-[#f7f3ee] rounded-2xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 bg-[#f7f3ee] rounded w-3/4 animate-pulse" />
            <div className="h-6 bg-[#f7f3ee] rounded w-1/2 animate-pulse" />
            <div className="h-32 bg-[#f7f3ee] rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="text-center py-20">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold mb-2">Produit introuvable</h2>
          <p className="text-[#2a2a2a]/70 mb-6">{error}</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#1a1a1a] text-white hover:bg-[#2a2a2a] transition"
          >
            <ChevronLeft className="h-4 w-4" />
            Retour à la boutique
          </Link>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const images = product.images || [];
  const mainImage = normalizeImageUrl(images[selectedImage]?.url || "");
  const hasDiscount = product.oldPrice && product.oldPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-sm text-[#2a2a2a]/70">
        <Link to="/" className="hover:text-[#1a1a1a] transition">
          Accueil
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#1a1a1a] transition">
          Boutique
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category)}`}
              className="hover:text-[#1a1a1a] transition capitalize"
            >
              {product.category}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#1a1a1a]">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Images Gallery */}
        <div className="space-y-4">
          {/* Main Image */}
          <div className="aspect-square bg-[#f7f3ee] rounded-2xl overflow-hidden relative group">
            {mainImage ? (
              <img
                src={mainImage}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#2a2a2a]/30">
                <ShoppingBag className="h-24 w-24" />
              </div>
            )}

            {/* Discount Badge */}
            {hasDiscount && (
              <div className="absolute top-4 left-4 bg-[#800020] text-white font-semibold px-3 py-1.5 rounded-full text-sm shadow-md">
                -{discountPercent}%
              </div>
            )}

            {/* Stock Badge */}
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-[#1a1a1a]/60 flex items-center justify-center">
                <span className="text-white font-semibold text-lg">Rupture de stock</span>
              </div>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition ${
                    selectedImage === idx
                      ? "border-[#1a1a1a]"
                      : "border-[#e0d5c5] hover:border-[#d4c4b0]"
                  }`}
                >
                  <img
                    src={normalizeImageUrl(img.url)}
                    alt={`${product.title} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          {/* Title & Category */}
          <div>
            {product.category && (
              <Link
                to={`/shop?category=${encodeURIComponent(product.category)}`}
                className="inline-block text-xs uppercase tracking-wider text-[#2a2a2a]/70 hover:text-[#1a1a1a] mb-2 transition"
              >
                {product.category}
              </Link>
            )}
            <h1 className="text-4xl lg:text-5xl font-semibold mb-3 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
              {product.title}
            </h1>
            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {product.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 rounded-full text-xs bg-[#efe7dd] text-[#2a2a2a]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Price */}
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-[#1a1a1a]">
              {Number(product.price).toFixed(2)} DT
            </span>
            {hasDiscount && (
              <>
                <span className="text-xl text-[#2a2a2a]/50 line-through">
                  {Number(product.oldPrice).toFixed(2)} DT
                </span>
                <span className="px-2 py-1 rounded-full text-sm font-medium bg-[#f5f1e8] text-[#5e0018] border border-[#e8e0d3]">
                  Économisez {Number(product.oldPrice - product.price).toFixed(2)} DT
                </span>
              </>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <div>
              <h3 className="text-sm font-medium mb-2">Description</h3>
              <p className="text-sm text-[#2a2a2a]/80 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Size Selection */}
          {product.sizes && product.sizes.length > 0 && (
            <div>
              <h3 className="text-sm font-medium mb-3">
                Taille <span className="text-red-500">*</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition ${
                      selectedSize === size
                        ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                        : "border-[#e0d5c5] hover:border-[#d4c4b0] text-[#2a2a2a]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color Selection */}
          {product.colors && product.colors.length > 0 && (
            <div>
              <h3 className="text-sm font-medium mb-3">Couleur</h3>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition ${
                      selectedColor === color
                        ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                        : "border-[#e0d5c5] hover:border-[#d4c4b0] text-[#2a2a2a]"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart */}
          <div className="space-y-4 pt-4 border-t border-[#e0d5c5]">
            {/* Quantity Selector */}
            <div>
              <h3 className="text-sm font-medium mb-3 text-[#1a1a1a]">Quantité</h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={decrementQty}
                  disabled={quantity <= 1}
                  className="h-10 w-10 rounded-lg border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition text-[#2a2a2a]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-lg font-medium w-12 text-center text-[#1a1a1a]">{quantity}</span>
                <button
                  onClick={incrementQty}
                  disabled={quantity >= product.stock}
                  className="h-10 w-10 rounded-lg border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition text-[#2a2a2a]"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <span className="text-sm text-[#2a2a2a]/70 ml-2">
                  {product.stock > 0 ? `${product.stock} en stock` : "Rupture de stock"}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Success Message */}
            {added && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 flex items-center gap-2">
                <Check className="h-4 w-4" />
                Produit ajouté au panier avec succès !
              </div>
            )}

            {/* Add to Cart Button */}
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0 || adding || (product.sizes?.length > 0 && !selectedSize)}
              className="w-full h-12 rounded-full bg-[#1a1a1a] text-white font-medium flex items-center justify-center gap-2 hover:bg-[#2a2a2a] disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {adding ? (
                <>
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Ajout en cours...
                </>
              ) : product.stock === 0 ? (
                "Rupture de stock"
              ) : (
                <>
                  <ShoppingBag className="h-5 w-5" />
                  Ajouter au panier
                </>
              )}
            </button>

            {/* Stock Warning */}
            {product.stock > 0 && product.stock < 10 && (
              <p className="text-xs text-orange-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Plus que {product.stock} {product.stock === 1 ? "article" : "articles"} en stock
              </p>
            )}
          </div>

          {/* Additional Info */}
          <div className="pt-4 border-t border-[#e0d5c5] space-y-2 text-sm text-[#2a2a2a]/70">
            <p>✓ Paiement sécurisé</p>
            <p>✓ Retours gratuits sous 30 jours</p>
          </div>
        </div>
      </div>

      {/* Related Products Section (optional - can be added later) */}
      {/* You can add a section here to show related products */}
    </div>
  );
}
