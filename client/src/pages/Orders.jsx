import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../context/Api";
import { useAuth } from "../context/AuthContext";
import { Package, Eye, ChevronRight, ShoppingBag, MapPin, Calendar, CreditCard, AlertCircle } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function Orders() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadOrders();
  }, [user]);

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/orders/mine");
      setOrders(res.data?.items || []);
    } catch (e) {
      setError(e?.response?.data?.message || "Erreur lors du chargement des commandes");
      console.error("Error loading orders:", e);
    } finally {
      setLoading(false);
    }
  }

  const statusLabels = {
    pending: "En attente",
    confirmed: "Confirmée",
    shipped: "Expédiée",
    delivered: "Livrée",
    cancelled: "Annulée",
  };

  const statusColors = {
    pending: "bg-yellow-50 border-yellow-200 text-yellow-700",
    confirmed: "bg-blue-50 border-blue-200 text-blue-700",
    shipped: "bg-purple-50 border-purple-200 text-purple-700",
    delivered: "bg-green-50 border-green-200 text-green-700",
    cancelled: "bg-red-50 border-red-200 text-red-700",
  };

  if (!user) {
    return null; // Will redirect
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Package className="h-6 w-6 text-[#2a2a2a]" />
          <h1 className="text-3xl font-semibold text-[#1a1a1a]" style={{ fontFamily: "Playfair Display, serif" }}>
            Mes Commandes
          </h1>
        </div>
        <p className="text-sm text-[#2a2a2a]/70">Consultez l'historique et le statut de vos commandes</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="h-16 w-16 text-[#2a2a2a]/40 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2 text-[#1a1a1a]">Aucune commande</h2>
          <p className="text-[#2a2a2a]/70 mb-6">Vous n'avez pas encore passé de commande</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#1a1a1a] text-white hover:bg-[#2a2a2a] transition"
          >
            <ShoppingBag className="h-4 w-4" />
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              statusLabels={statusLabels}
              statusColors={statusColors}
              onView={setSelectedOrder}
            />
          ))}
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          statusLabels={statusLabels}
          statusColors={statusColors}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}

