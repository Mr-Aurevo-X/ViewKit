# Changelog

## 0.9.2

- Nouvelle icône.
- Les pages s'ouvrent en haut.
- Bouton de fermeture traduit.

## 0.9.1

- **Linux** : la barre des tâches (KDE Plasma et autres) rattache maintenant la fenêtre à l'icône de l'app. La classe de la fenêtre (app ID Wayland, WM_CLASS X11) est désormais `org.mraurevox.GamingView`, l'ID du Flatpak, et le fichier `.desktop` déclare le même `StartupWMClass`. Windows et Android ne changent pas.

## 0.9.0

- **Linux** : première édition Linux, dans son propre dépôt `Mr-Aurevo-X/GamingView-Linux`. Flatpak sur le runtime GNOME 51, réglages et caches dans les dossiers XDG, vérification de version opt-in (désactivée par défaut) sur ce dépôt, fenêtre opaque au cadre rectangulaire, icône au style de la suite. Windows et Android ne changent pas.

## 0.8.0

- **Licence** : GamingView devient un logiciel libre sous GPL-3.0-or-later. Le code source est public dans le dépôt ViewKit, et Réglages › Mentions légales y renvoie. Les versions 0.7.9 et antérieures restent sous PolyForm Noncommercial 1.0.0.
- **Sécurité** : les adresses IPv6 spéciales (NAT64, 6to4, Teredo, site-local) et les adresses IP écrites en toutes lettres sont refusées pour les flux ajoutés à la main.
- **Confidentialité** : `PRIVACY.md` liste chaque hôte contacté, les données envoyées et la façon de tout effacer.

## 0.7.9

- **Moteur commun** : GamingView utilise maintenant le moteur ViewKit, partagé avec PluriView et CryptoView, pour le texte, les dates, le filtre et le regroupement des articles.
- **Texte des flux** : le nettoyage du HTML reste rapide même sur un texte très long ou piégé, et une entité invalide (`&#1114112;`) ne fait plus planter la lecture d'un flux.
- **Sujets** : la date d'un sujet est celle de l'article le plus récent, et un sujet n'est « recoupé » que par des sources vraiment indépendantes (médias et sites distincts).
- **Android** : premier APK (arm64, Android 7 ou plus), installé sans passer par un store. Plein écran sans barre de titre ; sur téléphone, seule la barre d'onglets reste fixe. Pas de vérification des mises à jour sur Android : l'APK est rangé dans un dépôt privé et s'installe par-dessus le précédent.
- **Logo** : nouveau logo (un G rouge et un pixel bleu) pour Windows, Android et la barre de titre, à la place de la forme abstraite et de l'icône Tauri par défaut sur Android.

## 0.7.8

- **Sources configurables** : dans Réglages, chaque source fournie se coupe ou se réactive, et on peut ajouter ses propres flux RSS ou Atom en https (30 au plus). Ils passent par les mêmes protections réseau que les autres. Le journal se relit dès que la liste change.
- **État des sources** : une source muette depuis deux jours, ou sans article depuis quatorze jours, est signalée et remonte en tête de liste. La date de la dernière lecture réussie est conservée d'une lecture à l'autre.
- **Prix** : les semaines Pricify lues sont calculées à partir de la date du jour (semaine en cours et les huit précédentes) au lieu d'une liste figée qui s'arrêtait à W48.
- **Présentation** : l'en-tête annonce « Jeux vidéo · IA · informatique · matériel ». Le nom GamingView reste.

## 0.7.7

Durcissement réseau et sécurité, sans changement visible :

- Le contrôle « adresse publique » passe dans le résolveur DNS du client : il s'applique à chaque connexion, redirections comprises, et ferme le DNS rebinding.
- Les réponses sont lues par morceaux et coupées au plafond, au lieu d'être téléchargées en entier avant le contrôle de taille.
- La permission `opener` se limite à l'ouverture de liens https.
- Le parseur RSS lit en un seul passage : un flux mal formé ne peut plus figer l'interface.
- Le lien « Voir la release » n'accepte que le dépôt GamingView-Releases.
- L'attribut d'entrée mobile revient sur `run()`.

## 0.7.6

Version de test du bandeau de mise à jour : une 0.7.5 installée doit afficher « GamingView 0.7.6 est disponible (version installée : 0.7.5). », et « Voir la release » doit ouvrir la page dans le navigateur. Première version construite avec la CI GitHub Actions en place. Aucun autre changement.

## 0.7.5

Les liens externes s'ouvrent enfin dans le navigateur du système : « Voir la release » du bandeau, les articles et le lien Pricify. La fenêtre ignorait `target="_blank"`. Même méthode que CryptoView : plugin `opener` de Tauri et un gestionnaire de clic, limité aux adresses https.

## 0.7.4

L'exe ne contient plus aucun chemin de la machine de build : ni nom d'utilisateur, ni dossier personnel, ni registre Cargo, ni dossier du projet. `npm run installer` passe par `scripts/build-installer.mjs`, qui réécrit ces chemins à la compilation.

## 0.7.3

Version de test du bandeau de mise à jour : une 0.7.2 installée doit afficher « GamingView 0.7.3 est disponible (version installée : 0.7.2). ». Aucun autre changement.

## 0.7.2

L'avis de mise à jour devient un bandeau sous l'en-tête, comme dans CryptoView : « GamingView X est disponible (version installée : Y) », lien « Voir la release » et bouton « Plus tard ». La pastille de la barre de titre est retirée.

## 0.7.1

Le numéro de version s'affiche dans l'en-tête, à côté du nom GamingView, comme dans CryptoView. Sert aussi à tester la vérification de mise à jour : une 0.7.0 installée doit afficher la pastille « Mise à jour 0.7.1 ».

## 0.7.0

Vérification de version, comme dans Plurivue : l'application lit `latest.json` de la dernière publication sur `Mr-Aurevo-X/GamingView-Releases`, au démarrage puis toutes les 6, 12 ou 24 heures (réglable, ou désactivée). Une pastille dans la barre de titre et un bouton dans Réglages ouvrent la page de la publication. Rien ne se télécharge tout seul. Ajout de la licence PolyForm Noncommercial, des en-têtes de copyright Mr-Aurevo-X et des mentions légales.

## 0.6.0

Interface VoidGlow aérée : barre de titre MIN / MAX / CLOSE, liseré rouge et cyan, onglets en mots, menu Plus, cartes et pastilles aérées. Les thèmes Clair et Journal restent en place. Les polices Outfit et JetBrains Mono sont embarquées.

## 0.5.0

Historique de prix plus ancien, en dollars australiens, seulement quand une série publique PriceDrift commence avant l'indice américain. Le titre reste le prix américain. Les devises ne sont pas mélangées.

## 0.4.1

La GeForce RTX 4060 réapparaît dans le menu NVIDIA quand la source publie un plus bas de semaine sans cours de clôture.

## 0.4.0

Menus de marque et de modèle pour les cartes et les processeurs, à partir des tableaux publics Pricify.

## 0.3.0

Onglet Prix : indices généraux des composants, sans conseil d'achat.

## 0.2.0

Installateur Windows, interface en français et en anglais, traduction des titres et des extraits.

## 0.1.0

Première fenêtre de bureau : journal local des flux publics.
