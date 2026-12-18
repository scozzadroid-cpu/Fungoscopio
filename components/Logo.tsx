// Lente d'ingrandimento su un porcino e sul suo micelio; stesso disegno di public/icon.svg, senza sfondo.
export default function Logo({ size = 38 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <radialGradient id="logo-cap" cx="45%" cy="85%" r="80%">
          <stop offset="0%" stopColor="#ffe2b0" />
          <stop offset="55%" stopColor="#e8892f" />
          <stop offset="100%" stopColor="#4a1c06" />
        </radialGradient>
        <radialGradient id="logo-glass" cx="40%" cy="25%" r="85%">
          <stop offset="0%" stopColor="#2b1652" />
          <stop offset="100%" stopColor="#0a0618" />
        </radialGradient>
        <linearGradient id="logo-soil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#341543" />
          <stop offset="100%" stopColor="#10061a" />
        </linearGradient>
        <linearGradient id="logo-stem" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fdf7ff" />
          <stop offset="100%" stopColor="#cbbfe6" />
        </linearGradient>
        <clipPath id="logo-lens">
          <circle cx="20" cy="20" r="12.4" />
        </clipPath>
      </defs>
      {/* micelio che prosegue fuori dalla lente */}
      <path
        d="M8.2 29.3C6.6 30.4 5.4 31.8 4.2 34M6.4 30.7C5.4 30.4 4.2 30.6 3.2 31.2M5 32.6C5.8 33.6 6.2 34.8 6.2 36.2M14.7 34C14.2 36.6 14.6 39 15.8 41.6M14.4 37.2C12.8 38.2 11.4 39.6 10.6 41.4M15.2 39.8C16.6 40 17.8 40.8 18.6 42M12.2 38.9C11 38.6 9.6 38.8 8.4 39.6"
        fill="none"
        stroke="#6f8dff"
        strokeWidth="0.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path d="M29.6 29.6 41.2 41.2" stroke="#19f0c3" strokeWidth="5.4" strokeLinecap="round" />
      <path d="M29.6 29.6 31.6 31.6" stroke="#00705e" strokeWidth="5.6" />
      <g clipPath="url(#logo-lens)">
        <rect x="6" y="6" width="28" height="28" fill="url(#logo-glass)" />
        <path d="M6 22.9Q12 22 20 22.7T34 22.5V34H6Z" fill="url(#logo-soil)" />
        <path d="M20 23.8C17.5 25 14.5 25.4 10.2 25M14.6 25.3C13 27 11.4 28.2 8.2 29.3M20 23.8C19.4 26.4 18 28.6 14.7 34M18 28.4C16.6 28.8 14.8 29.2 13 30.6M20 23.8C20.6 26.6 21 29 20.6 32.4M20 23.8C22.4 26 24.6 27.6 28.6 29.6M24.4 27.4C25.6 29 26 30.4 25.6 32M20 23.8C23.4 24.8 27 24.6 31.6 25.6M27.4 24.9C28.6 26 29.6 26.8 31.8 27.2" fill="none" stroke="#6f8dff" strokeWidth="2" strokeLinecap="round" opacity="0.28" />
        <path
          d="M20 23.8C17.5 25 14.5 25.4 10.2 25M14.6 25.3C13 27 11.4 28.2 8.2 29.3M20 23.8C19.4 26.4 18 28.6 14.7 34M18 28.4C16.6 28.8 14.8 29.2 13 30.6M20 23.8C20.6 26.6 21 29 20.6 32.4M20 23.8C22.4 26 24.6 27.6 28.6 29.6M24.4 27.4C25.6 29 26 30.4 25.6 32M20 23.8C23.4 24.8 27 24.6 31.6 25.6M27.4 24.9C28.6 26 29.6 26.8 31.8 27.2"
          fill="none"
          stroke="#c2ceff"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        <path d="M17 17C15.8 19 15.6 21.6 16.8 23.6 18.8 24.1 21.2 24.1 23.2 23.6 24.4 21.6 24.2 19 23 17 21 17.3 19 17.3 17 17Z" fill="url(#logo-stem)" />
        <path d="M13.2 16.6C13.2 12.4 16.2 10.2 20 10.2 23.8 10.2 26.8 12.4 26.8 16.6 23 17.5 17 17.5 13.2 16.6Z" fill="url(#logo-cap)" />
        <path d="M9.4 15.6C9.9 12.8 11.6 10.6 14 9.4" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.3" />
      </g>
      <circle cx="20" cy="20" r="13.4" fill="none" stroke="#6f8dff" strokeWidth="5.5" opacity="0.2" />
      <circle cx="20" cy="20" r="13.4" fill="none" stroke="#dfe5ff" strokeWidth="2.6" />
    </svg>
  );
}
