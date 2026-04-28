import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./Api";
import { useAuth } from "./AuthContext";

const CartCtx = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);

  async function refreshCart() {
    // Ne pas charger le panier si l'utilisateur n'est pas connecté
    if (!user) {
      setItems([]);
      setSubtotal(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await api.get("/cart"); // GET /api/cart (protected)
      setItems(res.data?.items || []);
      setSubtotal(res.data?.subtotal || 0);
    } catch {
      setItems([]);
      setSubtotal(0);
    } finally {
      setLoading(false);
    }
  }

  // Rafraîchir le panier quand l'utilisateur change (connexion/déconnexion)
  useEffect(() => {
    if (!user) {
      // Si pas d'utilisateur, vider le panier
      setItems([]);
      setSubtotal(0);
      setLoading(false);
      return;
    }

    // Charger le panier si l'utilisateur est connecté
    setLoading(true);
    api
      .get("/cart")
      .then((res) => {
        setItems(res.data?.items || []);
        setSubtotal(res.data?.subtotal || 0);
      })
      .catch(() => {
        setItems([]);
        setSubtotal(0);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user]);

  // POST /api/cart/add
  async function addToCart(productId, qty = 1, opts = {}) {
    if (!user) {
      throw new Error("Vous devez être connecté pour ajouter au panier");
    }
    await api.post("/cart/add", {
      productId,
      qty,
      size: opts.size || "",
      color: opts.color || "",
    });
    await refreshCart(); // ✅ badge update
  }

  // PATCH /api/cart/item
  async function setItemQty(productId, qty, opts = {}) {
    if (!user) {
      throw new Error("Vous devez être connecté pour modifier le panier");
    }
    await api.patch("/cart/item", {
      productId,
      qty,
      size: opts.size || "",
      color: opts.color || "",
    });
    await refreshCart();
  }

  // DELETE /api/cart/clear
  async function clearCart() {
    if (!user) {
      throw new Error("Vous devez être connecté pour vider le panier");
    }
    await api.delete("/cart/clear");
    await refreshCart();
  }

  // ✅ total badge count - s'assurer que c'est toujours un nombre
  const count = useMemo(() => {
    if (!items || items.length === 0) return 0;
    return items.reduce((sum, it) => {
      const qty = Number(it.qty) || 0;
      return sum + qty;
    }, 0);
  }, [items]);

  const value = {
    items,
    subtotal,
    count,
    loading,
    refreshCart,
    addToCart,
    setItemQty,
    clearCart,
  };

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
