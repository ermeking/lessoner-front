import { useId } from "react";
import { cn } from "cn";

// GTO lettermark. Each letter is one stroked path with a gap cut along its middle, so it reads as
// a double "track" line. G and T take the text colour, O takes the accent.
const LETTERS = [
  { key: "g", d: "M96 0H0V100H96V52H50", accent: false },
  { key: "t", d: "M124 0H220M172 0V100", accent: false },
  { key: "o", d: "M248 0H344V100H248Z", accent: true },
] as const;

export function Logo({ className }: { className?: string }) {
  const id = useId();

  return (
    <svg
      viewBox="0 0 416 128"
      aria-hidden
      focusable="false"
      className={cn("h-7 w-auto", className)}
    >
      <g transform="translate(56 14) skewX(-22)">
        {LETTERS.map((letter) => (
          <g key={letter.key}>
            <mask
              id={`${id}-${letter.key}`}
              maskUnits="userSpaceOnUse"
              x="-60"
              y="-40"
              width="480"
              height="180"
            >
              <path
                d={letter.d}
                fill="none"
                stroke="#fff"
                strokeWidth="24"
                strokeLinejoin="round"
                strokeLinecap="square"
              />
              <path
                d={letter.d}
                fill="none"
                stroke="#000"
                strokeWidth="9"
                strokeLinejoin="round"
                strokeLinecap="square"
              />
            </mask>
            <rect
              x="-60"
              y="-40"
              width="480"
              height="180"
              mask={`url(#${id}-${letter.key})`}
              className={letter.accent ? "fill-primary" : "fill-current"}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
