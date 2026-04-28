import { useState } from "react";
import { CreditCard, ShieldCheck, Lock, AlertCircle, CheckCircle2 } from "lucide-react";

export default function MockPayment({ total, onPaymentSuccess, onCancel }) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cardData, setCardData] = useState({
    number: "",
    name: "",
    expiry: "",
    cvc: "",
  });

  const handleProcess = (e) => {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
      setTimeout(() => {
        onPaymentSuccess();
      }, 2000);
    }, 2000);
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-500">
        <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center mb-4">
          <CheckCircle2 className="h-10 w-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-[#1a1a1a] mb-2">Paiement Réussi !</h2>
        <p className="text-[#6b6b6b]">Votre transaction a été traitée avec succès.</p>
        <p className="text-sm font-medium text-[#800020] mt-4">Redirection vers vos commandes...</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-[#1a1a1a]">Paiement Sécurisé</h2>
          <p className="text-sm text-[#6b6b6b]">Montant à régler: <span className="font-bold text-[#800020]">{total.toFixed(2)} DT</span></p>
        </div>
        <div className="h-12 w-12 rounded-2xl bg-[#faf8f3] border border-[#e8e0d3] flex items-center justify-center">
          <ShieldCheck className="h-6 w-6 text-[#800020]" />
        </div>
      </div>

      <form onSubmit={handleProcess} className="space-y-5">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#6b6b6b]">Numéro de Carte</label>
          <div className="relative">
            <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#6b6b6b]" />
            <input
              type="text"
              required
              placeholder="0000 0000 0000 0000"
              value={cardData.number}
              onChange={(e) => setCardData({ ...cardData, number: e.target.value })}
              className="w-full h-12 pl-12 pr-4 rounded-xl border border-[#e8e0d3] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition-all text-[#1a1a1a]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#6b6b6b]">Nom sur la Carte</label>
          <input
            type="text"
            required
            placeholder="John Doe"
            value={cardData.name}
            onChange={(e) => setCardData({ ...cardData, name: e.target.value })}
            className="w-full h-12 px-4 rounded-xl border border-[#e8e0d3] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition-all text-[#1a1a1a]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6b6b6b]">Expiration</label>
            <input
              type="text"
              required
              placeholder="MM/YY"
              value={cardData.expiry}
              onChange={(e) => setCardData({ ...cardData, expiry: e.target.value })}
              className="w-full h-12 px-4 rounded-xl border border-[#e8e0d3] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition-all text-[#1a1a1a]"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[#6b6b6b]">CVC</label>
            <input
              type="password"
              required
              placeholder="***"
              maxLength="3"
              value={cardData.cvc}
              onChange={(e) => setCardData({ ...cardData, cvc: e.target.value })}
              className="w-full h-12 px-4 rounded-xl border border-[#e8e0d3] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition-all text-[#1a1a1a]"
            />
          </div>
        </div>

        <div className="pt-4 space-y-4">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 rounded-full bg-[#1a1a1a] text-white font-bold text-lg flex items-center justify-center gap-2 hover:bg-[#800020] transition-all duration-300 disabled:opacity-50 shadow-lg shadow-[#1a1a1a]/10"
          >
            {loading ? (
              <>
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Traitement sécurisé...
              </>
            ) : (
              <>
                <Lock className="h-5 w-5" />
                Payer {total.toFixed(2)} DT
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full text-sm font-medium text-[#6b6b6b] hover:text-[#1a1a1a] transition-colors"
          >
            Annuler et revenir
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 text-[10px] text-[#6b6b6b] font-medium uppercase tracking-widest pt-4 border-t border-[#e8e0d3]">
          <ShieldCheck className="h-3 w-3" />
          Cryptage SSL 256 bits
        </div>
      </form>
    </div>
  );
}
