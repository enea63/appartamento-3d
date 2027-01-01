# Rilievo Appartamento 3D (Scala 1:50 · unità in cm)

Applicazione web 3D interattiva e responsive realizzata con **React**, **TypeScript**, **Vite**, **Three.js** e **React Three Fiber**. Ottimizzata per desktop e browser mobile touch (rotazione 360°, pan, pinch-to-zoom, preset stanze e toggle pareti/etichette).

## Aggiornare le misure reali

Tutte le quote metriche (espresse in **centimetri**) sono centralizzate in un unico file dati:

- `src/data/floorplan.ts` — dimensioni vani, aperture, arredi, preset camera e motore di verifica collisioni/tolleranze in tempo reale (`analyzeApartmentLayout`).

## Struttura principale

- `src/components/scene/Structure.tsx` — pavimenti, balcone superiore, pareti (modalità `Sezione` / `Intere` / `Nascoste`), infissi, porte e muro portante `37 × 25 cm`.
- `src/components/scene/KitchenFurniture.tsx` — cucina strettamente lineare su una sola parete, frigo e tavolo compatto sul lato sinistro.
- `src/components/scene/BathroomFurniture.tsx` — termosifone sotto finestra, doccia `120 × 80 cm`, sanitari e lavatrice ruotata di 90° (oblò Nord).
- `src/components/scene/BedroomFurniture.tsx` — armadio 2 ante scorrevoli a specchio parametrico (`275 cm` base + slider), nicchia PC `156 × 60 cm` (doppio monitor `27"` su braccio doppio), libreria ad L manga, letto matrimoniale con 2 mensoline sospese e lettino/divano compatto.
- `src/components/ui/HudOverlay.tsx` — dock comandi mobile-first e pannello *Verifica Misure & Tolleranze*.

## Build statico

```bash
npm install
npm run build
```

La cartella di output pronta per hosting statico è `dist/` (con percorsi relativi `base: './'`).

## Deploy statico

- **Netlify Drop:** carica direttamente la cartella `dist/` (o lo ZIP del build). Il file `public/_redirects` (`/* /index.html 200`) è già incluso in `dist/`.
- **Vercel:** importa il repository (oppure la cartella sorgente) come progetto Vite; il file `vercel.json` configura già il rewrite SPA verso `/index.html`.
- **Cloudflare Pages / qualsiasi hosting statico:** build command `npm run build`, output directory `dist`.
