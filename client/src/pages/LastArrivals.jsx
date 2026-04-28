import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../context/Api";
import { useCart } from "../context/CartContext";
import { ShoppingBag, Sparkles } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function LastArrivals() {
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError("");
    try {
      // Get the latest products (sorted by createdAt desc, limit to 20)
      const res = await api.get("/products?page=1&limit=20");
      setProducts(res.data?.items || []);
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors du chargement des produits");
      console.error("Error loading products:", e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <Sparkles className="h-6 w-6 text-[#2a2a2a]" />
          <h1 className="text-4xl font-semibold text-[#1a1a1a]" style={{ fontFamily: "Playfair Display, serif" }}>
            Dernières Arrivées
          </h1>
        </div>
        <p className="text-sm text-[#2a2a2a]/70">
          Découvrez nos nouveautés et dernières collections
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 text-center">
          {error}
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="h-16 w-16 text-[#2a2a2a]/40 mx-auto mb-4" />
          <p className="text-lg text-[#2a2a2a]/70 mb-2">Aucun produit disponible</p>
          <p className="text-sm text-[#2a2a2a]/50">Revenez bientôt pour découvrir nos nouveautés</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} onAddToCart={addToCart} />
            ))}
          </div>

          {/* View All Link */}
          <div className="mt-12 text-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-full border-2 border-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white transition text-sm font-medium text-[#1a1a1a]"
            >
              Voir tous les produits
              <ShoppingBag className="h-4 w-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function ProductCard({ product, onAddToCart }) {
  const [adding, setAdding] = useState(false);

  async function handleAddToCart(e) {
    e.preventDefault();
    e.stopPropagation();
    setAdding(true);
    try {
      await onAddToCart(product._id, 1);
    } catch (e) {
      console.error("Error adding to cart:", e);
    } finally {
      setAdding(false);
    }
  }

  const imageUrl = normalizeImageUrl(product.images?.[0]?.url || "");
  const hasDiscount = product.oldPrice && product.oldPrice > product.price;

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block"
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#e0d5c5] bg-white transition hover:border-[#d4c4b0] hover:shadow-lg">
        {/* Image */}
        <div className="aspect-square bg-[#f7f3ee] relative overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.title}
              className="w-full h-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#2a2a2a]/30">
              <ShoppingBag className="h-12 w-12" />
            </div>
          )}

          {/* Discount Badge */}
          {hasDiscount && (
            <div className="absolute top-3 left-3 bg-[#800020] text-white text-xs font-medium px-2 py-1 rounded-full shadow-sm">
              -{Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
            </div>
          )}

          {/* New Badge */}
          <div className="absolute top-3 right-3 bg-[#1a1a1a] text-white text-xs font-medium px-2 py-1 rounded-full">
            Nouveau
          </div>

          {/* Stock Badge */}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-[#1a1a1a]/60 flex items-center justify-center">
              <span className="text-white font-medium">Rupture de stock</span>
            </div>
          )}

          {/* Add to Cart Button */}
          {product.stock > 0 && (
            <button
              onClick={handleAddToCart}
              disabled={adding}
              className="absolute bottom-3 right-3 h-10 w-10 rounded-full bg-[#1a1a1a] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition hover:bg-[#2a2a2a] disabled:opacity-50"
              title="Ajouter au panier"
            >
              {adding ? (
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <ShoppingBag className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-medium text-sm mb-1 line-clamp-2 group-hover:text-[#1a1a1a] transition text-[#2a2a2a]">
            {product.title}
          </h3>
          <p className="text-xs text-[#2a2a2a]/60 mb-2 capitalize">{product.category}</p>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1a1a1a]">{Number(product.price).toFixed(2)} DT</span>
            {hasDiscount && (
              <span className="text-xs text-[#2a2a2a]/50 line-through">
                {Number(product.oldPrice).toFixed(2)} DT
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#e0d5c5] bg-white overflow-hidden animate-pulse">
      <div className="aspect-square bg-[#f7f3ee]" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-[#f7f3ee] rounded w-3/4" />
        <div className="h-3 bg-[#f7f3ee] rounded w-1/2" />
        <div className="h-4 bg-[#f7f3ee] rounded w-1/3" />
      </div>
    </div>
  );
}
