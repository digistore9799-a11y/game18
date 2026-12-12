import React from 'react';

export const MainMenuBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1479CA" />
        <stop offset="52%" stopColor="#5ECBFF" />
        <stop offset="100%" stopColor="#FFF2CB" />
      </linearGradient>
      <radialGradient id="sunGlow" cx="68%" cy="22%" r="36%">
        <stop offset="0%" stopColor="#FFF7C0" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#FFE082" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#FFE082" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#058AE6" />
        <stop offset="55%" stopColor="#0066BE" />
        <stop offset="100%" stopColor="#003D80" />
      </linearGradient>
      <linearGradient id="cliffGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8899A2" />
        <stop offset="100%" stopColor="#46545D" />
      </linearGradient>
    </defs>

    {/* Sky & Golden Sun */}
    <rect width="1600" height="520" fill="url(#skyGrad)" />
    <rect width="1600" height="520" fill="url(#sunGlow)" />
    <circle cx="1090" cy="175" r="56" fill="#FFF5C0" opacity="0.95" />

    {/* Layered Tropical Clouds */}
    <g fill="#FFFFFF" opacity="0.88">
      <ellipse cx="260" cy="128" rx="118" ry="34" />
      <ellipse cx="340" cy="112" rx="76" ry="38" />
      <ellipse cx="1270" cy="116" rx="135" ry="36" />
      <ellipse cx="1355" cy="100" rx="88" ry="40" />
      <ellipse cx="640" cy="165" rx="90" ry="22" opacity="0.6" />
    </g>

    {/* Distant Birds */}
    <g stroke="#294D66" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.65">
      <path d="M840 160 Q850 150 860 160 Q870 150 880 160" />
      <path d="M895 142 Q903 134 911 142 Q919 134 927 142" />
    </g>

    {/* Ocean & Reef Shelf */}
    <rect y="485" width="1600" height="415" fill="url(#seaGrad)" />
    <ellipse cx="1280" cy="590" rx="440" ry="70" fill="#23C4EB" opacity="0.34" />
    <path d="M0 520 Q200 508 400 520 T800 520 T1200 520 T1600 520" stroke="#7AE0FF" strokeWidth="4" fill="none" opacity="0.45" />
    <path d="M120 610 Q320 598 520 610 T920 610 T1320 610" stroke="#99E9FF" strokeWidth="3" fill="none" opacity="0.35" />

    {/* Distant Island Peaks, Waterfall & Ancient Stone Archway (Right) */}
    <path d="M840 540 L1020 420 L1170 400 L1325 160 L1465 310 L1600 400 L1600 590 L840 590 Z" fill="url(#cliffGrad)" />
    {/* Waterfall ribbon */}
    <path d="M1110 420 Q1125 490 1118 560" stroke="#B3F0FF" strokeWidth="16" strokeLinecap="round" opacity="0.85" />
    <ellipse cx="1118" cy="562" rx="34" ry="10" fill="#FFFFFF" opacity="0.7" />
    {/* Lush island grass terrace */}
    <path d="M850 540 Q1080 465 1320 448 Q1465 438 1600 462 L1600 518 Q1380 520 1115 556 Z" fill="#43A047" />
    {/* Sandy shore & foam */}
    <path d="M960 568 Q1240 528 1600 548 L1600 598 Q1240 582 960 590 Z" fill="#F6D58E" />
    <path d="M960 592 Q1240 578 1600 598" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity="0.75" />

    {/* Ancient stone ruins gate with cyan rune crystal */}
    <g transform="translate(1245, 290)">
      <rect x="0" y="30" width="144" height="92" rx="6" fill="#90A4AE" stroke="#37474F" strokeWidth="4" />
      <rect x="46" y="54" width="52" height="68" rx="22" fill="#212B31" />
      <rect x="-12" y="16" width="168" height="20" rx="4" fill="#B0BEC5" stroke="#37474F" strokeWidth="3" />
      <circle cx="72" cy="40" r="8" fill="#4DD0E1" />
      <path d="M8 70 Q32 54 44 74" stroke="#43A047" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>

    {/* Wooden Rowboat in Bay */}
    <g transform="translate(1260, 700)">
      <ellipse cx="90" cy="70" rx="108" ry="19" fill="#00356B" opacity="0.42" />
      <path d="M10 38 Q90 78 175 34 L152 64 Q90 86 28 62 Z" fill="#A05A2C" stroke="#3E2009" strokeWidth="4" />
      <path d="M10 38 Q90 18 175 34 Q90 52 10 38 Z" fill="#BD7B44" stroke="#3E2009" strokeWidth="3" />
      <line x1="65" y1="34" x2="65" y2="54" stroke="#4C2700" strokeWidth="6" />
      <line x1="115" y1="34" x2="115" y2="54" stroke="#4C2700" strokeWidth="6" />
    </g>

    {/* Foreground Left Cliff & Lush Palms + Flowers */}
    <path d="M0 535 Q185 556 355 725 L440 900 L0 900 Z" fill="#2E7D32" />
    <path d="M0 640 Q155 660 285 900 L0 900 Z" fill="#1B5E20" />
    <circle cx="95" cy="780" r="9" fill="#FFF176" />
    <circle cx="220" cy="825" r="8" fill="#FF8A65" />
    <circle cx="285" cy="865" r="9" fill="#FFF176" />
    {/* Palm Tree Left */}
    <path d="M70 760 Q110 530 75 300" stroke="#6D4C41" strokeWidth="26" strokeLinecap="round" fill="none" />
    <g fill="#43A047" stroke="#1B4D1E" strokeWidth="3">
      <path d="M75 300 Q-10 270 -20 340 Q40 330 75 300 Z" />
      <path d="M75 300 Q30 200 100 180 Q110 240 75 300 Z" />
      <path d="M75 300 Q170 220 210 280 Q140 310 75 300 Z" />
      <path d="M75 300 Q180 320 190 390 Q120 360 75 300 Z" />
    </g>

    {/* Explorer Character Foreground Left */}
    <g transform="translate(150, 405)">
      {/* Torso / Tunic */}
      <path d="M40 165 Q95 148 150 170 L165 320 L35 320 Z" fill="#F2E4CE" stroke="#241910" strokeWidth="4" />
      {/* Backpack, Bedroll & Rolled Map */}
      <rect x="6" y="160" width="76" height="125" rx="22" fill="#8D5122" stroke="#241910" strokeWidth="4" />
      <rect x="2" y="138" width="84" height="40" rx="18" fill="#CFA162" stroke="#241910" strokeWidth="4" />
      <rect x="-12" y="176" width="24" height="62" rx="10" fill="#F6E6BE" stroke="#241910" strokeWidth="3" />
      {/* Leather Straps */}
      <path d="M84 162 L92 310 M132 165 L125 310" stroke="#6D3C17" strokeWidth="14" strokeLinecap="round" />
      {/* Head & Hair */}
      <circle cx="115" cy="96" r="56" fill="#F9BE96" stroke="#241910" strokeWidth="4" />
      <path d="M54 96 C46 38 102 10 154 32 C185 45 190 88 164 114 C146 86 112 76 76 92 Z" fill="#6E3512" stroke="#241910" strokeWidth="4" />
    </g>
  </svg>
);

