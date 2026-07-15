"use client";
import { useEffect, useRef, useState } from "react";
import { getSession } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";

const MOCK_CHATS = [
  { id: 1, name: "John Doe",    avatar: "J", role: "Buyer",  project: "E-commerce Website",    lastMessage: "The AI preview looks great! Can you add a checkout?", time: "2h ago",   unread: true,  online: true  },
  { id: 2, name: "Sarah Smith", avatar: "S", role: "Seller", project: "Landing Page Redesign", lastMessage: "Started working on your code. Ready by Friday.",         time: "1d ago",   unread: false, online: false },
  { id: 3, name: "Mike Johnson",avatar: "M", role: "Buyer",  project: "Portfolio Website",    lastMessage: "Thanks for the quick delivery! Deployment worked great.",  time: "3d ago",   unread: false, online: true  },
];

const GRADIENT = [
  "from-indigo-500 to-purple-600",
  "from-cyan-500 to-indigo-600",
  "from-purple-500 to-pink-600",
];

export default function MessagesPage() {
  const [user, setUser]              = useState<any>(null);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [input, setInput]            = useState("");
  const [messages, setMessages]      = useState<any[]>([]);
  const bottomRef                    = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(getSession()?.user || null);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendMessage() {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { id: Date.now(), text: input, isMe: true, time: "Just now" }]);
    setInput("");
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="glass-void rounded-3xl p-12 text-center border border-white/[0.04] space-y-4">
          <p className="text-3xl">🔒</p>
          <p className="text-gray-400">Please log in to view your messages.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-violet">💬 Messages</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl text-white">
          Messages
        </motion.h1>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="grid lg:grid-cols-3 gap-6"
        style={{ height: "calc(100vh - 320px)", minHeight: 500 }}
      >
        {/* ── Chat List ── */}
        <div className="glass-void rounded-3xl border border-white/[0.05] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.05]">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
            {MOCK_CHATS.map((chat, i) => (
              <motion.button
                key={chat.id}
                onClick={() => { setSelectedChat(chat); setMessages([{ id: 0, text: chat.lastMessage, isMe: false, time: chat.time }]); }}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07, duration: 0.4 }}
                className={`w-full text-left flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-white/[0.03] ${selectedChat?.id === chat.id ? "bg-white/[0.05]" : ""}`}
              >
                <div className="relative flex-shrink-0">
                  <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${GRADIENT[i % 3]} flex items-center justify-center text-white font-bold text-sm`}>
                    {chat.avatar}
                  </div>
                  {chat.online && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#04040a] animate-breathe" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-white truncate">{chat.name}</p>
                    <p className="text-[10px] text-gray-600 flex-shrink-0 ml-2">{chat.time}</p>
                  </div>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">{chat.lastMessage}</p>
                  <p className="text-[10px] text-indigo-400/70 mt-0.5">{chat.project}</p>
                </div>
                {chat.unread && (
                  <div className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0 animate-breathe" />
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* ── Chat Window ── */}
        <div className="lg:col-span-2 glass-void rounded-3xl border border-white/[0.05] overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            {selectedChat ? (
              <motion.div
                key={selectedChat.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col h-full"
              >
                {/* Header */}
                <div className="px-6 py-4 border-b border-white/[0.05] flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${GRADIENT[MOCK_CHATS.findIndex(c => c.id === selectedChat.id) % 3]} flex items-center justify-center text-white font-bold text-sm`}>
                    {selectedChat.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{selectedChat.name}</p>
                    <p className="text-[10px] text-gray-500">{selectedChat.project}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-1.5 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedChat.online ? "bg-emerald-400 animate-breathe" : "bg-gray-600"}`} />
                    <span className={selectedChat.online ? "text-emerald-400" : "text-gray-600"}>
                      {selectedChat.online ? "Online" : "Offline"}
                    </span>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {messages.map((msg, i) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: i === messages.length - 1 ? 0 : 0, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className={`flex ${msg.isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[75%] px-4 py-2.5 text-sm leading-relaxed ${msg.isMe ? "bubble-me text-white" : "bubble-them text-gray-200"}`}>
                        {msg.text}
                        <p className={`text-[10px] mt-1 ${msg.isMe ? "text-indigo-200/60" : "text-gray-600"} text-right`}>{msg.time}</p>
                      </div>
                    </motion.div>
                  ))}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="px-5 py-4 border-t border-white/[0.05]">
                  <div className="flex gap-3 items-end">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                      placeholder="Type a message…"
                      className="flex-1 input-premium py-3 text-sm"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={sendMessage}
                      disabled={!input.trim()}
                      className="btn-primary px-5 py-3 flex-shrink-0 disabled:opacity-30"
                    >
                      ↑
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex items-center justify-center"
              >
                <div className="text-center space-y-4">
                  <div className="text-5xl animate-float inline-block">💬</div>
                  <p className="text-white font-semibold">Select a conversation</p>
                  <p className="text-sm text-gray-500">Choose a chat from the left to start messaging</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
