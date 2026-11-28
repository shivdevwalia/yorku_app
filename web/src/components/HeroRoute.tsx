/** Decorative route map. Labels are real course codes of one real chain when available. */
export function HeroRoute({ codes }: { codes?: string[] }) {
  const c = (codes && codes.length >= 5 ? codes : ["EECS 1012", "EECS 1019", "EECS 2011", "EECS 3101", "EECS 4101"]).map((x) => x.replace(/^[A-Z]{2}\//, ""));
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox="-30 0 620 300" className="hero-route" aria-hidden="true">
        <path d="M20 250 H140 L190 200 H300" className="r-ghost" />
        <path d="M20 90 H120 L170 140 H300 L350 90 H540" className="r-ghost" />
        <path d="M30 220 H150 L210 160 H330 L380 110 H520" className="r-main" pathLength="100" />
        <path d="M330 160 L380 210 H470 L520 110" className="r-alt" />
        <g className="r-stop">
          <circle cx="30" cy="220" r="9" />
          <circle cx="150" cy="220" r="9" />
          <circle cx="210" cy="160" r="9" />
          <circle cx="330" cy="160" r="9" />
        </g>
        <circle cx="380" cy="210" r="9" className="r-stop-alt" />
        <g className="r-dest">
          <circle cx="520" cy="110" r="16" />
          <circle cx="520" cy="110" r="9" />
        </g>
        <g className="r-label">
          <text x="30" y="250" textAnchor="middle">{c[0]}</text>
          <text x="150" y="250" textAnchor="middle">{c[1]}</text>
          <text x="210" y="138" textAnchor="middle">{c[2]}</text>
          <text x="330" y="138" textAnchor="middle">{c[3]}</text>
          <text x="520" y="84" textAnchor="middle">{c[4]}</text>
        </g>
      </svg>
      <figcaption className="hero-caption">An example route, for illustration.</figcaption>
    </figure>
  );
}
