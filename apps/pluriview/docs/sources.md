# Sources du Journal

Chaque flux a été ouvert le 2026-12-09 avec le user-agent `PluriView/2.0.0` : réponse HTTP 200, XML RSS ou Atom, articles du jour. Les flux qui répondaient 403, 404, 410 ou du HTML ont été écartés. Contrôle dans l'app le même jour : 42 flux sur 43 lus, 400 sujets, 28 recoupés. Le 43e (L'Humanité, 192.0.66.211) était refusé à tort par le contrôle d'adresse, corrigé dans `ipv4_ok`.

Usage dans l'app, pour toutes les sources : titre, extrait du flux coupé à 280 caractères, nom du média, lien vers l'article. Aucun texte intégral, aucune image. Les conditions d'usage propres à chaque média n'ont pas été relues une par une : à vérifier avant toute diffusion publique de l'app.

## Belgique

| Id | Média | Flux | Langue | Type | Vérifié | Réponse |
|---|---|---|---|---|---|---|
| `rtbf-belgique` | RTBF | https://rss.rtbf.be/article/rss/rtbfinfo_belgique.xml | fr | presse | 2026-12-09 | 200, XML |
| `lalibre-belgique` | La Libre Belgique | https://www.lalibre.be/arc/outboundfeeds/rss/section/belgique/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `dhnet-belgique` | La DH | https://www.dhnet.be/arc/outboundfeeds/rss/section/actu/belgique/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `lavenir-belgique` | L'Avenir | https://www.lavenir.net/arc/outboundfeeds/rss/section/actu/belgique/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `7sur7-belgique` | 7sur7 | https://www.7sur7.be/belgique/rss.xml | fr | presse | 2026-12-09 | 200, XML |
| `levif-belgique` | Le Vif | https://www.levif.be/belgique/feed/ | fr | presse | 2026-12-09 | 200, XML |
| `lecho-politique` | L'Echo | https://www.lecho.be/rss/politique_belgique.xml | fr | presse | 2026-12-09 | 200, XML |
| `hln-binnenland` | HLN | https://www.hln.be/binnenland/rss.xml | nl | presse | 2026-12-09 | 200, XML |
| `tijd-politiek` | De Tijd | https://www.tijd.be/rss/politiek_belgie.xml | nl | presse | 2026-12-09 | 200, XML |
| `bruzz` | BRUZZ | https://www.bruzz.be/rss.xml | nl | presse | 2026-12-09 | 200, XML |

## France

| Id | Média | Flux | Langue | Type | Vérifié | Réponse |
|---|---|---|---|---|---|---|
| `lemonde-politique` | Le Monde | https://www.lemonde.fr/politique/rss_full.xml | fr | presse | 2026-12-09 | 200, XML |
| `lemonde-societe` | Le Monde | https://www.lemonde.fr/societe/rss_full.xml | fr | presse | 2026-12-09 | 200, XML |
| `franceinfo-politique` | franceinfo | https://www.francetvinfo.fr/politique.rss | fr | presse | 2026-12-09 | 200, XML |
| `franceinfo-societe` | franceinfo | https://www.francetvinfo.fr/societe.rss | fr | presse | 2026-12-09 | 200, XML |
| `liberation-politique` | Libération | https://www.liberation.fr/arc/outboundfeeds/rss-all/category/politique/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `figaro-politique` | Le Figaro | https://www.lefigaro.fr/rss/figaro_politique.xml | fr | presse | 2026-12-09 | 200, XML |
| `20minutes-politique` | 20 Minutes | https://www.20minutes.fr/feeds/rss-politique.xml | fr | presse | 2026-12-09 | 200, XML |
| `ouestfrance-france` | Ouest-France | https://www.ouest-france.fr/rss/france | fr | presse | 2026-12-09 | 200, XML |
| `lcp` | LCP | https://lcp.fr/rss.xml | fr | specialiste | 2026-12-09 | 200, XML |
| `humanite-politique` | L'Humanité | https://www.humanite.fr/sections/politique/feed | fr | presse | 2026-12-09 | 200, XML |

## Luxembourg

