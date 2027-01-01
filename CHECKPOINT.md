# Checkpoint Proiect Meteo - 2027-01-01

## Status: LIVE SI FUNCTIONAL — 4 surse meteo + Gemini AI + suita de teste + CI

## Link acces: https://meteo-ten-mu.vercel.app

## Ultima publicare: 2027-01-01 (detalii in `PLAN_reparatii_2026-12-31.md`)

## Urmatorul pas

1. **Securitate Next.js (propus, asteapta acordul proprietarului):** analiza fara modificari — cele 3 advisory-uri critice afecteaza aplicatia? Apoi decizie: ramanem pe 14 sau actualizam.
2. **Cheia Gemini (de facut de proprietar):** `GOOGLE_API_KEY` din Vercel nu are credit, deci apare textul-sablon.
3. **Notificari push:** cer o decizie (vezi „Imbunatatiri viitoare”).

Defect minor cunoscut: daca harta e inchisa in mai putin de ~0,5 s, `MapContent.tsx` adauga stratul radar pe o harta deja stearsa. Eroarea apare doar in consola.

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind · React 18 · Recharts (grafice, lazy) · Leaflet (harta, lazy) · Serwist (PWA) · Vitest (teste) · Husky (pre-commit). Hosting: Vercel (gratuit). Cache 15 min (`unstable_cache`).

## Ce e gata (cumulativ)

- [x] Un singur proiect Next.js (frontend + API routes; fara backend Python separat)
- [x] 4 surse meteo TS: Open-Meteo, ECMWF (gratuite), OpenWeather, WeatherAPI (cu API key pe Vercel)
- [x] Servicii: aggregator (confidence scoring + medie ponderata), cache in-memory 15min, ai-summary (Gemini), geocoding
- [x] 5 API routes: `/api/weather/[lat]/[lon]`, `/hourly`, `/comparison`, `/api/geocode/reverse`, `/api/geocode/search`
- [x] PWA: manifest.json, service worker, instalabil pe Android; dark mode auto + toggle
- [x] Gemini AI real activat (raspunsuri naturale in romana)
- [x] WeatherAPI HTTPS, AbortController (race condition la schimbare locatie), GPS mobile cu feedback eroare
- [x] Cautare locatie cu sugestii Nominatim + reverse geocoding
- [x] Favorites (hook + UI dropdown), alerte meteo in-app (banner), confidence badge, privacy banner, refresh bar
- [x] Temperaturi zi/noapte per sursa + rezultat ponderat; medie ponderata si pe daily forecast
- [x] **Redesign aerisit** (commit 4f6d19a/8552ff7): 10 zile prognoza, orar 7 zile cu sticky headers per zi
- [x] **Suita de teste Vitest** (commit 4585ecb): 46 teste, 2 fisiere (`aggregator.test.ts`, `utils.test.ts`) — 46/46 PASS
- [x] **CI** (commit 2b73846): pre-commit husky ruleaza `npm test`; build Vercel = `vitest run && next build`
- [x] **Lazy load** Recharts (`TemperatureChart`) si Leaflet (`MapContent`) via `next/dynamic`
- [x] Skeletons de incarcare (component `Skeleton`)

## Publicat pe 2026-12-31

- [x] Rezumat AI: `gemini-2.0-flash` a fost retras de Google (404) → `gemini-3.5-flash-lite`; erorile apar in log; rezumatul e in cache
- [x] Date vechi la prima deschidere dupa pauza: rezolvat; ecranul arata varsta reala a datelor
- [x] Service worker v2: aplicatia instalata primeste versiunile noi
- [x] Widget rapid: temperatura + conditia in antetul fix
- [x] Vant: medie circulara + directia afisata pe card (ascunsa cand sursele se contrazic)
- [x] Sursa care raspunde cu eroare e exclusa din medie (inainte intra ca 0°C / 0% / senin)
- [x] iPhone: indiciu de instalare, icoana proprie, camp de cautare fara zoom, bara de stare lizibila, spatiu pentru bara de jos
- [x] 65 teste, 4 fisiere; verificat cu motorul Safari (WebKit 27.2) si Chrome pe profil Pixel 7, nu pe telefoane reale

