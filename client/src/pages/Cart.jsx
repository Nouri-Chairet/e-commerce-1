import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../context/Api";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, AlertCircle, CreditCard, Banknote, ShieldCheck } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";
import MockPayment from "../components/MockPayment";

export default function Cart() {
  const { items, subtotal, loading, setItemQty, refreshCart } = useCart();
  const { user, me } = useAuth();
  const navigate = useNavigate();

  const [updating, setUpdating] = useState({});
  const [removing, setRemoving] = useState({});
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Shipping form state
  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
    country: "Tunisia",
  });

  const [selectedPayment, setSelectedPayment] = useState("cod");
  const [showMockPayment, setShowMockPayment] = useState(false);

  // Shipping price is always 7 DT
  const shippingPrice = 7;
  const total = subtotal + shippingPrice;

  async function handleUpdateQty(item, newQty) {
    if (newQty < 1) return;
    if (newQty > item.stock) {
      setError(`Stock insuffisant. Maximum disponible: ${item.stock}`);
      return;
    }

    setUpdating({ ...updating, [item.key]: true });
    setError("");
    try {
      await setItemQty(item.productId, newQty, {
        size: item.size || "",
        color: item.color || "",
      });
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors de la mise à jour");
    } finally {
      setUpdating({ ...updating, [item.key]: false });
    }
  }

  async function handleRemoveItem(item) {
    setRemoving({ ...removing, [item.key]: true });
    setError("");
    try {
      await setItemQty(item.productId, 0, {
        size: item.size || "",
        color: item.color || "",
      });
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors de la suppression");
    } finally {
      setRemoving({ ...removing, [item.key]: false });
    }
  }

  async function handlePlaceOrder(e) {
    if (e) e.preventDefault();
    setError("");
    setSuccess("");

    // Validation
    if (!shippingAddress.fullName || !shippingAddress.phone || !shippingAddress.addressLine || !shippingAddress.city) {
      setError("Veuillez remplir tous les champs obligatoires de l'adresse");
      return;
    }

    if (items.length === 0) {
      setError("Votre panier est vide");
      return;
    }

    if (selectedPayment === "online" && !showMockPayment) {
      setShowMockPayment(true);
      return;
    }

    setPlacingOrder(true);
    try {
      // Convert cart items to order format
      const orderItems = items.map((item) => ({
        productId: item.productId,
        qty: item.qty,
        size: item.size || "",
        color: item.color || "",
      }));

      const res = await api.post("/orders", {
        items: orderItems,
        shippingAddress,
        shippingPrice,
        paymentMethod: selectedPayment,
        paymentStatus: selectedPayment === "online" ? "paid" : "pending",
      });

      // Clear cart after successful order
      await refreshCart();
      // Refresh user data (points, rank)
      if (me) await me();
      
      setSuccess("Commande passée avec succès !");
      setShowMockPayment(false);
      
      // Redirect to orders page after 2 seconds
      setTimeout(() => {
        navigate("/orders");
      }, 2000);
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors de la commande");
    } finally {
      setPlacingOrder(false);
    }
  }

  // Redirect if not logged in
  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="text-center py-20">
          <ShoppingBag className="h-16 w-16 text-[#2a2a2a]/40 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold mb-2 text-[#1a1a1a]">Connexion requise</h2>
          <p className="text-[#2a2a2a]/70 mb-6">Vous devez être connecté pour voir votre panier</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#1a1a1a] text-white hover:bg-[#2a2a2a] transition"
          >
            Se connecter
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-4 p-4 border border-[#e0d5c5] rounded-2xl animate-pulse">
              <div className="w-24 h-24 bg-[#f7f3ee] rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-[#f7f3ee] rounded w-3/4" />
                <div className="h-4 bg-[#f7f3ee] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="text-center py-20">
          <ShoppingBag className="h-16 w-16 text-[#2a2a2a]/40 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold mb-2 text-[#1a1a1a]">Votre panier est vide</h2>
          <p className="text-[#2a2a2a]/70 mb-6">Découvrez nos produits et ajoutez-les à votre panier</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#1a1a1a] text-white hover:bg-[#2a2a2a] transition"
          >
            <ArrowRight className="h-4 w-4" />
            Aller à la boutique
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="zellige-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-3xl font-semibold mb-8" style={{ fontFamily: "Playfair Display, serif" }}>
        Mon Panier
      </h1>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <CartItem
              key={item.key}
              item={item}
              onUpdateQty={handleUpdateQty}
              onRemove={handleRemoveItem}
              updating={updating[item.key]}
              removing={removing[item.key]}
            />
          ))}
        </div>

        {/* Order Summary & Checkout */}
        <div className="lg:col-span-1">
          <div className="sticky top-8">
            <div className="ornate-border bg-white p-6 space-y-6 shadow-xl">
              <h2 className="text-lg font-semibold text-[#1a1a1a]">Résumé de la commande</h2>

              {/* Totals */}
              <div className="space-y-3 border-t border-[#e0d5c5] pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-[#2a2a2a]/70">Sous-total</span>
                  <span className="font-medium text-[#1a1a1a]">{Number(subtotal).toFixed(2)} DT</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#2a2a2a]/70">Livraison</span>
                  <span className="font-medium text-[#1a1a1a]">{Number(shippingPrice).toFixed(2)} DT</span>
                </div>
                <div className="flex justify-between text-lg font-semibold pt-3 border-t border-[#e0d5c5] text-[#1a1a1a]">
                  <span>Total</span>
                  <span>{Number(total).toFixed(2)} DT</span>
                </div>
              </div>

              {/* Shipping Form */}
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <h3 className="text-sm font-medium">Adresse de livraison</h3>

                <div>
                  <label className="block text-xs text-[#2a2a2a]/70 mb-1">
                    Nom complet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#2a2a2a]/70 mb-1">
                    Téléphone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                    placeholder="+216 12 345 678"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#2a2a2a]/70 mb-1">
                    Adresse <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress.addressLine}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, addressLine: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                    placeholder="123 Rue Example"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#2a2a2a]/70 mb-1">
                      Ville <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress.city}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, city: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                      placeholder="Tunis"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#2a2a2a]/70 mb-1">Code postal</label>
                    <input
                      type="text"
                      value={shippingAddress.postalCode}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, postalCode: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                      placeholder="1000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#2a2a2a]/70 mb-1">Pays</label>
                  <input
                    type="text"
                    value={shippingAddress.country}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, country: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#e0d5c5] outline-none focus:border-[#d4c4b0] focus:ring-2 focus:ring-[#efe7dd] text-sm text-[#1a1a1a]"
                  />
                </div>

                {/* Payment Info */}
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Mode de paiement</h3>
                  
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPayment("cod")}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                        selectedPayment === "cod"
                          ? "border-[#1a1a1a] bg-[#faf8f3]"
                          : "border-[#e0d5c5] hover:border-[#d4c4b0]"
                      }`}
                    >
                      <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${selectedPayment === "cod" ? "border-[#1a1a1a]" : "border-[#e0d5c5]"}`}>
                        {selectedPayment === "cod" && <div className="h-2.5 w-2.5 rounded-full bg-[#1a1a1a]" />}
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-sm font-semibold text-[#1a1a1a]">Paiement à la livraison</p>
                        <p className="text-[10px] text-[#6b6b6b] uppercase tracking-wider font-bold">Standard</p>
                      </div>
                      <Banknote className="h-5 w-5 text-[#6b6b6b]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedPayment("online")}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                        selectedPayment === "online"
                          ? "border-[#1a1a1a] bg-[#faf8f3]"
                          : "border-[#e0d5c5] hover:border-[#d4c4b0]"
                      }`}
                    >
                      <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${selectedPayment === "online" ? "border-[#1a1a1a]" : "border-[#e0d5c5]"}`}>
                        {selectedPayment === "online" && <div className="h-2.5 w-2.5 rounded-full bg-[#1a1a1a]" />}
                      </div>
                      <div className="flex-1 text-left">
                        <p className="text-sm font-semibold text-[#1a1a1a]">Paiement en ligne</p>
                        <p className="text-[10px] text-[#800020] uppercase tracking-wider font-bold">Mock Payment Gateway</p>
                      </div>
                      <CreditCard className="h-5 w-5 text-[#6b6b6b]" />
                    </button>
                  </div>

                  {selectedPayment === "online" && (
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2">
                      <ShieldCheck className="h-4 w-4 text-blue-500 mt-0.5" />
                      <p className="text-[11px] text-blue-700 leading-tight">
                        Le paiement en ligne est sécurisé. Vous serez redirigé vers une interface de simulation de paiement.
                      </p>
                    </div>
                  )}
                </div>

                {/* Place Order Button */}
                <button
                  type="submit"
                  disabled={placingOrder}
                  className="w-full h-12 rounded-full bg-[#1a1a1a] text-white font-medium flex items-center justify-center gap-2 hover:bg-[#2a2a2a] disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {placingOrder ? (
                    <>
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Traitement...
                    </>
                  ) : (
                    <>
                      Passer la commande
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <p className="text-xs text-[#2a2a2a]/60 text-center">
                  En passant cette commande, vous acceptez nos conditions générales de vente
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Mock Payment Modal */}
      {showMockPayment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowMockPayment(false)} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <MockPayment 
              total={total} 
              onPaymentSuccess={() => handlePlaceOrder()} 
              onCancel={() => setShowMockPayment(false)} 
            />
          </div>
        </div>
      )}
    </div>
  </div>
  );
}

