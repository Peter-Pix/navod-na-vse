# Návod na Vše

> **Strukturovaná cesta od „jak na to?“ k výsledku.**
>
> AI-poháněný systém, který generuje návody pro konkrétní problémy i abstraktní situace — a propojuje je do navazujících cest.

## Co to je

Návod na Vše není další fórum ani sociální síť. Je to **znalostní navigátor**:

1. Uživatel zadá, co potřebuje udělat („nastavit OpenClaw“, „přežít pondělí“, „git rebase“).
2. AI vygeneruje strukturovaný manuál s osnovou a kroky.
3. Systém manuál uloží jako uzel v grafu a nabídne související cesty.

Každý manuál má dvě možné tváře:
- **Technický / přesný** — pro zařízení, software, nástroje.
- **Abstraktní / sarkastický** — pro koncepty, emoce, každodenní situace.

## Stack

- **Next.js 16** App Router
- **React 19**
- **Tailwind CSS 4**
- **Drizzle ORM** + **better-sqlite3**
- **Cloud LLM** přes OpenRouter / Ollama Cloud API
- **Auth:** email/heslo (bcrypt) + Google OAuth, session přes `jose`

## Vývoj

```bash
npm install
npm run dev        # běží na http://localhost:3109
```

Vyžaduje `.env.local` s klíči pro LLM provider a Google OAuth.

## Data

- Hlavní entita: `nodes` (znalostní graf).
- Vztahy: `edges` (PART_OF, NEXT_STEP, RELATED).
- Taxonomie: `taxonomy`.
- Uživatelé, kredity, hlasy, komentáře, verzování.
- Legacy tabulky `manuals`, `manual_tags`, `likes` byly migrovány do grafu a odstraněny.

## Licencování

MIT — forkuj, zlepšuj, šiř moudrost.

---

*Postaveno s cílem být nejrychlejší cestou od otázky k odpovědi, ne dalším klonem Redditu.*
