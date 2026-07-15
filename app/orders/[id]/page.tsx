"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, getSession } from "@/lib/api";
import Link from "next/link";

const STATUS_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  pending: { label: "Pending Payment", icon: "⏳", color: "text-gray-500" },
  paid: { label: "Paid — Awaiting Start", icon: "💳", color: "text-blue-600" },
  in_progress: { label: "In Progress", icon: "⚡", color: "text-amber-600" },
  completed: { label: "Completed", icon: "✅", color: "text-emerald-600" },
  cancelled: { label: "Cancelled", icon: "✖", color: "text-red-500" },
  refunded: { label: "Refunded", icon: "↩", color: "text-purple-600" },
};

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`text-2xl transition-transform hover:scale-110 ${s <= value ? "text-amber-400" : "text-gray-200"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [session, setSession] = useState<any>(null);
  const msgEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) { router.push("/login"); return; }
    setSession(s);
    loadAll();
  }, [orderId]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadAll() {
    try {
      const [orderData, timelineData, msgData] = await Promise.all([
        api.get(`orders`).then((d: any) => d.orders.find((o: any) => o.id === orderId)),
        api.get(`orders/${orderId}/status`),
        api.get(`orders/${orderId}/messages`),
      ]);
      setOrder(orderData);
      setTimeline(timelineData.timeline || []);
      setMessages(msgData.messages || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMsg.trim()) return;
    setSendingMsg(true);
    try {
      const res = await api.post(`orders/${orderId}/messages`, { content: newMsg.trim() });
      setMessages((prev) => [...prev, res.message]);
      setNewMsg("");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSendingMsg(false);
    }
  }

  async function changeStatus(status: string) {
    setChangingStatus(true);
    try {
      await api.post(`orders/${orderId}/status`, { status });
      await loadAll();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setChangingStatus(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post("reviews", { orderId, rating: reviewRating, comment: reviewComment });
      setReviewDone(true);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSubmittingReview(false);
    }
  }

  if (!order || !session) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  const isBuyer = session.user.id === order.buyer_id;
  const isSeller = session.user.id === order.seller_id;
  const statusInfo = STATUS_LABELS[order.status] || { label: order.status, icon: "•", color: "" };
  const statusKeys = Object.keys(STATUS_LABELS);
  const currentIdx = statusKeys.indexOf(order.status);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/orders" className="text-sm text-indigo-600 hover:underline">← All Orders</Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{order.listing_title}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {isBuyer ? `Seller: ${order.seller_name}` : `Buyer: ${order.buyer_name}`} ·{" "}
            <span className="font-semibold text-indigo-600">${Number(order.amount).toFixed(2)}</span>
          </p>
        </div>
        <div className={`text-lg font-semibold ${statusInfo.color} flex items-center gap-2`}>
          <span>{statusInfo.icon}</span>
          <span>{statusInfo.label}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Timeline + Actions */}
        <div className="space-y-6">
          {/* Timeline */}
          <div className="bg-white border rounded-2xl p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Order Timeline</h2>
            <div className="relative">
              {/* Track */}
              <div className="absolute left-3.5 top-0 bottom-0 w-0.5 bg-gray-100" />
              <div className="space-y-4">
                {[
                  { status: "pending", label: "Order Created" },
                  { status: "paid", label: "Payment Confirmed" },
                  { status: "in_progress", label: "Work Started" },
                  { status: "completed", label: "Delivered & Complete" },
                ].map((step, i) => {
                  const done = currentIdx >= statusKeys.indexOf(step.status);
                  const timelineEntry = timeline.find((t) => t.status === step.status);
                  return (
                    <div key={step.status} className="flex gap-4 relative">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 z-10 text-xs font-bold border-2 transition-colors ${
                        done ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-gray-200 text-gray-300"
                      }`}>
                        {done ? "✓" : i + 1}
                      </div>
                      <div className="pb-4">
                        <p className={`text-sm font-medium ${done ? "text-gray-900" : "text-gray-400"}`}>{step.label}</p>
                        {timelineEntry && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {new Date(timelineEntry.created_at).toLocaleString()}
                            {timelineEntry.note && ` · ${timelineEntry.note}`}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Status Actions */}
          {(isSeller || isBuyer) && !["completed", "cancelled", "refunded"].includes(order.status) && (
            <div className="bg-white border rounded-2xl p-5">
              <h2 className="font-semibold text-gray-900 mb-3">Actions</h2>
              <div className="space-y-2">
                {isSeller && order.status === "paid" && (
                  <button
                    onClick={() => changeStatus("in_progress")}
                    disabled={changingStatus}
                    className="w-full bg-amber-500 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-amber-600 disabled:opacity-50 transition-colors"
                  >
                    ⚡ Start Working
                  </button>
                )}
                {isSeller && order.status === "in_progress" && (
                  <button
                    onClick={() => changeStatus("completed")}
                    disabled={changingStatus}
                    className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    ✅ Mark Complete
                  </button>
                )}
                {isBuyer && ["paid", "in_progress"].includes(order.status) && (
                  <button
                    onClick={() => { if (confirm("Cancel this order?")) changeStatus("cancelled"); }}
                    disabled={changingStatus}
                    className="w-full border border-red-200 text-red-600 py-2.5 rounded-xl text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors"
                  >
                    ✖ Cancel Order
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Review Form */}
          {isBuyer && order.status === "completed" && (
            <div className="bg-white border rounded-2xl p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Leave a Review</h2>
              {reviewDone ? (
                <div className="text-center py-4">
                  <p className="text-emerald-600 font-medium">✅ Review submitted!</p>
                  <Link href={`/sellers/${order.seller_id}`} className="text-sm text-indigo-600 hover:underline mt-1 block">
                    View seller profile
                  </Link>
                </div>
              ) : (
                <form onSubmit={submitReview} className="space-y-3">
                  <StarPicker value={reviewRating} onChange={setReviewRating} />
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience..."
                    rows={3}
                    className="w-full border rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right: Message Thread */}
        <div className="lg:col-span-2 bg-white border rounded-2xl flex flex-col" style={{ minHeight: 480 }}>
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-gray-900">Messages</h2>
            <p className="text-xs text-gray-400 mt-0.5">Between buyer and seller</p>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {messages.length === 0 && (
              <p className="text-center text-gray-400 text-sm py-8">No messages yet. Start the conversation!</p>
            )}
            {messages.map((m) => {
              const isMe = m.sender_id === session.user.id;
              return (
                <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-xs lg:max-w-sm rounded-2xl px-4 py-2.5 ${
                    isMe
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : "bg-gray-100 text-gray-900 rounded-bl-sm"
                  }`}>
                    {!isMe && <p className="text-xs font-semibold mb-1 text-indigo-600">{m.sender_name}</p>}
                    <p className="text-sm leading-relaxed">{m.content}</p>
                    <p className={`text-xs mt-1 ${isMe ? "text-indigo-200" : "text-gray-400"}`}>
                      {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={msgEndRef} />
          </div>

          {!["cancelled", "refunded"].includes(order.status) && (
            <form onSubmit={sendMessage} className="p-4 border-t flex gap-3">
              <input
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
              <button
                type="submit"
                disabled={sendingMsg || !newMsg.trim()}
                className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {sendingMsg ? "..." : "Send"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
