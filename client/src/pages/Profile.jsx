import { useAuth } from "../context/AuthContext";
import { useEffect } from "react";
import { Trophy, Star, Target, Shield, ArrowRight, User as UserIcon, Package } from "lucide-react";
import { Link } from "react-router-dom";

const RANKS = [
  { name: "Bronze", min: 0, color: "text-[#b87333]", bg: "bg-[#b87333]/10", border: "border-[#b87333]/20" },
  { name: "Silver", min: 500, color: "text-[#c0c0c0]", bg: "bg-[#c0c0c0]/10", border: "border-[#c0c0c0]/20" },
  { name: "Gold", min: 1000, color: "text-[#ffd700]", bg: "bg-[#ffd700]/10", border: "border-[#ffd700]/20" },
  { name: "Platinum", min: 2000, color: "text-[#e5e4e2]", bg: "bg-[#e5e4e2]/10", border: "border-[#e5e4e2]/20" },
  { name: "Diamond", min: 5000, color: "text-[#b9f2ff]", bg: "bg-[#b9f2ff]/10", border: "border-[#b9f2ff]/20" },
];

export default function Profile() {
  const { user, me } = useAuth();

  useEffect(() => {
    if (me) me();
  }, []);

  if (!user) return null;

  const currentPoints = user.points || 0;
  const currentRank = RANKS.find(r => r.name === (user.rank || "Bronze")) || RANKS[0];
  const nextRank = RANKS[RANKS.indexOf(currentRank) + 1];
  
  const progress = nextRank 
    ? ((currentPoints - currentRank.min) / (nextRank.min - currentRank.min)) * 100
    : 100;

  return (
    <div className="zellige-bg min-h-screen">
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="mb-10 flex flex-col md:flex-row items-center gap-6">
          <div className="h-24 w-24 rounded-full bg-gradient-to-br from-[#800020] to-[#5e0018] flex items-center justify-center text-white shadow-xl shadow-[#800020]/20">
            <UserIcon className="h-10 w-10" />
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
              Bonjour, {user.name}
            </h1>
            <p className="text-[#6b6b6b]">{user.email}</p>
            <div className="mt-2 flex flex-wrap justify-center md:justify-start gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${currentRank.bg} ${currentRank.color} border ${currentRank.border}`}>
                Rang {currentRank.name}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#1a1a1a] text-white">
                {currentPoints} Points
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Gamification Card */}
          <div className="ornate-border bg-white p-8 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#1a1a1a]">Progression</h2>
              <Trophy className={`h-6 w-6 ${currentRank.color}`} />
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-[#6b6b6b]">Prochain Rang: <span className="text-[#1a1a1a]">{nextRank?.name || "Maximum"}</span></span>
                  <span className="font-bold text-[#800020]">{Math.round(progress)}%</span>
                </div>
                <div className="h-3 w-full bg-[#f5f1e8] rounded-full overflow-hidden border border-[#e8e0d3]">
                  <div 
                    className="h-full bg-gradient-to-r from-[#800020] to-[#5e0018] transition-all duration-1000" 
                    style={{ width: `${progress}%` }} 
                  />
                </div>
                {nextRank && (
                  <p className="text-xs text-[#6b6b6b] mt-2">
                    Plus que <span className="font-bold text-[#1a1a1a]">{nextRank.min - currentPoints} points</span> pour devenir {nextRank.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#f5f1e8]">
                <Stat icon={<Star className="h-4 w-4" />} label="Niveau" value={currentRank.name} />
                <Stat icon={<Target className="h-4 w-4" />} label="Points" value={currentPoints} />
                <Stat icon={<Shield className="h-4 w-4" />} label="Statut" value="Actif" />
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <QuickLink to="/orders" label="Mes Commandes" icon={<Package className="h-5 w-5" />} />
            <QuickLink to="/shop" label="Continuer le Shopping" icon={<ArrowRight className="h-5 w-5" />} />
            
            <div className="rounded-3xl bg-[#1a1a1a] p-8 text-white">
              <h3 className="text-lg font-bold mb-2">Avantages {currentRank.name}</h3>
              <ul className="text-sm text-gray-300 space-y-2">
                <li>• Support client prioritaire</li>
                <li>• Points doublés sur les nouveautés</li>
                {currentPoints >= 1000 && <li>• Livraison gratuite illimitée</li>}
                {currentPoints >= 2000 && <li>• Accès exclusif aux ventes privées</li>}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="text-center">
      <div className="flex justify-center mb-1 text-[#800020]">{icon}</div>
      <p className="text-[10px] uppercase text-[#6b6b6b] font-bold">{label}</p>
      <p className="text-sm font-bold text-[#1a1a1a]">{value}</p>
    </div>
  );
}

function QuickLink({ to, label, icon }) {
  return (
    <Link to={to} className="flex items-center justify-between p-5 rounded-2xl border border-[#e8e0d3] hover:border-[#800020] hover:bg-[#faf8f3] transition-all group">
      <div className="flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-[#f5f1e8] flex items-center justify-center text-[#1a1a1a] group-hover:bg-[#800020] group-hover:text-white transition-colors">
          {icon}
        </div>
        <span className="font-semibold text-[#1a1a1a]">{label}</span>
      </div>
      <ArrowRight className="h-5 w-5 text-[#6b6b6b] group-hover:translate-x-1 transition-transform" />
    </Link>
  );
}