| Id | Média | Flux | Langue | Type | Vérifié | Réponse |
|---|---|---|---|---|---|---|
| `rtl-lu` | RTL Lëtzebuerg | https://www.rtl.lu/rss/national | lb | presse | 2026-12-09 | 200, XML |
| `wort-lux` | Luxemburger Wort | https://www.wort.lu/luxemburg/rss | de | presse | 2026-12-09 | 200, XML |
| `wort-politik` | Luxemburger Wort | https://www.wort.lu/politik/rss | de | presse | 2026-12-09 | 200, XML |
| `virgule-lux` | Virgule | https://www.virgule.lu/luxembourg/rss | fr | presse | 2026-12-09 | 200, XML |
| `luxtimes-lux` | Luxembourg Times | https://www.luxtimes.lu/luxembourg/rss | en | presse | 2026-12-09 | 200, XML |
| `reporter` | Reporter.lu | https://www.reporter.lu/feed/ | de | presse | 2026-12-09 | 200, XML |

## Europe

| Id | Média | Flux | Langue | Type | Vérifié | Réponse |
|---|---|---|---|---|---|---|
| `europarl-press` | Parlement européen | https://www.europarl.europa.eu/rss/doc/press-releases/fr.xml | fr | officielle | 2026-12-09 | 200, XML |
| `consilium` | Conseil de l'UE | https://www.consilium.europa.eu/en/rss/pressreleases.ashx | en | officielle | 2026-12-09 | 200, XML |
| `commission` | Commission européenne | https://ec.europa.eu/commission/presscorner/api/rss?language=en | en | officielle | 2026-12-09 | 200, XML |
| `ecb-press` | Banque centrale européenne | https://www.ecb.europa.eu/rss/press.html | en | officielle | 2026-12-09 | 200, XML |
| `euractiv-fr` | Euractiv France | https://www.euractiv.fr/feed/ | fr | specialiste | 2026-12-09 | 200, XML |
| `euractiv` | Euractiv | https://www.euractiv.com/feed/ | en | specialiste | 2026-12-09 | 200, XML |
| `touteleurope` | Toute l'Europe | https://www.touteleurope.eu/feed/ | fr | specialiste | 2026-12-09 | 200, XML |

## Monde

| Id | Média | Flux | Langue | Type | Vérifié | Réponse |
|---|---|---|---|---|---|---|
| `lemonde-international` | Le Monde | https://www.lemonde.fr/international/rss_full.xml | fr | presse | 2026-12-09 | 200, XML |
| `franceinfo-monde` | franceinfo | https://www.francetvinfo.fr/monde.rss | fr | presse | 2026-12-09 | 200, XML |
| `liberation-international` | Libération | https://www.liberation.fr/arc/outboundfeeds/rss-all/category/international/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `lalibre-international` | La Libre Belgique | https://www.lalibre.be/arc/outboundfeeds/rss/section/international/?outputType=xml | fr | presse | 2026-12-09 | 200, XML |
| `rtbf-monde` | RTBF | https://rss.rtbf.be/article/rss/rtbfinfo_monde.xml | fr | presse | 2026-12-09 | 200, XML |
| `rfi` | RFI | https://www.rfi.fr/fr/rss | fr | presse | 2026-12-09 | 200, XML |
| `bbc-world` | BBC News | https://feeds.bbci.co.uk/news/world/rss.xml | en | presse | 2026-12-09 | 200, XML |
| `guardian-world` | The Guardian | https://www.theguardian.com/world/rss | en | presse | 2026-12-09 | 200, XML |
| `dw-world` | DW | https://rss.dw.com/rdf/rss-en-world | en | presse | 2026-12-09 | 200, XML |
| `aljazeera` | Al Jazeera | https://www.aljazeera.com/xml/rss/all.xml | en | presse | 2026-12-09 | 200, XML |

## Écartés le 2026-12-09

- Le Soir (`lesoir.be`), De Standaard, Het Nieuwsblad, Sudinfo, BX1, news.belgium.be : 403.
- RTL info Belgique : flux vide. Brussels Times : HTML. Belga News Agency : 404.
- VRT NWS : flux généraux qui mélangent Belgique et monde ; la rubrique Wereld répond 410.
- L'Express politique : dernier article du 2026-12-04, flux à l'arrêt.
- Public Sénat : 404. vie-publique.fr : 503. gouvernement.lu : HTML.
- L'essentiel, Le Quotidien, Paperjam, Chronicle.lu, Tageblatt : 404 ou flux vide.
- EUobserver : 410. Politico Europe : mélange politique nationale et européenne. Euronews My Europe : 404. CURIA : HTML.
- ONU Info : flux vide. France 24 : flux généraux qui mélangent la France et le monde.
