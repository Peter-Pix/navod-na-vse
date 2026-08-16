# Návod na Vše — Projektový přehled

## Účel

Návod na Vše je AI-poháněný znalostní systém. Generuje strukturované manuály pro konkrétní problémy i abstraktní koncepty a propojuje je do navazujících cest (graph).

## Filozofie

- **Path over feed.** Lidé nepřicházejí pro „co je novýho“, ale pro „jak vyřešit svůj problém“.
- **Dual-tone.** Technická témata dostanou přesný manuál. Abstraktní témata dostanou sarkastický, filozofický nebo vtipný manuál.
- **AI jako spolupracovník, ne kouzelník.** Osnovu navrhuje AI, ale uživatel ji může upravit před finální generací.

## Architektura

```
app/
├── api/
│   ├── auth/           # register, login, logout, Google OAuth
│   ├── comments/       # komentáře k uzlům
│   ├── feed/           # výpis uzlů (sekundární)
│   ├── generate/         # generování manuálu z dotazu
│   ├── generate-outline/ # generování osnovy
│   ├── manuals/          # legacy API — bude nahrazeno nodes API
│   ├── me/             # aktuální uživatel
│   ├── nodes/          # CRUD uzlů
│   └── vote/           # hlasy na uzly
├── manual/[id]/        # zobrazení starého manuálu (legacy route)
├── n/[id]/             # zobrazení uzlu
├── feed/               # sekundární výpis
├── archive/            # archiv
├── page.tsx            # hlavní vyhledávání / generování
└── layout.tsx          # kořenová layout

db/
├── schema.ts           # Drizzle schéma
└── index.ts            # připojení k SQLite

components/             # React komponenty
lib/                    # auth, kredity, utility
scripts/                # jednorázové skripty (např. migrace)
```

## Databázové schéma (klíčové tabulky)

- `users` — účty, plán, role.
- `user_credits` — denní limity pro freemium (free = 3, premium = neomezeno).
- `nodes` — uzly grafu: MANUAL, CONCEPT, TOOL, CATEGORY, PERSON.
- `edges` — vztahy mezi uzly.
- `taxonomy` — hierarchická struktura.
- `node_votes`, `comments` — komunitní validace.
- `node_versions` — budoucí kolaborativní editace.

## Vývoj

```bash
npm run dev     # port 3109
npm run lint    # ESLint
```

## Plán

1. Dokončit konsolidaci dat do grafu.
2. Přidat cache a ochranu AI endpointu.
3. Předělat homepage na vyhledávání + doporučené cesty.
4. Naplnit seed 10 „zlatými manuály“.
5. Využít graph pro navigaci „další krok“.
6. Připravit SEO a deploy.

## Vlastník

- **Produkt & architektura:** Peter (Willy Tea)
- **Implementace:** Doofy (AI assistant)

## Licence

MIT
