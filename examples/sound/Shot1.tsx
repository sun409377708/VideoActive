import React from "react";
const ink = "#172d50",
  orange = "#ff682d",
  paper = "#fff6df";
const e = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export default function Shot({ t, progress: p }) {
  const hit = e(t, 0.18, 0.75),
    r = t - 0.76,
    k = e(p, 0.72, 1),
    a = r < 0 ? 88 * hit : 88 * Math.cos(25 * r) * Math.exp(-1.7 * r);
  const curve = (y) =>
    Array.from({ length: 111 }, (_, i) =>
      [i * 12, y * Math.sin((Math.PI * i) / 110)].join(","),
    ).join(" ");
  return (
    <svg viewBox="0 0 1920 1080" style={{ background: paper }}>
      <defs>
        <pattern id="wood" width="83" height="27" patternUnits="userSpaceOnUse">
          <path
            d="M0 10Q20 5 40 10T83 10"
            stroke="#e39c49"
            strokeWidth="3"
            fill="none"
          />
        </pattern>
      </defs>
      <g opacity={1 - k}>
        <text
          x="960"
          opacity={e(t, 1.23, 1.5)} y={185 + 35 * (1 - e(t, 1.23, 1.5))}
          fontSize="86"
          textAnchor="middle"
          fontWeight="650"
          fill={ink}
        >
          声音，从<tspan fill="#dc4c20">振动</tspan>开始
        </text>
        <g transform={"translate(0 " + 940 * k + ")"}>
          <path
            id="body"
            d="M-20 345Q190 185 448 309C746 450 866 222 1201 325Q1430 397 1420 561Q1410 880 1040 888C760 886 647 751 427 864Q204 970 -20 836Z"
            fill="#f7be64"
            stroke={ink}
            strokeWidth="12"
          />
          <use href="#body" fill="url(#wood)" opacity=".38" />
          <circle
            cx="885"
            cy="570"
            r="229"
            fill="#f19646"
            stroke={ink}
            strokeWidth="7"
          />
          <circle
            cx="885"
            cy="570"
            r="205"
            fill={paper}
            stroke={ink}
            strokeWidth="6"
          />
          <circle cx="885" cy="570" r="185" fill={ink} />
          <rect
            x="1118"
            y="435"
            width="855"
            height="270"
            rx="14"
            fill="#254565"
            stroke={ink}
            strokeWidth="11"
          />
          {Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              d={"M" + (1150 + 130 * i) + " 440v260"}
              stroke="#99a7ae"
              strokeWidth="8"
            />
          ))}
          <rect x="244" y="386" width="100" height="368" rx="26" fill={ink} />
          {[-94, -48, 48, 94].map((i) => (
            <path
              key={i}
              d={"M268 " + (570 + i) + "H1920"}
              stroke="#fef1c4"
              strokeWidth="6"
            />
          ))}
        </g>
      </g>
      <g
        transform={
          "translate(" +
          (300 - 126 * k) +
          " " +
          (570 - 358 * k - 162 * Math.sin(k * Math.PI)) +
          ") rotate(" +
          90 * k +
          ") scale(" +
          (1 - 0.55 * k - 0.14 * Math.sin(k * Math.PI)) +
          ")"
        }
      >
        {[0, 1].map((i) => (
          <polyline
            key={i}
            points={curve(a)}
            fill="none"
            stroke={i ? orange : ink}
            strokeWidth={i ? 11 : 19}
            strokeLinecap="round"
          />
        ))}
        {[-0.09, -0.04].map((i) => (
          <polyline
            key={i}
            points={curve(88 * Math.cos(25 * (r + i)) * Math.exp(-1.7 * r))}
            stroke={orange}
            opacity={r > 0 ? 0.32 * (1 - k) : 0}
            strokeWidth="9"
            fill="none"
          />
        ))}
        {[0, 1320].map((x) => (
          <circle
            key={x}
            cx={x}
            r="23"
            fill={ink}
            stroke={paper}
            strokeWidth="7"
          />
        ))}
      </g>
      <g
        transform={
          "translate(" +
          (960 + 360 * e(r, 0, 0.58) + 350 * (1 - hit)) +
          " " +
          (570 + 88 * hit - 155 * (1 - hit) - 860 * e(r, 0, 0.62)) +
          ") rotate(" +
          (-13 + 35 * hit + 49 * e(r, 0, 0.5)) +
          ")"
        }
      >
        <path
          d="M0 0Q-40 0 -133 -194C-183 -327 168 -327 132 -194Q54 -1 0 0"
          fill={orange}
          stroke={ink}
          strokeWidth="11"
        />
        <path
          d="M-105 -209Q-113 -245 -47 -253"
          stroke="#ffbc85"
          fill="none"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <circle cy="-170" r="34" fill={ink} />
      </g>
    </svg>
  );
}
