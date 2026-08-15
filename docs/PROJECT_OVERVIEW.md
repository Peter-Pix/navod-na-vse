# Návod na Vše - Projektová Dokumentace

## 📋 Přehled

**Návod na Vše (The Universal Manual)** je AI-poháněná aplikace, která generuje strukturované uživatelské manuály pro jakýkoliv vstup – od přesného modelu routeru po abstraktní koncept jako "život" nebo "pondělí".

Založeno na principech:
- **Next.js** (App Router) pro moderní web.
- **Memotron 3 Super** (v Ollama) jako kreativní a analytický mozek.
- **Neo-brutalistický design** pro industriální, technický vzhled.

## 🏗️ Architektura

```
src/
├── app/
│   ├── api/generate/route.ts   # Backend endpoint pro AI
│   ├── page.tsx                # Hlavní UI
│   └── layout.tsx              # Kořenová layout
└── docs/                       # Tato dokumentace
```

### API Endpoint: `/api/generate`
- **Metoda:** `POST`
- **Tělo požadavku:** `{ "query": "uzivateluv vstup" }`
- **Vrací:** Strukturovaný JSON objekt s manuálem, tagy, marketingem a statistikami.

### AI Prompt Engineering
Systémový prompt rozděluje vstup na dvě kategorie:
1. **Precise (Konkrétní):** Zařízení, software, produkty. Výstup je technický, přesný, užitečný.
2. **Abstract (Abstraktní):** Konzepy, emoce, situace. Výstup je vtipný, filozofický, sarkastický, ale stále ve formátu manuálu.

## 🛠️ Instalace & Spuštění

### Předpoklady
- Node.js >= 20
- [Ollama](https://ollama.com) spuštěný s modelem `nemotron-3-super` (nebo ekvivalent)

### Kroky
1. **Nainstaluj závislosti:**
   ```bash
   npm install
   ```

2. **Spusť Ollama a stáhni model:**
   ```bash
   ollama pull nemotron-3-super
   ollama run nemotron-3-super
   ```
   *(Ujisti se, že běží na `http://localhost:11434`)*

3. **Spusť vývojový server:**
   ```bash
   npm run dev
   ```

4. **Otevři prohlížeč na:** `http://localhost:3000`

## 🚀 Plánované Fáze

| Fáze | Název | Status | Popis |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation | ✅ DONE | Setup Next.js, Tailwind, základní struktura. |
| **Phase 2** | The Brain | ✅ DONE | Integrace Ollama API, prompt engineering pro generování manuálů. |
| **Phase 3** | UI/UX | ✅ DONE | Neo-brutalistický design, interaktivní formulář, zobrazování výsledků. |
| **Phase 4** | The Archive | ⏳ PENDING | Ukládání generovaných návodů do DB, fulltextové vyhledávání, filtrování podle tagů. |
| **Phase 5** | Share & Export | ⏳ PENDING | Možnost sdílet manuál jako PDF, obrázek nebo přímý odkaz. |

## 🎯 Použití

Aplikace je určena pro:
- Rychlou pomoc při konfiguraci/obtížích s technikou.
- Zábavný pohled na každodenní situace a abstraktní koncepty.
- Vytváření vlastního "archivu moudrosti" pro tým nebo jednotlivce.

## 👥 Tým & Vlastník

- **Architekt & Vyvíječ:** Doofy (AI Assistant)
- **Inspirace & Produktový Vlastník:** Peter (Willy Tea)

## 📜 Licence

MIT – Feel free to fork, improve, and spread the wisdom.

