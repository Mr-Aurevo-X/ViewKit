/**
 * Copyright (C) 2026 Mr-Aurevo-X
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
 */

import type { DeskId } from "./types";

export type Actor = {
  id: string;
  name: string;
  sector: string;
  blurb: string;
  site: string;
  desk: DeskId;
  pattern: RegExp;
  exact?: RegExp;
};

export const ACTORS: Actor[] = [
  { id: "nvidia", name: "NVIDIA", sector: "Composants", blurb: "GPU, CUDA et logiciels d'IA.", site: "https://www.nvidia.com", desk: "industrie", pattern: /\b(nvidia|geforce|cuda)\b/i },
  { id: "amd", name: "AMD", sector: "Composants", blurb: "Ryzen, Radeon, EPYC.", site: "https://www.amd.com", desk: "industrie", pattern: /\b(amd|radeon|ryzen|epyc)\b/i },
  { id: "intel", name: "Intel", sector: "Composants", blurb: "CPU, fonderie et Arc.", site: "https://www.intel.com", desk: "industrie", pattern: /\b(intel|xeon|core ultra)\b/i },
  { id: "tsmc", name: "TSMC", sector: "Fonderie", blurb: "Fonderie de puces.", site: "https://www.tsmc.com", desk: "industrie", pattern: /\btsmc\b/i },
  { id: "asml", name: "ASML", sector: "Fonderie", blurb: "Machines de lithographie.", site: "https://www.asml.com", desk: "industrie", pattern: /\basml\b/i },
  { id: "arm", name: "Arm", sector: "Fonderie", blurb: "Architectures de processeurs.", site: "https://www.arm.com", desk: "industrie", pattern: /\b(arm holdings|arm cortex|arm ltd)\b/i, exact: /\bARM\b/ },
  { id: "samsung", name: "Samsung", sector: "Composants", blurb: "Mémoire, fonderie, écrans.", site: "https://www.samsung.com", desk: "industrie", pattern: /\bsamsung\b/i },
  { id: "sk-hynix", name: "SK hynix", sector: "Mémoire", blurb: "DRAM, NAND et HBM.", site: "https://www.skhynix.com", desk: "industrie", pattern: /\b(sk hynix|hynix)\b/i },
  { id: "micron", name: "Micron", sector: "Mémoire", blurb: "Mémoire vive et flash.", site: "https://www.micron.com", desk: "industrie", pattern: /\bmicron\b/i },
  { id: "qualcomm", name: "Qualcomm", sector: "Composants", blurb: "Snapdragon et modems.", site: "https://www.qualcomm.com", desk: "industrie", pattern: /\b(qualcomm|snapdragon)\b/i },
  { id: "broadcom", name: "Broadcom", sector: "Composants", blurb: "Réseau et puces custom.", site: "https://www.broadcom.com", desk: "industrie", pattern: /\bbroadcom\b/i },
  { id: "apple", name: "Apple", sector: "Groupes", blurb: "Mac, iPhone, puces Apple.", site: "https://www.apple.com", desk: "industrie", pattern: /\b(apple|iphone|ipad|macbook)\b/i },
  { id: "microsoft", name: "Microsoft", sector: "Groupes", blurb: "Windows, Xbox, Azure, GitHub.", site: "https://www.microsoft.com", desk: "informatique", pattern: /\b(microsoft|xbox|activision|azure|github|copilot)\b/i },
  { id: "google", name: "Google", sector: "Groupes", blurb: "Recherche, Android, DeepMind, cloud.", site: "https://blog.google", desk: "ia", pattern: /\b(google|alphabet|deepmind|gemini|waymo)\b/i },
  { id: "meta", name: "Meta", sector: "Groupes", blurb: "Facebook, Quest, Llama.", site: "https://about.fb.com", desk: "ia", pattern: /\b(meta platforms|meta ai|meta quest|llama)\b/i, exact: /\bMeta\b/ },
  { id: "amazon", name: "Amazon", sector: "Groupes", blurb: "AWS, Twitch, Luna.", site: "https://aws.amazon.com", desk: "informatique", pattern: /\b(amazon|aws)\b/i },
  { id: "sony", name: "Sony", sector: "Jeu", blurb: "PlayStation et studios.", site: "https://www.playstation.com", desk: "gaming", pattern: /\b(sony|playstation|\bps5\b|psvr)\b/i },
  { id: "nintendo", name: "Nintendo", sector: "Jeu", blurb: "Switch et licences Nintendo.", site: "https://www.nintendo.com", desk: "gaming", pattern: /\b(nintendo|switch 2)\b/i },
  { id: "valve", name: "Valve", sector: "Jeu", blurb: "Steam et Steam Deck.", site: "https://store.steampowered.com", desk: "gaming", pattern: /\b(valve|steam deck|steam machine|steamworks)\b/i },
  { id: "openai", name: "OpenAI", sector: "IA", blurb: "ChatGPT et modèles OpenAI.", site: "https://openai.com", desk: "ia", pattern: /\b(openai|chatgpt|gpt-[0-9]|sora)\b/i },
  { id: "anthropic", name: "Anthropic", sector: "IA", blurb: "Claude.", site: "https://www.anthropic.com", desk: "ia", pattern: /\b(anthropic|claude)\b/i },
  { id: "mistral", name: "Mistral", sector: "IA", blurb: "Modèles Mistral.", site: "https://mistral.ai", desk: "ia", pattern: /\bmistral\b/i },
  { id: "huggingface", name: "Hugging Face", sector: "IA", blurb: "Modèles et jeux de données ouverts.", site: "https://huggingface.co", desk: "ia", pattern: /\b(hugging face|huggingface)\b/i },
  { id: "xai", name: "xAI", sector: "IA", blurb: "Grok.", site: "https://x.ai", desk: "ia", pattern: /\b(xai|grok)\b/i },
  { id: "cloudflare", name: "Cloudflare", sector: "Réseaux", blurb: "DNS, CDN, sécurité.", site: "https://www.cloudflare.com", desk: "informatique", pattern: /\bcloudflare\b/i },
  { id: "asus", name: "ASUS", sector: "Composants", blurb: "Cartes, portables, ROG.", site: "https://www.asus.com", desk: "industrie", pattern: /\b(asus|rog ally)\b/i },
  { id: "msi", name: "MSI", sector: "Composants", blurb: "Cartes et PC de jeu.", site: "https://www.msi.com", desk: "industrie", pattern: /\bmsi\b/i },
  { id: "gigabyte", name: "Gigabyte", sector: "Composants", blurb: "Cartes mères et GPU.", site: "https://www.gigabyte.com", desk: "industrie", pattern: /\bgigabyte\b/i },
  { id: "corsair", name: "Corsair", sector: "Composants", blurb: "Mémoire, boîtiers, périphériques.", site: "https://www.corsair.com", desk: "industrie", pattern: /\bcorsair\b/i },
  { id: "epic", name: "Epic Games", sector: "Jeu", blurb: "Unreal, Fortnite, Epic Games Store.", site: "https://www.epicgames.com", desk: "gaming", pattern: /\b(epic games|unreal engine|fortnite)\b/i },
  { id: "ubisoft", name: "Ubisoft", sector: "Jeu", blurb: "Éditeur et studios.", site: "https://www.ubisoft.com", desk: "gaming", pattern: /\bubisoft\b/i },
  { id: "ea", name: "Electronic Arts", sector: "Jeu", blurb: "EA Sports, Respawn.", site: "https://www.ea.com", desk: "gaming", pattern: /\b(electronic arts|ea sports|ea fc|respawn)\b/i, exact: /\bEA\b/ },
  { id: "take-two", name: "Take-Two", sector: "Jeu", blurb: "Rockstar, 2K.", site: "https://www.take2games.com", desk: "gaming", pattern: /\b(take-two|take two|rockstar|gta 6|gta vi|grand theft auto)\b/i },
  { id: "cdpr", name: "CD Projekt", sector: "Jeu", blurb: "The Witcher, Cyberpunk.", site: "https://www.cdprojekt.com", desk: "gaming", pattern: /\b(cd projekt|cyberpunk 2077|the witcher)\b/i },
  { id: "embracer", name: "Embracer", sector: "Jeu", blurb: "Groupe de studios.", site: "https://embracer.com", desk: "gaming", pattern: /\bembracer\b/i },
  { id: "tencent", name: "Tencent", sector: "Jeu", blurb: "Édition et prises de participation.", site: "https://www.tencent.com", desk: "gaming", pattern: /\btencent\b/i },
  { id: "netease", name: "NetEase", sector: "Jeu", blurb: "Éditeur.", site: "https://www.neteasegames.com", desk: "gaming", pattern: /\bnetease\b/i },
  { id: "capcom", name: "Capcom", sector: "Jeu", blurb: "Éditeur japonais.", site: "https://www.capcom.com", desk: "gaming", pattern: /\bcapcom\b/i },
  { id: "sega", name: "Sega", sector: "Jeu", blurb: "Éditeur.", site: "https://www.sega.com", desk: "gaming", pattern: /\bsega\b/i },
  { id: "square", name: "Square Enix", sector: "Jeu", blurb: "Final Fantasy et autres licences.", site: "https://www.square-enix.com", desk: "gaming", pattern: /\b(square enix|final fantasy)\b/i },
  { id: "bandai", name: "Bandai Namco", sector: "Jeu", blurb: "Éditeur.", site: "https://www.bandainamcoent.com", desk: "gaming", pattern: /\b(bandai|namco)\b/i },
  { id: "riot", name: "Riot Games", sector: "Jeu", blurb: "League of Legends, Valorant.", site: "https://www.riotgames.com", desk: "gaming", pattern: /\briot games\b/i },
  { id: "hoyoverse", name: "HoYoverse", sector: "Jeu", blurb: "miHoYo, Genshin Impact.", site: "https://www.hoyoverse.com", desk: "gaming", pattern: /\b(hoyoverse|mihoyo|genshin)\b/i },
  { id: "blizzard", name: "Blizzard", sector: "Jeu", blurb: "Studios Activision Blizzard.", site: "https://www.blizzard.com", desk: "gaming", pattern: /\bblizzard\b/i },
];

export function matchActors(text: string): string[] {
  const found: string[] = [];
  for (const actor of ACTORS) {
    if (actor.pattern.test(text) || actor.exact?.test(text)) found.push(actor.id);
  }
  return found;
}

export function actorById(id: string): Actor | undefined {
  return ACTORS.find((actor) => actor.id === id);
}
