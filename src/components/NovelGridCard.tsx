import { Component } from "solid-js";
import { useNavigate } from "@tanstack/solid-router";
import { Novel } from "../data/mockNovels";
import { Star } from "lucide-solid";

interface NovelGridCardProps {
  novel: Novel;
  rank?: number;
}

export const NovelGridCard: Component<NovelGridCardProps> = (props) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate({ to: `/novel/${props.novel.id}` as any });
  };

  return (
    <div
      onClick={handleClick}
      class="group bg-[#151c27] border border-[#232d3f] hover:border-blue-500/60 rounded-lg p-2.5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 shadow-sm cursor-pointer"
    >
      <div class="relative w-full aspect-3/4 rounded overflow-hidden bg-[#1e293b] mb-2">
        <img
          src={props.novel.cover}
          alt={props.novel.title}
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Rank indicator if provided */}
        {props.rank && (
          <div
            class={`absolute top-1 left-1 w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center shadow-md ${
              props.rank === 1
                ? "bg-amber-500 text-black font-extrabold"
                : props.rank === 2
                ? "bg-slate-300 text-black font-extrabold"
                : props.rank === 3
                ? "bg-amber-700 text-white font-extrabold"
                : "bg-black/70 text-white"
            }`}
          >
            #{props.rank}
          </div>
        )}
      </div>

      <div>
        <h4 class="text-xs font-bold text-[#f1f5f9] group-hover:text-blue-400 transition-colors line-clamp-1 leading-snug">
          {props.novel.title}
        </h4>
        <p class="text-[11px] text-[#94a3b8] line-clamp-1 mt-0.5">
          {props.novel.rawTitle}
        </p>

        <div class="flex items-center justify-between text-[11px] text-[#64748b] mt-2 pt-1.5 border-t border-[#1e293b]">
          <span class="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
            <Star size={11} class={props.novel.rating > 0 ? "fill-amber-400" : "text-slate-600 fill-transparent"} />
            {props.novel.rating > 0 ? props.novel.rating : "-"}
          </span>
          <span class="text-[#94a3b8]">{props.novel.chapters} Chs</span>
        </div>
      </div>
    </div>
  );
};
