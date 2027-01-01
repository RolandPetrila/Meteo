# PLAN — reparații și îmbunătățiri (2026-12-31)

**Status:** publicat pe `main`; deschise: cheia Gemini din Vercel și decizia despre notificări push · **Confirmat:** cele 3 puncte propuse la `/onboard`

## Reguli de siguranță

- Lucrul se face pe branch separat; `main` = site-ul live, se atinge doar cu acord explicit.
- Next.js rămâne pe versiunea 14 (ADR 0001).
- Buget 0 RON. Nicio cheie API în cod, în chat sau în git (repo-ul este public).

## 1. Reparații

- [x] Rezumat AI: model Gemini retras → model activ; eroarea se scrie în log, nu se ascunde
- [x] Rezumatul AI intră în cache (un apel la 15 minute per locație, nu la fiecare cerere)
- [x] Date vechi după pauză: cache pe intervale de 15 minute, fără servire de date expirate
- [x] Ecranul arată vârsta reală a datelor (`fetched_at`), nu ora încărcării
- [x] Reîmprospătare când aplicația revine din fundal cu date mai vechi de 15 minute
- [x] Dacă nicio sursă nu răspunde: eroare, nu „0°C”
- [x] Sursa care răspunde cu eroare e exclusă din medie, nu socotită cu 0°C (găsit la testul pe Vercel)
- [ ] Cheia Gemini de pe Vercel: fără credit (402) — se schimbă doar cu acord
- [x] Service worker: aplicația instalată pe telefon primește versiunile noi
- [x] Alertele și graficul pornesc de la ora curentă, nu de la 00:00 (2027-01-01)

## 2. Documentare

- [x] `CLAUDE.md` per-proiect
- [x] `CHECKPOINT.md` adus la zi
- [x] Memoria proiectului corectată (Railway, repo public, Gemini)

## 3. Îmbunătățiri

- [x] Widget rapid: temperatura și condiția, mereu vizibile în antetul fix
- [x] Direcția vântului: medie circulară din toate sursele, afișată pe card
- [ ] Notificări push — NU se implementează acum: cere o decizie (stocare abonări + verificare periodică)

## Verificare

- [x] Teste Vitest, verificare de tipuri, build de producție
- [x] Test în browser la 360 px și 320 px, temă deschisă și închisă
- [x] Test pe versiunea de previzualizare Vercel
- [x] Publicare pe `main` — cu acord, 2026-12-31
- [x] iPhone și Android: test cu motorul Safari (iPhone 15, iPhone SE) și Chrome (Pixel 7)

## Jurnal

- 2026-12-31: bază de pornire 46/46 teste trecute, tipuri fără erori.
- 2026-12-31: `gemini-2.0-flash` răspunde 404 „no longer available”; `gemini-3.5-flash-lite` răspunde în ~1 s.
- 2026-12-31: 62/62 teste, tipuri fără erori, build reușit.
- 2026-12-31: ceas simulat (+16 min, +10 ore) — prima deschidere primește date noi de fiecare dată.
- 2026-12-31: service worker — cel vechi ținea aplicația pe versiunea veche la nesfârșit; cel nou aduce fiecare publicare de la prima deschidere și merge fără internet. Trecerea de la cel vechi la cel nou nu e imediată: la test, 4 deschideri rapide au mai arătat versiunea veche.
- 2026-12-31: previzualizare Vercel — Open-Meteo și ECMWF au răspuns 429 (limită zilnică) și intrau în medie ca 0°C; reparat, 64/64 teste.
- 2026-12-31: previzualizare Vercel — Gemini răspunde 402 RESOURCE_EXHAUSTED: cheia nu mai are credit. Codul merge local cu altă cheie.
- 2026-12-31: previzualizare Vercel, 2 surse cu vânt din direcții opuse → medie fără sens (332°); direcția se ascunde când sursele se contrazic. 65/65 teste.
- 2027-01-01: alertele luau primele 6/12 rânduri din listă, care începe la 00:00. La test cu date simulate, versiunea veche anunța la 15:29 furtuna de la 02:00 și o rata pe cea de la 18:00; cea nouă face invers. 79/79 teste, și în fusul UTC.
