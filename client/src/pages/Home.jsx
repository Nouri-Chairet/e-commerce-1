import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../context/Api";
import heroImage from "../assets/tradivarus_hero.jpg";
import { normalizeImageUrl } from "../utils/imageUrl";

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  async function load() {
    setLoading(true);
    setErr("");
    try {
      const res = await api.get("/products"); // ✅ GET /api/products
      const data = res.data;
      const list = data?.items || data?.products || data?.data || data || [];
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Erreur chargement produits.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const newArrivals = useMemo(() => {
    // tri (si createdAt existe)
    const copy = [...items];
    copy.sort((a, b) => {
      const da = new Date(a.createdAt || a.updatedAt || 0).getTime();
      const db = new Date(b.createdAt || b.updatedAt || 0).getTime();
      return db - da;
    });
    return copy.slice(0, 8);
  }, [items]);

  return (
    <main className="zellige-bg min-h-screen">
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#faf8f3] via-[#f5f1e8] to-[#e8e0d3]">
        <div className="mx-auto max-w-7xl px-4 py-20 lg:py-28 grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#6b6b6b] font-medium mb-4">
              Tradivarus • Artisanat Tunisien
            </p>

            <h1
              className="text-5xl lg:text-7xl leading-[1.1] text-[#1a1a1a] mb-6"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              L'âme de la <br /> Tunisie chez vous
            </h1>

            <p className="text-lg text-[#3a3a3a] leading-relaxed max-w-xl mb-8">
              Découvrez une collection unique de vêtements traditionnels et d'objets d'artisanat tunisien faits main avec passion.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="h-14 px-8 rounded-full bg-[#800020] text-white text-sm font-semibold grid place-items-center hover:bg-[#5e0018] transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Découvrir la collection
              </Link>

              <Link
                to="/last-arrivals"
                className="h-14 px-8 rounded-full border-2 border-[#800020] text-[#800020] text-sm font-semibold grid place-items-center hover:bg-[#800020] hover:text-white transition-all duration-200"
              >
                Nouveautés
              </Link>
            </div>

            <div className="mt-10 flex gap-8 text-sm">
              <div>
                <p className="font-semibold text-[#800020] mb-1">Héritage Artisanal</p>
                <p className="text-[#6b6b6b]">Sécurisé et simple</p>
              </div>
              <div>
                <p className="font-semibold text-[#800020] mb-1">Fait Main</p>
                <p className="text-[#6b6b6b]">Partout en Tunisie</p>
              </div>
              <div>
                <p className="font-semibold text-[#800020] mb-1">100% Tunisien</p>
                <p className="text-[#6b6b6b]">Toujours disponible</p>
              </div>
            </div>
          </div>

          {/* right visual */}
          <div className="relative">
            <div className="aspect-[4/5] ornate-border bg-white shadow-2xl overflow-hidden group">
              <img
                src={heroImage}
                alt="Tradivarus hero"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="absolute -bottom-8 -left-8 hidden lg:block">
              <div className="rounded-2xl border border-[#e8e0d3] bg-white/95 backdrop-blur-sm px-6 py-4 shadow-xl">
                <p className="text-xs uppercase tracking-wider text-[#6b6b6b] font-medium">Nouvelle collection</p>
                <p className="mt-2 text-base font-semibold text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>Tradition & Modernité</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="arabesque-divider mx-auto max-w-4xl" />

      {/* NEW ARRIVALS */}
      <section className="mx-auto max-w-7xl px-4 py-20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#800020]/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        <div className="flex items-end justify-between gap-4 mb-12">
          <div>
            <h2 className="text-4xl font-semibold text-[#1a1a1a] mb-3" style={{ fontFamily: "'Playfair Display', serif" }}>
              Nouveautés
            </h2>
            <p className="text-[#6b6b6b]">
              Découvrez nos dernières arrivées
            </p>
          </div>

          <Link
            to="/shop"
            className="text-sm font-medium text-[#800020] hover:text-[#5e0018] underline underline-offset-4 transition-colors"
          >
            Voir tout →
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-3xl border border-black/10 overflow-hidden">
                <div className="aspect-[4/5] bg-black/5" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 bg-black/5 rounded" />
                  <div className="h-4 w-1/3 bg-black/5 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : err ? (
          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {err}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p._id || p.id || p.slug} p={p} />
            ))}
          </div>
        )}
      </section>

      <div className="arabesque-divider mx-auto max-w-4xl" />

      {/* PRO SECTION */}
      <section className="bg-gradient-to-b from-white to-[#faf8f3] py-20">
        <div className="mx-auto max-w-7xl px-4 grid gap-8 lg:grid-cols-3">
          <Feature
            title="Artisanat Authentique"
            text="Chaque pièce est fabriquée par des artisans tunisiens talentueux, préservant des techniques séculaires."
          />
          <Feature
            title="Matériaux Nobles"
            text="Soie, laine, cuivre et céramique : nous n'utilisons que les meilleurs matériaux de notre terre."
          />
          <Feature
            title="Livraison Rapide"
            text="Expédition rapide avec suivi en temps réel. Paiement sécurisé à la livraison."
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#e8e0d3] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 grid gap-12 lg:grid-cols-3">
          <div>
            <h3 className="text-2xl font-semibold text-[#1a1a1a] mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Tradivarus
            </h3>
            <p className="text-[#6b6b6b] leading-relaxed mb-6">
              Votre destination pour l'artisanat et la mode traditionnelle tunisienne. Un héritage partagé avec amour.
            </p>

            <div className="space-y-2 text-sm text-[#6b6b6b]">
              <p className="flex items-center gap-2">
                <span>📩</span> contact@tradivarus.com
              </p>
              <p className="flex items-center gap-2">
                <span>📞</span> +216 53 400 900
              </p>
              <p className="flex items-center gap-2">
                <span>📍</span> Monastir
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#1a1a1a] mb-4">Navigation</p>
            <div className="space-y-3 text-sm">
              <Link className="block text-[#6b6b6b] hover:text-[#800020] transition-colors" to="/shop">Boutique</Link>
              <Link className="block text-[#6b6b6b] hover:text-[#800020] transition-colors" to="/last-arrivals">Nouveautés</Link>
              <Link className="block text-[#6b6b6b] hover:text-[#800020] transition-colors" to="/orders">Mes commandes</Link>
              <Link className="block text-[#6b6b6b] hover:text-[#800020] transition-colors" to="/login">Connexion</Link>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#1a1a1a] mb-4">Localisation</p>
            <div className="mt-3 overflow-hidden rounded-2xl border border-[#e8e0d3] shadow-sm">
              <iframe
                title="map"
                src="https://www.google.com/maps?q=Tunis&output=embed"
                width="100%"
                height="220"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#e8e0d3] bg-[#faf8f3]">
          <div className="mx-auto max-w-7xl px-4 py-6 text-xs text-[#6b6b6b] flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Tradivarus. Tous droits réservés.</p>
            <p>Conçu avec ♥ pour la mode féminine</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ================= components ================= */

