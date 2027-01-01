# Meteo — reguli și context de proiect

Aplicație meteo în română, gândită pentru telefon (PWA), care combină 4 surse și arată cât de sigură e prognoza.
Live: https://meteo-ten-mu.vercel.app · Starea la zi: `CHECKPOINT.md` · Decizii: `docs/decisions/`

## La start de sesiune nouă

1. `CHECKPOINT.md`: starea la zi și secțiunea „Urmatorul pas”.
2. `PLAN_reparatii_2026-12-31.md`: ce s-a făcut și ce a rămas deschis.
3. `/checkpoint restore`: contextul complet al ultimei sesiuni (doar pe laptopul proprietarului).

## Constrângeri

- **Buget 0 RON:** doar servicii gratuite. Găzduire doar pe Vercel.
- **Next.js rămâne pe versiunea 14** (ADR 0001). Nu rula `npm audit fix --force`: ar instala Next 16.
- **Interfața doar în română**, întâi pentru telefon: Android și iPhone (se verifică la 360 px și cu motorul Safari/WebKit).
- **Repo-ul este public:** fără chei, date personale sau căi private în fișiere. `.env.local` nu se citește.
- **`main` = site-ul live.** Lucrează pe branch; publicarea pe `main` se face cu acordul proprietarului.

## Comenzi

| Comandă            | Ce face                                             |
| ------------------ | --------------------------------------------------- |
| `npm ci`           | instalează dependențele                             |
| `npm run dev`      | pornește local                                      |
| `npm test`         | teste Vitest (rulează și automat la fiecare commit) |
| `npx tsc --noEmit` | verificare de tipuri                                |
| `npm run build`    | teste + build, la fel ca pe Vercel                  |

Local, fără `OPENWEATHER_API_KEY` și `WEATHERAPI_KEY`, merg doar Open-Meteo și ECMWF.

## Structură

- `src/app/api/weather/[lat]/[lon]/route.ts` — răspunsul principal: agregare + rezumat AI + cache
- `src/lib/sources/` — câte un adaptor pentru fiecare sursă meteo
- `src/lib/services/aggregator.ts` — medii ponderate după încredere
- `src/lib/services/ai-summary.ts` — Gemini, apoi OpenAI, apoi text-șablon
- `src/lib/alerts.ts` — alertele din aplicație și orele graficului
- `src/hooks/useWeather.ts` — încărcare și reîmprospătare în browser
- `public/sw.js` — service worker scris manual (nu e generat de Serwist)

## Capcane

- **Cache-ul de date:** `unstable_cache` cu `revalidate` servește întâi datele expirate. De aceea intervalul de 15 minute face parte din cheie (`weatherCacheKey`). Nu-l scoate.
- **Vârsta datelor** se afișează din `fetched_at`, nu din ora încărcării paginii.
- **iPhone:** câmpurile de text au minimum 16 px (altfel Safari mărește pagina). Nu există `beforeinstallprompt`, deci instalarea se explică printr-un indiciu (`usePWA.ts`).
- **Service worker:** la orice modificare în `public/sw.js`, crește `CACHE_NAME`. Pagina HTML se ia din rețea; servită din cache, telefoanele ar rămâne pe versiunea veche.
- **Modelele Gemini se retrag periodic.** Dacă rezumatul arată ca „Cer noros, 10°C. Umiditate 67%, vânt 27 km/h.”, e textul-șablon: caută `Gemini` în logurile Vercel. Modelul se schimbă din variabila `GEMINI_MODEL`, fără cod.
- **O sursă care eșuează trebuie să arunce eroare** (`fetchSourceJson`), nu să întoarcă valori implicite: 0 ar intra în medie ca temperatură reală.
- **Open-Meteo și ECMWF** refuză uneori cererile de pe Vercel cu 429 (limita zilnică); motivul apare în log ca `Sursa …`.
- **Prognoza orară începe la 00:00**, nu la ora curentă, și poate avea pași de 3 ore. Pentru „următoarele N ore” folosește `hoursAhead`, nu `slice`. Orice sursă scrie `timestamp` cu `bucharestTimestamp`.
- **Direcția vântului** se mediază cu `circularMean`; media aritmetică e greșită la unghiuri. `null` înseamnă că sursele se contrazic și direcția nu se afișează.
