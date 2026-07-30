# CL Tippspiel

Champions-League-Tippspiel mit Gruppen, Tippen, Getränke-Jackpot, Specials und Chat — SQLite + einfache Auth.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- SQLite + Prisma
- E-Mail/Passwort-Auth (JWT-Session-Cookie)
- next-intl (de, en, es, it, fr, hr, bs, sr-Cyrl, tr)
- football-data.org (optional; sonst Demo-/Mock-Spiele)

## Setup

```bash
cp .env.example .env
# AUTH_SECRET auf mind. 32 zufällige Zeichen setzen
npm install
npx prisma db push
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000) — Redirect auf `/de`.

## Features

- **Gruppen:** erstellen, Invite-Code/Link, Switcher, Admin übertragen, Mitglieder entfernen, auflösen
- **Tippen:** bis Anpfiff, Scoring 4/3/2, Tipp löschen vor Anpfiff
- **Tresor:** Booster / Bailout / Bounty, Jackpot-Vorschau (Kids: Süßigkeiten/Fotos)
- **Specials:** K.-o.-Weiter-Wette, Champion, Finalist
- **Chat:** Gruppen-Chat mit Polling, eigene Nachrichten löschen
- **Konto:** Soft-Delete (reaktivierbar) oder endgültiges Löschen

## Demo ohne API-Key

Ohne `FOOTBALL_DATA_API_KEY` läuft die App mit Mock-Spielen. Unter **Tippen → Demo-Spiele neu laden** kannst du sie zurücksetzen; Demo-Ergebnisse setzen Spiele auf FINISHED und vergeben Punkte.

## Cron (optional)

`GET/POST /api/cron/sync-matches` mit Header `Authorization: Bearer $CRON_SECRET` synchronisiert Fixtures (mit Key) bzw. fällt auf Mock zurück.

## Design

Dunkles CL-Nachtblau mit Gold. Fonts: Syne (Display) + DM Sans (UI).
