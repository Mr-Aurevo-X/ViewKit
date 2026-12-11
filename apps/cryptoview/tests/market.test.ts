// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import test from "node:test";
import {
  formatBig,
  formatEur,
  formatPct,
  parseChart,
  parseCoin,
  parseFearGreed,
  parseGlobal,
  parseMarket,
  sheetPoints,
  stripHtml,
} from "../src/lib/market";

test("la liste des cours garde les champs utiles et ignore les lignes cassées", () => {
  const coins = parseMarket([
    {
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      image: "https://coin-images.coingecko.com/btc.png",
      market_cap_rank: 1,
      current_price: 46754,
      market_cap: 940763527356,
      price_change_percentage_24h_in_currency: 9.36,
      max_supply: 21000000,
      sparkline_in_7d: { price: [40000, 41000, null, 46000] },
    },
    { id: "x" },
    "nope",
    { id: "evil", name: "Evil", image: "javascript:alert(1)", max_supply: 0 },
  ]);
  assert.equal(coins.length, 2);
  assert.equal(coins[0]?.symbol, "BTC");
  assert.equal(coins[0]?.change24h, 9.36);
  assert.deepEqual(coins[0]?.spark, [40000, 41000, 46000]);
  assert.equal(coins[1]?.image, null);
  assert.equal(coins[1]?.maxSupply, null);
  assert.deepEqual(parseMarket({ error: "rate limited" }), []);
});

test("la description HTML devient du texte brut sans liens", () => {
  assert.equal(
    stripHtml('Bitcoin is <a href="https://x">the first</a> coin.\r\n\r\n<p>Second &amp; last.</p>'),
    "Bitcoin is the first coin.\n\nSecond & last.",
  );
});

test("une fiche préfère la description française quand elle existe", () => {
  const raw = {
    id: "bitcoin",
    symbol: "btc",
    name: "Bitcoin",
    description: { en: "English text", fr: "Texte français" },
    links: { homepage: ["", "https://bitcoin.org"], repos_url: { github: ["https://github.com/bitcoin/bitcoin"] } },
    market_data: { current_price: { eur: 46000 }, max_supply: 21000000, ath: { eur: 107662 }, ath_change_percentage: { eur: -56.5 } },
  };
  const fr = parseCoin(raw, "fr");
  assert.equal(fr?.description, "Texte français");
  assert.equal(fr?.descriptionLang, "fr");
  assert.equal(fr?.homepage, "https://bitcoin.org/");
  assert.equal(parseCoin(raw, "en")?.description, "English text");
  assert.equal(parseCoin({ ...raw, description: { en: "Only English" } }, "fr")?.descriptionLang, "en");
  assert.equal(parseCoin(null, "fr"), null);
});

test("les points forts viennent des chiffres, sans inventer", () => {
  const now = Date.parse("2026-12-09T00:00:00Z");
  const base = parseCoin(
    {
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      market_cap_rank: 1,
      genesis_date: "2009-01-03",
      hashing_algorithm: "SHA-256",
      categories: ["Layer 1 (L1)"],
      links: { repos_url: { github: ["https://github.com/bitcoin/bitcoin"] } },
      market_data: {
        market_cap: { eur: 900e9 },
        fully_diluted_valuation: { eur: 940e9 },
        total_volume: { eur: 30e9 },
        circulating_supply: 20.1e6,
        max_supply: 21e6,
        ath_change_percentage: { eur: -56.5 },
      },
    },
    "fr",
  );
  assert.ok(base);
  const keys = sheetPoints(base, "fr", now).map((point) => point.key);
  assert.ok(keys.includes("ptTop"));
  assert.ok(keys.includes("ptAge"));
  assert.ok(keys.includes("ptCapped"));
  assert.ok(keys.includes("ptIssued"));
  assert.ok(keys.includes("ptAlgo"));
  assert.ok(keys.includes("ptFarAth"));
  assert.ok(!keys.includes("ptUnlock"));
  assert.ok(!keys.includes("ptUncapped"));

  const token = { ...base, rank: 80, maxSupply: null, algorithm: null, genesis: null, marketCap: 1e9, fdv: 4e9, athChange: -10 };
  const tokenKeys = sheetPoints(token, "fr", now).map((point) => point.key);
  assert.ok(tokenKeys.includes("ptUncapped"));
  assert.ok(tokenKeys.includes("ptUnlock"));

  const stable = { ...token, categories: ["Stablecoins"], fdv: null, athChange: -90 };
  const stableKeys = sheetPoints(stable, "fr", now).map((point) => point.key);
  assert.ok(stableKeys.includes("ptStable"));
  assert.ok(!stableKeys.includes("ptUncapped"));
  assert.ok(!stableKeys.includes("ptFarAth"));
});

