"use client";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";

const CATEGORIES = [
  { id: 1,  name: "Web Development",   icon: "🌐", description: "Build and maintain websites, web apps, and online platforms",          subcategories: ["Frontend","Backend","Full Stack","WordPress","Shopify"],                 count: 1240, gradient: "from-indigo-600 to-violet-700",    accent: "#818cf8" },
  { id: 2,  name: "Mobile Development",icon: "📱", description: "Create native and cross-platform mobile applications",                   subcategories: ["iOS","Android","React Native","Flutter","Ionic"],                       count: 856,  gradient: "from-cyan-600 to-indigo-700",      accent: "#22d3ee" },
  { id: 3,  name: "UI/UX Design",      icon: "🎨", description: "Design beautiful and intuitive interfaces and experiences",              subcategories: ["UI Design","UX Research","Wireframing","Prototyping","Design Systems"],  count: 923,  gradient: "from-pink-600 to-rose-700",        accent: "#f472b6" },
  { id: 4,  name: "Graphic Design",    icon: "✏️", description: "Create visual content for branding, marketing, and print",              subcategories: ["Logo Design","Branding","Illustration","Print Design","Social Media"],  count: 1567, gradient: "from-orange-600 to-amber-700",     accent: "#fb923c" },
  { id: 5,  name: "Writing & Content", icon: "✍️", description: "Professional writing, editing, and content creation services",           subcategories: ["Copywriting","Blog Writing","Technical Writing","Editing","Translation"],count: 2103, gradient: "from-emerald-600 to-teal-700",     accent: "#34d399" },
  { id: 6,  name: "Marketing & SEO",   icon: "📈", description: "Digital marketing, SEO, and growth strategies",                         subcategories: ["SEO","Social Media Marketing","Email Marketing","PPC","Analytics"],     count: 789,  gradient: "from-violet-600 to-purple-800",    accent: "#c084fc" },
  { id: 7,  name: "Data Science & AI", icon: "🤖", description: "Machine learning, data analysis, and AI solutions",                     subcategories: ["Machine Learning","Data Analysis","AI/ML","Data Visualization","NLP"],  count: 445,  gradient: "from-sky-600 to-cyan-800",         accent: "#38bdf8" },
  { id: 8,  name: "DevOps & Cloud",    icon: "☁️", description: "Cloud infrastructure, CI/CD, and deployment automation",                subcategories: ["AWS","Google Cloud","Azure","Docker","Kubernetes"],                    count: 634,  gradient: "from-slate-600 to-zinc-700",       accent: "#94a3b8" },
  { id: 9,  name: "Video & Animation", icon: "🎬", description: "Video production, editing, and animation services",                     subcategories: ["Video Editing","Animation","Motion Graphics","Voice Over","Production"],count: 512,  gradient: "from-red-600 to-rose-800",         accent: "#f87171" },
  { id: 10, name: "Audio & Music",     icon: "🎵", description: "Audio production, music composition, and sound design",                 subcategories: ["Music Production","Voice Over","Sound Design","Audio Editing","Mixing"], count: 378,  gradient: "from-fuchsia-600 to-pink-700",     accent: "#e879f9" },
];

function CategoryCard({ cat, index }: { cat: typeof CATEGORIES[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32, filter: "blur(8px)" }}
      animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
      transition={{ delay: index * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -6, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
      className="relative group cursor-pointer overflow-hidden rounded-2xl border border-white/[0.06] glass-card card-shimmer"
    >
      {/* Gradient background on hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
        style={{ background: `linear-gradient(135deg, ${cat.accent}10 0%, ${cat.accent}05 100%)` }}
      />

      {/* Glow orb */}
      <div
        className="absolute top-0 right-0 w-32 h-32 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-full"
        style={{ background: `radial-gradient(circle, ${cat.accent}25 0%, transparent 70%)`, filter: "blur(20px)" }}
      />

      <div className="relative z-10 p-6 space-y-4">
        {/* Top row */}
        <div className="flex items-start justify-between">
          <motion.div
            className={`w-12 h-12 rounded-xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-2xl shadow-lg`}
            whileHover={{ scale: 1.12, rotate: 5 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            {cat.icon}
          </motion.div>
          <span className="text-[10px] text-gray-600 font-bold uppercase tracking-wider">
            {cat.count.toLocaleString()} listings
          </span>
        </div>

        {/* Index number — editorial */}
        <div
          className="absolute top-4 right-16 text-6xl font-extrabold opacity-[0.04] group-hover:opacity-[0.07] transition-opacity duration-500 select-none pointer-events-none leading-none"
          style={{ fontFamily: "'Syne', sans-serif", color: cat.accent }}
        >
          {String(cat.id).padStart(2, "0")}
        </div>

        <div className="space-y-2">
          <h3 className="font-extrabold text-white text-base leading-snug group-hover:text-[var(--accent-color)] transition-colors duration-200" style={{ "--accent-color": cat.accent } as any}>
            {cat.name}
          </h3>
          <p className="text-xs text-gray-500 leading-relaxed">{cat.description}</p>
        </div>

        {/* Subcategories */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {cat.subcategories.slice(0, 3).map((sub) => (
            <motion.span
              key={sub}
              className="tag tag-gray group-hover:border-opacity-30 transition-all"
              style={{ "--hover-color": cat.accent } as any}
            >
              {sub}
            </motion.span>
          ))}
          {cat.subcategories.length > 3 && (
            <span className="tag tag-gray">+{cat.subcategories.length - 3} more</span>
          )}
        </div>

        {/* Hover CTA */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          whileHover={{ opacity: 1, y: 0 }}
          className="pt-1 opacity-0 group-hover:opacity-100 transition-all duration-300"
        >
          <span className="text-xs font-semibold" style={{ color: cat.accent }}>
            Explore {cat.name} →
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="space-y-4">
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="tag tag-coral">🗂️ Categories</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.55, ease: [0.16, 1, 0.3, 1] }} className="text-display text-5xl md:text-6xl text-white">
          Explore <span className="text-gradient-coral">Categories</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-gray-500 text-sm max-w-lg">
          Find the perfect service for your project — from web development to music production.
        </motion.p>
      </div>

      {/* Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat, i) => (
          <CategoryCard key={cat.id} cat={cat} index={i} />
        ))}
      </div>
    </div>
  );
}
