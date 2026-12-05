import { Icon } from "@visit-note/patient-chart";

type LandingPageProps = {
  onEnter: () => void;
};

const STROKES = [
  {
    d: "M-80 210 C 180 120, 420 300, 700 190 S 1180 90, 1540 230",
    color: "#1132ee",
    width: 120,
    opacity: 0.9,
    delay: 0,
  },
  {
    d: "M-60 760 C 260 680, 520 860, 860 760 S 1300 660, 1560 800",
    color: "#ffad33",
    width: 96,
    opacity: 0.85,
    delay: 0.35,
  },
  {
    d: "M1100 -40 C 1020 200, 1240 380, 1130 620 S 1180 900, 1260 980",
    color: "#ff6b8b",
    width: 70,
    opacity: 0.75,
    delay: 0.7,
  },
  {
    d: "M-40 560 C 120 600, 200 520, 300 580",
    color: "#7c8cff",
    width: 54,
    opacity: 0.7,
    delay: 1,
  },
];

export default function LandingPage({ onEnter }: LandingPageProps) {
  return (
    <div className="relative flex h-screen w-full items-center justify-center overflow-hidden bg-[#fbf8f2]">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <filter id="brush-texture" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.9" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.06 0" />
          </filter>
        </defs>

        <g filter="url(#brush-texture)">
          {STROKES.map((stroke) => (
            <path
              key={stroke.d}
              d={stroke.d}
              pathLength={1}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.width}
              strokeLinecap="round"
              opacity={stroke.opacity}
              className="landing-stroke"
              style={{ animationDelay: `${stroke.delay}s` }}
            />
          ))}
        </g>

        <rect width="100%" height="100%" filter="url(#paper-grain)" />
      </svg>

      <main className="landing-content relative z-10 flex max-w-[720px] flex-col items-center gap-8 px-6 text-center">
        <span className="rounded-full border border-black/10 bg-white/70 px-3 py-1 font-ui text-[12px] font-medium uppercase tracking-[0.16em] text-[#454545] backdrop-blur">
          Prototype
        </span>

        <h1 className="font-body text-[56px] font-bold leading-[1.05] tracking-[-0.03em] text-[#1a1a1a] sm:text-[72px]">
          Multi-Panel
          <br />
          Visit Note
        </h1>

        <div className="flex flex-col items-center gap-1 font-ui text-[15px] text-[#454545]">
          <span>
            Created by <span className="font-semibold text-[#1a1a1a]">Ruzbeh Irani</span>
          </span>
          <span>Date: Aug 2026</span>
        </div>

        <button
          type="button"
          onClick={onEnter}
          className="group flex h-12 items-center gap-2 rounded-full bg-[#1a1a1a] px-6 font-ui text-[15px] font-medium text-white shadow-[0_10px_30px_rgba(17,50,238,0.25)] transition-transform hover:-translate-y-0.5 hover:bg-black"
        >
          View prototype
          <Icon name="arrow_forward" size={18} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </main>
    </div>
  );
}
