import { Component } from "solid-js";

interface LogoProps {
  class?: string;
  size?: number;
  monochrome?: boolean;
}

export const Logo: Component<LogoProps> = (props) => {
  const size = () => props.size || 28;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size()}
      height={size()}
      class={props.class || ""}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="autheria_left_grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="60%" stop-color="#6366f1" />
          <stop offset="100%" stop-color="#4f46e5" />
        </linearGradient>
        <linearGradient id="autheria_right_grad" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#818cf8" />
          <stop offset="60%" stop-color="#6366f1" />
          <stop offset="100%" stop-color="#a855f7" />
        </linearGradient>
        <linearGradient id="autheria_spark_grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="100%" stop-color="#c084fc" />
        </linearGradient>
      </defs>

      {/* Left Codex Wing (Open Book Page forming 'A') */}
      <path
        d="M 50 14 C 47 14 43 17 40 22 L 18 64 C 14 71 19 80 28 80 C 33 80 37 77 40 72 L 47 56 C 48 53 50 52 50 52 Z"
        fill={props.monochrome ? "currentColor" : "url(#autheria_left_grad)"}
      />

      {/* Right Codex Wing (Open Book Page forming 'A') */}
      <path
        d="M 50 14 C 53 14 57 17 60 22 L 82 64 C 86 71 81 80 72 80 C 67 80 63 77 60 72 L 53 56 C 52 53 50 52 50 52 Z"
        fill={props.monochrome ? "currentColor" : "url(#autheria_right_grad)"}
      />

      {/* Center Floating Quill Nib / Aether Spark forming the 'A' crossbar */}
      <path
        d="M 50 32 L 57 48 L 50 64 L 43 48 Z"
        fill={props.monochrome ? "currentColor" : "url(#autheria_spark_grad)"}
      />

      {/* Fountain Pen Nib Slit & Breather Hole */}
      <line
        x1="50"
        y1="36"
        x2="50"
        y2="48"
        stroke={props.monochrome ? "transparent" : "#0f141c"}
        stroke-width="1.6"
        stroke-linecap="round"
      />
      <circle
        cx="50"
        cy="50"
        r="1.2"
        fill={props.monochrome ? "transparent" : "#0f141c"}
      />
    </svg>
  );
};
