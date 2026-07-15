"use client";

interface MarqueeBarProps {
  items: { label: string; value: string; color?: string }[];
  speed?: "fast" | "normal" | "slow";
}

export default function MarqueeBar({ items, speed = "normal" }: MarqueeBarProps) {
  const animClass =
    speed === "fast" ? "animate-marquee" : speed === "slow" ? "animate-marquee-slow" : "animate-marquee";

  const doubled = [...items, ...items]; // duplicate for seamless loop

  return (
    <div
      className="relative overflow-hidden py-3 border-y border-white/5"
      style={{ maskImage: "linear-gradient(90deg, transparent, black 10%, black 90%, transparent)" }}
    >
      <div className={`flex gap-0 ${animClass} whitespace-nowrap`} style={{ width: "max-content" }}>
        {doubled.map((item, i) => (
          <span
            key={i}
            className="flex items-center gap-3 px-6 text-xs font-semibold uppercase tracking-widest text-gray-500"
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ background: item.color || "#6366f1" }}
            />
            <span className="text-gray-400">{item.label}</span>
            <span style={{ color: item.color || "#818cf8" }}>{item.value}</span>
            <span className="text-gray-700 ml-3">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