export const StoryShoreBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="storySky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E7AD0" />
        <stop offset="65%" stopColor="#8FE2FF" />
        <stop offset="100%" stopColor="#FFF0C2" />
      </linearGradient>
    </defs>
    <rect width="1600" height="440" fill="url(#storySky)" />
    <circle cx="1260" cy="180" r="88" fill="#FFE082" opacity="0.3" />
    <circle cx="1260" cy="180" r="56" fill="#FFE89C" opacity="0.95" />
    <rect y="390" width="1600" height="220" fill="#0077C8" />
    <ellipse cx="800" cy="515" rx="760" ry="60" fill="#26BBE8" opacity="0.32" />
    <path d="M0 540 Q420 490 860 555 T1600 530 L1600 900 L0 900 Z" fill="#F6D58E" />
    <path d="M0 535 Q420 485 860 550 T1600 525" stroke="#FFFFFF" strokeWidth="8" fill="none" opacity="0.85" />
    {/* Lush jungle ridge left & right */}
    <path d="M0 280 Q240 250 380 460 L0 560 Z" fill="#2E7D32" />
    <path d="M1260 330 Q1440 290 1600 370 L1600 540 L1210 530 Z" fill="#388E3C" />
    {/* Washed-up wooden crate & driftwood */}
    <g transform="translate(1060, 560) rotate(-8)">
      <rect x="0" y="0" width="76" height="62" rx="6" fill="#A05A2C" stroke="#4C2700" strokeWidth="4" />
      <line x1="6" y1="6" x2="70" y2="56" stroke="#6E3B16" strokeWidth="5" />
      <line x1="70" y1="6" x2="6" y2="56" stroke="#6E3B16" strokeWidth="5" />
    </g>
    <path d="M340 660 Q430 645 500 672" stroke="#8D5524" strokeWidth="18" strokeLinecap="round" fill="none" />
  </svg>
);