function CartItem({ item, onUpdateQty, onRemove, updating, removing }) {
  const [localQty, setLocalQty] = useState(item.qty);

  function handleQtyChange(newQty) {
    if (newQty < 1 || newQty > item.stock) return;
    setLocalQty(newQty);
    onUpdateQty(item, newQty);
  }

  const itemTotal = Number(item.price) * Number(item.qty);

  return (
    <div className="flex gap-4 p-4 ornate-border bg-white shadow-md hover:shadow-xl transition-all duration-500">
      {/* Image */}
      <Link to={`/product/${item.slug || item.productId}`} className="flex-shrink-0">
        <div className="w-24 h-24 rounded-lg overflow-hidden bg-[#f7f3ee]">
          {item.image ? (
            <img src={normalizeImageUrl(item.image)} alt={item.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#2a2a2a]/30">
              <ShoppingBag className="h-8 w-8" />
            </div>
          )}
        </div>
      </Link>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <Link to={`/product/${item.slug || item.productId}`}>
          <h3 className="font-medium text-sm mb-1 hover:text-[#1a1a1a] transition line-clamp-2 text-[#2a2a2a]">
            {item.title}
          </h3>
        </Link>
        <div className="text-xs text-[#2a2a2a]/70 space-y-1">
          {item.size && <p>Taille: {item.size}</p>}
          {item.color && <p>Couleur: {item.color}</p>}
          <p>Prix unitaire: {Number(item.price).toFixed(2)} DT</p>
          {item.stock < 10 && (
            <p className="text-orange-600">Stock faible: {item.stock} restants</p>
          )}
        </div>

        {/* Quantity Controls */}
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleQtyChange(item.qty - 1)}
              disabled={item.qty <= 1 || updating}
              className="h-8 w-8 rounded-lg border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition text-[#2a2a2a]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-sm font-medium w-8 text-center">{item.qty}</span>
            <button
              onClick={() => handleQtyChange(item.qty + 1)}
              disabled={item.qty >= item.stock || updating}
              className="h-8 w-8 rounded-lg border border-[#e0d5c5] hover:bg-[#efe7dd] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition text-[#2a2a2a]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="text-sm font-semibold">{itemTotal.toFixed(2)} DT</span>
        </div>
      </div>

      {/* Remove Button */}
      <button
        onClick={() => onRemove(item)}
        disabled={removing}
        className="flex-shrink-0 h-8 w-8 rounded-lg border border-red-200 hover:bg-red-50 flex items-center justify-center transition disabled:opacity-50"
        title="Supprimer"
      >
        {removing ? (
          <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4 text-red-600" />
        )}
      </button>
    </div>
  );
}