function Feature({ title, text }) {
  return (
    <div className="rounded-2xl border border-[#e8e0d3] bg-white p-8 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <p className="text-base font-semibold text-[#1a1a1a] mb-3">{title}</p>
      <p className="text-sm text-[#6b6b6b] leading-relaxed">{text}</p>
    </div>
  );
}

function ProductCard({ p }) {
  const title = p?.title || p?.name || "";
  const price = Number(p?.price || 0);
  const slug = p?.slug || p?._id || p?.id;
  const imageUrl = normalizeImageUrl(p?.images?.[0]?.url || "");

  return (
    <Link
      to={`/product/${encodeURIComponent(slug)}`}
      className="group block ornate-border bg-white overflow-hidden hover:shadow-2xl transition-all duration-500"
    >
      <div className="aspect-[4/5] bg-[#faf8f3] overflow-hidden relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="h-full w-full bg-[#faf8f3] flex items-center justify-center">
            <span className="text-[#6b6b6b] text-sm">Image non disponible</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      <div className="p-5">
        <p className="text-sm font-semibold text-[#1a1a1a] line-clamp-2 mb-2 group-hover:text-[#800020] transition-colors">{title}</p>
        <p className="text-base font-bold text-[#800020]">{price.toFixed(2)} DT</p>
      </div>
    </Link>
  );
}
