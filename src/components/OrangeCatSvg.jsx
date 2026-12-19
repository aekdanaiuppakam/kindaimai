import React from 'react';

/**
 * Animated Orange Tabby Cat Mascot ("น้องส้ม")
 * Pure layered vector SVG driven by CSS keyframe classes per mood:
 * 'happy' | 'mission' | 'tight' | 'sad' | 'broke' | 'celebrate'
 */
export default function OrangeCatSvg({ mood = 'happy', accessory = 'none', svgRef = null }) {
  const isSad = mood === 'sad';
  const isBroke = mood === 'broke';
  const isTight = mood === 'tight';
  const isMission = mood === 'mission';
  const isCelebrate = mood === 'celebrate';
  const isHappy = mood === 'happy';

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 164"
      className={`cat-svg mood-${mood}`}
      role="img"
      aria-label={`น้องส้มแมวส้มอารมณ์ ${mood}`}
    >
      <defs>
        <linearGradient id="catFur" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="55%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient id="catBelly" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FED7AA" />
        </linearGradient>
        <linearGradient id="rainCloud" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="90" cy="148" rx={isBroke ? 58 : 44} ry="8" className="cat-shadow" />

      {/* Mood Background Props: Raincloud for 'sad' */}
      {isSad && (
        <g className="cat-raincloud" transform="translate(-14, 0)">
          <path
            d="M58 24 C58 17 65 13 71 15 C74 8 86 7 91 13 C97 11 105 16 104 23 C109 24 111 31 105 33 L60 33 C54 33 53 26 58 24 Z"
            fill="url(#rainCloud)"
          />
          <line x1="69" y1="36" x2="66" y2="45" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" className="rain-drop drop-1" />
          <line x1="83" y1="36" x2="80" y2="46" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" className="rain-drop drop-2" />
          <line x1="96" y1="36" x2="93" y2="44" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" className="rain-drop drop-3" />
        </g>
      )}

      {/* Mood Background Props: Floating soul & dizzy stars for 'broke' */}
      {isBroke && (
        <g>
          <g className="cat-soul">
            <path
              d="M126 58 C126 44 146 44 146 58 C146 67 141 72 138 76 C137 78 135 78 134 76 C131 72 126 67 126 58 Z"
              fill="#E0F2FE"
              stroke="#7DD3FC"
              strokeWidth="1.8"
            />
            <circle cx="132" cy="56" r="1.8" fill="#0369A1" />
            <circle cx="140" cy="56" r="1.8" fill="#0369A1" />
            <ellipse cx="136" cy="61" rx="2.2" ry="2.8" fill="#0369A1" />
          </g>
          <g className="cat-dizzy-stars">
            <path d="M56 32 L58 37 L63 39 L58 41 L56 46 L54 41 L49 39 L54 37 Z" fill="#FBBF24" />
            <path d="M114 28 L115.5 32 L119.5 33.5 L115.5 35 L114 39 L112.5 35 L108.5 33.5 L112.5 32 Z" fill="#F59E0B" />
          </g>
        </g>
      )}

      {/* Mood Background Props: Sparkles & heart for 'happy' / 'celebrate' */}
      {(isHappy || isCelebrate) && (
        <g className="cat-sparkles">
          <path d="M34 42 L36.5 48 L42.5 50.5 L36.5 53 L34 59 L31.5 53 L25.5 50.5 L31.5 48 Z" fill="#FBBF24" className="sparkle-1" />
          <path d="M148 36 L150 41 L155 43 L150 45 L148 50 L146 45 L141 43 L146 41 Z" fill="#34D399" className="sparkle-2" />
          <path
            d="M145 64 C145 60 151 60 151 64 C151 60 157 60 157 64 C157 69 151 73 151 73 C151 73 145 69 145 64 Z"
            fill="#FB7185"
            className="sparkle-heart"
          />
          {isCelebrate && (
            <>
              <circle cx="44" cy="28" r="3.2" fill="#FB7185" className="confetti-1" />
              <circle cx="132" cy="24" r="3" fill="#38BDF8" className="confetti-2" />
              <rect x="64" y="20" width="6" height="4" rx="1.5" fill="#FBBF24" transform="rotate(-20 64 20)" className="confetti-3" />
              <rect x="112" y="22" width="6" height="4" rx="1.5" fill="#A78BFA" transform="rotate(24 112 22)" className="confetti-1" />
            </>
          )}
        </g>
      )}

      {/* Main Cat Group (animated as a whole per mood) */}
      <g className="cat-body-group">
        {/* Tail behind body */}
        <g className="cat-tail">
          <path
            d={
              isBroke
                ? 'M132 132 Q156 138 164 128'
                : isSad
                  ? 'M126 128 Q148 138 152 126'
                  : 'M126 124 Q156 112 150 86'
            }
            fill="none"
            stroke="#F97316"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={
              isBroke
                ? 'M148 135 L152 134'
                : isSad
                  ? 'M140 132 L144 131'
                  : 'M144 106 L152 103 M147 96 L154 94'
            }
            fill="none"
            stroke="#C2410C"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>

        {/* Chubby Body */}
        <ellipse
          cx="90"
          cy={isBroke ? 128 : 118}
          rx={isBroke ? 48 : 37}
          ry={isBroke ? 20 : 30}
          fill="url(#catFur)"
          stroke="#C2410C"
          strokeWidth="2.5"
        />
        {/* Cream Belly */}
        <ellipse
          cx="90"
          cy={isBroke ? 131 : 122}
          rx={isBroke ? 30 : 22}
          ry={isBroke ? 11 : 19}
          fill="url(#catBelly)"
        />

        {/* Head Group */}
        <g className="cat-head-group" transform={isBroke ? 'translate(0, 26)' : isSad ? 'translate(0, 7)' : 'translate(0, 0)'}>
          {/* Left Ear */}
          <g className="cat-ear-left">
            <path
              d="M52 72 L46 38 L75 56 Z"
              fill="#FB923C"
              stroke="#C2410C"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M54 66 L51 46 L68 57 Z" fill="#FDA4AF" />
          </g>

          {/* Right Ear */}
          <g className="cat-ear-right">
            <path
              d="M128 72 L134 38 L105 56 Z"
              fill="#FB923C"
              stroke="#C2410C"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M126 66 L129 46 L112 57 Z" fill="#FDA4AF" />
          </g>

          {/* Head Base */}
          <ellipse
            cx="90"
            cy="78"
            rx="44"
            ry="36"
            fill="url(#catFur)"
            stroke="#C2410C"
            strokeWidth="2.5"
          />

          {/* Forehead Tabby Stripes */}
          <path
            d="M84 44 L84 54 M90 43 L90 56 M96 44 L96 54"
            stroke="#C2410C"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Cheek Stripes */}
          <path
            d="M49 78 L58 80 M49 85 L58 85 M131 78 L122 80 M131 85 L122 85"
            stroke="#C2410C"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.58"
          />

          {/* Cream Muzzle */}
          <ellipse cx="90" cy="91" rx="22" ry="15" fill="#FFF7ED" />

          {/* Mission Headband (Hachimaki) */}
          {isMission && (
            <g className="cat-headband">
              <path
                d="M48 64 Q90 52 132 64 L131 72 Q90 60 49 72 Z"
                fill="#FFFFFF"
                stroke="#DC2626"
                strokeWidth="2"
              />
              <circle cx="90" cy="61" r="4.8" fill="#EF4444" />
              {/* Fluttering headband tails on right */}
              <path
                d="M130 66 Q144 60 150 67 Q141 72 131 70 Z"
                fill="#FFFFFF"
                stroke="#DC2626"
                strokeWidth="1.6"
                className="headband-tail"
              />
            </g>
          )}

          {/* Rosy Cheeks */}
          <ellipse
            cx="63"
            cy="88"
            rx="7"
            ry="4.2"
            fill={isBroke ? '#CBD5E1' : '#FDA4AF'}
            opacity={isSad ? 0.45 : 0.78}
          />
          <ellipse
            cx="117"
            cy="88"
            rx="7"
            ry="4.2"
            fill={isBroke ? '#CBD5E1' : '#FDA4AF'}
            opacity={isSad ? 0.45 : 0.78}
          />

          {/* Eyes per mood */}
          {isCelebrate ? (
            <g stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M64 78 Q72 69 80 78" />
              <path d="M100 78 Q108 69 116 78" />
            </g>
          ) : isBroke ? (
            <g stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" fill="none">
              {/* Dizzy X eyes */}
              <path d="M66 72 L78 82 M78 72 L66 82" />
              <path d="M102 72 L114 82 M114 72 L102 82" />
            </g>
          ) : isSad ? (
            <g>
              {/* Sad watery eyes */}
              <circle cx="72" cy="79" r="6.8" fill="#1C1917" />
              <circle cx="108" cy="79" r="6.8" fill="#1C1917" />
              <circle cx="70" cy="76.5" r="2.5" fill="#FFFFFF" />
              <circle cx="106" cy="76.5" r="2.5" fill="#FFFFFF" />
              <circle cx="74" cy="82" r="1.4" fill="#BAE6FD" />
              <circle cx="110" cy="82" r="1.4" fill="#BAE6FD" />
              {/* Droopy sad eyebrows */}
              <path d="M62 71 Q70 69 78 66" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M118 71 Q110 69 102 66" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              {/* Tiny quivering tear */}
              <path d="M66 86 Q63 92 66 94 Q69 92 66 86 Z" fill="#38BDF8" className="cat-tear" />
            </g>
          ) : isTight ? (
            <g>
              {/* Worried blinking eyes */}
              <g className="cat-eyes-blink">
                <circle cx="72" cy="78" r="6.2" fill="#1C1917" />
                <circle cx="108" cy="78" r="6.2" fill="#1C1917" />
                <circle cx="70.5" cy="76" r="2.1" fill="#FFFFFF" />
                <circle cx="106.5" cy="76" r="2.1" fill="#FFFFFF" />
              </g>
              {/* Worried eyebrows */}
              <path d="M64 68 L78 70" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M116 68 L102 70" stroke="#9A3412" strokeWidth="2.2" strokeLinecap="round" />
              {/* Animated sweat drop */}
              <path
                d="M136 55 Q143 65 136 72 Q129 65 136 55 Z"
                fill="#38BDF8"
                stroke="#0284C7"
                strokeWidth="1.6"
                className="cat-sweat"
              />
            </g>
          ) : isMission ? (
            <g>
              {/* Determined sparkly eyes */}
              <g className="cat-eyes-blink">
                <circle cx="72" cy="78" r="6.8" fill="#1C1917" />
                <circle cx="108" cy="78" r="6.8" fill="#1C1917" />
                <circle cx="70" cy="75.5" r="2.4" fill="#FFFFFF" />
                <circle cx="106" cy="75.5" r="2.4" fill="#FFFFFF" />
              </g>
              {/* Determined angled eyebrows */}
              <path d="M63 68 L79 72" stroke="#9A3412" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M117 68 L101 72" stroke="#9A3412" strokeWidth="2.8" strokeLinecap="round" />
            </g>
          ) : (
            /* Happy glossy eyes */
            <g className="cat-eyes-blink">
              <circle cx="72" cy="77" r="7" fill="#1C1917" />
              <circle cx="108" cy="77" r="7" fill="#1C1917" />
              <circle cx="69.5" cy="74.5" r="2.7" fill="#FFFFFF" />
              <circle cx="105.5" cy="74.5" r="2.7" fill="#FFFFFF" />
              <circle cx="74" cy="79.5" r="1.2" fill="#FFFFFF" />
              <circle cx="110" cy="79.5" r="1.2" fill="#FFFFFF" />
            </g>
          )}

          {/* Cute Pink Triangle Nose */}
          <path d="M86 85 L94 85 L90 89.5 Z" fill="#FB7185" />

          {/* Accessory: Cool Sunglasses */}
          {accessory === 'sunglasses' && (
            <g className="cat-acc-glasses">
              <rect x="56" y="70" width="28" height="15" rx="6" fill="#1C1917" stroke="#0F172A" strokeWidth="1.8" />
              <rect x="96" y="70" width="28" height="15" rx="6" fill="#1C1917" stroke="#0F172A" strokeWidth="1.8" />
              <path d="M84 76 L96 76" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M51 75 L56 76 M124 76 L129 75" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M61 74 L67 74 M101 74 L107 74" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            </g>
          )}

          {/* Accessory: Chef Hat */}
          {accessory === 'chef' && (
            <g className="cat-acc-hat">
              <path
                d="M66 47 C58 43 59 29 70 28 C73 19 88 16 95 23 C105 18 119 26 114 38 C119 41 118 47 112 47 Z"
                fill="#FFFFFF"
                stroke="#D6CFC4"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect x="68" y="42" width="44" height="9" rx="3.5" fill="#FFFFFF" stroke="#D6CFC4" strokeWidth="2" />
              <line x1="78" y1="30" x2="79" y2="41" stroke="#E7E0D6" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="90" y1="26" x2="90" y2="41" stroke="#E7E0D6" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="102" y1="30" x2="101" y2="41" stroke="#E7E0D6" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          )}

          {/* Accessory: Golden Crown */}
          {accessory === 'crown' && (
            <g className="cat-acc-crown">
              <path
                d="M67 48 L63 29 L78 38 L90 22 L102 38 L117 29 L113 48 Z"
                fill="#FBBF24"
                stroke="#B45309"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <rect x="67" y="44" width="46" height="6" rx="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
              <circle cx="90" cy="39" r="3" fill="#EF4444" />
              <circle cx="76" cy="41" r="2.2" fill="#10B981" />
              <circle cx="104" cy="41" r="2.2" fill="#38BDF8" />
            </g>
          )}

          {/* Accessory: Sakura Blossom behind Ear */}
          {accessory === 'flower' && (
            <g className="cat-acc-flower" transform="translate(115, 51)">
              <circle cx="0" cy="-7" r="5.2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.4" />
              <circle cx="6.8" cy="-2.2" r="5.2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.4" />
              <circle cx="4.2" cy="5.6" r="5.2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.4" />
              <circle cx="-4.2" cy="5.6" r="5.2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.4" />
              <circle cx="-6.8" cy="-2.2" r="5.2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="3.6" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.2" />
            </g>
          )}

          {/* Accessory: Chill Studio Headphones */}
          {accessory === 'headphones' && (
            <g className="cat-acc-headphones">
              <path
                d="M46 76 C45 36 135 36 134 76"
                fill="none"
                stroke="#292524"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M52 61 C62 42 118 42 128 61"
                fill="none"
                stroke="#FDBA74"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <rect x="38" y="67" width="12" height="24" rx="6" fill="#E86F3A" stroke="#7C2D12" strokeWidth="2" />
              <rect x="46" y="70" width="5" height="18" rx="2.5" fill="#FFF7ED" />
              <rect x="130" y="67" width="12" height="24" rx="6" fill="#E86F3A" stroke="#7C2D12" strokeWidth="2" />
              <rect x="129" y="70" width="5" height="18" rx="2.5" fill="#FFF7ED" />
            </g>
          )}

          {/* Mouth per mood */}
          {isBroke ? (
            <ellipse cx="90" cy="96" rx="5.5" ry="4.5" fill="#991B1B" />
          ) : isSad ? (
            <path
              d="M82 97 Q90 91 98 97"
              stroke="#7C2D12"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          ) : isTight ? (
            <path
              d="M80 95 Q85 92 90 95 Q95 98 100 95"
              stroke="#7C2D12"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          ) : isCelebrate ? (
            <g>
              <path
                d="M80 91 Q85 97 90 92 Q95 97 100 91"
                stroke="#7C2D12"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M86 94 Q90 101 94 94 Z" fill="#FB7185" />
            </g>
          ) : (
            /* Classic ':3' happy cat smile */
            <path
              d="M80 92 Q85 98 90 92 Q95 98 100 92"
              stroke="#7C2D12"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Accessory: Cute Red Bow at Neck */}
          {accessory === 'bow' && (
            <g className="cat-acc-bow">
              <path d="M90 107 L75 100 L77 115 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M90 107 L105 100 L103 115 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="90" cy="107.5" r="4.2" fill="#FCA5A5" stroke="#991B1B" strokeWidth="1.8" />
            </g>
          )}

          {/* Accessory: Cozy Knit Scarf */}
          {accessory === 'scarf' && (
            <g className="cat-acc-scarf">
              <path
                d="M58 103 Q90 116 122 103 L120 113 Q90 125 60 113 Z"
                fill="#2A8565"
                stroke="#18523E"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M72 108 L71 116 M90 112 L90 120 M108 108 L109 116" stroke="#FEF3C7" strokeWidth="2.4" strokeLinecap="round" />
              <path
                d="M104 111 L116 111 L113 130 L103 128 Z"
                fill="#2A8565"
                stroke="#18523E"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <line x1="105" y1="122" x2="113" y2="123" stroke="#FEF3C7" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* Paws + Optional Instant Noodle Cup when Sad */}
        {isSad ? (
          <g className="cat-noodle-cup">
            {/* Tiny Noodle Cup */}
            <path d="M74 126 L106 126 L102 145 L78 145 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" strokeLinejoin="round" />
            <rect x="73" y="122" width="34" height="5" rx="2.5" fill="#EF4444" />
            <path d="M81 135 Q85 132 89 135 Q93 138 97 135" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Tiny Paws hugging the cup */}
            <ellipse cx="73" cy="133" rx="7" ry="5.5" fill="#FDBA74" stroke="#C2410C" strokeWidth="2" />
            <ellipse cx="107" cy="133" rx="7" ry="5.5" fill="#FDBA74" stroke="#C2410C" strokeWidth="2" />
          </g>
        ) : (
          <g className="cat-paws">
            <ellipse
              cx={isBroke ? 62 : 70}
              cy={isBroke ? 142 : 138}
              rx="9.5"
              ry="6.5"
              fill="#FFF7ED"
              stroke="#C2410C"
              strokeWidth="2.2"
            />
            <ellipse
              cx={isBroke ? 118 : 110}
              cy={isBroke ? 142 : 138}
              rx="9.5"
              ry="6.5"
              fill="#FFF7ED"
              stroke="#C2410C"
              strokeWidth="2.2"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
