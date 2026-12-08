import React from 'react';

const GramSathiLogo = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="GramSathi Logo"
  >
    <defs>
      <linearGradient id="gsBg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="55%" stopColor="#059669" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
      <linearGradient id="gsSun" x1="32" y1="10" x2="32" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>

    {/* Rounded Emblem Base */}
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#gsBg)" />

    {/* Rising Sun behind village roof */}
    <circle cx="42" cy="21" r="8" fill="url(#gsSun)" />

    {/* Village Hut Roof */}
    <path
      d="M12 34L30 18L48 34"
      stroke="#FFFFFF"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Hut Walls & Doorway */}
    <path
      d="M18 31V47H42V31"
      stroke="#FFFFFF"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="27" y="37" width="6" height="10" rx="1.5" fill="#FDE68A" />

    {/* Green/Gold Field & Sprout Leaf */}
    <path
      d="M10 50C18 46.5 44 46.5 54 50"
      stroke="#A7F3D0"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M46 47C46 40 51 35 56 35C56 41 52 46 46 47Z"
      fill="#FDE68A"
    />
  </svg>
);

export default GramSathiLogo;
