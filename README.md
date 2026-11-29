# VoixClaire

Transforme un texte ou un dialogue à deux voix en audio naturel, puis écoute-le hors ligne. L'app s'installe sur l'écran d'accueil de l'iPhone.

## Installer sur iPhone

1. Ouvre https://kmgpixel.github.io/voixclaire/ dans Safari.
2. Touche Partager, puis « Sur l'écran d'accueil ».
3. Au premier lancement, colle ta clé Gemini (à créer sur https://aistudio.google.com/apikey).

La clé et les enregistrements restent sur l'appareil. La clé n'est envoyée qu'à l'API Gemini de Google, au moment de générer un audio.

## Développer

```
npm install
npm run dev
```

`npm run build` produit le site statique dans `dist/`. Chaque push sur `main` reconstruit le site et le publie sur la branche `gh-pages`, servie par GitHub Pages.
