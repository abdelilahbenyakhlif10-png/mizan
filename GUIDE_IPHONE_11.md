# Guide d’installation sur iPhone 11 (Mizan — Option B : App iOS native)

Votre PC étant sous Windows, Apple ne permet pas de compiler directement un `.ipa` localement avec Xcode. Le workflow GitHub Actions macOS inclus dans `.github/workflows/build-ios-ipa.yml` compile automatiquement votre application native **Mizan-unsigned.ipa** pour votre **iPhone 11**.

---

## Étape 1 : Générer le fichier `Mizan-unsigned.ipa` (sans Mac)

1. Créez un dépôt GitHub (privé ou public) sur [github.com](https://github.com).
2. Envoyez le contenu du dossier `mizan` vers ce dépôt :
   ```bash
   git init
   git add .
   git commit -m "Initial Mizan iOS & web app"
   git branch -M main
   git remote add origin https://github.com/VOTRE_COMPTE/mizan.git
   git push -u origin main
   ```
3. Sur GitHub, ouvrez l’onglet **Actions**.
4. Le workflow **Build iOS IPA (Mizan)** démarre automatiquement (sinon cliquez sur *Run workflow*).
5. Attendez environ 5 à 10 minutes qu’il devienne vert ✅.
6. Cliquez sur le run terminé, puis téléchargez l’artifact **Mizan-iPhone-IPA** et décompressez le `.zip` pour récupérer **`Mizan-unsigned.ipa`**.

---

## Étape 2 : Installer `Mizan-unsigned.ipa` sur votre iPhone 11 (via Windows)

### Méthode recommandée : **Sideloadly** (compte Apple gratuit)
1. Téléchargez et installez **Sideloadly** (64-bit Windows) depuis [sideloadly.io](https://sideloadly.io).
2. Installez **iTunes** et **iCloud** (versions *non* Microsoft Store, recommandées par Sideloadly) si ce n’est pas déjà fait.
3. Branchez votre **iPhone 11** en câble USB au PC et appuyez sur **« Faire confiance »** sur l’iPhone.
4. Ouvrez Sideloadly, glissez **`Mizan-unsigned.ipa`**, entrez votre identifiant Apple (un compte Apple gratuit suffit) et cliquez sur **Start**.
5. Une fois l’icône **Mizan** apparue sur votre iPhone 11 :
   * Allez dans **Réglages → Général → VPN et gestion de l’appareil** → votre e-mail Apple → **Faire confiance**.
   * Sur iOS 16+, activez aussi le **Mode développeur** : **Réglages → Confidentialité et sécurité → Mode développeur → Activer** (l’iPhone redémarre).

> **Note importante** : Avec un compte Apple gratuit, l’application doit être resignée **tous les 7 jours** (rebranchez simplement le câble et relancez Sideloadly — **vos données IndexedDB ne sont pas effacées** tant que vous ne désinstallez pas l’app et utilisez le même identifiant Apple). *Alternative : **AltStore** pour resigner automatiquement en Wi-Fi, ou un compte **Apple Developer (99 $/an)** pour **TestFlight** sans re-signature hebdomadaire.*

---

## Étape 3 : Configurer les autorisations sur iPhone 11

1. Ouvrez **Mizan → Profil → Autorisations → Autoriser** les notifications.
2. Vérifiez dans **Réglages iPhone → Mizan → Notifications** :
   * ✅ **Autoriser les notifications**
   * ✅ **Écran verrouillé**, **Centre de notifications**, **Bannières**
   * ✅ **Sons**
3. Vérifiez que le **bouton latéral Silence** de votre iPhone 11 n’est **pas** en position orange si vous voulez entendre la sonnerie (en mode silencieux, l’iPhone vibrera uniquement).
4. Pour le scan de code-barres : autorisez **Réglages iPhone → Mizan → Appareil photo**. *(En cas de refus, vous pouvez aussi saisir les chiffres du code-barres manuellement.)*

---

## Étape 4 : Protocole de test sur votre vrai iPhone 11 (écran verrouillé)

Cochez chaque cas pour confirmer que le chronomètre fonctionne exactement comme attendu :

- [ ] **Chrono séance** : démarrez une séance → verrouillez l’écran 2 minutes → déverrouillez : le temps affiché a bien avancé de +02:00.
- [ ] **Pause / Reprise séance** : mettez en pause 30 s → reprenez : les 30 s de pause ne sont **pas** comptées.
- [ ] **Fermeture complète & réouverture** : fermez Mizan (glissez vers le haut dans le sélecteur d’apps) → attendez 1 minute → rouvrez : la séance et le repos affichent le temps exact.
- [ ] **Alarme repos écran verrouillé** : lancez un repos de 30 s → verrouillez immédiatement l’écran → au bout de 30 s, la notification **« Repos terminé ! »** sonne et vibre sur l’écran verrouillé.
- [ ] **Pause / Skip / Changement de durée** :
  - Lancez un repos de 60 s → appuyez sur **Pause** → aucune notification ne doit sonner à la 60e seconde.
  - Lancez un repos de 30 s → appuyez sur **+15 s** → la notification doit sonner à **45 s** (et pas à 30 s).
  - Lancez un repos de 30 s → appuyez sur **Passer** → aucune notification ne doit sonner.

---

## Transfert de données entre iPhone 11 et PC

* Sur l’**iPhone** : **Profil → Exporter en JSON** → enregistrer dans Fichiers / iCloud / AirDrop / WhatsApp.
* Sur le **PC** : ouvrez la version web de Mizan → **Profil → Importer un fichier** (choisir *Remplacer tout* ou *Fusionner*).
* Et inversement !

---

## Sources & licences utilisées dans Mizan

* **Anses Ciqual** (*Licence Ouverte Etalab 2.0*) — valeurs nutritionnelles de référence françaises.
* **USDA FoodData Central** (*CC0 1.0*) — lentilles cuites, pois chiches cuits, blanc de poulet, huile d’olive, dattes Medjool, amandes.
* **Open Food Facts** (*ODbL*) — scan de code-barres avec mise en cache locale hors ligne.
* **wger Workout Manager** (*CC-BY-SA*) — illustrations d’exercices chargées à la demande avec mention de l’auteur et lien source sur chaque fiche.
* Toutes les spécialités marocaines sans donnée officielle vérifiée (`msemen`, `harcha`, `bissara`, `lben`, `raïb`, `jben`, `amlou`) sont honnêtement marquées **« à vérifier »** — aucune valeur n’est inventée.
