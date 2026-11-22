import { Component } from "solid-js";
import { Logo } from "./Logo";
import { MessageCircle, Heart } from "lucide-solid";

export const Footer: Component = () => {
  return (
    <footer class="mt-16 border-t border-[#1f293b] bg-[#0c1018] text-[#94a3b8] text-xs py-10 px-4 sm:px-8">
      <div class="max-w-6xl mx-auto flex flex-col items-center text-center gap-6">
        {/* Brand */}
        <div class="flex flex-col items-center gap-2">
          <div class="flex items-center gap-2.5">
            <Logo size={30} class="drop-shadow-[0_0_8px_rgba(99,102,241,0.4)]" />
            <span class="font-bold text-lg text-white tracking-wider">Autheria</span>
          </div>
          <p class="text-xs text-[#64748b] max-w-md">
            Read translated novels and track your reading progress with customizable reader settings and cloud sync.
          </p>
        </div>

        {/* Social / Support Buttons */}
        <div class="flex flex-wrap justify-center gap-3">
          <a
            href="https://discord.gg/autheria"
            target="_blank"
            rel="noreferrer"
            class="flex items-center gap-2 bg-[#5865F2]/10 hover:bg-[#5865F2]/20 border border-[#5865F2]/40 text-[#8591f7] px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <MessageCircle size={15} />
            <span>Discord</span>
          </a>
          <a
            href="https://patreon.com/autheria"
            target="_blank"
            rel="noreferrer"
            class="flex items-center gap-2 bg-[#FF424D]/10 hover:bg-[#FF424D]/20 border border-[#FF424D]/40 text-[#ff757e] px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Heart size={15} />
            <span>Patreon</span>
          </a>
        </div>

        {/* Navigation / Policy Links */}
        <div class="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[#94a3b8] max-w-2xl leading-relaxed">
          <a href="#intro" class="hover:text-white transition-colors">Intro</a>
          <span>·</span>
          <a href="#about" class="hover:text-white transition-colors">About Us</a>
          <span>·</span>
          <a href="#contact" class="hover:text-white transition-colors">Contact Us</a>
          <span>·</span>
          <a href="#changelog" class="hover:text-white transition-colors">Changelog</a>
          <span>·</span>
          <a href="#dmca" class="hover:text-white transition-colors">DMCA</a>
          <span>·</span>
          <a href="#cookie" class="hover:text-white transition-colors">Cookie Policy</a>
          <span>·</span>
          <a href="#privacy" class="hover:text-white transition-colors">Privacy Policy</a>
          <span>·</span>
          <a href="#terms" class="hover:text-white transition-colors">Terms of Use</a>
          <span>·</span>
          <a href="#stats" class="hover:text-white transition-colors">Stats</a>
        </div>

        {/* Copyright & Version */}
        <div class="text-[#64748b] text-[11px] flex items-center justify-center gap-2">
          <span>Copyright © 2026 autheria.com</span>
          <span>-</span>
          <span class="bg-[#18202d] border border-[#232d3f] text-[#94a3b8] px-2 py-0.5 rounded font-mono">
            v1.0.0
          </span>
        </div>
      </div>
    </footer>
  );
};
