import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";
import {
  HelpCircle,
  ChevronDown,
  MessageCircle,
  BookOpen,
  Apple,
  Settings,
  ExternalLink,
  Search,
} from "lucide-solid";

export const Route = createFileRoute("/faq")({
  component: FAQComponent,
});

function FAQComponent() {
  const [selectedCategory, setSelectedCategory] = createSignal("All");
  const [searchQuery, setSearchQuery] = createSignal("");
  const [openIds, setOpenIds] = createSignal<number[]>([1]); // default open first

  const categories = ["All", "General", "Reader Interface", "Apples & EXP", "Account & App"];

  const faqs = [
    {
      id: 1,
      category: "General",
      question: "What is Autheria and how does the reader platform work?",
      answer:
        "Autheria is a modern cross-platform web novel reading client. Our platform delivers high-quality web novels rendered into smooth, idiomatic English with consistent cultivation terminology, character name preservation, and contextual coherence.",
    },
    {
      id: 2,
      category: "Apples & EXP",
      question: "What are Apples and how do I earn or use them?",
      answer:
        "Apples are the community appreciation and unlock currency on Autheria. You can use Apples to: (1) Instantly unlock premium chapters in bulk, (2) Support authors and translators, and (3) Boost your standing on the Daily Top Spenders leaderboard. You can earn free Apples through daily check-ins, reading streaks, community events, or supporter passes.",
    },
    {
      id: 3,
      category: "Reader Interface",
      question: "How do I customize font size, typeface, or reader background theme?",
      answer:
        "While on any chapter page (/read/:novelId), click the floating chevron menu trigger at the bottom center to open the reader popover. Select the 'Display' tab to adjust font size (A- / A+), typography (Nunito, Roboto, Lora serif, Lexend, Dyslexic), line height, and color themes (Navy, Charcoal, Black, Sepia, Green, or Light).",
    },
    {
      id: 4,
      category: "Reader Interface",
      question: "What does the '+ Add Term' button do in the reader?",
      answer:
        "The '+ Add Term' button allows you to define custom terminology, martial arts technique names, or character names directly into your personal glossary for quick reference while reading.",
    },
    {
      id: 5,
      category: "Account & App",
      question: "Does Autheria support offline caching in the desktop app?",
      answer:
        "Yes! The Autheria desktop client (built with Tauri v2) caches reading history and previously fetched chapters in local storage. You can continue reading your unlocked chapters even if your network connection drops.",
    },
    {
      id: 6,
      category: "General",
      question: "How can I request a novel that isn't in the Autheria library?",
      answer:
        "You can navigate to the 'Request Novel' page (/request) from the sidebar. Provide the title, raw title, and source URL. The community can upvote requests to prioritize them for translation.",
    },
  ];

  const toggleAccordion = (id: number) => {
    if (openIds().includes(id)) {
      setOpenIds(openIds().filter((i) => i !== id));
    } else {
      setOpenIds([...openIds(), id]);
    }
  };

  const filteredFaqs = () => {
    return faqs.filter((faq) => {
      const matchCat =
        selectedCategory() === "All" || faq.category === selectedCategory();
      const matchSearch =
        !searchQuery() ||
        faq.question.toLowerCase().includes(searchQuery().toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery().toLowerCase());
      return matchCat && matchSearch;
    });
  };

  return (
    <div class="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header Banner */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2.5 mb-1.5">
            <div class="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <HelpCircle size={18} />
            </div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Help Center & FAQ
            </h1>
          </div>
          <p class="text-xs text-[#94a3b8]">
            Find answers about platform features, reader controls, Apple tokenomics, and account setup
          </p>
        </div>

        {/* Search */}
        <div class="relative w-full sm:w-64">
          <Search size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
          <input
            type="text"
            placeholder="Search questions..."
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.currentTarget.value)}
            class="w-full bg-[#10151f] border border-[#232d3f] focus:border-blue-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#64748b] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div class="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <For each={categories}>
          {(cat) => (
            <button
              onClick={() => setSelectedCategory(cat)}
              class={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory() === cat
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-[#161c27] border border-[#232d3f] text-[#94a3b8] hover:text-white"
              }`}
            >
              {cat}
            </button>
          )}
        </For>
      </div>

      {/* Accordion FAQ List */}
      <div class="space-y-3">
        <For each={filteredFaqs()}>
          {(faq) => {
            const isOpen = () => openIds().includes(faq.id);

            return (
              <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl overflow-hidden shadow-sm transition-all duration-200">
                <button
                  onClick={() => toggleAccordion(faq.id)}
                  class="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-[#1a2332] transition-colors cursor-pointer"
                >
                  <span class="text-xs sm:text-sm font-bold text-white pr-4">
                    {faq.question}
                  </span>
                  <ChevronDown
                    size={16}
                    class={`text-[#94a3b8] transition-transform duration-200 shrink-0 ${
                      isOpen() ? "rotate-180 text-blue-400" : ""
                    }`}
                  />
                </button>

                <Show when={isOpen()}>
                  <div class="px-4 sm:px-5 pb-5 pt-1 text-xs text-[#cbd5e1] leading-relaxed border-t border-[#232d3f]/60 bg-[#10151f]/50">
                    {faq.answer}
                  </div>
                </Show>
              </div>
            );
          }}
        </For>
      </div>

      {/* Support / Discord Contact Box */}
      <div class="bg-[#161c27] border border-[#232d3f] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h3 class="text-sm font-bold text-white mb-1">Still have questions?</h3>
          <p class="text-xs text-[#94a3b8]">
            Join the Autheria Discord community to chat directly with developers and fellow readers.
          </p>
        </div>

        <a
          href="https://discord.gg/autheria"
          target="_blank"
          rel="noreferrer"
          class="flex items-center gap-2 bg-[#5865F2] hover:bg-[#4752c4] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-lg shadow-[#5865F2]/20 shrink-0 cursor-pointer"
        >
          <MessageCircle size={15} />
          <span>Contact Us on Discord</span>
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