function OrderCard({ order, statusLabels, statusColors, onView }) {
  const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }) : "";

  return (
    <div className="rounded-2xl border border-[#e0d5c5] bg-white overflow-hidden hover:border-[#d4c4b0] transition">
      {/* Header */}
      <div className="p-5 border-b border-[#e0d5c5] bg-[#f7f3ee]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-sm font-medium text-[#2a2a2a]/70">Commande #</span>
              <span className="text-sm font-semibold text-[#1a1a1a]">{order._id.slice(-8).toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#2a2a2a]/60">
              <Calendar className="h-3.5 w-3.5" />
              <span>{orderDate}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium border ${
                statusColors[order.status] || "bg-gray-50 border-gray-200 text-gray-700"
              }`}
            >
              {statusLabels[order.status] || order.status}
            </span>
            <button
              onClick={() => onView(order)}
              className="h-9 px-4 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] flex items-center gap-2 text-sm transition text-[#2a2a2a]"
            >
              <Eye className="h-4 w-4" />
              Détails
            </button>
          </div>
        </div>
      </div>

      {/* Items Preview */}
      <div className="p-5">
        <div className="flex flex-wrap gap-4 mb-4">
          {order.items?.slice(0, 3).map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#f7f3ee] flex-shrink-0">
                {item.image ? (
                  <img
                    src={normalizeImageUrl(item.image)}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#2a2a2a]/30">
                    <Package className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium line-clamp-1 text-[#1a1a1a]">{item.title}</p>
                <p className="text-xs text-[#2a2a2a]/60">
                  Qté: {item.qty} • {item.size && `Taille: ${item.size}`} {item.color && `• ${item.color}`}
                </p>
                <p className="text-xs font-medium">{Number(item.price * item.qty).toFixed(2)} DT</p>
              </div>
            </div>
          ))}
          {order.items?.length > 3 && (
            <div className="flex items-center justify-center w-16 h-16 rounded-lg border border-[#e0d5c5] text-xs text-[#2a2a2a]/60">
              +{order.items.length - 3}
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="flex items-center justify-between pt-4 border-t border-[#e0d5c5]">
          <div className="text-sm text-[#2a2a2a]/70">
            <span>{order.items?.length || 0} {order.items?.length === 1 ? "article" : "articles"}</span>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#2a2a2a]/60">Total</p>
            <p className="text-lg font-semibold text-[#1a1a1a]">{Number(order.total || 0).toFixed(2)} DT</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderDetailsModal({ order, statusLabels, statusColors, onClose }) {
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a]/50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-[#e0d5c5] px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[#1a1a1a]">Détails de la commande</h2>
            <p className="text-xs text-[#2a2a2a]/60 mt-1">Commande #{order._id.slice(-8).toUpperCase()}</p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full border border-[#e0d5c5] hover:bg-[#efe7dd] flex items-center justify-center text-[#2a2a2a]"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#2a2a2a]/70 mb-1">Statut</p>
              <span
                className={`inline-block px-3 py-1.5 rounded-full text-sm font-medium border ${
                  statusColors[order.status] || "bg-gray-50 border-gray-200 text-gray-700"
                }`}
              >
                {statusLabels[order.status] || order.status}
              </span>
            </div>
            <div className="text-right">
              <p className="text-sm text-[#2a2a2a]/70 mb-1">Date</p>
              <p className="text-sm font-medium">{orderDate}</p>
            </div>
          </div>

          {/* Items */}
          <div>
            <h3 className="text-sm font-medium mb-3">Articles</h3>
            <div className="space-y-3">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex items-center gap-4 p-3 bg-black/5 rounded-lg">
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-white flex-shrink-0">
                    {item.image ? (
                      <img
                        src={normalizeImageUrl(item.image)}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-black/20">
                        <Package className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm mb-1">{item.title}</p>
                    <p className="text-xs text-black/60 mb-2">
                      Qté: {item.qty} • {item.size && `Taille: ${item.size}`} {item.color && `• Couleur: ${item.color}`}
                    </p>
                    <p className="text-sm font-semibold">{Number(item.price * item.qty).toFixed(2)} DT</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Adresse de livraison
            </h3>
            <div className="bg-black/5 rounded-lg p-4 text-sm">
              <p className="font-medium">{order.shippingAddress?.fullName}</p>
              <p className="text-black/70">{order.shippingAddress?.phone}</p>
              <p className="text-black/70">{order.shippingAddress?.addressLine}</p>
              <p className="text-black/70">
                {order.shippingAddress?.city}
                {order.shippingAddress?.postalCode && ` ${order.shippingAddress.postalCode}`}
              </p>
              {order.shippingAddress?.country && (
                <p className="text-black/70">{order.shippingAddress.country}</p>
              )}
            </div>
          </div>

          {/* Payment Info */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Paiement
            </h3>
            <div className="bg-black/5 rounded-lg p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-black/60">Méthode:</span>
                <span className="font-medium">
                  {order.paymentMethod === "cod" ? "Paiement à la livraison" : "Carte bancaire"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/60">Statut:</span>
                <span className="font-medium">
                  {order.paymentStatus === "paid" ? "Payé" : "Non payé"}
                </span>
              </div>
            </div>
          </div>

          {/* Totals */}
          <div className="border-t border-black/10 pt-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-black/60">Sous-total:</span>
                <span>{Number(order.subtotal || 0).toFixed(2)} DT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-black/60">Livraison:</span>
                <span>{Number(order.shippingPrice || 0).toFixed(2)} DT</span>
              </div>
              <div className="flex justify-between font-semibold text-lg pt-2 border-t border-black/10">
                <span>Total:</span>
                <span>{Number(order.total || 0).toFixed(2)} DT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderCardSkeleton() {
  return (
    <div className="rounded-2xl border border-black/10 bg-white overflow-hidden animate-pulse">
      <div className="p-5 border-b border-black/10 bg-black/5">
        <div className="h-4 bg-black/10 rounded w-1/4 mb-2" />
        <div className="h-3 bg-black/10 rounded w-1/3" />
      </div>
      <div className="p-5">
        <div className="flex gap-4 mb-4">
          <div className="w-16 h-16 bg-black/5 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-black/10 rounded w-3/4" />
            <div className="h-3 bg-black/10 rounded w-1/2" />
          </div>
        </div>
        <div className="h-4 bg-black/10 rounded w-1/4" />
      </div>
    </div>
  );
}
