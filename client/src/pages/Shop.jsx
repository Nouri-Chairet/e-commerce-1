import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api } from "../context/Api";
import { useCart } from "../context/CartContext";
import { Filter, X, ShoppingBag, ChevronLeft, ChevronRight } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const searchQuery = searchParams.get("search") || "";

  // Sync filters with URL params
  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || "");
    setMinPrice(searchParams.get("minPrice") || "");
    setMaxPrice(searchParams.get("maxPrice") || "");
    setPage(1); // Reset to first page when filters change
  }, [searchParams]);

  // Fetch products
  useEffect(() => {
    loadProducts();
  }, [page, selectedCategory, minPrice, maxPrice, searchQuery]);

  // Fetch categories
  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const res = await api.get("/products");
      const allProducts = res.data?.items || [];
      const uniqueCategories = [...new Set(allProducts.map((p) => p.category).filter(Boolean))];
      setCategories(uniqueCategories.sort());
    } catch (e) {
      console.error("Error loading categories:", e);
    }
  }

  async function loadProducts() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("q", searchQuery);
      if (selectedCategory) params.append("category", selectedCategory);
      if (minPrice) params.append("minPrice", minPrice);
      if (maxPrice) params.append("maxPrice", maxPrice);
      params.append("page", page);
      params.append("limit", "12");

      const res = await api.get(`/products?${params.toString()}`);
      setProducts(res.data?.items || []);
      setTotal(res.data?.total || 0);

      // Update price range if needed
      if (res.data?.items?.length > 0) {
        const prices = res.data.items.map((p) => p.price);
        const max = Math.max(...prices, 1000);
        if (max > priceRange[1]) {
          setPriceRange([0, Math.ceil(max / 100) * 100]);
        }
      }
    } catch (e) {
      console.error("Error loading products:", e);
    } finally {
      setLoading(false);
    }
  }

  function handleCategoryChange(category) {
    setSelectedCategory(category === selectedCategory ? "" : category);
    setPage(1);
    updateURL({ category: category === selectedCategory ? "" : category });
  }

  function handlePriceChange(newMin, newMax) {
    setMinPrice(newMin);
    setMaxPrice(newMax);
    setPage(1);
    updateURL({ minPrice: newMin, maxPrice: newMax });
  }

  function updateURL(params) {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(params).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    });
    setSearchParams(newParams);
  }

  function clearFilters() {
    setSelectedCategory("");
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
    setSearchParams({});
  }

  const hasActiveFilters = selectedCategory || minPrice || maxPrice;

  const totalPages = Math.ceil(total / 12);

  return (
    <div className="zellige-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-semibold text-[#1a1a1a] mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Boutique
          </h1>
          <p className="text-[#6b6b6b]">
            {total} {total === 1 ? "produit" : "produits"}
            {searchQuery && ` pour "${searchQuery}"`}
          </p>
        </div>

        {/* Mobile filter button */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="lg:hidden h-10 px-4 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] flex items-center gap-2 text-sm text-[#2a2a2a]"
        >
          <Filter className="h-4 w-4" />
          Filtres
        </button>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Filters - Desktop */}
        <aside
          className={`hidden lg:block w-64 flex-shrink-0 ${showFilters ? "lg:block" : ""}`}
        >
          <FiltersSidebar
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            minPrice={minPrice}
            maxPrice={maxPrice}
            priceRange={priceRange}
            onPriceChange={handlePriceChange}
            onClear={clearFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </aside>

        {/* Mobile Filters */}
        {showFilters && (
          <div className="lg:hidden fixed inset-0 z-50 bg-[#1a1a1a]/50" onClick={() => setShowFilters(false)}>
            <div
              className="bg-white h-full w-80 max-w-[85vw] overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-[#e0d5c5] px-4 py-3 flex items-center justify-between">
                <h2 className="font-semibold text-[#1a1a1a]">Filtres</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="h-8 w-8 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] flex items-center justify-center text-[#2a2a2a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4">
                <FiltersSidebar
                  categories={categories}
                  selectedCategory={selectedCategory}
                  onCategoryChange={handleCategoryChange}
                  minPrice={minPrice}
                  maxPrice={maxPrice}
                  priceRange={priceRange}
                  onPriceChange={handlePriceChange}
                  onClear={clearFilters}
                  hasActiveFilters={hasActiveFilters}
                />
              </div>
            </div>
          </div>
        )}

        {/* Products Grid */}
        <div className="flex-1">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-lg text-[#2a2a2a]/70 mb-2">Aucun produit trouvé</p>
              <p className="text-sm text-[#2a2a2a]/50">Essayez de modifier vos filtres</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} onAddToCart={addToCart} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="h-10 w-10 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-[#2a2a2a]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const pageNum = i + 1;
                      if (
                        pageNum === 1 ||
                        pageNum === totalPages ||
                        (pageNum >= page - 1 && pageNum <= page + 1)
                      ) {
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setPage(pageNum)}
                            className={`h-10 w-10 rounded-full border text-sm transition ${
                              page === pageNum
                                ? "bg-[#1a1a1a] text-white border-[#1a1a1a]"
                                : "border-[#e0d5c5] hover:bg-[#efe7dd] text-[#2a2a2a]"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      } else if (pageNum === page - 2 || pageNum === page + 2) {
                        return <span key={pageNum} className="px-2">...</span>;
                      }
                      return null;
                    })}
                  </div>

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="h-10 w-10 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-[#2a2a2a]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  </div>
    );
}

function FiltersSidebar({
  categories,
  selectedCategory,
  onCategoryChange,
  minPrice,
  maxPrice,
  priceRange,
  onPriceChange,
  onClear,
  hasActiveFilters,
}) {
  const [localMinPrice, setLocalMinPrice] = useState(minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPrice);

  useEffect(() => {
    setLocalMinPrice(minPrice);
    setLocalMaxPrice(maxPrice);
  }, [minPrice, maxPrice]);

  function handlePriceInputChange() {
    onPriceChange(localMinPrice, localMaxPrice);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filtres</h2>
        {hasActiveFilters && (
          <button
            onClick={onClear}
            className="text-xs text-[#2a2a2a]/70 hover:text-[#1a1a1a] underline transition"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-sm font-medium mb-3">Type de vêtement</h3>
        <div className="space-y-2">
          {categories.length === 0 ? (
            <p className="text-xs text-[#2a2a2a]/50">Aucune catégorie disponible</p>
          ) : (
            categories.map((cat) => (
              <label
                key={cat}
                className="flex items-center gap-2 cursor-pointer group hover:bg-[#efe7dd] p-2 rounded-lg transition"
              >
                <input
                  type="checkbox"
                  checked={selectedCategory === cat}
                  onChange={() => onCategoryChange(cat)}
                  className="h-4 w-4 rounded border-[#e0d5c5] text-[#1a1a1a] focus:ring-[#efe7dd]"
                />
                <span className="text-sm text-[#2a2a2a] group-hover:text-[#1a1a1a] capitalize">
                  {cat}
                </span>
              </label>
            ))
          )}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-sm font-medium mb-3 text-[#1a1a1a]">Prix (DT)</h3>
        <div className="space-y-4">
          {/* Range Input */}
          <div className="relative">
            <input
              type="range"
              min={0}
              max={priceRange[1]}
              step={10}
              value={localMaxPrice || priceRange[1]}
              onChange={(e) => {
                const newMax = e.target.value;
                setLocalMaxPrice(newMax);
                onPriceChange(localMinPrice || "0", newMax);
              }}
              className="w-full h-2 bg-[#e0d5c5] rounded-lg appearance-none cursor-pointer accent-[#1a1a1a]"
            />
            <div className="flex justify-between text-xs text-[#2a2a2a]/60 mt-1">
              <span>0 DT</span>
              <span>{priceRange[1]} DT</span>
            </div>
          </div>

          {/* Min/Max Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#2a2a2a]/70 mb-1">Min</label>
              <input
                type="number"
                min="0"
                max={priceRange[1]}
                value={localMinPrice}
                onChange={(e) => setLocalMinPrice(e.target.value)}
                onBlur={handlePriceInputChange}
                placeholder="0"
                className="w-full h-9 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#2a2a2a]/70 mb-1">Max</label>
              <input
                type="number"
                min="0"
                max={priceRange[1]}
                value={localMaxPrice}
                onChange={(e) => setLocalMaxPrice(e.target.value)}
                onBlur={handlePriceInputChange}
                placeholder={priceRange[1].toString()}
                className="w-full h-9 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
              />
            </div>
          </div>

          {/* Quick Price Filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Moins de 50 DT", min: "", max: "50" },
              { label: "50 - 100 DT", min: "50", max: "100" },
              { label: "100 - 200 DT", min: "100", max: "200" },
              { label: "Plus de 200 DT", min: "200", max: "" },
            ].map((range) => (
              <button
                key={range.label}
                onClick={() => onPriceChange(range.min, range.max)}
                className={`px-3 py-1.5 rounded-full text-xs border transition ${
                  minPrice === range.min && maxPrice === range.max
                    ? "bg-[#1a1a1a] text-white border-[#1a1a1a]"
                    : "border-[#e0d5c5] hover:bg-[#efe7dd] text-[#2a2a2a]"
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>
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
      <div className="relative overflow-hidden ornate-border bg-white transition-all duration-500 hover:shadow-2xl">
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
    <div className="rounded-2xl border border-black/10 bg-white overflow-hidden animate-pulse">
      <div className="aspect-square bg-black/5" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-black/10 rounded w-3/4" />
        <div className="h-3 bg-black/10 rounded w-1/2" />
        <div className="h-4 bg-black/10 rounded w-1/3" />
      </div>
    </div>
  );
}
