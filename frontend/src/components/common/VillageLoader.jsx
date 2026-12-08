import React from 'react';

const VillageLoader = ({ fullScreen = true }) => {
  return (
    <div
      className={`${
        fullScreen ? 'min-h-screen w-full' : 'py-10 w-full'
      } flex flex-col items-center justify-center bg-white dark:bg-slate-950 select-none`}
    >
      <div className="flex flex-col items-center gap-1.5">
        {/* Compact Animated Walking Kisan & Bail SVG */}
        <svg
          viewBox="0 0 240 118"
          className="w-44 h-[88px] overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="GramSathi Loading"
        >
          {/* Soft Sunlit Backdrop & Sun */}
          <path
            d="M32 99 C42 54, 76 34, 108 38 C134 41, 150 56, 174 58 C196 60, 210 74, 214 99 Z"
            fill="#FEF3D6"
            className="dark:opacity-15"
          />
          <circle cx="164" cy="27" r="5.5" fill="#D97A2B" />

          {/* Subtle Drifting Clouds */}
          <g style={{ animation: 'cloudDrift 4.5s ease-in-out infinite' }}>
            <path
              d="M96 42 H116 C116 38.5, 113 36.5, 110 37.5 C108.5 34, 103 34, 101.5 37.5 C98.5 37, 96 39, 96 42 Z"
              fill="#FFFFFF"
              className="dark:opacity-20"
            />
            <path
              d="M72 55 H88 C88 52.5, 86 51, 83.5 51.5 C82.5 49, 78.5 49, 77.5 51.5 C74.5 51, 72 52.5, 72 55 Z"
              fill="#FFFFFF"
              className="dark:opacity-20"
            />
          </g>

          {/* Moving Soil Strip */}
          <rect x="16" y="99" width="208" height="9" rx="4.5" fill="#D27C3C" />
          <rect x="44" y="109" width="144" height="4.5" rx="2.25" fill="#D27C3C" opacity="0.85" />
          <line
            x1="24"
            y1="103.5"
            x2="216"
            y2="103.5"
            stroke="#8C4B1F"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="10 18"
            style={{ animation: 'groundScroll 0.85s linear infinite' }}
          />
          <line
            x1="36"
            y1="107"
            x2="204"
            y2="107"
            stroke="#9E5625"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="6 22"
            style={{ animation: 'groundScroll 0.85s linear infinite' }}
          />

          {/* Soil Clods Kicking Up From Plough Blade */}
          <g transform="translate(83, 98)">
            <circle
              cx="0"
              cy="0"
              r="1.7"
              fill="#8C4B1F"
              style={{ animation: 'soilKick 0.75s ease-out infinite' }}
            />
            <circle
              cx="4"
              cy="-1"
              r="1.3"
              fill="#B26129"
              style={{ animation: 'soilKick 0.75s ease-out 0.35s infinite' }}
            />
          </g>

          {/* ==================== BAIL (WHITE OX) ==================== */}
          <g style={{ animation: 'walkBob 0.45s ease-in-out infinite' }}>
            {/* Back-Far Leg (Shaded) */}
            <g transform="translate(133, 75)">
              <g style={{ animation: 'oxLegA 0.9s ease-in-out infinite' }}>
                <path
                  d="M-3 0 L-1 13 L-3 22 L1.5 22 L4 12 L4.5 0 Z"
                  fill="#EBE4DA"
                  stroke="#2B1B12"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M-3.5 22 H2 L2.5 25 H-3.5 Z" fill="#3A271C" />
              </g>
            </g>

            {/* Front-Far Leg (Shaded) */}
            <g transform="translate(175, 74)">
              <g style={{ animation: 'oxLegB 0.9s ease-in-out infinite' }}>
                <path
                  d="M-3 0 L0 12 L-2 23 L2.5 23 L4.5 11 L4.5 0 Z"
                  fill="#EBE4DA"
                  stroke="#2B1B12"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M-2.5 23 H3 L3.5 26 H-2.5 Z" fill="#3A271C" />
              </g>
            </g>

            {/* Swishing Tail */}
            <g transform="translate(119, 57)">
              <g style={{ animation: 'tailWag 1.1s ease-in-out infinite' }}>
                <path
                  d="M0 0 C-5 7, -6 17, -4 24"
                  stroke="#2B1B12"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M-4 22 C-7 25, -7 29, -4 31 C-1 29, -1 25, -4 22 Z"
                  fill="#3A271C"
                />
              </g>
            </g>

            {/* Ox Body & Zebu Hump */}
            <path
              d="M119 58 C120 49, 132 48, 148 49 C158 49, 162 43, 169 43 C176 43, 180 48, 185 52 C188 58, 188 70, 181 76 C173 79, 160 77, 146 77 C134 77, 125 78, 120 73 C117 69, 117 62, 119 58 Z"
              fill="#FFFFFF"
              stroke="#2B1B12"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Subtle Rib / Shoulder Line */}
            <path
              d="M144 55 C146 60, 145 66, 142 70 M162 56 C164 61, 164 67, 162 71"
              stroke="#D8CFC2"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Back-Near Leg (White) */}
            <g transform="translate(126, 74)">
              <g style={{ animation: 'oxLegB 0.9s ease-in-out infinite' }}>
                <path
                  d="M-4 0 L-2 13 L-3.5 23 L1.5 23 L4 12 L5 0 Z"
                  fill="#FFFFFF"
                  stroke="#2B1B12"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M-4 23 H2 L2.5 26 H-4 Z" fill="#3A271C" />
              </g>
            </g>

            {/* Front-Near Leg (White) */}
            <g transform="translate(168, 73)">
              <g style={{ animation: 'oxLegA 0.9s ease-in-out infinite' }}>
                <path
                  d="M-3.5 0 L-0.5 12 L-2 24 L2.5 24 L4.5 11 L5 0 Z"
                  fill="#FFFFFF"
                  stroke="#2B1B12"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M-2.5 24 H3 L3.5 27 H-2.5 Z" fill="#3A271C" />
              </g>
            </g>

            {/* Ox Head, Horns, Collar & Bell */}
            <g transform="translate(182, 54)">
              <g style={{ animation: 'headNod 0.9s ease-in-out infinite' }}>
                {/* Far Horn */}
                <path
                  d="M14 -4 C17 -11, 18 -16, 16 -19 C13 -16, 12 -11, 11 -5 Z"
                  fill="#D98A4E"
                  stroke="#2B1B12"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* Head & Snout */}
                <path
                  d="M0 -3 C6 -6, 13 -6, 18 -1 L28 11 C30 14, 28 18, 24 18 L15 16 C11 19, 6 19, 2 15 Z"
                  fill="#FFFFFF"
                  stroke="#2B1B12"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Near Horn */}
                <path
                  d="M10 -4 C9 -11, 10 -16, 13 -19 C8 -17, 5 -11, 6 -4 Z"
                  fill="#E49B5F"
                  stroke="#2B1B12"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* Ear */}
                <path
                  d="M7 -1 C3 0, 1 3, 4 5 C7 5, 9 2, 7 -1 Z"
                  fill="#F7EFE6"
                  stroke="#2B1B12"
                  strokeWidth="1.3"
                />
                {/* Eye & Nostril */}
                <circle cx="17" cy="4.5" r="1.4" fill="#1F1814" />
                <circle cx="26" cy="13.5" r="1.1" fill="#2B1B12" />
                {/* Neck Rope & Bell */}
                <path
                  d="M1 -4 L6 16"
                  stroke="#4A2E1C"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle
                  cx="7"
                  cy="19"
                  r="2.4"
                  fill="#7A6356"
                  stroke="#2B1B12"
                  strokeWidth="1.2"
                />
              </g>
            </g>

            {/* ==================== WOODEN PLOUGH (HAL) ==================== */}
            {/* Plough Beam connecting Ox Neck to Plough Base */}
            <path
              d="M184 56 L87 90 L89 94 L185 59 Z"
              fill="#6B442A"
              stroke="#2B1B12"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Plough Handle */}
            <path
              d="M71 64 L85 95 L90 94 L75 63 Z"
              fill="#6B442A"
              stroke="#2B1B12"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Plough Iron Share Digging Soil */}
            <path
              d="M84 93 L103 99 L81 99 Z"
              fill="#4A2E1C"
              stroke="#2B1B12"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Rein Rope from Kisan Hands to Ox Collar */}
            <path
              d="M75 66 Q128 70 183 56"
              stroke="#4A2E1C"
              strokeWidth="1"
              strokeDasharray="2 0"
              fill="none"
            />
          </g>

          {/* ==================== KISAN (FARMER) ==================== */}
          <g style={{ animation: 'walkBob 0.45s ease-in-out 0.1s infinite' }}>
            {/* Kisan Back Leg */}
            <g transform="translate(52, 74)">
              <g style={{ animation: 'kisanLegA 0.9s ease-in-out infinite' }}>
                <path
                  d="M-2.5 0 L-2 13 L-4 23 L1 24 L2 13 L3.5 0 Z"
                  fill="#9E5E38"
                  stroke="#2B1B12"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                {/* Bare Foot */}
                <path
                  d="M-4 23 L3 24.5 L3 26 L-5 25.5 Z"
                  fill="#9E5E38"
                  stroke="#2B1B12"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* Kisan Front Leg */}
            <g transform="translate(56, 74)">
              <g style={{ animation: 'kisanLegB 0.9s ease-in-out infinite' }}>
                <path
                  d="M-2.5 0 L-1 13 L-2 23 L2.5 24 L3.5 12 L4 0 Z"
                  fill="#B67247"
                  stroke="#2B1B12"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                {/* Bare Foot */}
                <path
                  d="M-2 23 L5 24.5 L5 26 L-3 25.5 Z"
                  fill="#B67247"
                  stroke="#2B1B12"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* White Dhoti */}
            <path
              d="M46 64 C50 63, 57 63, 61 65 L63 82 C58 84, 51 84, 46 81 Z"
              fill="#FFFFFF"
              stroke="#2B1B12"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M52 65 L51 82 M57 66 L59 81"
              stroke="#DDD4C7"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Bare Torso */}
            <path
              d="M49 64 L50 50 C50 47, 57 47, 59 50 L60 65 Z"
              fill="#B67247"
              stroke="#2B1B12"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />

            {/* Back Arm holding plough */}
            <path
              d="M57 52 L66 59 L74 63"
              stroke="#9E5E38"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Front Arm holding plough handle */}
            <path
              d="M54 53 L62 61 L72 65"
              stroke="#B67247"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M54 53 L62 61 L72 65"
              stroke="#2B1B12"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.35"
            />

            {/* Kisan Head, Hair, Mustache & White Pagdi/Headband */}
            <g transform="translate(55, 41)">
              {/* Face */}
              <circle
                cx="1"
                cy="0"
                r="5.5"
                fill="#B67247"
                stroke="#2B1B12"
                strokeWidth="1.5"
              />
              {/* Hair */}
              <path
                d="M-4.5 -1 C-5 -6, 2 -7, 6 -4 C4 -2, -1 -2, -4.5 -1 Z"
                fill="#1F1814"
              />
              {/* Eye & Mustache */}
              <circle cx="3.8" cy="-0.3" r="0.8" fill="#1F1814" />
              <path
                d="M3.2 2.2 Q5 2.8 6.4 2.1"
                stroke="#1F1814"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              {/* White Headband / Gamcha */}
              <path
                d="M-4.8 -2.5 L6.2 -2.2 L6 -0.2 L-5 -0.5 Z"
                fill="#FFFFFF"
                stroke="#2B1B12"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Tied Knot Tails at Back */}
              <path
                d="M-5 -1.5 L-9 -3.2 L-7.8 0.2 Z M-5 -0.8 L-8.6 1.8 L-6.2 2.4 Z"
                fill="#FFFFFF"
                stroke="#2B1B12"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </svg>

        {/* Minimal Brand Label */}
        <span className="text-[11px] font-bold tracking-wider text-emerald-700 dark:text-emerald-400">
          GramSathi
        </span>
      </div>
    </div>
  );
};

export default VillageLoader;
