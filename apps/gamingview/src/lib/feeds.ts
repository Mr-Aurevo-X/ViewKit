/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import { categoriesFor } from "./desks";
import { fnv1a } from "./text";
import type { CustomFeed, DeskId, FeedConfig, FeedLanguage } from "./types";

const press = 12;
const official = 8;

export const FEEDS: FeedConfig[] = [
  { id: "jvc", outlet: "JeuxVideo.com", url: "https://www.jeuxvideo.com/rss/rss.xml", homepage: "https://www.jeuxvideo.com", desk: "gaming", category: "jeux", language: "fr", kind: "presse", weight: 0.85, limit: press },
  { id: "numerama-jv", outlet: "Numerama", url: "https://www.numerama.com/pop-culture/jeux-video/feed/", homepage: "https://www.numerama.com", desk: "gaming", category: "jeux", language: "fr", kind: "presse", weight: 1, limit: press },
  { id: "gameblog", outlet: "Gameblog", url: "https://www.gameblog.fr/feed", homepage: "https://www.gameblog.fr", desk: "gaming", category: "jeux", language: "fr", kind: "presse", weight: 0.8, limit: press },
  { id: "factornews", outlet: "Factornews", url: "https://www.factornews.com/rss.xml", homepage: "https://www.factornews.com", desk: "gaming", category: "culture", language: "fr", kind: "presse", weight: 1, limit: press },
  { id: "canardpc", outlet: "Canard PC", url: "https://www.canardpc.com/feed", homepage: "https://www.canardpc.com", desk: "gaming", category: "culture", language: "fr", kind: "presse", weight: 1, limit: press },
  { id: "lemonde-pixels", outlet: "Le Monde Pixels", url: "https://www.lemonde.fr/pixels/rss_full.xml", homepage: "https://www.lemonde.fr/pixels/", desk: "gaming", category: "culture", language: "fr", kind: "presse", weight: 1.05, limit: press },
  { id: "rps", outlet: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed", homepage: "https://www.rockpapershotgun.com", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "pcgamer", outlet: "PC Gamer", url: "https://www.pcgamer.com/rss/", homepage: "https://www.pcgamer.com", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 0.85, limit: press },
  { id: "eurogamer", outlet: "Eurogamer", url: "https://www.eurogamer.net/feed", homepage: "https://www.eurogamer.net", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "polygon", outlet: "Polygon", url: "https://www.polygon.com/feed/", homepage: "https://www.polygon.com", desk: "gaming", category: "culture", language: "en", kind: "presse", weight: 0.9, limit: press },
  { id: "verge-games", outlet: "The Verge", url: "https://www.theverge.com/rss/games/index.xml", homepage: "https://www.theverge.com/games", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "ars-gaming", outlet: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/gaming", homepage: "https://arstechnica.com/gaming/", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "gematsu", outlet: "Gematsu", url: "https://www.gematsu.com/feed", homepage: "https://www.gematsu.com", desk: "gaming", category: "annonces", language: "en", kind: "specialiste", weight: 1, limit: press },
  { id: "vgc", outlet: "VGC", url: "https://www.videogameschronicle.com/feed/", homepage: "https://www.videogameschronicle.com", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 0.95, limit: press },
  { id: "nintendolife", outlet: "Nintendo Life", url: "https://www.nintendolife.com/feeds/news", homepage: "https://www.nintendolife.com", desk: "gaming", category: "plateformes", language: "en", kind: "specialiste", weight: 0.9, limit: press },
  { id: "pushsquare", outlet: "Push Square", url: "https://www.pushsquare.com/feeds/news", homepage: "https://www.pushsquare.com", desk: "gaming", category: "plateformes", language: "en", kind: "specialiste", weight: 0.9, limit: press },
  { id: "gamesindustry", outlet: "GamesIndustry.biz", url: "https://www.gamesindustry.biz/feed", homepage: "https://www.gamesindustry.biz", desk: "gaming", category: "studios", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "gamedeveloper", outlet: "Game Developer", url: "https://www.gamedeveloper.com/rss.xml", homepage: "https://www.gamedeveloper.com", desk: "gaming", category: "studios", language: "en", kind: "presse", weight: 0.95, limit: press },
  { id: "playstation", outlet: "PlayStation.Blog", url: "https://blog.playstation.com/feed/", homepage: "https://blog.playstation.com", desk: "gaming", category: "annonces", language: "en", kind: "officielle", weight: 1.15, limit: official },
  { id: "gamesradar", outlet: "GamesRadar", url: "https://www.gamesradar.com/feeds/all", homepage: "https://www.gamesradar.com", desk: "gaming", category: "jeux", language: "en", kind: "presse", weight: 0.8, limit: press },
  { id: "cdprojekt", outlet: "CD Projekt", url: "https://www.cdprojekt.com/en/feed/", homepage: "https://www.cdprojekt.com", desk: "gaming", category: "annonces", language: "en", kind: "officielle", weight: 1.1, limit: official },

  { id: "openai", outlet: "OpenAI", url: "https://openai.com/news/rss.xml", homepage: "https://openai.com/news", desk: "ia", category: "laboratoires", language: "en", kind: "officielle", weight: 1.2, limit: official },
  { id: "google-ai", outlet: "Google", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", homepage: "https://blog.google", desk: "ia", category: "laboratoires", language: "en", kind: "officielle", weight: 1.15, limit: official },
  { id: "deepmind", outlet: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", homepage: "https://deepmind.google", desk: "ia", category: "recherche", language: "en", kind: "laboratoire", weight: 1.2, limit: official },
  { id: "huggingface", outlet: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", homepage: "https://huggingface.co/blog", desk: "ia", category: "outils", language: "en", kind: "laboratoire", weight: 1, limit: official },
  { id: "nvidia-dev", outlet: "NVIDIA Developer", url: "https://developer.nvidia.com/blog/feed", homepage: "https://developer.nvidia.com/blog", desk: "ia", category: "outils", language: "en", kind: "officielle", weight: 1, limit: 6 },
  { id: "verge-ai", outlet: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", homepage: "https://www.theverge.com/ai-artificial-intelligence", desk: "ia", category: "modeles", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "mit-ai", outlet: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", homepage: "https://www.technologyreview.com", desk: "ia", category: "recherche", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "venturebeat-ai", outlet: "VentureBeat", url: "https://feeds.feedburner.com/venturebeat/SZYF", homepage: "https://venturebeat.com", desk: "ia", category: "usages", language: "en", kind: "presse", weight: 0.85, limit: press },

  { id: "ars-gadgets", outlet: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/gadgets", homepage: "https://arstechnica.com/gadgets/", desk: "informatique", category: "systemes", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "verge-tech", outlet: "The Verge", url: "https://www.theverge.com/rss/tech/index.xml", homepage: "https://www.theverge.com", desk: "informatique", category: "systemes", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "register", outlet: "The Register", url: "https://www.theregister.com/headlines.atom", homepage: "https://www.theregister.com", desk: "informatique", category: "systemes", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "bleeping", outlet: "BleepingComputer", url: "https://www.bleepingcomputer.com/feed/", homepage: "https://www.bleepingcomputer.com", desk: "informatique", category: "securite", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "google-sec", outlet: "Google Security", url: "https://security.googleblog.com/feeds/posts/default", homepage: "https://security.googleblog.com", desk: "informatique", category: "securite", language: "en", kind: "officielle", weight: 1.1, limit: official },
  { id: "clubic", outlet: "Clubic", url: "https://www.clubic.com/feed/rss", homepage: "https://www.clubic.com", desk: "informatique", category: "logiciels", language: "fr", kind: "presse", weight: 0.85, limit: press },
  { id: "frandroid", outlet: "Frandroid", url: "https://www.frandroid.com/feed", homepage: "https://www.frandroid.com", desk: "informatique", category: "systemes", language: "fr", kind: "presse", weight: 0.9, limit: press },
  { id: "zerounet", outlet: "01net", url: "https://www.01net.com/actualites/feed/", homepage: "https://www.01net.com", desk: "informatique", category: "logiciels", language: "fr", kind: "presse", weight: 0.85, limit: press },
  { id: "next", outlet: "next", url: "https://next.ink/feed/", homepage: "https://next.ink", desk: "informatique", category: "systemes", language: "fr", kind: "presse", weight: 1.05, limit: press },
  { id: "jdg", outlet: "Journal du Geek", url: "https://www.journaldugeek.com/feed/", homepage: "https://www.journaldugeek.com", desk: "informatique", category: "systemes", language: "fr", kind: "presse", weight: 0.9, limit: press },
  { id: "linuxfr", outlet: "LinuxFr", url: "https://linuxfr.org/news.atom", homepage: "https://linuxfr.org", desk: "informatique", category: "developpement", language: "fr", kind: "presse", weight: 1, limit: press },
  { id: "zdnet", outlet: "ZDNet", url: "https://www.zdnet.fr/feeds/rss/actualites/", homepage: "https://www.zdnet.fr", desk: "informatique", category: "logiciels", language: "fr", kind: "presse", weight: 0.9, limit: press },
  { id: "silicon", outlet: "Silicon", url: "https://www.silicon.fr/feed", homepage: "https://www.silicon.fr", desk: "informatique", category: "cloud", language: "fr", kind: "presse", weight: 0.85, limit: press },
  { id: "github", outlet: "GitHub", url: "https://github.blog/feed/", homepage: "https://github.blog", desk: "informatique", category: "developpement", language: "en", kind: "officielle", weight: 1.05, limit: 6 },
  { id: "cloudflare", outlet: "Cloudflare", url: "https://blog.cloudflare.com/rss/", homepage: "https://blog.cloudflare.com", desk: "informatique", category: "reseaux", language: "en", kind: "officielle", weight: 1.05, limit: 6 },
  { id: "aws", outlet: "AWS", url: "https://aws.amazon.com/blogs/aws/feed/", homepage: "https://aws.amazon.com/blogs/aws/", desk: "informatique", category: "cloud", language: "en", kind: "officielle", weight: 1, limit: 6 },
  { id: "heise", outlet: "Heise", url: "https://www.heise.de/rss/heise-atom.xml", homepage: "https://www.heise.de", desk: "informatique", category: "systemes", language: "de", kind: "presse", weight: 0.9, limit: official },

  { id: "toms", outlet: "Tom's Hardware", url: "https://www.tomshardware.com/feeds.xml", homepage: "https://www.tomshardware.com", desk: "industrie", category: "graphismes", language: "en", kind: "presse", weight: 1, limit: press },
  { id: "techpowerup", outlet: "TechPowerUp", url: "https://www.techpowerup.com/rss/news", homepage: "https://www.techpowerup.com", desk: "industrie", category: "graphismes", language: "en", kind: "specialiste", weight: 0.95, limit: press },
  { id: "numeriques", outlet: "Les Numériques", url: "https://www.lesnumeriques.com/rss.xml", homepage: "https://www.lesnumeriques.com", desk: "industrie", category: "peripheriques", language: "fr", kind: "presse", weight: 0.95, limit: press },
  { id: "guru3d", outlet: "Guru3D", url: "https://www.guru3d.com/rss.xml", homepage: "https://www.guru3d.com", desk: "industrie", category: "graphismes", language: "en", kind: "specialiste", weight: 0.85, limit: press },
  { id: "sth", outlet: "ServeTheHome", url: "https://www.servethehome.com/feed/", homepage: "https://www.servethehome.com", desk: "industrie", category: "semiconducteurs", language: "en", kind: "specialiste", weight: 1, limit: press },
  { id: "semiaccurate", outlet: "SemiAccurate", url: "https://www.semiaccurate.com/feed/", homepage: "https://www.semiaccurate.com", desk: "industrie", category: "semiconducteurs", language: "en", kind: "specialiste", weight: 0.9, limit: press },
  { id: "nvidia-news", outlet: "NVIDIA Newsroom", url: "https://nvidianews.nvidia.com/releases.xml", homepage: "https://nvidianews.nvidia.com", desk: "industrie", category: "groupes", language: "en", kind: "officielle", weight: 1.2, limit: official },
  { id: "nvidia-blog", outlet: "NVIDIA Blog", url: "https://blogs.nvidia.com/feed/", homepage: "https://blogs.nvidia.com", desk: "industrie", category: "graphismes", language: "en", kind: "officielle", weight: 1.05, limit: 6 },
  { id: "amd-ir", outlet: "AMD", url: "https://ir.amd.com/rss/news-releases.xml", homepage: "https://ir.amd.com", desk: "industrie", category: "processeurs", language: "en", kind: "officielle", weight: 1.15, limit: official },
  { id: "apple", outlet: "Apple Newsroom", url: "https://www.apple.com/newsroom/rss-feed.rss", homepage: "https://www.apple.com/newsroom/", desk: "industrie", category: "groupes", language: "en", kind: "officielle", weight: 1.15, limit: official },
  { id: "meta", outlet: "Meta Newsroom", url: "https://about.fb.com/news/feed/", homepage: "https://about.fb.com/news/", desk: "industrie", category: "groupes", language: "en", kind: "officielle", weight: 1.1, limit: official },
  { id: "computerbase", outlet: "ComputerBase", url: "https://www.computerbase.de/rss/news.xml", homepage: "https://www.computerbase.de", desk: "industrie", category: "graphismes", language: "de", kind: "specialiste", weight: 0.95, limit: press },
  { id: "minimachines", outlet: "MiniMachines", url: "https://www.minimachines.net/feed", homepage: "https://www.minimachines.net", desk: "industrie", category: "peripheriques", language: "fr", kind: "specialiste", weight: 0.9, limit: press },
  { id: "arm", outlet: "Arm", url: "https://newsroom.arm.com/feed", homepage: "https://newsroom.arm.com", desk: "industrie", category: "semiconducteurs", language: "en", kind: "officielle", weight: 1.1, limit: official },
];

export const MAX_CUSTOM_FEEDS = 30;

const CUSTOM_ID = /^custom-[0-9a-f]{8}$/;

/** Adresse de flux acceptée : https, sans identifiants ni port. Le backend refait ses propres contrôles. */
export function customFeedUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".")) return null;
  url.hash = "";
  return url.toString();
}

export function isCustomFeed(value: unknown): value is CustomFeed {
  if (!value || typeof value !== "object") return false;
  const feed = value as CustomFeed;
  return (
    typeof feed.id === "string" &&
    CUSTOM_ID.test(feed.id) &&
    typeof feed.outlet === "string" &&
    feed.outlet.trim().length > 0 &&
    feed.outlet.length <= 60 &&
    typeof feed.url === "string" &&
    customFeedUrl(feed.url) === feed.url &&
    ["gaming", "ia", "informatique", "industrie"].includes(feed.desk) &&
    ["fr", "en", "de"].includes(feed.language)
  );
}

export type NewFeedError = "url" | "duplicate" | "full";

/** Prépare un flux ajouté à la main. Le nom vient du domaine si l'utilisateur n'en donne pas. */
export function makeCustomFeed(
  input: { url: string; outlet: string; desk: DeskId; language: FeedLanguage },
  existing: CustomFeed[],
): CustomFeed | NewFeedError {
  const url = customFeedUrl(input.url);
  if (!url) return "url";
  if (existing.length >= MAX_CUSTOM_FEEDS) return "full";
  if (existing.some((feed) => feed.url === url) || FEEDS.some((feed) => feed.url === url)) return "duplicate";
  const outlet = input.outlet.trim().slice(0, 60) || new URL(url).hostname.replace(/^www\./, "");
  return { id: `custom-${fnv1a(url)}`, outlet, url, desk: input.desk, language: input.language };
}

function fromCustom(feed: CustomFeed): FeedConfig {
  return {
    id: feed.id,
    outlet: feed.outlet,
    url: feed.url,
    homepage: new URL(feed.url).origin,
    desk: feed.desk,
    category: categoriesFor(feed.desk)[0]?.id ?? feed.desk,
    language: feed.language,
    kind: "presse",
    weight: 0.9,
    limit: 12,
  };
}

/** Flux à lire : la liste fournie moins les sources coupées, plus les flux ajoutés. */
export function activeFeeds(settings: { disabledFeeds: string[]; customFeeds: CustomFeed[] }): FeedConfig[] {
  const off = new Set(settings.disabledFeeds);
  return [...FEEDS.filter((feed) => !off.has(feed.id)), ...settings.customFeeds.filter(isCustomFeed).map(fromCustom)];
}

/** Empreinte de la liste lue : le cache n'est réutilisé que pour la même liste. */
export function feedsKey(feeds: FeedConfig[]): string {
  return fnv1a(feeds.map((feed) => `${feed.id}|${feed.url}|${feed.desk}`).join("\n"));
}
