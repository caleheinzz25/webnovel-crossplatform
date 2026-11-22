import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import {
  Newspaper,
  Calendar,
  Tag,
  ArrowRight,
  Sparkles,
  Zap,
  Info,
  ChevronRight,
  Clock,
  Check,
} from "lucide-solid";

export const Route = createFileRoute("/news")({
  component: NewsComponent,
});

function NewsComponent() {
  const [selectedCategory, setSelectedCategory] = createSignal("All");
  const [copiedId, setCopiedId] = createSignal<number | null>(null);

  const categories = ["All", "Announcements", "AI Updates", "Events", "Changelog"];

  const newsList = [
    {
      id: 1,
      title: "Welcome to Autheria: A New Era of Modern Web Novel Reading",
      category: "Announcements",
      date: "20 November 2026",
      readTime: "3 min read",
      pinned: true,
      summary:
        "We are proud to introduce Autheria — a cross-platform web novel reading client featuring instantaneous rendering, modern typography, and intelligent reading tools.",
      content:
        "Autheria is engineered with a modern architecture powered by Tauri v2 and Solid.js. It features real-time library synchronization, thousands of top web novels from premier sources (Qidian, Faloo, Jinjiang), and customized typography for fluid, immersive reading.",
      author: "Autheria Admin",
      badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    },
    {
      id: 2,
      title: "Reader Engine Upgrade: Faster Page Rendering & Glossary Support",
      category: "Platform Updates",
      date: "18 November 2026",
      readTime: "4 min read",
      pinned: false,
      summary:
        "The reader engine is now 40% faster with significantly improved consistency for cultivation realms, character names, and terminology.",
      content:
        "This release includes interactive Wuxia/Xianxia glossary term binding, repetition mitigation, and smoother single-page & infinite scroll performance.",
      author: "Autheria Team",
      badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    },
    {
      id: 3,
      title: "Winter Festival Event: 2x Apple Bonus for Daily Reading Missions",
      category: "Events",
      date: "15 November 2026",
      readTime: "2 min read",
      pinned: false,
      summary:
        "Check in daily for 14 days and hit your reading milestones to claim up to 150 free Apples and exclusive profile flair.",
      content:
        "The event runs from November 15 through November 30. All users Level 1 and above can participate directly via their Profile page and daily widgets.",
      author: "Event Coordinator",
      badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    },
    {
      id: 4,
      title: "Changelog v1.0.0: Reader Dropdown Menu & Box Layout Harmonization",
      category: "Changelog",
      date: "12 November 2026",
      readTime: "3 min read",
      pinned: false,
      summary:
        "Reader page visual enhancements: all navigation and content containers are strictly unified to equal widths, the bottom menu is consolidated into a sleek dropdown, and scrolling is silky smooth.",
      content:
        "Key highlights:\n- Standardized top and bottom navigation bars to a uniform max-w-4xl column width.\n- Central chevron trigger opens a clean popover for Display settings, Reader preferences, Table of Contents, and custom Glossary terms.\n- Removed redundant toggle bars for a distraction-free, immersive reading experience.",
      author: "Dev Team",
      badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    },
    {
      id: 5,
      title: "Feature Guide: Glossary Customization & Direct Term Addition (+ Add Term)",
      category: "Announcements",
      date: "08 November 2026",
      readTime: "5 min read",
      pinned: false,
      summary:
        "You can now inject custom terminology, martial skill names, and localized names right from the reader interface with the '+ Add Term' action.",
      content:
        "Your personalized glossary ensures you can bookmark and define specific technique nomenclature and character aliases across subsequent chapters without manual re-editing.",
      author: "Community Staff",
      badgeColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    },
  ];

  const filteredNews = () =>
    selectedCategory() === "All"
      ? newsList
      : newsList.filter((n) => n.category === selectedCategory());

  const handleShare = (id: number) => {
    navigator.clipboard.writeText(`${window.location.origin}/news#${id}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div class="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div class="absolute -right-10 -bottom-10 w-44 h-44 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div class="flex items-center gap-3 mb-2">
          <div class="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
            <Newspaper size={20} />
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              News & Announcements
            </h1>
            <p class="text-xs text-[#94a3b8]">
              Platform updates, chapter releases, and community events on Autheria
            </p>
          </div>
        </div>

        {/* Category Pills */}
        <div class="flex items-center gap-2 mt-5 overflow-x-auto pb-1 scrollbar-none">
          <For each={categories}>
            {(cat) => (
              <button
                onClick={() => setSelectedCategory(cat)}
                class={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory() === cat
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                    : "bg-[#10151f] border border-[#232d3f] text-[#94a3b8] hover:text-white hover:bg-[#1a2332]"
                }`}
              >
                {cat}
              </button>
            )}
          </For>
        </div>
      </div>

      {/* News Articles List */}
      <div class="space-y-4">
        <For each={filteredNews()}>
          {(item) => (
            <article
              id={`news-${item.id}`}
              class="bg-[#161c27] border border-[#232d3f] hover:border-[#324057] rounded-2xl p-5 sm:p-6 shadow-sm transition-all duration-200 group"
            >
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div class="flex items-center gap-2 flex-wrap">
                  <Show when={item.pinned}>
                    <span class="bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                      <Sparkles size={11} /> PINNED
                    </span>
                  </Show>
                  <span
                    class={`text-[10px] font-bold px-2.5 py-0.5 rounded border ${item.badgeColor}`}
                  >
                    {item.category}
                  </span>
                  <span class="text-xs text-[#64748b] flex items-center gap-1">
                    <Calendar size={12} /> {item.date}
                  </span>
                  <span class="text-xs text-[#64748b]">·</span>
                  <span class="text-xs text-[#64748b] flex items-center gap-1">
                    <Clock size={12} /> {item.readTime}
                  </span>
                </div>

                <button
                  onClick={() => handleShare(item.id)}
                  class="self-start sm:self-auto text-xs text-[#64748b] hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Show
                    when={copiedId() === item.id}
                    fallback={
                      <>
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <circle cx="18" cy="5" r="3" />
                          <circle cx="6" cy="12" r="3" />
                          <circle cx="18" cy="19" r="3" />
                          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                        </svg>
                        <span>Share</span>
                      </>
                    }
                  >
                    <Check size={13} class="text-emerald-400" />
                    <span class="text-emerald-400">Copied</span>
                  </Show>
                </button>
              </div>

              <h2 class="text-base sm:text-lg font-bold text-white group-hover:text-blue-400 transition-colors leading-snug mb-2">
                {item.title}
              </h2>

              <p class="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed mb-4">
                {item.summary}
              </p>

              <div class="bg-[#10151f] border border-[#1e2736] rounded-xl p-4 text-xs text-[#94a3b8] leading-relaxed whitespace-pre-line mb-3">
                {item.content}
              </div>

              <div class="flex items-center justify-between pt-2 text-[11px] text-[#64748b] border-t border-[#232d3f]/60">
                <span>Posted by: <strong class="text-[#cbd5e1]">{item.author}</strong></span>
                <span class="text-blue-400 font-medium">Autheria Official Updates</span>
              </div>
            </article>
          )}
        </For>
      </div>
    </div>
  );
}
