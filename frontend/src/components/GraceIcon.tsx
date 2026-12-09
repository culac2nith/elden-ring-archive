interface GraceIconProps {
  unlocked: boolean;
  size?: number;
  highlight?: boolean;
}

export function GraceIcon({ unlocked, size = 22, highlight = false }: GraceIconProps) {
  const strokeMain = unlocked ? '#f4d384' : '#9aa2b2';
  const strokeSoft = unlocked ? 'rgba(244, 211, 132, 0.52)' : 'rgba(154, 162, 178, 0.36)';
  const coreFill = unlocked ? '#fff4d2' : 'rgba(16, 18, 24, 0.78)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        filter: unlocked
          ? highlight
            ? 'drop-shadow(0 0 6px rgba(244, 211, 132, 0.95)) drop-shadow(0 0 12px rgba(216, 174, 88, 0.65))'
            : 'drop-shadow(0 0 4px rgba(244, 211, 132, 0.72))'
          : 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.75))',
      }}
    >
      <circle cx="16" cy="16" r="10.2" stroke={strokeSoft} strokeWidth="1" />
      <circle
        cx="16"
        cy="16"
        r="7.4"
        stroke={strokeMain}
        strokeWidth={unlocked ? '1.35' : '1.15'}
        strokeDasharray={unlocked ? undefined : '2.4 2.2'}
      />
      <path
        d="M16 2.5L17.6 13.4L29.5 16L17.6 18.6L16 29.5L14.4 18.6L2.5 16L14.4 13.4L16 2.5Z"
        fill={unlocked ? 'rgba(244, 211, 132, 0.92)' : 'none'}
        stroke={strokeMain}
        strokeWidth={unlocked ? '0.6' : '1.1'}
        strokeLinejoin="round"
      />
      <path
        d="M8.8 8.8L14.8 14.3M23.2 8.8L17.2 14.3M23.2 23.2L17.2 17.7M8.8 23.2L14.8 17.7"
        stroke={strokeMain}
        strokeWidth={unlocked ? '1.25' : '0.95'}
        strokeLinecap="round"
        opacity={unlocked ? 0.92 : 0.65}
      />
      <circle cx="16" cy="16" r={unlocked ? 2.8 : 2.1} fill={coreFill} stroke={strokeMain} strokeWidth="0.9" />
    </svg>
  );
}
