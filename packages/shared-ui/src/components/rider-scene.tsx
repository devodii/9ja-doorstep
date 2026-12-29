import * as React from "react";

import { cn } from "cn";
import { format } from "date-fns";

const BUILDINGS = [
  [8, 34, 62],
  [48, 26, 96],
  [80, 44, 48],
  [134, 30, 78],
  [172, 52, 56],
  [236, 24, 108],
  [268, 40, 68],
  [318, 30, 88],
  [356, 36, 52],
];

const WHEELS = [140, 262];

export function RiderScene({
  mark,
  still,
  className,
  ...props
}: React.ComponentProps<"svg"> & { mark?: boolean; still?: boolean }) {
  const today = format(new Date(), "MM-dd");
  const christmas = today >= "12-01" || today <= "01-06";

  return (
    <svg
      role="status"
      aria-label="Loading"
      viewBox={mark ? "84 12 212 164" : "0 0 400 190"}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
      className={cn("w-full overflow-hidden", !mark && "mask-x-from-75%", still && "**:animate-none!", className)}
    >
      <g className={cn("fill-foreground/6 motion-safe:animate-city", mark && "hidden")}>
        {[0, 400].map((offset) =>
          BUILDINGS.map(([x, width, height]) => (
            <rect key={offset + x} x={offset + x} y={170 - height} width={width} height={height} rx="4" />
          ))
        )}
      </g>

      <g className={cn(mark && "hidden")}>
        <path d="M24 172H376" className="stroke-foreground/15" strokeWidth="2" />
        <path
          d="M40 182H360"
          className="stroke-success/60 motion-safe:animate-road"
          strokeWidth="3"
          strokeDasharray="22 18"
        />

        {[
          [34, 78, 34],
          [20, 104, 52],
          [48, 130, 28],
        ].map(([x, y, width], i) => (
          <path
            key={y}
            d={`M${x} ${y}h${width}`}
            className="stroke-success/50 opacity-0 motion-safe:animate-streak"
            style={{ animationDelay: `${i * 0.3}s` }}
            strokeWidth="3"
          />
        ))}
      </g>

      <g className={cn(!mark && "motion-safe:animate-drive-in")}>
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx="104"
            cy="156"
            r="6"
            className="origin-center fill-foreground/20 opacity-0 transform-fill motion-safe:animate-puff"
            style={{ animationDelay: `${i * 0.36}s` }}
          />
        ))}

        <g className="motion-safe:animate-ride">
          <path d="M96 108H152M112 108l18 26" className="stroke-foreground/70" strokeWidth="5" />

          <g className="origin-bottom transform-fill motion-safe:animate-parcel">
            <rect x="92" y="60" width="54" height="46" rx="6" className="fill-warning" />
            <path d="M119 61v18" className="stroke-background/70" strokeWidth="10" strokeLinecap="butt" />
            <path d="M101 93h16M101 99h9" className="stroke-background/80" strokeWidth="3" />
          </g>

          <path d="M170 98L212 110L206 136H222" className="stroke-foreground/80" strokeWidth="13" />
          <path d="M170 96L192 58" className="stroke-foreground" strokeWidth="24" />

          <path
            d="M102 144C102 112 126 102 156 102H184C196 102 197 112 193 124L188 138H224C232 122 236 108 242 94L258 92L263 112C250 118 244 132 242 146C240 154 234 157 226 157H176C171 157 168 153 167 147C163 114 115 114 111 147Z"
            className="fill-success"
          />
          <rect x="148" y="94" width="50" height="10" rx="5" className="fill-foreground" />
          <path d="M250 94L238 80H228" className="stroke-foreground" strokeWidth="6" />
          <path d="M194 62L214 84L234 81" className="stroke-foreground/80" strokeWidth="10" />
          <circle cx="262" cy="103" r="5" className="fill-warning" />

          <circle cx="204" cy="36" r="19" className="fill-success" />
          <path d="M207 30h15a19 19 0 0 1-2 16h-10a8 8 0 0 1-3-16Z" className="fill-foreground/85" />
          <path d="M188 30a19 19 0 0 1 24-11" className="stroke-background/60" strokeWidth="3" />
          <g className={cn(!christmas && "hidden")}>
            <path d="M188 25C192 4 214 4 222 24C206 18 196 20 188 25Z" className="fill-danger" />
            <path d="M200 10C186 6 172 14 169 32L178 30C181 20 190 16 204 18Z" className="fill-danger" />
            <path d="M188 26Q204 16 222 25" className="stroke-white" strokeWidth="7" />
            <circle cx="172" cy="34" r="7" className="fill-white" />
          </g>
        </g>

        <path d="M248 112L262 147" className="stroke-foreground" strokeWidth="7" />
        <path d="M236 136a31 31 0 0 1 54 0" className="stroke-success" strokeWidth="8" />
        {WHEELS.map((cx) => (
          <g key={cx} className="origin-center transform-fill motion-safe:animate-wheel">
            <circle cx={cx} cy="148" r="21" className="fill-background stroke-foreground" strokeWidth="8" />
            <path d={`M${cx} 134v28M${cx - 14} 148h28`} className="stroke-foreground/40" strokeWidth="3" />
            <circle cx={cx} cy="148" r="5" className="fill-success" />
          </g>
        ))}
      </g>
    </svg>
  );
}
