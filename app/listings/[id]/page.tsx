"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, getSession } from "@/lib/api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<any>(null);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState("");
  
  // Razorpay sandbox simulation states
  const [showSimulator, setShowSimulator] = useState(false);
  const [checkoutData, setCheckoutData] = useState<any>(null);
  const [simulating, setSimulating] = useState(false);

  const router = useRouter();

  useEffect(() => {
    api.get(`listings/${id}`).then((d) => setListing(d.listing)).catch((e) => setError(e.message));
  }, [id]);

  // Load Razorpay checkout.js script dynamically
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  async function handleBuy() {
    const session = getSession();
    if (!session) return router.push("/login");
    setBuying(true);
    setError("");
    
    try {
      const data = await api.post("checkout", { listingId: id });
      setCheckoutData(data);

      const hasRealKeys = !data.isMock;
      const isRzpLoaded = typeof window !== "undefined" && window.Razorpay;

      if (hasRealKeys && isRzpLoaded) {
        // Launch standard Razorpay Checkout
        const options = {
          key: data.key,
          amount: data.amount,
          currency: data.currency,
          name: "Skillbridge",
          description: `Purchase: ${data.title}`,
          order_id: data.razorpayOrderId,
          handler: async function (response: any) {
            try {
              setBuying(true);
              await api.post("checkout/callback", {
                orderId: data.orderId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              router.push("/orders?success=1");
            } catch (err: any) {
              setError(err.message || "Payment verification failed.");
              setBuying(false);
            }
          },
          prefill: {
            name: data.name,
            email: data.email,
          },
          theme: {
            color: "#6366f1",
          },
          modal: {
            ondismiss: function () {
              setBuying(false);
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Fallback to our custom simulated Sandbox payment modal
        setShowSimulator(true);
      }
    } catch (e: any) {
      setError(e.message || "Failed to initiate checkout");
      setBuying(false);
    }
  }

  async function handleSimulateSuccess() {
    if (!checkoutData) return;
    setSimulating(true);
    setError("");
    
    try {
      await api.post("checkout/callback", {
        orderId: checkoutData.orderId,
        razorpayPaymentId: `pay_mock_${Math.random().toString(36).slice(2, 10)}`,
        razorpaySignature: "mock_sig_12345",
      });
      setShowSimulator(false);
      router.push("/orders?success=1");
    } catch (err: any) {
      setError(err.message || "Simulated verification failed.");
      setSimulating(false);
      setBuying(false);
    }
  }

  function handleSimulateFail() {
    setError("Simulated payment declined in Sandbox mode.");
    setShowSimulator(false);
    setBuying(false);
  }

  if (error && !listing) return <p className="text-red-500 font-semibold">{error}</p>;
  if (!listing) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6 relative">
      {/* Listing Card */}
      <div className="glass-card rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-[60px] pointer-events-none" />

        <div className="flex justify-between items-start gap-4">
          <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">{listing.title}</h1>
          <span className="text-indigo-400 font-extrabold text-2xl md:text-3xl flex-shrink-0">${Number(listing.price).toFixed(2)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400">
          <span>
            by{" "}
            <Link href={`/sellers/${listing.seller_id}`} className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
              {listing.seller_name}
            </Link>
          </span>
          <span>•</span>
          <span className="bg-white/5 border border-white/5 px-2 py-0.5 rounded text-gray-400 text-xs font-bold uppercase tracking-wide">
            {listing.category}
          </span>
          <span>•</span>
          <span className="text-xs">👁 {listing.view_count || 0} views</span>
          {listing.trust_score !== undefined && listing.trust_score !== null && (
            <>
              <span>•</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                🛡️ Seller Trust Score: {Math.round(listing.trust_score)}/100
              </span>
            </>
          )}
        </div>

        <div className="border-t border-white/5 pt-6">
          <p className="text-gray-300 leading-relaxed whitespace-pre-line text-sm md:text-base">{listing.description}</p>
        </div>

        {listing.tags?.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {listing.tags.map((t: string) => (
              <span key={t} className="bg-white/5 border border-white/5 text-xs text-gray-400 px-3 py-1 rounded-full font-medium">
                #{t}
              </span>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        <div className="pt-4 border-t border-white/5">
          <button
            onClick={handleBuy}
            disabled={buying}
            className="w-full btn-primary py-3.5 text-base flex items-center justify-center gap-2"
          >
            {buying ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Initiating payment...
              </>
            ) : (
              <>⚡ Buy this service</>
            )}
          </button>
        </div>
      </div>

      {/* ── Simulated Razorpay Sandbox Modal ── */}
      {showSimulator && checkoutData && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 px-4">
          <div className="glass-card rounded-3xl border border-white/5 p-6 md:p-8 max-w-md w-full shadow-2xl relative overflow-hidden space-y-6 animate-scale-in">
            {/* Glowing accents */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-[40px]" />
            <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-purple-500/10 rounded-full blur-[40px]" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">💳</span>
                <div>
                  <h3 className="font-extrabold text-white text-base">Razorpay Checkout</h3>
                  <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Sandbox Simulator</p>
                </div>
              </div>
              <span className="text-[10px] bg-white/5 border border-white/10 px-2 py-0.5 rounded text-gray-500 font-bold">MOCK</span>
            </div>

            {/* Order Details Summary */}
            <div className="bg-black/30 rounded-2xl p-4 border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Service</span>
                <span className="text-white font-semibold truncate max-w-[200px]">{checkoutData.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Merchant</span>
                <span className="text-white font-semibold">Skillbridge Freelance</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount Due</span>
                <span className="text-indigo-400 font-bold">${Number(checkoutData.price).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Client Contact</span>
                <span className="text-white font-medium">{checkoutData.email}</span>
              </div>
            </div>

            <p className="text-gray-400 text-xs leading-relaxed text-center">
              Choose an action below to simulate Razorpay's secure webhook payment flow in this local testing environment.
            </p>

            {/* Actions */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleSimulateSuccess}
                disabled={simulating}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {simulating ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Completing payment...
                  </>
                ) : (
                  <>✓ Simulate Payment Success</>
                )}
              </button>
              <button
                type="button"
                onClick={handleSimulateFail}
                disabled={simulating}
                className="w-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 font-semibold py-3 rounded-xl text-xs transition-colors"
              >
                ✗ Simulate Payment Decline (Failure)
              </button>
              <button
                type="button"
                onClick={() => { setShowSimulator(false); setBuying(false); }}
                disabled={simulating}
                className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/5 py-3 rounded-xl text-xs transition-colors"
              >
                Cancel Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
