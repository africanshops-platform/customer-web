import { motion, AnimatePresence } from 'framer-motion';
import { RestaurantMenu } from '@mui/icons-material';
import { useState, useRef, useEffect } from 'react';

/* ─────────────────────────────────────────────────────────
   ChatWidget — slide-up panel pinned to bottom-right corner
   ───────────────────────────────────────────────────────── */
function ChatWidget({ restaurantName, orderRef }) {
  const [open, setOpen]       = useState(false);
  const [input, setInput]     = useState("");
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: "restaurant",
      text: `Hi there! 👋 Thanks for your order${orderRef ? ` #${orderRef}` : ""}. How can we help you today?`,
      time: new Date(),
    },
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const formatTime = (d) =>
    new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { id: Date.now(), from: "user", text, time: new Date() }]);
    setInput("");
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          from: "restaurant",
          text: "Got it! Our team will attend to this shortly. Thank you for reaching out. 🍽️",
          time: new Date(),
        },
      ]);
    }, 1200);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">

      {/* Slide-up chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.97 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="mb-4 rounded-2xl overflow-hidden flex flex-col"
            style={{
              width: "clamp(360px, 92vw, 480px)",
              height: "clamp(500px, 70vh, 680px)",
              border: "1px solid rgba(229,231,235,1)",
              background: "white",
              boxShadow: "0 24px 64px rgba(0,0,0,0.18), 0 8px 24px rgba(234,88,12,0.12)",
            }}
          >
            {/* Header */}
            <div
              className="px-6 py-5 flex items-center gap-4 flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" }}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(255,255,255,0.22)", boxShadow: "0 0 0 3px rgba(255,255,255,0.15)" }}
              >
                <RestaurantMenu sx={{ color: "white", fontSize: "1.5rem" }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-base leading-tight truncate">
                  {restaurantName || "Restaurant"}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <motion.div
                    className="w-2.5 h-2.5 rounded-full bg-green-300"
                    animate={{ opacity: [1, 0.35, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <p className="text-orange-100 text-sm">Online · usually responds in minutes</p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.12, backgroundColor: "rgba(255,255,255,0.18)" }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setOpen(false)}
                className="text-white/80 hover:text-white transition-colors flex-shrink-0 p-2 rounded-xl"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </motion.button>
            </div>

            {/* Order context strip */}
            {orderRef && (
              <div
                className="px-5 py-2.5 flex items-center gap-2.5 flex-shrink-0"
                style={{ background: "rgba(249,115,22,0.06)", borderBottom: "1px solid rgba(249,115,22,0.15)" }}
              >
                <svg className="w-4 h-4 text-orange-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "#ea580c" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-sm text-orange-700 font-semibold">Chatting about Order #{orderRef}</p>
              </div>
            )}

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-5 py-5 space-y-5"
              style={{ background: "#f9fafb", minHeight: 0 }}
            >
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex ${msg.from === "user" ? "justify-end" : "justify-start"} items-end gap-2.5`}
                >
                  {msg.from === "restaurant" && (
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)", boxShadow: "0 2px 8px rgba(234,88,12,0.3)" }}
                    >
                      <RestaurantMenu sx={{ color: "white", fontSize: "0.85rem" }} />
                    </div>
                  )}
                  <div className="max-w-[76%]">
                    <div
                      className="px-5 py-3 text-sm leading-relaxed"
                      style={
                        msg.from === "user"
                          ? {
                              background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                              color: "white",
                              borderRadius: "18px 18px 4px 18px",
                              boxShadow: "0 3px 12px rgba(234,88,12,0.28)",
                            }
                          : {
                              background: "white",
                              color: "#374151",
                              border: "1px solid rgba(229,231,235,1)",
                              borderRadius: "18px 18px 18px 4px",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                            }
                      }
                    >
                      {msg.text}
                    </div>
                    <p
                      className="text-xs text-gray-400 mt-1.5 px-1"
                      style={{ textAlign: msg.from === "user" ? "right" : "left" }}
                    >
                      {formatTime(msg.time)}
                    </p>
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div
              className="px-5 py-4 flex items-center gap-3 flex-shrink-0"
              style={{ background: "white", borderTop: "1px solid rgba(229,231,235,1)" }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type a message to the restaurant…"
                className="flex-1 text-sm text-gray-800 rounded-xl px-5 py-3 outline-none"
                style={{
                  background: "#f9fafb",
                  border: "1px solid rgba(229,231,235,1)",
                  transition: "border-color 0.15s, box-shadow 0.15s",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#f97316";
                  e.target.style.boxShadow = "0 0 0 3px rgba(249,115,22,0.12)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "rgba(229,231,235,1)";
                  e.target.style.boxShadow = "none";
                }}
              />
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={sendMessage}
                disabled={!input.trim()}
                className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
                style={{
                  background: input.trim()
                    ? "linear-gradient(135deg, #f97316 0%, #ea580c 100%)"
                    : "rgba(229,231,235,1)",
                  boxShadow: input.trim() ? "0 4px 14px rgba(234,88,12,0.4)" : "none",
                  transition: "background 0.2s, box-shadow 0.2s",
                }}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke={input.trim() ? "white" : "#9ca3af"}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB toggle button — wide pill when closed, compact X when open */}
      <AnimatePresence mode="wait">
        {open ? (
          <motion.button
            key="close-fab"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.2 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.93 }}
            className="w-14 h-14 rounded-full text-white flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              boxShadow: "0 6px 24px rgba(234,88,12,0.45)",
            }}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </motion.button>
        ) : (
          <motion.button
            key="open-fab"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22 }}
            whileHover={{ scale: 1.04, y: -3 }}
            whileTap={{ scale: 0.97 }}
            className="relative flex items-center gap-4 text-white rounded-2xl"
            style={{
              background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              boxShadow: "0 10px 32px rgba(234,88,12,0.52)",
              padding: "16px 28px 16px 20px",
            }}
          >
            {/* Icon container */}
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.22)" }}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="white">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>

            {/* Label */}
            <div className="text-left">
              <p className="font-bold text-base leading-tight">Chat with Restaurant</p>
              <div className="flex items-center gap-1.5 mt-1">
                <motion.div
                  className="w-2 h-2 rounded-full bg-green-300"
                  animate={{ opacity: [1, 0.35, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <p className="text-orange-100 text-xs font-medium">Online now</p>
              </div>
            </div>

            {/* Green badge */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.15 }}
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-green-400 flex items-center justify-center"
              style={{ border: "2.5px solid white", boxShadow: "0 2px 8px rgba(34,197,94,0.5)" }}
            >
              <motion.div
                className="w-2 h-2 rounded-full bg-green-300"
                animate={{ scale: [1, 1.6, 1], opacity: [1, 0, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ChatWidget;
