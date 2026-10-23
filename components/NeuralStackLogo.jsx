'use client';

import React from 'react';

/**
 * NeuralStackLogo — The official brand mark for StackRecall Pro.
 * Features 3D isometric cognitive memory layers (Encoding, Consolidation, Retrieval)
 * with electric cyan, luminous violet, and deep indigo gradients, plus active synaptic bus lines.
 */
export function NeuralStackLogo({ className = 'w-7 h-7', animated = true }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block flex-shrink-0 transition-transform duration-300 ${
        animated ? 'group-hover:scale-105 group-hover:-translate-y-0.5' : ''
      } ${className}`}
      aria-label="StackRecall Pro Brand Logo"
    >
      <defs>
        <linearGradient id="nsl-top" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="nsl-mid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="nsl-base" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <filter id="nsl-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Base Layer: Encoding / Working Memory */}
      <g transform="translate(0, 16)">
        <path d="M32 37 L50 28 L32 19 L14 28 Z" fill="#312E81" opacity="0.6" />
        <path d="M14 28 L32 37 L50 28 L50 31 L32 40 L14 31 Z" fill="#3730A3" />
        <path d="M32 37 L50 28 L32 19 L14 28 Z" fill="url(#nsl-base)" opacity="0.9" />
        <path d="M32 37 L50 28 L32 19 L14 28 Z" stroke="#A5B4FC" strokeWidth="0.8" fill="none" />
      </g>

      {/* Middle Layer: Consolidation / Hippocampal Replay */}
      <g transform="translate(0, 8)">
        <path d="M32 29 L50 20 L32 11 L14 20 Z" fill="#4C1D95" opacity="0.7" />
        <path d="M14 20 L32 29 L50 20 L50 23 L32 32 L14 23 Z" fill="#581C87" />
        <path d="M32 29 L50 20 L32 11 L14 20 Z" fill="url(#nsl-mid)" opacity="0.95" />
        <path d="M32 29 L50 20 L32 11 L14 20 Z" stroke="#E9D5FF" strokeWidth="0.8" fill="none" />
      </g>

      {/* Top Layer: Neocortical Long-Term Stack & Retrieval Gate */}
      <g transform="translate(0, 0)">
        <path d="M32 21 L50 12 L32 3 L14 12 Z" fill="#0C4A6E" opacity="0.6" />
        <path d="M14 12 L32 21 L50 12 L50 15 L32 24 L14 15 Z" fill="#075985" />
        <path d="M32 21 L50 12 L32 3 L14 12 Z" fill="url(#nsl-top)" filter="url(#nsl-glow)" />
        <path d="M32 21 L50 12 L32 3 L14 12 Z" stroke="#BAE6FD" strokeWidth="1" fill="none" />

        {/* Neural Micro-Core */}
        <circle cx="32" cy="12" r="2.5" fill="#FFFFFF" />
        <line x1="32" y1="9.5" x2="32" y2="6.5" stroke="#E0F2FE" strokeWidth="0.9" strokeLinecap="round" />
        <line x1="32" y1="14.5" x2="32" y2="17.5" stroke="#E0F2FE" strokeWidth="0.9" strokeLinecap="round" />
        <line x1="29.5" y1="12" x2="25" y2="10" stroke="#E0F2FE" strokeWidth="0.9" strokeLinecap="round" />
        <line x1="34.5" y1="12" x2="39" y2="14" stroke="#E0F2FE" strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* Synaptic Orbital Spark Line */}
      <line x1="46" y1="14" x2="46" y2="44" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2 2" opacity="0.85" />
      <circle cx="46" cy="14" r="1.3" fill="#38BDF8" />
      <circle cx="46" cy="22" r="1.3" fill="#C084FC" />
      <circle cx="46" cy="30" r="1.3" fill="#818CF8" />
      <circle cx="46" cy="44" r="1.3" fill="#38BDF8" />
    </svg>
  );
}

export default NeuralStackLogo;
