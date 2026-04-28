import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../context/Api";
import { useAuth } from "../context/AuthContext";
import { Plus, Edit, Trash2, Eye, X, Save, Upload } from "lucide-react";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function Admin() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = useState("clients"); // clients | products | orders
  const [stats, setStats] = useState(null);

  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Product form state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productFormData, setProductFormData] = useState({
    title: "",
    description: "",
    price: "",
    oldPrice: "",
    category: "general",
    tags: "",
    sizes: "",
    colors: "",
    stock: "",
    isActive: true,
    images: [],
  });

  // Order details state
  const [selectedOrder, setSelectedOrder] = useState(null);

  // 🔒 protection
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  async function loadAll() {
    setLoading(true);
    setErr("");
    try {
      const [s, u, p, o] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/admin/products"),
        api.get("/orders"), // admin listAll
      ]);

      setStats(s.data);
      setClients(u.data?.items || []);
      setProducts(p.data?.items || []);
      setOrders(o.data?.items || []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Erreur chargement admin.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const revenue = useMemo(() => Number(stats?.revenue || 0), [stats]);

  // Product CRUD functions
  async function handleCreateProduct() {
    setEditingProduct(null);
    setProductFormData({
      title: "",
      description: "",
      price: "",
      oldPrice: "",
      category: "general",
      tags: "",
      sizes: "",
      colors: "",
      stock: "",
      isActive: true,
      images: [],
    });
    setShowProductForm(true);
  }

  async function handleEditProduct(product) {
    try {
      const res = await api.get(`/products/admin/${product._id}`);
      const p = res.data;
      setEditingProduct(p);
      setProductFormData({
        title: p.title || "",
        description: p.description || "",
        price: p.price || "",
        oldPrice: p.oldPrice || "",
        category: p.category || "general",
        tags: Array.isArray(p.tags) ? p.tags.join(", ") : "",
        sizes: Array.isArray(p.sizes) ? p.sizes.join(", ") : "",
        colors: Array.isArray(p.colors) ? p.colors.join(", ") : "",
        stock: p.stock || "",
        isActive: p.isActive !== false,
        images: Array.isArray(p.images) ? p.images : [],
      });
      setShowProductForm(true);
    } catch (e) {
      setErr(e?.response?.data?.message || "Erreur chargement produit.");
    }
  }

  async function handleDeleteProduct(productId) {
    if (!productId) {
      setErr("ID produit manquant");
      return;
    }

    const confirmed = window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.");
    if (!confirmed) {
      return; // User cancelled
    }
    
    setErr("");
    setLoading(true);
    
    try {
      const res = await api.delete(`/products/${productId}`);
      
      if (res.data?.ok || res.data?.message) {
        await loadAll();
        setErr("");
      } else {
        setErr("Réponse inattendue du serveur");
      }
    } catch (e) {
      const errorMessage = e?.response?.data?.message || e?.response?.data?.error || e?.message || "Erreur lors de la suppression du produit.";
      setErr(`Erreur: ${errorMessage}`);
      setLoading(false);
    }
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setErr("");

    try {
      const data = {
        title: productFormData.title,
        description: productFormData.description,
        price: Number(productFormData.price),
        oldPrice: productFormData.oldPrice ? Number(productFormData.oldPrice) : null,
        category: productFormData.category,
        tags: productFormData.tags
          ? productFormData.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        sizes: productFormData.sizes
          ? productFormData.sizes.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        colors: productFormData.colors
          ? productFormData.colors.split(",").map((c) => c.trim()).filter(Boolean)
          : [],
        stock: Number(productFormData.stock),
        isActive: productFormData.isActive,
        images: productFormData.images,
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, data);
      } else {
        await api.post("/products", data);
      }

      setShowProductForm(false);
      setEditingProduct(null);
      await loadAll();
    } catch (e) {
      setErr(e?.response?.data?.message || "Erreur sauvegarde produit.");
    }
  }

  async function handleUploadImages(e) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErr("");
    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append("images", file);
      });

      // Don't set Content-Type header, let axios set it automatically with boundary
      const res = await api.post("/uploads/product-images", formData);

      if (!res.data?.images || res.data.images.length === 0) {
        setErr("Aucune image n'a été uploadée");
        return;
      }


      setProductFormData((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          ...res.data.images.map((img) => ({
            url: img.url,
            publicId: img.publicId || img.filename || "",
          })),
        ],
      }));
    } catch (e) {
      const errorMessage = e?.response?.data?.message || e?.message || "Erreur upload images.";
      setErr(`Erreur: ${errorMessage}`);
    }
  }

  function removeImage(index) {
    setProductFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  }

  // Order functions
  async function handleUpdateOrderStatus(orderId, status) {
    if (!orderId || !status) {
      setErr("ID commande ou statut manquant.");
      return;
    }

    try {
      setErr("");
      console.log("Updating order status:", { orderId, status });
      
      const res = await api.patch(`/orders/${orderId}/status`, { status });
      console.log("Update response:", res.data);
      
      if (res.data) {
        // Mettre à jour la liste des commandes localement
        setOrders((prev) => {
          const updated = prev.map((o) => {
            if (String(o._id) === String(orderId)) {
              return { ...o, status: res.data.status || status };
            }
            return o;
          });
          console.log("Updated orders list:", updated);
          return updated;
        });
        
        // Mettre à jour la commande sélectionnée si elle est ouverte
        if (selectedOrder && String(selectedOrder._id) === String(orderId)) {
          setSelectedOrder({ ...selectedOrder, status: res.data.status || status });
        }
      }
    } catch (e) {
      console.error("Error updating order status:", e);
      console.error("Error response:", e?.response?.data);
      const errorMsg = e?.response?.data?.message || e?.message || "Erreur mise à jour commande.";
      setErr(errorMsg);
      // Recharger les données en cas d'erreur pour s'assurer de la cohérence
      await loadAll();
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl text-black/85" style={{ fontFamily: "Playfair Display, serif" }}>
            Admin Dashboard
          </h1>
          <p className="mt-2 text-sm text-black/60">Gestion Clients • Produits • Commandes</p>
        </div>

        <button
          onClick={loadAll}
          className="h-10 px-4 rounded-full border border-black/10 hover:bg-black/5 text-sm"
        >
          Refresh
        </button>
      </div>

      {err && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* TOP STATS */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Clients" value={stats?.usersCount ?? "—"} />
        <StatCard title="Produits" value={stats?.productsCount ?? "—"} />
        <StatCard title="Commandes" value={stats?.ordersCount ?? "—"} />
        <StatCard title="Revenue" value={stats ? `${revenue.toFixed(2)} DT` : "—"} />
      </section>

      {/* TABS */}
      <div className="mt-8 flex flex-wrap gap-2">
        <TabBtn active={tab === "clients"} onClick={() => setTab("clients")}>
          Clients
        </TabBtn>
        <TabBtn active={tab === "products"} onClick={() => setTab("products")}>
          Produits
        </TabBtn>
        <TabBtn active={tab === "orders"} onClick={() => setTab("orders")}>
          Commandes
        </TabBtn>
      </div>

      {/* CONTENT */}
      <section className="mt-6">
        {loading ? (
          <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-black/60">
            Loading...
          </div>
        ) : tab === "clients" ? (
          <ClientsTable items={clients} />
        ) : tab === "products" ? (
          <ProductsTable
            items={products}
            onEdit={handleEditProduct}
            onDelete={handleDeleteProduct}
            onCreate={handleCreateProduct}
          />
        ) : (
          <OrdersTable items={orders} onView={setSelectedOrder} onUpdateStatus={handleUpdateOrderStatus} />
        )}
      </section>

      {/* Product Form Modal */}
      {showProductForm && (
        <ProductFormModal
          formData={productFormData}
          setFormData={setProductFormData}
          editing={!!editingProduct}
          onClose={() => {
            setShowProductForm(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveProduct}
          onUploadImages={handleUploadImages}
          onRemoveImage={removeImage}
        />
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdateStatus={handleUpdateOrderStatus}
        />
      )}
    </main>
  );
}

/* ================= UI components ================= */

function StatCard({ title, value }) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-5">
      <p className="text-xs uppercase tracking-[0.18em] text-black/50">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-black/80">{value}</p>
    </div>
  );
}

function TabBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={[
        "h-10 px-4 rounded-full border text-sm transition",
        active ? "bg-black text-white border-black" : "border-black/10 text-black/70 hover:bg-black/5",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/* ================= Tables ================= */

function ClientsTable({ items }) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-black/10">
        <p className="text-sm font-medium text-black/80">Clients</p>
        <p className="text-xs text-black/50">Nombre de commandes + total dépensé</p>
      </div>

      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-black/5 text-black/60">
            <tr>
              <th className="text-left px-4 py-3">Nom</th>
              <th className="text-left px-4 py-3">Email</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Commandes</th>
              <th className="text-left px-4 py-3">Total (DT)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-t border-black/5">
                <td className="px-4 py-3">{u.name}</td>
                <td className="px-4 py-3 text-black/60">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded-full text-xs border border-black/10">{u.role}</span>
                </td>
                <td className="px-4 py-3">{u.ordersCount}</td>
                <td className="px-4 py-3">{Number(u.totalSpent || 0).toFixed(2)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-black/60" colSpan={5}>
                  Aucun client
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProductsTable({ items, onEdit, onDelete, onCreate }) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-black/10 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-black/80">Produits</p>
          <p className="text-xs text-black/50">Liste admin (active + inactive)</p>
        </div>
        <button
          onClick={onCreate}
          className="h-9 px-4 rounded-full bg-black text-white text-sm flex items-center gap-2 hover:bg-black/90 transition"
        >
          <Plus className="h-4 w-4" />
          Nouveau
        </button>
      </div>

      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-black/5 text-black/60">
            <tr>
              <th className="text-left px-4 py-3">Titre</th>
              <th className="text-left px-4 py-3">Prix</th>
              <th className="text-left px-4 py-3">Stock</th>
              <th className="text-left px-4 py-3">Catégorie</th>
              <th className="text-left px-4 py-3">Active</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const productId = String(p._id || p.id || "");
              return (
                <tr key={productId} className="border-t border-black/5">
                  <td className="px-4 py-3">{p.title}</td>
                  <td className="px-4 py-3">{Number(p.price || 0).toFixed(2)} DT</td>
                  <td className="px-4 py-3">{p.stock}</td>
                  <td className="px-4 py-3 text-black/60">{p.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        "px-2 py-1 rounded-full text-xs border",
                        p.isActive
                          ? "border-green-200 text-green-700 bg-green-50"
                          : "border-red-200 text-red-700 bg-red-50",
                      ].join(" ")}
                    >
                      {p.isActive ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEdit(p)}
                        className="h-8 w-8 rounded-full border border-black/10 hover:bg-black/5 flex items-center justify-center transition"
                        title="Éditer"
                      >
                        <Edit className="h-3.5 w-3.5 text-black/70" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete(productId);
                        }}
                        className="h-8 w-8 rounded-full border border-red-200 hover:bg-red-50 flex items-center justify-center transition"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-600" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-black/60" colSpan={6}>
                  Aucun produit
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrdersTable({ items, onView, onUpdateStatus }) {
  const statusColors = {
    pending: "bg-yellow-50 border-yellow-200 text-yellow-700",
    confirmed: "bg-blue-50 border-blue-200 text-blue-700",
    shipped: "bg-purple-50 border-purple-200 text-purple-700",
    delivered: "bg-green-50 border-green-200 text-green-700",
    cancelled: "bg-red-50 border-red-200 text-red-700",
  };

  return (
    <div className="rounded-3xl border border-black/10 bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-black/10">
        <p className="text-sm font-medium text-black/80">Commandes</p>
        <p className="text-xs text-black/50">Liste admin (toutes commandes)</p>
      </div>

      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-black/5 text-black/60">
            <tr>
              <th className="text-left px-4 py-3">Client</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Total</th>
              <th className="text-left px-4 py-3">Paiement</th>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o._id} className="border-t border-black/5">
                <td className="px-4 py-3">
                  <div className="leading-5">
                    <p className="text-black/80">{o.user?.name || "—"}</p>
                    <p className="text-xs text-black/50">{o.user?.email || ""}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={o.status || "pending"}
                    onChange={(e) => {
                      e.preventDefault();
                      onUpdateStatus(o._id, e.target.value);
                    }}
                    className={`px-2 py-1 rounded-full text-xs border transition cursor-pointer outline-none focus:ring-2 focus:ring-black/20 ${
                      statusColors[o.status] || "bg-gray-50 border-gray-200 text-gray-700"
                    }`}
                  >
                    <option value="pending">En attente</option>
                    <option value="confirmed">Confirmée</option>
                    <option value="shipped">Expédiée</option>
                    <option value="delivered">Livrée</option>
                    <option value="cancelled">Annulée</option>
                  </select>
                </td>
                <td className="px-4 py-3">{Number(o.total || 0).toFixed(2)} DT</td>
                <td className="px-4 py-3">
                  {o.paymentMethod} / {o.paymentStatus}
                </td>
                <td className="px-4 py-3 text-black/60">
                  {o.createdAt ? new Date(o.createdAt).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => onView(o)}
                    className="h-8 w-8 rounded-full border border-black/10 hover:bg-black/5 flex items-center justify-center transition"
                    title="Voir détails"
                  >
                    <Eye className="h-3.5 w-3.5 text-black/70" />
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-black/60" colSpan={6}>
                  Aucune commande
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================= Modals ================= */

function ProductFormModal({ formData, setFormData, editing, onClose, onSave, onUploadImages, onRemoveImage }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-black/10 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{editing ? "Éditer le produit" : "Nouveau produit"}</h2>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full border border-black/10 hover:bg-black/5 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSave} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Titre *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Catégorie</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-black/10 outline-none focus:border-black/25"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Prix *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ancien prix</label>
              <input
                type="number"
                step="0.01"
                value={formData.oldPrice}
                onChange={(e) => setFormData({ ...formData, oldPrice: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Stock *</label>
              <input
                type="number"
                required
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Tags (séparés par virgule)</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="tag1, tag2, tag3"
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tailles (séparées par virgule)</label>
              <input
                type="text"
                value={formData.sizes}
                onChange={(e) => setFormData({ ...formData, sizes: e.target.value })}
                placeholder="S, M, L, XL"
                className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Couleurs (séparées par virgule)</label>
            <input
              type="text"
              value={formData.colors}
              onChange={(e) => setFormData({ ...formData, colors: e.target.value })}
              placeholder="Black, White, Pink"
              className="w-full h-10 px-3 rounded-lg border border-black/10 outline-none focus:border-black/25"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Images</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {formData.images.map((img, idx) => (
                <div key={idx} className="relative">
                  <img 
                    src={normalizeImageUrl(img.url)} 
                    alt="" 
                    className="h-20 w-20 object-cover rounded-lg border"
                    onError={(e) => {
                      console.error("Image load error:", img.url, "Normalized:", normalizeImageUrl(img.url));
                      e.target.style.display = "none";
                    }}
                    onLoad={() => {
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveImage(idx)}
                    className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-black/10 hover:bg-black/5 cursor-pointer">
              <Upload className="h-4 w-4" />
              <span className="text-sm">Upload images</span>
              <input type="file" multiple accept="image/*" onChange={onUploadImages} className="hidden" />
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4"
            />
            <label htmlFor="isActive" className="text-sm">
              Produit actif
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 h-10 px-4 rounded-full bg-black text-white text-sm flex items-center justify-center gap-2 hover:bg-black/90"
            >
              <Save className="h-4 w-4" />
              {editing ? "Mettre à jour" : "Créer"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full border border-black/10 text-sm hover:bg-black/5"
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OrderDetailsModal({ order, onClose, onUpdateStatus }) {
  const statusOptions = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  const statusLabels = {
    pending: "En attente",
    confirmed: "Confirmée",
    shipped: "Expédiée",
    delivered: "Livrée",
    cancelled: "Annulée",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-black/10 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Détails de la commande</h2>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full border border-black/10 hover:bg-black/5 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Client Info */}
          <div>
            <h3 className="text-sm font-medium mb-2">Client</h3>
            <div className="bg-black/5 rounded-lg p-3 text-sm">
              <p className="font-medium">{order.user?.name || "—"}</p>
              <p className="text-black/60">{order.user?.email || ""}</p>
            </div>
          </div>

          {/* Items */}
          <div>
            <h3 className="text-sm font-medium mb-2">Articles</h3>
            <div className="space-y-2">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-black/5 rounded-lg p-3">
                  {item.image && (
                    <img src={item.image} alt="" className="h-16 w-16 object-cover rounded" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.title}</p>
                    <p className="text-xs text-black/60">
                      Qté: {item.qty} • {item.size && `Taille: ${item.size}`} {item.color && `• Couleur: ${item.color}`}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{Number(item.price * item.qty).toFixed(2)} DT</p>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h3 className="text-sm font-medium mb-2">Adresse de livraison</h3>
            <div className="bg-black/5 rounded-lg p-3 text-sm">
              <p>{order.shippingAddress?.fullName}</p>
              <p>{order.shippingAddress?.phone}</p>
              <p>{order.shippingAddress?.addressLine}</p>
              <p>
                {order.shippingAddress?.city} {order.shippingAddress?.postalCode && `- ${order.shippingAddress.postalCode}`}
              </p>
            </div>
          </div>

          {/* Totals */}
          <div className="border-t border-black/10 pt-4">
            <div className="flex justify-between text-sm mb-1">
              <span>Sous-total:</span>
              <span>{Number(order.subtotal || 0).toFixed(2)} DT</span>
            </div>
            <div className="flex justify-between text-sm mb-1">
              <span>Livraison:</span>
              <span>{Number(order.shippingPrice || 0).toFixed(2)} DT</span>
            </div>
            <div className="flex justify-between font-semibold mt-2 pt-2 border-t border-black/10">
              <span>Total:</span>
              <span>{Number(order.total || 0).toFixed(2)} DT</span>
            </div>
          </div>

          {/* Status Update */}
          <div>
            <h3 className="text-sm font-medium mb-2">Statut de la commande</h3>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  onClick={() => onUpdateStatus(order._id, status)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition ${
                    order.status === status
                      ? "bg-black text-white border-black"
                      : "border-black/10 hover:bg-black/5"
                  }`}
                >
                  {statusLabels[status] || status}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Info */}
          <div className="text-sm text-black/60">
            <p>
              Paiement: {order.paymentMethod} / {order.paymentStatus}
            </p>
            <p>Date: {order.createdAt ? new Date(order.createdAt).toLocaleString() : "—"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
