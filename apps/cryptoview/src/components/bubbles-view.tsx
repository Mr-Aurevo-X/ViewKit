// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import { useMemo, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { t, type MessageKey } from "@/i18n";
import { BUBBLE_H, BUBBLE_W, bubbleTone, layoutBubbles, type BubblePeriod, type BubbleSize } from "@/lib/bubbles";
import { formatBig, formatEur, formatPct, type Coin } from "@/lib/market";

const PERIODS: { id: BubblePeriod; label: MessageKey }[] = [
  { id: "1h", label: "mk1h" },
  { id: "24h", label: "mk24h" },
  { id: "7d", label: "mk7d" },
  { id: "30d", label: "bbMonth" },
];

export function BubblesView({ coins, onOpen }: { coins: Coin[]; onOpen: (id: string) => void }) {
  const { ui } = useI18n();
  const [period, setPeriod] = useState<BubblePeriod>("24h");
  const [size, setSize] = useState<BubbleSize>("move");
  const [hover, setHover] = useState<string | null>(null);
  const bubbles = useMemo(() => layoutBubbles(coins, period, size), [coins, period, size]);
  const focus = coins.find((coin) => coin.id === hover) ?? null;
  const up = bubbles.filter((bubble) => (bubble.change ?? 0) > 0).length;

  return (
    <div className="bubbles">
      <div className="price-tools">
        <div className="filters" role="group" aria-label={t(ui, "bbPeriod")}>
          {PERIODS.map((item) => (
            <button key={item.id} type="button" aria-pressed={period === item.id} onClick={() => setPeriod(item.id)}>
              {t(ui, item.label)}
            </button>
          ))}
        </div>
        <div className="filters" role="group" aria-label={t(ui, "bbSize")}>
          <button type="button" aria-pressed={size === "move"} onClick={() => setSize("move")}>
            {t(ui, "bbByMove")}
          </button>
          <button type="button" aria-pressed={size === "cap"} onClick={() => setSize("cap")}>
            {t(ui, "bbByCap")}
          </button>
        </div>
        <span className="note">{t(ui, "bbCount", { up, down: bubbles.length - up })}</span>
      </div>
      <div className="bubble-stage">
        <svg viewBox={`0 0 ${BUBBLE_W} ${BUBBLE_H}`} role="img" aria-label={t(ui, "bbLabel")}>
          {bubbles.map((bubble) => {
            const tone = bubbleTone(bubble.change, period);
            const fill = `hsla(${tone.hue}, 70%, 45%, ${0.18 + tone.strength * 0.45})`;
            const stroke = `hsla(${tone.hue}, 75%, 55%, ${0.5 + tone.strength * 0.5})`;
            const showText = bubble.r >= 18;
            const showLogo = bubble.r >= 34 && bubble.image;
            const font = Math.max(9, Math.min(26, bubble.r * 0.36, (bubble.r * 1.6) / Math.max(1, bubble.symbol.length * 0.62)));
            return (
              <g
                key={bubble.id}
                className="bubble"
                transform={`translate(${bubble.x.toFixed(1)} ${bubble.y.toFixed(1)})`}
                onClick={() => onOpen(bubble.id)}
                onMouseEnter={() => setHover(bubble.id)}
                onMouseLeave={() => setHover((current) => (current === bubble.id ? null : current))}
              >
                <title>{`${bubble.name} · ${formatPct(bubble.change, ui)}`}</title>
                <circle r={bubble.r} fill={fill} stroke={stroke} strokeWidth={hover === bubble.id ? 3 : 1.5} />
                {showLogo ? (
                  <image href={bubble.image ?? undefined} x={-bubble.r * 0.22} y={-bubble.r * 0.62} width={bubble.r * 0.44} height={bubble.r * 0.44} />
                ) : null}
                {showText ? (
                  <>
                    <text className="bubble-symbol" y={showLogo ? bubble.r * 0.12 : -font * 0.15} fontSize={font}>
                      {bubble.symbol}
                    </text>
                    <text className="bubble-pct" y={(showLogo ? bubble.r * 0.12 : -font * 0.15) + font * 1.05} fontSize={font * 0.72}>
                      {formatPct(bubble.change, ui)}
                    </text>
                  </>
                ) : null}
              </g>
            );
          })}
        </svg>
        {focus ? (
          <div className="bubble-tip">
            <strong>{focus.name}</strong> <span className="note">{focus.symbol}</span>
            <span className="mono">{formatEur(focus.price, ui)}</span>
            <span className="note">
              {t(ui, "mkCap")} {formatBig(focus.marketCap, ui)}
            </span>
          </div>
        ) : null}
      </div>
      <p className="note">{t(ui, size === "move" ? "bbNoteMove" : "bbNoteCap")}</p>
    </div>
  );
}
