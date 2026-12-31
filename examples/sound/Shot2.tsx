import React from "react";
const ink = "#172d50",
  orange = "#ff682d",
  paper = "#fff6df";
const e = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export default function Shot({ t, progress: p }) {
  const time = t * 1.65,
    front = 245 + (t - 1.15) * 305;
  const arrive = e(t, 5.25, 5.78),
    u = e(t, 0, 0.8);
  const x = (d) =>
    Math.sin(time * 5 - (d - 174) * 0.017) * 38 * e(front - d, -180, 130);
  return (
    <svg viewBox="0 0 1920 1080" style={{ background: paper }}>
      <g fill={ink} textAnchor="middle" fontSize="48" fontWeight="600">
        <text x="174" y="144" opacity={u}>
          琴弦
        </text>
        <text x="884" y="144" opacity={e(t, 1.1, 1.85)}>
          空气的疏密变化
        </text>
        <text x="1690" y="144" opacity={arrive} fill="#d54a19">
          听见了！
        </text>
      </g>
      <path
        d={"M174 212 Q" + (174 + Math.sin(time * 5) * 76 * u) + " 509 174 806"}
        stroke={ink}
        strokeWidth="10"
        fill="none"
      />
      <path
        d={"M174 212 Q" + (174 + Math.sin(time * 5) * 76 * u) + " 509 174 806"}
        stroke={orange}
        strokeWidth="6"
        fill="none"
      />
      {[212, 806].map((y) => (
        <circle key={y} cx="174" cy={y} r="11" fill={ink} />
      ))}
      {Array.from({ length: 23 }, (_, i) => {
        const d = 303 + i * 51,
          ox = x(d),
          q = e(t, 0.18 + 0.038 * i, 0.71 + 0.038 * i);
        return (
          <g key={i} transform={"translate(" + (d + ox) + " 0)"} opacity={q}>
            {Array.from({ length: 11 }, (_, j) => {
              const mark = i === 9 && j === 5;
              return (
                <g key={j} transform={"translate(0 " + (255 + j * 51) + ")"}>
                  {mark && (
                    <circle
                      r={26 + 5 * Math.sin(t * 4)}
                      fill="none"
                      stroke={orange}
                      strokeWidth="3"
                    />
                  )}
                  <circle
                    r={mark ? 17 : 10}
                    fill={mark ? orange : ink}
                    opacity={mark ? 1 : 0.74}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
      <g
        transform={
          "translate(" + (1510 + 520 * (1 - e(t, 3.6, 4.75))) + " 268)"
        }
        stroke={ink}
        strokeWidth="16"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M65 279C-39 80 100 -60 252 5C421 86 295 267 255 324C219 373 266 466 159 465Q74 469 85 391"
          fill="#ffb281"
        />
        <path
          d="M116 175C98 74 220 37 252 132Q273 204 179 263C127 294 214 340 143 363"
          fill="none"
        />
        <path d="M125 159Q195 181 163 232" fill="none" />
        {[-1, 0, 1].map((j) => (
          <path
            key={j}
            d={"M332 " + (50 + j * 56) + "l54 " + j * 38}
            stroke={orange}
            opacity={arrive}
            transform={"translate(" + Math.sin(8 * t) * 11 + " 0)"}
          />
        ))}
      </g>
      <g
        opacity={e(t, 1.6, 2.3)}
        stroke="#dd5927"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
      >
        <path d={"M310 842H" + (320 + 1100 * e(t, 1.6, 5.55))} />
        <path
          d="M-24 -18L0 0L-24 18"
          transform={"translate(" + (320 + 1100 * e(t, 1.6, 5.55)) + " 842)"}
        />
      </g>
    </svg>
  );
}
