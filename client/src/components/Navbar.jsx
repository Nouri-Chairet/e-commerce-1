import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, ShoppingBag, User, LogOut, LayoutDashboard, Package, Menu, X, Trophy } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const nav = useNavigate();
  const [params] = useSearchParams();

  const { user, logout } = useAuth();
  const { count } = useCart();

  const [q, setQ] = useState(params.get("search") || "");
  const [openUser, setOpenUser] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isLogged = !!user;
  const isAdmin = user?.role === "admin";

  const cartCount = useMemo(() => Number(count || 0), [count]);

  useEffect(() => {
    function onClick(e) {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target)) setOpenUser(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    setQ(params.get("search") || "");
  }, [params]);

  function onSubmit(e) {
    e.preventDefault();
    const value = q.trim();
    nav(value ? `/shop?search=${encodeURIComponent(value)}` : "/shop");
  }

  async function onLogout() {
    try {
      await logout();
    } finally {
      setOpenUser(false);
      nav("/");
    }
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 zellige-bg border-b-2 border-[#800020]/20 ${
        scrolled ? "py-2 shadow-md" : "py-4"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4">
        <div className="h-20 flex items-center justify-between gap-4">
          {/* LEFT */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#3a3a3a]">
            <Link className="hover:text-[#800020] transition-colors duration-200" to="/">Home</Link>
            <Link className="hover:text-[#800020] transition-colors duration-200" to="/shop">Shop</Link>
            <Link className="hover:text-[#800020] transition-colors duration-200" to="/last-arrivals">Last Arrivals</Link>

            {/* ✅ Mes commandes visible si connecté */}
            {isLogged && (
              <Link className="hover:text-[#1a1a1a] transition flex items-center gap-2" to="/orders">
                <Package className="h-4 w-4" />
                Mes commandes
              </Link>
            )}
          </nav>

          {/* CENTER BRAND */}
          <Link
            to="/"
            className="flex-1 md:flex-none text-center md:text-left select-none"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            <span className="text-3xl font-semibold tracking-tight text-[#1a1a1a] hover:text-[#800020] transition-colors duration-200">
              Tradivarus
            </span>
          </Link>

          {/* RIGHT */}
          <div className="flex items-center gap-3">
            {/* SEARCH */}
            <form onSubmit={onSubmit} className="hidden sm:flex items-center">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b6b6b]" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Rechercher..."
                  className="h-11 w-64 rounded-full border border-[#e8e0d3] bg-white pl-11 pr-4 text-sm text-[#1a1a1a] placeholder:text-[#6b6b6b] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 transition-all"
                />
              </div>
            </form>

            {/* CART */}
            <Link
              to="/cart"
              className="relative grid place-items-center h-11 w-11 rounded-full border border-[#e8e0d3] hover:bg-[#faf8f3] hover:border-[#800020] transition-all duration-200"
              title="Cart"
            >
              <ShoppingBag className="h-5 w-5 text-[#3a3a3a]" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#800020] text-white text-xs font-semibold grid place-items-center shadow-sm">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            {/* AUTH */}
            {!isLogged ? (
              <Link
                to="/login"
                className="h-11 px-5 rounded-full border-2 border-[#800020] text-sm font-medium text-[#800020] hover:bg-[#800020] hover:text-white transition-all duration-200 grid place-items-center"
              >
                Connexion
              </Link>
            ) : (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setOpenUser((v) => !v)}
                  className="h-11 px-4 rounded-full border border-[#e8e0d3] hover:bg-[#faf8f3] hover:border-[#800020] transition-all duration-200 flex items-center gap-2"
                >
                  <User className="h-4 w-4 text-[#3a3a3a]" />
                  <div className="hidden lg:flex flex-col items-start -space-y-1">
                    <span className="max-w-[100px] truncate text-sm font-semibold text-[#1a1a1a]">
                      {user?.name || "User"}
                    </span>
                    <span className="text-[10px] text-[#800020] font-bold uppercase tracking-tighter">
                      {user?.rank || "Bronze"} • {user?.points || 0} pts
                    </span>
                  </div>

                  {isAdmin && (
                    <span className="hidden sm:block ml-1 rounded-full bg-[#1a1a1a] text-white text-[10px] font-semibold px-2 py-0.5">
                      Admin
                    </span>
                  )}
                </button>

                {openUser && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#e8e0d3] bg-white shadow-xl overflow-hidden">
                    <Link
                      to="/profile"
                      onClick={() => setOpenUser(false)}
                      className="px-4 py-3 text-sm text-[#3a3a3a] hover:bg-[#faf8f3] hover:text-[#800020] flex items-center gap-2 transition-colors"
                    >
                      <User className="h-4 w-4" />
                      Mon Profil
                    </Link>

                    <Link
                      to="/orders"
                      onClick={() => setOpenUser(false)}
                      className="px-4 py-3 text-sm text-[#3a3a3a] hover:bg-[#faf8f3] hover:text-[#800020] flex items-center gap-2 transition-colors"
                    >
                      <Package className="h-4 w-4" />
                      Mes commandes
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setOpenUser(false)}
                        className="px-4 py-3 text-sm text-[#3a3a3a] hover:bg-[#faf8f3] hover:text-[#800020] flex items-center gap-2 transition-colors"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full px-4 py-3 text-sm text-[#3a3a3a] hover:bg-[#faf8f3] hover:text-[#800020] flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* MOBILE MENU TOGGLE */}
            <button
              onClick={() => setOpenMenu(!openMenu)}
              className="md:hidden h-11 w-11 rounded-full border border-[#e8e0d3] hover:bg-[#faf8f3] flex items-center justify-center transition-colors duration-200"
            >
              {openMenu ? <X className="h-5 w-5 text-[#3a3a3a]" /> : <Menu className="h-5 w-5 text-[#3a3a3a]" />}
            </button>
          </div>
        </div>

        {/* MOBILE MENU CONTENT */}
        {openMenu && (
          <div className="md:hidden py-4 border-t border-[#e8e0d3]/50 animate-in slide-in-from-top duration-300">
            <nav className="flex flex-col gap-1">
              <Link
                onClick={() => setOpenMenu(false)}
                className="px-4 py-3 text-base font-medium text-[#3a3a3a] hover:bg-[#faf8f3] rounded-xl transition-colors"
                to="/"
              >
                Home
              </Link>
              <Link
                onClick={() => setOpenMenu(false)}
                className="px-4 py-3 text-base font-medium text-[#3a3a3a] hover:bg-[#faf8f3] rounded-xl transition-colors"
                to="/shop"
              >
                Shop
              </Link>
              <Link
                onClick={() => setOpenMenu(false)}
                className="px-4 py-3 text-base font-medium text-[#3a3a3a] hover:bg-[#faf8f3] rounded-xl transition-colors"
                to="/last-arrivals"
              >
                Last Arrivals
              </Link>
              {isLogged && (
                <Link
                  onClick={() => setOpenMenu(false)}
                  className="px-4 py-3 text-base font-medium text-[#3a3a3a] hover:bg-[#faf8f3] rounded-xl transition-colors flex items-center gap-3"
                  to="/orders"
                >
                  <Package className="h-5 w-5 text-[#800020]" />
                  Mes commandes
                </Link>
              )}
              {isLogged && (
                <div className="mx-4 mt-2 p-4 bg-gradient-to-br from-[#faf8f3] to-[#f5f1e8] rounded-2xl border border-[#e8e0d3]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs uppercase tracking-wider text-[#6b6b6b] font-bold">Mon Rang</span>
                    <span className="text-xs font-bold text-[#800020] px-2 py-0.5 bg-white rounded-full border border-[#800020]/20 shadow-sm">{user?.rank || "Bronze"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#800020]" />
                    <span className="text-sm font-semibold text-[#1a1a1a]">{user?.points || 0} Points</span>
                  </div>
                </div>
              )}
            </nav>
          </div>
        )}

        {/* MOBILE SEARCH */}
        <div className="sm:hidden pb-3">
          <form onSubmit={onSubmit}>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b6b6b]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher..."
                className="h-11 w-full rounded-full border border-[#e8e0d3] bg-white pl-11 pr-4 text-sm text-[#1a1a1a] placeholder:text-[#6b6b6b] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 transition-all"
              />
            </div>
          </form>
        </div>
      </div>
    </header>
  );
}