test("courbe, données globales et Fear & Greed", () => {
  assert.deepEqual(parseChart({ prices: [[2, 10], [1, 9], [3, null], "x"] }), [
    { t: 1, v: 9 },
    { t: 2, v: 10 },
  ]);
  const global = parseGlobal({ data: { total_market_cap: { eur: 2e12 }, market_cap_percentage: { btc: 56.2 } } });
  assert.equal(global?.marketCap, 2e12);
  assert.equal(global?.btcDominance, 56.2);
  assert.equal(global?.ethDominance, null);
  const fng = parseFearGreed({ data: [{ value: "5", value_classification: "Extreme Fear", timestamp: "1796774400" }, { value: "150" }] });
  assert.equal(fng.length, 1);
  assert.equal(fng[0]?.value, 5);
});

test("les montants restent lisibles, même tout petits", () => {
  assert.equal(formatEur(null, "fr"), "—");
  assert.match(formatEur(46754, "fr"), /46\s?754\s?€/);
  assert.match(formatEur(0.00001234, "en"), /€0\.00001234/);
  assert.match(formatBig(940_763_527_356, "fr"), /^940,76 Md €$|^941 Md €$/);
  assert.equal(formatBig(2.1e12, "en"), "2.1 T €");
  assert.equal(formatPct(9.36, "en"), "+9.4 %");
  assert.equal(formatPct(-3.21, "fr"), "−3,2 %");
});

test("les bulles ne se chevauchent pas et restent dans le cadre", async () => {
  const { layoutBubbles, BUBBLE_W, BUBBLE_H, bubbleTone } = await import("../src/lib/bubbles");
  const coins = parseMarket(
    Array.from({ length: 100 }, (_, index) => ({
      id: `coin-${index}`,
      symbol: `c${index}`,
      name: `Coin ${index}`,
      market_cap: 1e9 / (index + 1),
      price_change_percentage_24h_in_currency: index % 3 === 0 ? -index / 4 : index / 5,
    })),
  );
  const bubbles = layoutBubbles(coins, "24h", "move");
  assert.equal(bubbles.length, 100);
  for (const bubble of bubbles) {
    assert.ok(bubble.x - bubble.r >= -0.5 && bubble.x + bubble.r <= BUBBLE_W + 0.5, bubble.id);
    assert.ok(bubble.y - bubble.r >= -0.5 && bubble.y + bubble.r <= BUBBLE_H + 0.5, bubble.id);
  }
  let overlaps = 0;
  for (let i = 0; i < bubbles.length; i += 1) {
    for (let j = i + 1; j < bubbles.length; j += 1) {
      const a = bubbles[i]!;
      const b = bubbles[j]!;
      if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) overlaps += 1;
    }
  }
  assert.equal(overlaps, 0);
  assert.deepEqual(layoutBubbles(coins, "24h", "move"), bubbles);
  assert.equal(layoutBubbles(coins, "7d", "move").length, 0);
  assert.equal(layoutBubbles(coins, "7d", "cap").length, 100);
  assert.equal(bubbleTone(5, "24h").hue, 145);
  assert.equal(bubbleTone(-5, "24h").hue, 355);
});

test("un horodatage de graphique hors des dates JavaScript est ignoré", () => {
  assert.deepEqual(parseChart({ prices: [[-1e17, 1], [9e15, 1], [1_700_000_000_000, 2]] }), [{ t: 1_700_000_000_000, v: 2 }]);
});