## Publicat pe 2027-01-01

- [x] Alertele de furtuna, ploaie, ninsoare si schimbare de temperatura se calculeaza de la ora curenta (inainte: de la 00:00)
- [x] Graficul „urmatoarele 24h” porneste de la ora curenta
- [x] Ninsoarea grauntoasa (cod WMO 77) nu mai da alerta de furtuna; zapada nu mai e socotita ploaie
- [x] 79 teste, 5 fisiere

**De facut ca rezumatul AI sa mearga:** cheia `GOOGLE_API_KEY` de pe Vercel nu mai are credit (HTTP 402, confirmat in logul de previzualizare). Trebuie inlocuita in setarile Vercel.

## Componente (src/components)

ConfidenceBadge · FavoritesDropdown · Header · InstallPrompt · LocationSearch · PrivacyBanner · RefreshBar · Skeleton · TabContainer · ThemeToggle · WeatherAlert · WeatherCard
tabs/: HourlyTab · SevenDayTab · ComparisonTab · MapTab · MapContent · TemperatureChart

## Surse meteo active

| Sursa       | Status | API Key              |
| ----------- | ------ | -------------------- |
| Open-Meteo  | ACTIV  | nu necesita          |
| ECMWF       | ACTIV  | nu necesita          |
| OpenWeather | ACTIV  | pe Vercel (nu local) |
| WeatherAPI  | ACTIV  | pe Vercel (nu local) |

> Local dev (`npm run dev`): OpenWeather + WeatherAPI cad fara chei locale; Open-Meteo + ECMWF raman active.

## Variabile de mediu pe Vercel

- `OPENWEATHER_API_KEY` · `WEATHERAPI_KEY` · `GOOGLE_API_KEY` (Gemini) — setate (Production + Preview)

## Mentenanta deps — 2026-06-20

- `npm update` + `npm audit fix` aplicate (vitest 4.1.9, postcss/serwist/autoprefixer la zi).
- **La 2026-06-20: 2 advisory-uri RAMASE in Next.js 14.2.35** (DoS image optimizer, SSRF, cache poisoning, XSS RSC, request smuggling + postcss tranzitiv). Fix doar prin **Next 16** (major, breaking) — NEAPLICAT, contrazice decizia "Next 14". Decizie de securitate de luat separat (vezi mai jos).
- **La 2026-12-31:** `npm audit` raporteaza 19 pachete vulnerabile (2 critice: `next`, `vite`). ADR 0001 trebuie reevaluat.

## Imbunatatiri viitoare

- [ ] **DECIZIE SECURITATE:** upgrade Next 14 → 15/16 pentru advisory-urile de framework (necesita si React 19, retestare PWA/recharts/leaflet) SAU ramanere pe 14 cu risc acceptat
- [ ] Notificari meteo push (furtuna/ploaie) — cer o decizie: unde se tin abonarile si cine verifica periodic vremea
- [ ] Open-Meteo si ECMWF refuza uneori cererile de pe Vercel (429, limita zilnica). Atunci raman 2 surse, iar prognoza e mai scurta
- [x] ~~Design modern/aerisit~~ — FACUT
- [x] ~~Zero teste automate~~ — FACUT (46 teste)
- [x] ~~Dynamic import Recharts~~ — FACUT

## URLs

- Site live: https://meteo-ten-mu.vercel.app
- GitHub: https://github.com/RolandPetrila/Meteo
- Vercel: https://vercel.com/rolandpetrilas-projects/meteo

## Comanda rapida pt continuare

```bash
cd C:/Proiecte/Meteo
git pull origin main
npm install   # daca lockfile-ul s-a schimbat
npm run dev
```
