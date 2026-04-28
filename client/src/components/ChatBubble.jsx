import { Link, useNavigate } from "react-router-dom";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#800020] [animation-delay:-0.3s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#800020] [animation-delay:-0.15s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[#800020]" />
    </div>
  );
}

function ProductCard({ product }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  async function handleBuyNow() {
    if (!user) {
      navigate("/login");
      return;
    }

    await addToCart(product._id, 1);
    navigate("/cart");
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-[0_12px_35px_rgba(128,0,32,0.08)]">
      <Link to={`/product/${product.slug}`} className="block aspect-[4/3] bg-[#f5f1e8]">
        {product.image ? (
          <img
            src={normalizeImageUrl(product.image)}
            alt={product.title}
            className="h-full w-full object-cover transition duration-500 hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#800020]/50">
            <ShoppingBag className="h-10 w-10" />
          </div>
        )}
      </Link>

      <div className="space-y-3 p-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#800020]/70">
            {product.category || "Traditional product"}
          </p>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block text-sm font-semibold text-[#1a1a1a] transition hover:text-[#800020]"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-[#800020]">
            {Number(product.price).toFixed(2)} DT
          </span>
          {product.oldPrice && product.oldPrice > product.price && (
            <span className="text-xs text-[#1a1a1a]/45 line-through">
              {Number(product.oldPrice).toFixed(2)} DT
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleBuyNow}
            className="inline-flex flex-1 items-center justify-center rounded-full bg-[#800020] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#5e0018]"
          >
            Buy Now
          </button>
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex items-center gap-1 rounded-full border border-[#e3d5c0] px-3 py-2 text-xs font-medium text-[#1a1a1a] transition hover:bg-[#f5f1e8]"
          >
            View
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ChatBubble({ message }) {
  const isAssistant = message.role === "assistant";

  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[88%] rounded-[24px] px-4 py-3 shadow-sm transition-all ${
          isAssistant
            ? "rounded-bl-md border border-[#eadfce] bg-white text-[#1a1a1a]"
            : "rounded-br-md bg-[#800020] text-white"
        }`}
      >
        {message.pending ? (
          <TypingDots />
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
        )}

        {isAssistant && Array.isArray(message.products) && message.products.length > 0 && !message.pending && (
          <div className="mt-4 grid gap-3">
            {message.products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
