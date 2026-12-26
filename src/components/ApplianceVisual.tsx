import { useState } from 'react';

interface ApplianceVisualProps {
  imageUrl?: string;
  visualKey: string;
  alt: string;
  className?: string;
  objectFit?: 'cover' | 'contain';
}

function ApplianceSvg({ visualKey }: { visualKey: string }) {
  const stroke = '#2D2C2A';
  const fillLight = '#E7E4DE';
  const fillMid = '#D4D0C8';
  const fillDark = '#2A2927';

  switch (visualKey) {
    case 'water-cooler':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="88" y="18" width="64" height="44" rx="8" fill={fillLight} stroke={stroke} strokeWidth="1.75" />
          <path d="M98 28h44M98 40h44" stroke="#9A968D" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="82" y="62" width="76" height="102" rx="4" fill="#F8F7F4" stroke={stroke} strokeWidth="1.75" />
          <rect x="94" y="76" width="52" height="32" rx="3" fill={fillMid} stroke={stroke} strokeWidth="1.25" />
          <circle cx="109" cy="88" r="3.5" fill="#1E352F" />
          <circle cx="131" cy="88" r="3.5" fill="#7D3B32" />
          <line x1="94" y1="118" x2="146" y2="118" stroke={stroke} strokeWidth="1.5" />
          <rect x="92" y="128" width="56" height="26" rx="2" fill={fillLight} />
        </svg>
      );
    case 'ice-maker':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="64" y="42" width="112" height="104" rx="10" fill="#F8F7F4" stroke={stroke} strokeWidth="1.75" />
          <path d="M74 42l14-14h64l14 14" fill={fillMid} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="84" y="32" width="72" height="6" rx="3" fill="#B5B1A8" />
          <rect x="78" y="64" width="84" height="34" rx="4" fill={fillDark} />
          <circle cx="98" cy="81" r="4" fill="#D4D0C8" />
          <rect x="114" y="77" width="32" height="8" rx="4" fill="#5A5854" />
          <rect x="78" y="110" width="84" height="22" rx="2" fill={fillLight} stroke={stroke} strokeWidth="1.25" />
        </svg>
      );
    case 'stove':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="34" y="68" width="172" height="62" rx="6" fill={fillDark} stroke={stroke} strokeWidth="1.75" />
          <circle cx="76" cy="94" r="19" fill="none" stroke="#8C8983" strokeWidth="2.5" />
          <circle cx="76" cy="94" r="8" fill="#5A5854" />
          <circle cx="120" cy="94" r="14" fill="none" stroke="#8C8983" strokeWidth="2.5" />
          <circle cx="120" cy="94" r="5.5" fill="#5A5854" />
          <circle cx="164" cy="94" r="19" fill="none" stroke="#8C8983" strokeWidth="2.5" />
          <circle cx="164" cy="94" r="8" fill="#5A5854" />
          <rect x="46" y="130" width="148" height="16" rx="3" fill={fillMid} stroke={stroke} strokeWidth="1.25" />
          <circle cx="88" cy="138" r="3.5" fill={fillDark} />
          <circle cx="110" cy="138" r="3.5" fill={fillDark} />
          <circle cx="132" cy="138" r="3.5" fill={fillDark} />
          <circle cx="154" cy="138" r="3.5" fill={fillDark} />
        </svg>
      );
    case 'microwave':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="38" y="48" width="164" height="90" rx="8" fill="#F8F7F4" stroke={stroke} strokeWidth="1.75" />
          <rect x="52" y="62" width="102" height="62" rx="4" fill={fillDark} stroke={stroke} strokeWidth="1.25" />
          <line x1="148" y1="74" x2="148" y2="112" stroke="#D4D0C8" strokeWidth="3" strokeLinecap="round" />
          <rect x="164" y="62" width="26" height="62" rx="3" fill={fillLight} />
          <rect x="169" y="70" width="16" height="10" rx="1.5" fill={fillDark} />
          <circle cx="177" cy="98" r="6" fill={fillMid} stroke={stroke} strokeWidth="1.25" />
          <line x1="171" y1="114" x2="183" y2="114" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'deep-fryer':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="64" y="64" width="112" height="78" rx="8" fill={fillMid} stroke={stroke} strokeWidth="1.75" />
          <rect x="60" y="50" width="120" height="16" rx="5" fill={fillLight} stroke={stroke} strokeWidth="1.5" />
          <rect x="92" y="54" width="56" height="8" rx="3" fill={fillDark} />
          <path d="M176 74h22v10h-22" fill="none" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="78" y="84" width="84" height="40" rx="4" fill="#F8F7F4" stroke={stroke} strokeWidth="1.25" />
          <circle cx="120" cy="104" r="9" fill={fillDark} />
          <line x1="120" y1="95" x2="120" y2="104" stroke="#F8F7F4" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'sandwich-maker':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="46" y="74" width="148" height="46" rx="10" fill={fillDark} stroke={stroke} strokeWidth="1.75" />
          <rect x="54" y="56" width="132" height="24" rx="7" fill={fillLight} stroke={stroke} strokeWidth="1.5" />
          <rect x="86" y="106" width="68" height="9" rx="4.5" fill={fillMid} />
          <circle cx="108" cy="68" r="3" fill="#1E352F" />
          <circle cx="122" cy="68" r="3" fill="#9A968D" />
          <rect x="60" y="120" width="16" height="8" rx="2" fill={stroke} />
          <rect x="164" y="120" width="16" height="8" rx="2" fill={stroke} />
        </svg>
      );
    case 'refrigerator':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="78" y="20" width="84" height="142" rx="6" fill={fillMid} stroke={stroke} strokeWidth="1.75" />
          <line x1="120" y1="20" x2="120" y2="106" stroke={stroke} strokeWidth="1.5" />
          <line x1="78" y1="106" x2="162" y2="106" stroke={stroke} strokeWidth="1.5" />
          <line x1="112" y1="42" x2="112" y2="86" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="128" y1="42" x2="128" y2="86" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="96" y1="118" x2="144" y2="118" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'freezer':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="44" y="54" width="152" height="88" rx="5" fill="#F8F7F4" stroke={stroke} strokeWidth="1.75" />
          <rect x="42" y="44" width="156" height="16" rx="4" fill={fillMid} stroke={stroke} strokeWidth="1.5" />
          <rect x="104" y="55" width="32" height="8" rx="2" fill={stroke} />
          <rect x="150" y="116" width="30" height="12" rx="2" fill={fillLight} stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'oven':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="58" y="34" width="124" height="114" rx="5" fill={fillDark} stroke={stroke} strokeWidth="1.75" />
          <rect x="68" y="62" width="104" height="74" rx="3" fill="#171716" stroke="#76736D" strokeWidth="1.25" />
          <line x1="78" y1="74" x2="162" y2="74" stroke="#D4D0C8" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="104" y="44" width="32" height="9" rx="1.5" fill="#3D3D3B" />
        </svg>
      );
    case 'air-fryer':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="76" y="34" width="88" height="112" rx="20" fill={fillDark} stroke={stroke} strokeWidth="1.75" />
          <line x1="76" y1="90" x2="164" y2="90" stroke="#5A5854" strokeWidth="1.5" />
          <rect x="114" y="96" width="12" height="36" rx="4" fill="#D4D0C8" />
          <rect x="96" y="54" width="48" height="20" rx="4" fill="#3A3A38" />
        </svg>
      );
    case 'kettle':
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <path d="M84 54h64l8 84H76l8-84z" fill={fillMid} stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M148 64h22v48h-16" fill="none" stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
          <path d="M84 62L66 56l14 22" fill={fillMid} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="72" y="138" width="88" height="10" rx="3" fill={fillDark} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 180" className="h-full w-full p-6" aria-hidden="true">
          <rect x="64" y="64" width="112" height="72" rx="14" fill={fillLight} stroke={stroke} strokeWidth="1.75" />
          <rect x="86" y="54" width="26" height="10" rx="2" fill={fillDark} />
          <rect x="128" y="54" width="26" height="10" rx="2" fill={fillDark} />
          <line x1="120" y1="80" x2="120" y2="112" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="120" cy="122" r="7" fill={fillMid} stroke={stroke} strokeWidth="1.25" />
        </svg>
      );
  }
}

export function ApplianceVisual({
  imageUrl,
  visualKey,
  alt,
  className = '',
  objectFit = 'cover',
}: ApplianceVisualProps) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-surface ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full ${objectFit === 'contain' ? 'object-contain' : 'object-cover'}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-surface ${className}`}
      role="img"
      aria-label={alt}
    >
      <ApplianceSvg visualKey={visualKey} />
    </div>
  );
}
