'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface IllustrationProps {
  className?: string;
}

export function Leaf3DIcon({ className }: IllustrationProps) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5 shrink-0 drop-shadow-[0_3px_5px_rgba(10,140,74,0.34)]', className)}
    >
      <defs>
        <radialGradient id={`${uid}-leaf`} cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#72FAAE" />
          <stop offset="45%" stopColor="#17BC65" />
          <stop offset="100%" stopColor="#076E39" />
        </radialGradient>
        <linearGradient id={`${uid}-shine`} x1="20%" y1="12%" x2="80%" y2="88%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#043E1F" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path
        d="M6.4 25.2C5.5 17.2 10.5 8 24.6 5.4C25.7 5.2 26.6 6.2 26.4 7.3C24.5 19.3 16.8 25.8 8.4 26.2C7.2 26.3 6.5 25.8 6.4 25.2Z"
        fill={`url(#${uid}-leaf)`}
      />
      <path
        d="M8.6 22.8C8.4 16.5 12.2 10.2 23.4 7.7C21.8 15.8 16.3 22.1 9.6 23.4C9 23.5 8.6 23.2 8.6 22.8Z"
        fill={`url(#${uid}-shine)`}
      />
      <path
        d="M7.6 25.1C11.5 20.5 15.7 16.1 21.9 11.3"
        stroke="#D8FFEA"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <path
        d="M5.4 27C6.6 25.8 7.9 24.6 9.2 23.4"
        stroke="#07703A"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WalletCoinHeader3D({ className }: IllustrationProps) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 136 108"
      fill="none"
      aria-hidden="true"
      className={cn('select-none', className)}
    >
      <defs>
        <filter id={`${uid}-shadow`} x="-18%" y="-18%" width="140%" height="145%">
          <feDropShadow dx="0" dy="7" stdDeviation="5.5" floodColor="#073B22" floodOpacity="0.22" />
        </filter>
        <filter id={`${uid}-coin-shadow`} x="-25%" y="-25%" width="150%" height="155%">
          <feDropShadow dx="-2" dy="5" stdDeviation="4" floodColor="#05381F" floodOpacity="0.34" />
        </filter>
        <linearGradient id={`${uid}-card-yellow`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FFEE7A" />
          <stop offset="52%" stopColor="#FFC929" />
          <stop offset="100%" stopColor="#E69A00" />
        </linearGradient>
        <linearGradient id={`${uid}-card-coral`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#FF8CA9" />
          <stop offset="50%" stopColor="#F94F7B" />
          <stop offset="100%" stopColor="#CF2455" />
        </linearGradient>
        <linearGradient id={`${uid}-card-white`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F1F8F5" />
          <stop offset="100%" stopColor="#D3E7DD" />
        </linearGradient>
        <linearGradient id={`${uid}-wallet-back`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#12A75A" />
          <stop offset="100%" stopColor="#05532A" />
        </linearGradient>
        <linearGradient id={`${uid}-wallet-side`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0A8746" />
          <stop offset="58%" stopColor="#056433" />
          <stop offset="100%" stopColor="#034221" />
        </linearGradient>
        <radialGradient id={`${uid}-wallet-front`} cx="24%" cy="18%" r="92%">
          <stop offset="0%" stopColor="#58F3A2" />
          <stop offset="36%" stopColor="#1FC970" />
          <stop offset="76%" stopColor="#0C9A50" />
          <stop offset="100%" stopColor="#066A36" />
        </radialGradient>
        <linearGradient id={`${uid}-wallet-gloss`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="82%" stopColor="#033F1F" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#02341A" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-coin-rim`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFEB70" />
          <stop offset="48%" stopColor="#F4A300" />
          <stop offset="100%" stopColor="#A65E00" />
        </linearGradient>
        <radialGradient id={`${uid}-coin-face`} cx="30%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#FFF7AD" />
          <stop offset="44%" stopColor="#FFCA26" />
          <stop offset="100%" stopColor="#DC8700" />
        </radialGradient>
      </defs>

      {/* Soft ambient ground shadow */}
      <ellipse cx="66" cy="94" rx="50" ry="7.5" fill="#0B3B24" fillOpacity="0.16" />

      <g filter={`url(#${uid}-shadow)`}>
        {/* Back lip of wallet pocket */}
        <rect x="20" y="27" width="84" height="58" rx="16" fill={`url(#${uid}-wallet-back)`} />

        {/* Peeking Card 1: Golden Yellow */}
        <g transform="rotate(-11 56 32)">
          <rect x="26" y="13" width="60" height="36" rx="8" fill={`url(#${uid}-card-yellow)`} />
          <path
            d="M32 17.5H78"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.48"
          />
        </g>

        {/* Peeking Card 2: Coral Pink */}
        <g transform="rotate(-5.5 60 33)">
          <rect x="29" y="18" width="62" height="36" rx="8" fill={`url(#${uid}-card-coral)`} />
          <path
            d="M35 22H82"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.4"
          />
        </g>

        {/* Peeking Card 3: Crisp White */}
        <rect x="27" y="24" width="68" height="30" rx="7.5" fill={`url(#${uid}-card-white)`} />

        {/* Dark emerald interior slot shadow */}
        <rect x="21" y="31" width="82" height="8" rx="4" fill="#034824" fillOpacity="0.58" />

        {/* Extruded 3D right wall / thickness */}
        <rect x="24" y="33" width="83" height="56" rx="16" fill={`url(#${uid}-wallet-side)`} />

        {/* Small sculpted emerald clasp tab tucked on right side */}
        <rect x="85" y="51" width="24" height="17" rx="8.5" fill="#04592D" />
        <rect x="84" y="50" width="23" height="16" rx="8" fill="#13B15F" />
        <path
          d="M91 53.5H101"
          stroke="#9FFFD0"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />

        {/* Main plump glossy 3D wallet body */}
        <rect x="16" y="32" width="84" height="57" rx="16" fill={`url(#${uid}-wallet-front)`} />
        <rect x="16" y="32" width="84" height="57" rx="16" fill={`url(#${uid}-wallet-gloss)`} />

        {/* Crisp upper specular clay highlight */}
        <path
          d="M30 36H84"
          stroke="#C2FFE0"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />

        {/* Soft bottom rounded edge shadow */}
        <path
          d="M28 84.5H88"
          stroke="#034422"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.34"
        />
      </g>

      {/* Upright chunky 3D Golden BDT Coin leaning on bottom-right */}
      <g transform="translate(99, 73)" filter={`url(#${uid}-coin-shadow)`}>
        {/* Ground shadow under coin */}
        <ellipse cx="2" cy="22" rx="19" ry="4.5" fill="#06371F" fillOpacity="0.24" />
        {/* 3D extruded cylindrical gold edge */}
        <circle cx="3.8" cy="2.2" r="20.5" fill={`url(#${uid}-coin-rim)`} />
        {/* Front golden face */}
        <circle cx="0" cy="0" r="20.5" fill={`url(#${uid}-coin-face)`} />
        {/* Recessed metallic inner circle */}
        <circle
          cx="0"
          cy="0"
          r="15.2"
          stroke="#C97700"
          strokeWidth="1.8"
          strokeOpacity="0.55"
          fill="#F9B80B"
          fillOpacity="0.2"
        />
        <circle
          cx="0.6"
          cy="0.6"
          r="14.2"
          stroke="#FFF7BD"
          strokeWidth="1"
          strokeOpacity="0.48"
        />
        {/* Upper specular rim highlight */}
        <path
          d="M-13.5 -11.5C-8 -16.8 1.5 -18.6 9.5 -14.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
        {/* Embossed white ৳ symbol */}
        <text
          x="0.8"
          y="7.4"
          textAnchor="middle"
          fill="#A95C00"
          fontSize="20.5"
          fontWeight="800"
          fontFamily="sans-serif"
          opacity="0.45"
        >
          ৳
        </text>
        <text
          x="0"
          y="6.2"
          textAnchor="middle"
          fill="#FFFDF2"
          fontSize="20.5"
          fontWeight="800"
          fontFamily="sans-serif"
        >
          ৳
        </text>
      </g>
    </svg>
  );
}

export function WalletCoinHero3D({ className }: IllustrationProps) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 184 134"
      fill="none"
      aria-hidden="true"
      className={cn('select-none', className)}
    >
      <defs>
        <filter id={`${uid}-hero-shadow`} x="-18%" y="-18%" width="142%" height="148%">
          <feDropShadow dx="0" dy="10" stdDeviation="6.5" floodColor="#02361C" floodOpacity="0.46" />
        </filter>
        <filter id={`${uid}-clasp-shadow`} x="-20%" y="-20%" width="150%" height="160%">
          <feDropShadow dx="-2" dy="4" stdDeviation="3" floodColor="#023B1E" floodOpacity="0.38" />
        </filter>
        <filter id={`${uid}-coin-shadow`} x="-25%" y="-25%" width="155%" height="165%">
          <feDropShadow dx="0" dy="7" stdDeviation="4.5" floodColor="#02341B" floodOpacity="0.52" />
        </filter>
        <linearGradient id={`${uid}-card-yellow`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#FFF082" />
          <stop offset="50%" stopColor="#FFCB2B" />
          <stop offset="100%" stopColor="#E49600" />
        </linearGradient>
        <linearGradient id={`${uid}-card-teal`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#72E5FF" />
          <stop offset="50%" stopColor="#26BCE6" />
          <stop offset="100%" stopColor="#0E84B5" />
        </linearGradient>
        <linearGradient id={`${uid}-card-white`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#EFFBF4" />
          <stop offset="100%" stopColor="#CAE8D7" />
        </linearGradient>
        <linearGradient id={`${uid}-wallet-back`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#12A75A" />
          <stop offset="100%" stopColor="#045229" />
        </linearGradient>
        <linearGradient id={`${uid}-wallet-side`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0B8E4A" />
          <stop offset="55%" stopColor="#056433" />
          <stop offset="100%" stopColor="#023F1F" />
        </linearGradient>
        <radialGradient id={`${uid}-wallet-body`} cx="22%" cy="16%" r="92%">
          <stop offset="0%" stopColor="#65F8AC" />
          <stop offset="34%" stopColor="#23CE74" />
          <stop offset="74%" stopColor="#0D9C52" />
          <stop offset="100%" stopColor="#056A36" />
        </radialGradient>
        <linearGradient id={`${uid}-wallet-sheen`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="82%" stopColor="#023C1E" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#013219" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id={`${uid}-yellow-clasp`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF288" />
          <stop offset="46%" stopColor="#FFCA28" />
          <stop offset="100%" stopColor="#DC8B00" />
        </linearGradient>
        <linearGradient id={`${uid}-coin-side`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B86600" />
          <stop offset="28%" stopColor="#FFCA28" />
          <stop offset="60%" stopColor="#F09E00" />
          <stop offset="84%" stopColor="#FFDC5E" />
          <stop offset="100%" stopColor="#9C5400" />
        </linearGradient>
        <radialGradient id={`${uid}-coin-top`} cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFF8B2" />
          <stop offset="48%" stopColor="#FFD038" />
          <stop offset="100%" stopColor="#E18C00" />
        </radialGradient>
      </defs>

      {/* Soft grounded ambient shadow on the emerald card */}
      <ellipse cx="102" cy="117" rx="66" ry="10.5" fill="#013219" fillOpacity="0.4" />

      <g filter={`url(#${uid}-hero-shadow)`}>
        {/* Wallet rear wall */}
        <rect x="56" y="33" width="98" height="72" rx="20" fill={`url(#${uid}-wallet-back)`} />

        {/* Peeking Card 1: Golden Yellow (matching reference) */}
        <g transform="rotate(-11 98 34)">
          <rect x="61" y="13" width="76" height="44" rx="10" fill={`url(#${uid}-card-yellow)`} />
          <path
            d="M68 18H129"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeOpacity="0.48"
          />
        </g>

        {/* Peeking Card 2: Teal / Sky Blue (matching reference) */}
        <g transform="rotate(-5 102 36)">
          <rect x="65" y="21" width="78" height="42" rx="10" fill={`url(#${uid}-card-teal)`} />
          <path
            d="M72 25.5H134"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.42"
          />
        </g>

        {/* Peeking Card 3: Crisp White (matching reference) */}
        <rect x="63" y="28" width="80" height="36" rx="9" fill={`url(#${uid}-card-white)`} />

        {/* Dark interior card pocket groove */}
        <rect x="56" y="36" width="94" height="9" rx="4.5" fill="#034925" fillOpacity="0.62" />

        {/* 3D Side depth extrusion of wallet */}
        <rect x="58" y="39" width="99" height="69" rx="20" fill={`url(#${uid}-wallet-side)`} />

        {/* Main glossy front 3D wallet body */}
        <rect x="49" y="38" width="98" height="68" rx="20" fill={`url(#${uid}-wallet-body)`} />
        <rect x="49" y="38" width="98" height="68" rx="20" fill={`url(#${uid}-wallet-sheen)`} />

        {/* Top soft rim specular highlight */}
        <path
          d="M66 42.2H130"
          stroke="#C2FFE0"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeOpacity="0.76"
        />

        {/* Subtle vertical edge light on right curve */}
        <path
          d="M143.5 52V92"
          stroke="#034824"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.32"
        />

        {/* Golden-yellow 3D clasp strap wrapping right side */}
        <g filter={`url(#${uid}-clasp-shadow)`}>
          <rect
            x="118"
            y="60"
            width="41"
            height="24"
            rx="12"
            fill={`url(#${uid}-yellow-clasp)`}
          />
          <path
            d="M128 63.6H149"
            stroke="#FFFCE2"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.78"
          />
          <path
            d="M128 80.6H149"
            stroke="#A85E00"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.36"
          />
          {/* Glossy pearl snap button */}
          <circle cx="131" cy="72.4" r="6" fill="#C97700" fillOpacity="0.35" />
          <circle cx="130.4" cy="71.8" r="5.2" fill="#FFFFFF" />
          <circle cx="128.8" cy="70.2" r="2.1" fill="#E8FAF1" />
        </g>
      </g>

      {/* Chunky 3D Golden BDT Coin lying angled in front-left */}
      <g transform="translate(50, 96)" filter={`url(#${uid}-coin-shadow)`}>
        <ellipse cx="4" cy="20" rx="31" ry="8.5" fill="#013219" fillOpacity="0.46" />
        {/* Extruded cylindrical gold edge */}
        <path
          d="M-29 0V11.5C-29 19.8 -16 26.5 0 26.5C16 26.5 29 19.8 29 11.5V0H-29Z"
          fill={`url(#${uid}-coin-side)`}
        />
        {/* Subtle bottom rim bevel */}
        <path
          d="M-27 11.5C-24 18.2 -12.5 23.8 0 23.8C12.5 23.8 24 18.2 27 11.5"
          stroke="#FFF1A8"
          strokeWidth="1.1"
          strokeOpacity="0.38"
        />
        {/* Top tilted coin face */}
        <ellipse cx="0" cy="0" rx="29" ry="15.2" fill={`url(#${uid}-coin-top)`} />
        {/* Recessed bevel inner ring */}
        <ellipse
          cx="0"
          cy="0"
          rx="22"
          ry="11.2"
          stroke="#CE7800"
          strokeWidth="1.8"
          strokeOpacity="0.58"
          fill="#FFBE1A"
          fillOpacity="0.2"
        />
        {/* Top specular highlight arc */}
        <path
          d="M-20 -6C-11.5 -11.4 3 -13.2 15.5 -9.2"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.76"
        />
        {/* Angled embossed ৳ symbol */}
        <g transform="scale(1, 0.62) rotate(-14)">
          <text
            x="1.1"
            y="8.2"
            textAnchor="middle"
            fill="#A65B00"
            fontSize="24"
            fontWeight="900"
            fontFamily="sans-serif"
            opacity="0.45"
          >
            ৳
          </text>
          <text
            x="0"
            y="6.6"
            textAnchor="middle"
            fill="#FFFDF2"
            fontSize="24"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            ৳
          </text>
        </g>
      </g>
    </svg>
  );
}

export function CoinsSprout3D({ className }: IllustrationProps) {
  const uid = React.useId().replace(/:/g, '');

  const renderCoinLayer = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    h: number,
    isTop = false,
  ) => (
    <g>
      {/* Extruded metallic gold rim */}
      <path
        d={`M${cx - rx} ${cy}V${cy + h}C${cx - rx} ${cy + h + ry * 0.92} ${cx - rx * 0.55} ${cy + h + ry} ${cx} ${cy + h + ry}C${cx + rx * 0.55} ${cy + h + ry} ${cx + rx} ${cy + h + ry * 0.92} ${cx + rx} ${cy + h}V${cy}H${cx - rx}Z`}
        fill={`url(#${uid}-gold-side)`}
      />
      {/* Crisp coin-to-coin shadow groove */}
      <path
        d={`M${cx - rx + 1.5} ${cy + h + ry * 0.35}C${cx - rx * 0.45} ${cy + h + ry * 0.98} ${cx + rx * 0.45} ${cy + h + ry * 0.98} ${cx + rx - 1.5} ${cy + h + ry * 0.35}`}
        stroke="#8C4800"
        strokeWidth="1.2"
        strokeOpacity="0.45"
      />
      {/* Specular rim highlight strip */}
      <path
        d={`M${cx - rx * 0.65} ${cy + 2.5}V${cy + h - 0.5}`}
        stroke="#FFF4A8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.42"
      />
      {/* Top disc */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${uid}-gold-top)`} />
      {isTop && (
        <>
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx * 0.78}
            ry={ry * 0.72}
            stroke="#CE7A00"
            strokeWidth="1.3"
            strokeOpacity="0.55"
          />
          <path
            d={`M${cx - rx * 0.62} ${cy - ry * 0.42}C${cx - rx * 0.25} ${cy - ry * 0.86} ${cx + rx * 0.25} ${cy - ry * 0.86} ${cx + rx * 0.55} ${cy - ry * 0.48}`}
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
        </>
      )}
    </g>
  );

  return (
    <svg
      viewBox="0 0 132 104"
      fill="none"
      aria-hidden="true"
      className={cn('select-none', className)}
    >
      <defs>
        <filter id={`${uid}-sprout-shadow`} x="-15%" y="-15%" width="136%" height="142%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#183826" floodOpacity="0.18" />
        </filter>
        <linearGradient id={`${uid}-gold-side`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B56500" />
          <stop offset="28%" stopColor="#FFD038" />
          <stop offset="62%" stopColor="#E69200" />
          <stop offset="84%" stopColor="#FFDE66" />
          <stop offset="100%" stopColor="#944E00" />
        </linearGradient>
        <radialGradient id={`${uid}-gold-top`} cx="32%" cy="26%" r="76%">
          <stop offset="0%" stopColor="#FFF7AE" />
          <stop offset="48%" stopColor="#FFD038" />
          <stop offset="100%" stopColor="#DF8900" />
        </radialGradient>
        <radialGradient id={`${uid}-leaf-left`} cx="34%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#8BFFBE" />
          <stop offset="46%" stopColor="#1DC66D" />
          <stop offset="100%" stopColor="#07743B" />
        </radialGradient>
        <radialGradient id={`${uid}-leaf-right`} cx="30%" cy="20%" r="78%">
          <stop offset="0%" stopColor="#94FFC4" />
          <stop offset="44%" stopColor="#21CF73" />
          <stop offset="100%" stopColor="#07763C" />
        </radialGradient>
        <linearGradient id={`${uid}-stem`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#52EB98" />
          <stop offset="55%" stopColor="#17B562" />
          <stop offset="100%" stopColor="#076B37" />
        </linearGradient>
      </defs>

      {/* Soft grounded ambient shadows */}
      <ellipse cx="44" cy="91" rx="25" ry="7" fill="#1F2937" fillOpacity="0.14" />
      <ellipse cx="86" cy="89" rx="28" ry="7.5" fill="#1F2937" fillOpacity="0.16" />

      <g filter={`url(#${uid}-sprout-shadow)`}>
        {/* Right taller stack (5 beveled gold coins) */}
        {renderCoinLayer(86, 78, 22.5, 8.2, 6.8)}
        {renderCoinLayer(86, 70, 22.5, 8.2, 6.8)}
        {renderCoinLayer(86, 62, 22.5, 8.2, 6.8)}
        {renderCoinLayer(86, 54, 22.5, 8.2, 6.8)}
        {renderCoinLayer(86, 46, 22.5, 8.2, 6.8, true)}

        {/* Left shorter stack (3 beveled gold coins) */}
        {renderCoinLayer(44, 80, 22, 8, 6.8)}
        {renderCoinLayer(44, 72, 22, 8, 6.8)}
        {renderCoinLayer(44, 64, 22, 8, 6.8, true)}

        {/* Embossed white ৳ on top of left stack */}
        <g transform="translate(44, 64) scale(1, 0.54)">
          <text
            x="0.8"
            y="6.8"
            textAnchor="middle"
            fill="#A85D00"
            fontSize="17"
            fontWeight="900"
            fontFamily="sans-serif"
            opacity="0.45"
          >
            ৳
          </text>
          <text
            x="0"
            y="5.8"
            textAnchor="middle"
            fill="#FFFDF2"
            fontSize="17"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            ৳
          </text>
        </g>

        {/* Contact shadow where stem grows from top coin */}
        <ellipse cx="86" cy="46.2" rx="7" ry="2.6" fill="#7D4300" fillOpacity="0.34" />

        {/* Tapered glossy 3D sprout stem */}
        <path
          d="M84.2 46.5C84.2 38 84.5 31 86 24.5C87.4 31 87.8 38 87.8 46.5Z"
          fill={`url(#${uid}-stem)`}
        />
        <path
          d="M86 45.5C86 37.5 86 30.5 86.2 25"
          stroke="#9FFFD0"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />

        {/* Left plump curved 3D teardrop leaf */}
        <path
          d="M85.2 29.5C75.5 31.2 60.5 25.8 55.8 12.6C55.4 11.4 56.5 10.3 57.7 10.5C70.8 11.8 81.8 17.5 85.8 27.6C86.1 28.4 85.8 29.4 85.2 29.5Z"
          fill={`url(#${uid}-leaf-left)`}
        />
        <path
          d="M82.4 26.6C75.4 22.8 68.2 18.8 61.2 14.4"
          stroke="#DCFFEC"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeOpacity="0.86"
        />
        <path
          d="M61 12.6C68.5 13 75.5 15.5 80.5 20.5"
          stroke="#FFFFFF"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />

        {/* Right plump curved 3D teardrop leaf */}
        <path
          d="M86.6 29.2C88.8 16.4 100.5 8.8 114.6 9.8C115.8 9.9 116.5 11.1 116.1 12.2C112 25.2 98.8 31.4 87.2 29.8C86.7 29.7 86.5 29.5 86.6 29.2Z"
          fill={`url(#${uid}-leaf-right)`}
        />
        <path
          d="M89.2 26.4C96.2 22.2 103.4 17.8 110.2 13.4"
          stroke="#DCFFEC"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeOpacity="0.86"
        />
        <path
          d="M93.5 18.8C98.8 13.6 105.5 11.4 112 11.6"
          stroke="#FFFFFF"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeOpacity="0.48"
        />
      </g>
    </svg>
  );
}

export function CashFlowBar3DIcon({ className }: IllustrationProps) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={cn('h-5 w-5', className)}>
      <defs>
        <linearGradient id={`${uid}-bar1`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#46EC96" />
          <stop offset="100%" stopColor="#088646" />
        </linearGradient>
        <linearGradient id={`${uid}-bar2`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#28CF77" />
          <stop offset="100%" stopColor="#066C38" />
        </linearGradient>
      </defs>
      <rect x="4" y="14" width="5.5" height="10" rx="2.2" fill={`url(#${uid}-bar1)`} />
      <rect x="11.2" y="9" width="5.5" height="15" rx="2.2" fill={`url(#${uid}-bar2)`} />
      <rect x="18.5" y="4.5" width="5.5" height="19.5" rx="2.2" fill={`url(#${uid}-bar1)`} />
      <rect x="5" y="15" width="2" height="2.4" rx="1" fill="#FFFFFF" fillOpacity="0.6" />
      <rect x="12.2" y="10" width="2" height="2.4" rx="1" fill="#FFFFFF" fillOpacity="0.6" />
      <rect x="19.5" y="5.5" width="2" height="2.4" rx="1" fill="#FFFFFF" fillOpacity="0.6" />
    </svg>
  );
}
