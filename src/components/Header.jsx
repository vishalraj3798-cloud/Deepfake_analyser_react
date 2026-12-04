export default function Header({ view }) {
  return (
    <header className="top">
      <div className="wrap">
        <a className="brand" href="#" aria-label="Deepfake Analyser home">
          <svg className="brand-mark" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <linearGradient id="brandGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffe3a0" />
                <stop offset="55%" stopColor="#ffb52e" />
                <stop offset="100%" stopColor="#e78312" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="42" fill="none" stroke="#70491c" strokeWidth="1.5" />
            <circle cx="50" cy="50" r="35" fill="none" stroke="url(#brandGold)" strokeWidth="2" strokeDasharray="45 8 20 8" />
            <path d="M49 20 C34 20 27 31 28 47 C29 63 38 72 49 78Z" fill="#ecebe4" />
            <path d="M51 20 C66 20 73 31 72 47 C71 63 62 72 51 78Z" fill="#252a32" stroke="url(#brandGold)" strokeWidth="1.2" />
            <path d="M29 43H44 M56 43H71 M50 20V78" stroke="#ffb52e" strokeWidth="1.4" />
            <path d="M31 49Q37 43 44 49Q37 55 31 49 M56 49Q63 43 69 49Q63 55 56 49" fill="none" stroke="#15171b" strokeWidth="2" />
            <circle cx="38" cy="49" r="2.5" fill="#f0a93e" />
            <circle cx="63" cy="49" r="2.5" fill="#f0a93e" />
            <path d="M9 30V20H19 M81 20H91V30 M9 70V80H19 M81 80H91V70" fill="none" stroke="url(#brandGold)" strokeWidth="3" strokeLinecap="round" />
            <g fill="#ffb52e">
              <rect x="76" y="35" width="4" height="4" />
              <rect x="82" y="43" width="3" height="3" />
              <rect x="76" y="52" width="4" height="4" />
              <rect x="82" y="61" width="3" height="3" />
            </g>
          </svg>
          <span className="brand-wordmark">
            <span className="brand-title">DEEP<span>FAKE</span></span>
            <span className="brand-subtitle">ANALYSER</span>
          </span>
        </a>
        <nav>
          <a href="#" className={view === "scan" ? "on" : ""}>Scanner</a>
          <a href="#history" className={view === "history" ? "on" : ""}>History</a>
        </nav>
      </div>
    </header>
  );
}
