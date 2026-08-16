// Seed 10 zlatých manuálů (5 technických + 5 abstraktních)
// Spustit: node scripts/seed-golden-manuals.mjs
import Database from 'better-sqlite3';
import { randomUUID } from 'crypto';

const db = new Database('sqlite.db');

console.log('=== SEED: 10 zlatých manuálů ===\n');

// 1. Vyčištění duplicitních manuálů (ponecháme 1 od každého názvu)
console.log('1. Čistím duplicitní manuály...');
const dupes = db.prepare(`
  SELECT name, COUNT(*) as c, MIN(id) as keep_id
  FROM nodes
  WHERE type = 'MANUAL'
  GROUP BY name
  HAVING COUNT(*) > 1
`).all();

let removed = 0;
for (const d of dupes) {
  const toDelete = db.prepare(`SELECT id FROM nodes WHERE type='MANUAL' AND name=? AND id != ?`).all(d.name, d.keep_id);
  for (const td of toDelete) {
    // smaž související edges, votes, comments, tags
    db.prepare(`DELETE FROM edges WHERE from_node_id=? OR to_node_id=?`).run(td.id, td.id);
    db.prepare(`DELETE FROM node_votes WHERE node_id=?`).run(td.id);
    db.prepare(`DELETE FROM comments WHERE node_id=?`).run(td.id);
    db.prepare(`DELETE FROM node_tags WHERE node_id=?`).run(td.id);
    db.prepare(`DELETE FROM nodes WHERE id=?`).run(td.id);
    removed++;
  }
}
console.log(`   ✓ Odstraněno ${removed} duplicitních manuálů`);

// 2. Definice 10 zlatých manuálů
const goldenManuals = [
  // ===== TECHNICKÉ =====
  {
    title: 'Jak nastavit OpenClaw — kompletní průvodce',
    type: 'MANUAL',
    tags: ['openclaw', 'ai', 'nastavení', 'cli'],
    marketing: 'Od nuly k běžícímu AI asistentovi na vlastním stroji — bez zbytečného bloudění.',
    stats: 'OpenClaw běží na Node.js a podporuje lokální i cloudové LLM modely.',
    content: {
      overview: '# Úvod\n\nOpenClaw je runtime pro AI asistenty, který propojuje modely, nástroje a paměť do jednoho agenta. Tento návod vás provede instalací a prvním spuštěním.',
      quickStart: [
        'Nainstalujte Node.js 20+ a npm',
        'Nainstalujte OpenClaw přes npm nebo homebrew',
        'Nakonfigurujte model a API klíč',
        'Spusťte gateway a ověřte status',
        'Vytvořte první session a otestujte agenta',
      ],
      details: '## Instalace\n\n### Přes Homebrew (macOS)\n```bash\nbrew install openclaw\n```\n\n### Přes npm\n```bash\nnpm install -g openclaw\n```\n\n## Konfigurace\n\nVytvořte `openclaw.json` s modelem a providerem. Pro cloud použijte Ollama Cloud API nebo OpenRouter.\n\n## Spuštění\n```bash\nopenclaw gateway start\nopenclaw status\n```\n\n## První session\n```bash\nopenclaw chat\n```',
      warnings: [
        'Nespouštějte `openclaw update` bez explicitního souhlasu — na beta kanálu může přinést nestabilní verzi.',
        'Na 8GB RAM nepoužívejte lokální modely nad 2GB — hrozí swap death.',
      ],
      troubleshooting: [
        'Problém: Gateway se nespustí → Řešení: zkontrolujte port a logy přes `openclaw status`.',
        'Problém: Model neodpovídá → Řešení: ověřte API klíč a dostupnost modelu na cloudu.',
      ],
    },
    entities: [
      { name: 'Node.js', type: 'TOOL', relation: 'REQUIRES' },
      { name: 'Ollama', type: 'TOOL', relation: 'RELATED_TO' },
      { name: 'CLI', type: 'CONCEPT', relation: 'PART_OF' },
    ],
  },
  {
    title: 'Git rebase bez bolesti — praktický průvodce',
    type: 'MANUAL',
    tags: ['git', 'rebase', 'verzování', 'vývoj'],
    marketing: 'Přestaň se bát rebase. Nauč se přepisovat historii čistě a bez ztráty práce.',
    stats: 'Rebase přepisuje historii commitů, zatímco merge ji zachovává — každý má jiné použití.',
    content: {
      overview: '# Úvod\n\nGit rebase je nástroj pro přepisování historie commitů. Používá se pro udržení čisté lineární historie před mergem do hlavní větve.',
      quickStart: [
        'Ujisti se, že máš čistý working tree',
        'Přepni na feature větev',
        'Spusť `git rebase main`',
        'Vyřeš konflikty a pokračuj `git rebase --continue`',
        'Force push `git push --force-with-lease`',
      ],
      details: '## Kdy rebase, kdy merge\n\n- **Rebase**: pro lokální feature větve, čistou historii.\n- **Merge**: pro sdílené větve, zachování kontextu.\n\n## Interaktivní rebase\n```bash\ngit rebase -i HEAD~3\n```\nUmožňuje squash, reword, drop commitů.\n\n## Řešení konfliktů\n```bash\ngit add <soubor>\ngit rebase --continue\n```\n\n## Zrušení rebase\n```bash\ngit rebase --abort\n```',
      warnings: [
        'Nikdy nerebasuj sdílenou větev, kterou už někdo jiný stáhl.',
        'Force push používej jen s `--force-with-lease`, ne `--force`.',
      ],
      troubleshooting: [
        'Problém: Rebase se zasekl → Řešení: `git rebase --abort` a začni znovu.',
        'Problém: Ztratil jsem commit → Řešení: `git reflog` najde ztracené commity.',
      ],
    },
    entities: [
      { name: 'Git', type: 'TOOL', relation: 'PART_OF' },
      { name: 'Verzování', type: 'CONCEPT', relation: 'PART_OF' },
    ],
  },
  {
    title: 'Nastavení WiFi routeru TP-Link — krok za krokem',
    type: 'MANUAL',
    tags: ['wifi', 'router', 'síť', 'tp-link'],
    marketing: 'Změň heslo, nastav 5GHz pásmo a zabezpeč síť za 15 minut.',
    stats: 'Většina routerů má výchozí heslo admin/admin — první krok je vždy změnit ho.',
    content: {
      overview: '# Úvod\n\nSprávné nastavení routeru je základ bezpečné a rychlé domácí sítě. Tento návod pokrývá TP-Link, ale principy platí pro většinu značek.',
      quickStart: [
        'Připoj se k routeru kabelem nebo přes výchozí WiFi',
        'Otevři administraci na 192.168.0.1',
        'Přihlas se výchozími údaji a změň heslo',
        'Nastav SSID a heslo pro 2.4GHz a 5GHz',
        'Aktivuj WPA2/WPA3 šifrování',
      ],
      details: '## Přístup k administraci\n\nOtevři prohlížeč a zadej `192.168.0.1` nebo `tplinkwifi.net`.\n\n## Změna hesla\n\nAdministrace → System Tools → Password.\n\n## WiFi nastavení\n\nWireless → Wireless Settings. Nastav oddělené SSID pro 2.4GHz a 5GHz.\n\n## Zabezpečení\n\nWireless Security → WPA2-PSK (AES) nebo WPA3.\n\n## Firmware\n\nSystem Tools → Firmware Upgrade. Pravidelně aktualizuj.',
      warnings: [
        'Nikdy nenechávej výchozí admin heslo — je to nejčastější vektor útoku.',
        'WPS je zranitelný — vypni ho, pokud ho nepoužíváš.',
      ],
      troubleshooting: [
        'Problém: Nemůžu se dostat na 192.168.0.1 → Řešení: zkontroluj IP adresu přes `ipconfig`/`ifconfig`.',
        'Problém: Pomalá WiFi → Řešení: přepni na 5GHz pásmo, méně rušené.',
      ],
    },
    entities: [
      { name: 'WiFi', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Router', type: 'TOOL', relation: 'PART_OF' },
      { name: 'Zabezpečení', type: 'CONCEPT', relation: 'REQUIRES' },
    ],
  },
  {
    title: 'Docker pro začátečníky — kontejnery bez magie',
    type: 'MANUAL',
    tags: ['docker', 'kontejnery', 'devops', 'vývoj'],
    marketing: 'Pochop kontejnery, image a Dockerfile — a spusť první aplikaci v izolaci.',
    stats: 'Docker kontejnery sdílejí jádro hostitele, takže jsou lehčí než virtuální stroje.',
    content: {
      overview: '# Úvod\n\nDocker balí aplikaci a její závislosti do kontejneru, který běží konzistentně kdekoli. Tento návod pokrývá základy.',
      quickStart: [
        'Nainstaluj Docker Desktop',
        'Ověř instalaci `docker --version`',
        'Spusť první kontejner `docker run hello-world`',
        'Vytvoř Dockerfile pro vlastní aplikaci',
        'Build a spusť `docker build` + `docker run`',
      ],
      details: '## Klíčové pojmy\n\n- **Image**: šablona aplikace.\n- **Kontejner**: běžící instance image.\n- **Dockerfile**: recept na build image.\n\n## Dockerfile příklad\n```dockerfile\nFROM node:20\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["npm", "start"]\n```\n\n## Užitečné příkazy\n```bash\ndocker ps          # běžící kontejnery\ndocker images      # lokální image\ndocker logs <id>   # logy kontejneru\ndocker exec -it <id> sh  # vstup do kontejneru\n```',
      warnings: [
        'Nespouštěj kontejnery s `--privileged`, pokud to není nezbytně nutné.',
        'Dávej pozor na velikost image — každá vrstva se počítá.',
      ],
      troubleshooting: [
        'Problém: Port je obsazený → Řešení: změň mapování portu `-p 8080:80`.',
        'Problém: Kontejner hned skončí → Řešení: zkontroluj logy `docker logs`.',
      ],
    },
    entities: [
      { name: 'Kontejnery', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'DevOps', type: 'CONCEPT', relation: 'PART_OF' },
    ],
  },
  {
    title: 'Zálohování dat — 3-2-1 pravidlo, které tě zachrání',
    type: 'MANUAL',
    tags: ['zálohování', 'data', 'bezpečnost', 'backup'],
    marketing: 'Jedno pravidlo, tři kopie, dvě média, jeden offsite. Tohle ti zachrání data.',
    stats: 'Pravidlo 3-2-1: 3 kopie dat, na 2 různých médiích, 1 mimo lokalitu.',
    content: {
      overview: '# Úvod\n\nZálohování je pojištění proti ztrátě dat. Pravidlo 3-2-1 je zlatý standard, který pokrývá většinu scénářů selhání.',
      quickStart: [
        'Identifikuj kritická data (dokumenty, fotky, projekty)',
        'Vytvoř první lokální zálohu na externí disk',
        'Nastav automatické zálohování (Time Machine / rsync)',
        'Přidej cloudovou zálohu (offsite kopie)',
        'Otestuj obnovu — záloha bez testu není záloha',
      ],
      details: '## Pravidlo 3-2-1\n\n- **3 kopie** dat (originál + 2 zálohy).\n- **2 různá média** (disk + cloud, ne dva disky stejného typu).\n- **1 offsite** (mimo domov/kancelář).\n\n## Nástroje\n\n- **macOS**: Time Machine.\n- **Linux**: rsync, restic, borg.\n- **Cloud**: Backblaze, iCloud, Google Drive.\n\n## Automatizace\n\nNastav pravidelné zálohování (denně/týdně) a monitoruj, že běží.',
      warnings: [
        'Záloha, kterou jsi nikdy neobnovil, není záloha — je to naděje.',
        'Nespoléhej jen na cloud — měj i lokální kopii.',
      ],
      troubleshooting: [
        'Problém: Záloha se nespouští → Řešení: zkontroluj cron/plánovač a logy.',
        'Problém: Obnova selhala → Řešení: otestuj na jiném stroji, ověř integritu.',
      ],
    },
    entities: [
      { name: 'Zálohování', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Bezpečnost', type: 'CONCEPT', relation: 'REQUIRES' },
    ],
  },

  // ===== ABSTRAKTNÍ =====
  {
    title: 'Návod na pondělí — jak přežít nejhorší den týdne',
    type: 'MANUAL',
    tags: ['pondělí', 'humor', 'život', 'motivace'],
    marketing: 'Pondělí není nepřítel. Je to jen neděle, která si vzala kravatu a dělá důležitého.',
    stats: 'Výzkumy ukazují, že nálada v pondělí je nejnižší z celého týdne — ale zlepšuje se k pátku.',
    content: {
      overview: '# Úvod\n\nPondělí je den, kdy se celý svět tváří, že má plán. Tento návod ti pomůže přežít ho s důstojností a možná i s úsměvem.',
      quickStart: [
        'Nedělej v neděli večer nic produktivního',
        'Připrav si kafe před spaním (ano, před spaním)',
        'Ráno se nedívej na telefon prvních 15 minut',
        'Naplánuj si jen 3 věci, ne 47',
        'Odměň se za přežití — zasloužíš si to',
      ],
      details: '## Filosofie pondělí\n\nPondělí je test charakteru. Ne proto, že je těžké, ale proto, že všichni předstírají, že není.\n\n## Taktika přežití\n\n### Ráno\n- Vstaň o 10 minut dřív, ne o hodinu. Hrdinství ráno = kolaps odpoledne.\n\n### Práce\n- První hodinu dělej jen jednu věc. Multitasking v pondělí je sebevražda.\n\n### Večer\n- Jdi spát dřív. Úterý tě potřebuje odpočatého.\n\n## Co nedělat\n\n- Nezačínej nový projekt v pondělí.\n- Neřeš emaily před kávou.\n- Neslibuj nic, co bys musel dodržet.',
      warnings: [
        'Pondělní optimismus je nebezpečný — může vést k úternímu vyhoření.',
        'Neporovnávej své pondělí s cizím Instagramem.',
      ],
      troubleshooting: [
        'Problém: Pondělí trvá věčně → Řešení: rozděl den na malé bloky, každý s vlastní odměnou.',
        'Problém: Nemůžu vstát → Řešení: polož budík na druhý konec místnosti.',
      ],
    },
    entities: [
      { name: 'Pondělí', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Motivace', type: 'CONCEPT', relation: 'RELATED_TO' },
    ],
  },
  {
    title: 'Návod na život — jak žít plně a smysluplně',
    type: 'MANUAL',
    tags: ['život', 'filosofie', 'smysl', 'růst'],
    marketing: 'Život nemá manuál. Ale kdyby měl, vypadal by asi takhle.',
    stats: 'Průměrný člověk stráví asi 26 let spánkem — zbytek je na tobě.',
    content: {
      overview: '# Úvod\n\nŽivot je nejkomplexnější projekt, který kdy budeš řídit. Tento návod ti dá rámec, ne odpovědi — ty si musíš najít sám.',
      quickStart: [
        'Zjisti, co je pro tebe důležité (hodnoty)',
        'Převeď hodnoty do konkrétních cílů',
        'Pečuj o tělo, mysl a vztahy',
        'Praktikuj vděčnost denně',
        'Přijmi, že dokonalost neexistuje',
      ],
      details: '## Filosofie\n\n- **Účel vs. štěstí**: krátkodobé potěšení vs. dlouhodobý smysl.\n- **Ikigai**: průsečík toho, co umíš, co miluješ, co svět potřebuje a za co tě zaplatí.\n\n## Zdraví\n\n- Pohyb: 150 minut týdně.\n- Spánek: 7–9 hodin.\n- Strava: celozrnné, zelenina, bílkoviny.\n\n## Vztahy\n\n- Aktivní naslouchání.\n- Nauč se říkat ne.\n\n## Růst\n\n- Uč se průběžně.\n- Přijímej zpětnou vazbu.',
      warnings: [
        'Nehledej smysl života na internetu — hledej ho v tom, co děláš, když se nikdo nedívá.',
        'Perfekcionismus je prokrastinace v převleku.',
      ],
      troubleshooting: [
        'Problém: Ztratil jsem směr → Řešení: vrať se k hodnotám, ne k cílům.',
        'Problém: Vyhoření → Řešení: zpomal, řekni ne, odpočiň si.',
      ],
    },
    entities: [
      { name: 'Život', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Smysl', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Růst', type: 'CONCEPT', relation: 'RELATED_TO' },
    ],
  },
  {
    title: 'Návod na meeting — jak přežít schůzku, která mohla být emailem',
    type: 'MANUAL',
    tags: ['meeting', 'práce', 'humor', 'korporát'],
    marketing: 'Většina meetingů je divadlo. Nauč se v něm hrát hlavní roli, ne komparz.',
    stats: 'Průměrný zaměstnanec stráví na meetinzích 31 hodin měsíčně — většina z toho zbytečně.',
    content: {
      overview: '# Úvod\n\nMeeting je rituál, při kterém se lidé scházejí, aby se dohodli, že se sejdou znovu. Tento návod ti pomůže přežít ho s minimální ztrátou duše.',
      quickStart: [
        'Zeptej se předem: je agenda? Ne? Zpochybni meeting',
        'Přijď s jasným cílem, ne s otevřenou myslí',
        'Mluv první — nastavíš tón',
        'Zapisuj akční body, ne názory',
        'Na konci shrň: kdo, co, do kdy',
      ],
      details: '## Typy meetingů\n\n- **Status update**: měl být email.\n- **Brainstorming**: chaos s flipchartem.\n- **Rozhodovací**: jediný, který má smysl.\n\n## Taktika\n\n### Před\n- Pošli agendu předem. Žádná agenda = žádný meeting.\n\n### Během\n- Drž se tématu. Odbočky zapisuj do "parkoviště".\n\n### Po\n- Pošli zápis do 24 hodin. Jinak se nic nestane.\n\n## Jak říct ne\n\n"Tohle můžeme vyřešit emailem. Pošlu návrh."',
      warnings: [
        'Meeting bez agendy je past — skončí jako další meeting.',
        'Nebuď ten, kdo vždycky mluví nejdýl. Nikdo ho nemá rád.',
      ],
      troubleshooting: [
        'Problém: Meeting se táhne → Řešení: "Máme 10 minut, pojďme k rozhodnutí."',
        'Problém: Nikdo nerozhoduje → Řešení: navrhni rozhodnutí a zeptej se na námitky.',
      ],
    },
    entities: [
      { name: 'Meeting', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Práce', type: 'CONCEPT', relation: 'PART_OF' },
    ],
  },
  {
    title: 'Návod na prokrastinaci — jak ji porazit (zítra)',
    type: 'MANUAL',
    tags: ['prokrastinace', 'produktivita', 'humor', 'psychologie'],
    marketing: 'Prokrastinace není lenost. Je to strach v převleku. Tady je návod, jak ho sundat.',
    stats: 'Až 20 % dospělých se identifikuje jako chroničtí prokrastinátoři.',
    content: {
      overview: '# Úvod\n\nProkrastinace je odkládání důležitého ve prospěch příjemného. Není to lenost — je to emoční regulace. Tento návod ti pomůže pochopit proč a jak s tím pracovat.',
      quickStart: [
        'Rozbij úkol na krok menší než 2 minuty',
        'Začni — jen začni, dokončení přijde samo',
        'Odstraň rozptýlení (telefon do jiné místnosti)',
        'Použij Pomodoro: 25 minut práce, 5 pauza',
        'Odměň se za začátek, ne za dokončení',
      ],
      details: '## Proč prokrastinujeme\n\n- **Strach ze selhání**: radši nezačnu, než abych selhal.\n- **Perfekcionismus**: "musí to být dokonalé, tak to radši odložím."\n- **Nuda**: úkol je nezajímavý.\n\n## Techniky\n\n### Pravidlo 2 minut\nPokud úkol trvá méně než 2 minuty, udělej ho hned.\n\n### Pomodoro\n25 minut soustředění, 5 minut pauza. Po 4 cyklech delší pauza.\n\n### Eat the frog\nNejtěžší úkol udělej první ráno.\n\n## Změna myšlení\n\nNečekej na motivaci. Motivace přichází po akci, ne před ní.',
      warnings: [
        'Neplánuj si "zítra začnu" — zítra je dnes s jiným jménem.',
        'Nepoužívej produktivitu jako další formu prokrastinace (organizování místo práce).',
      ],
      troubleshooting: [
        'Problém: Nemůžu začít → Řešení: řekni si "udělám jen 2 minuty".',
        'Problém: Pořád odkládám → Řešení: najdi emoci za odkládáním (strach? nuda?).',
      ],
    },
    entities: [
      { name: 'Prokrastinace', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Produktivita', type: 'CONCEPT', relation: 'RELATED_TO' },
      { name: 'Psychologie', type: 'CONCEPT', relation: 'PART_OF' },
    ],
  },
  {
    title: 'Návod na korporát — jak přežít open space a firemní kulturu',
    type: 'MANUAL',
    tags: ['korporát', 'práce', 'humor', 'kariéra'],
    marketing: 'Korporát je ekosystém s vlastními pravidly. Nauč se je, abys v něm přežil — nebo z něj utekl.',
    stats: 'Průměrný člověk stráví v práci přes 90 000 hodin života. Vyplatí se to umět.',
    content: {
      overview: '# Úvod\n\nKorporát je svět, kde se "synergie" používá jako sloveso a "low-hanging fruit" jako strategie. Tento návod ti pomůže orientovat se v něm bez ztráty identity.',
      quickStart: [
        'Nauč se firemní slovník (synergie, alignment, bandwidth)',
        'Zmapuj, kdo má skutečnou moc (ne podle titulu)',
        'Dokumentuj svou práci — papír je štít',
        'Nauč se říkat ne diplomaticky',
        'Buduj síť mimo svůj tým',
      ],
      details: '## Firemní slovník\n\n- **Synergie**: "budeme dělat víc práce za stejné peníze."\n- **Alignment**: "všichni musí souhlasit, než cokoliv uděláme."\n- **Bandwidth**: "nemám čas, ale řeknu to hezky."\n\n## Přežití open space\n\n- Sluchátka = signál "nerušit".\n- Nauč se pracovat v hluku nebo si najdi klidné místo.\n\n## Kariéra\n\n- Viditelnost > výkon. Dělej dobrou práci A mluv o ní.\n- Najdi si mentora/sponzora, ne jen šéfa.\n\n## Kdy odejít\n\nKdyž tě práce přestane učit, je čas zvážit změnu.',
      warnings: [
        'Nevěř všemu, co říká HR. HR chrání firmu, ne tebe.',
        'Nepál mosty — korporátní svět je malý.',
      ],
      troubleshooting: [
        'Problém: Vyhoření → Řešení: nastav hranice, řekni ne, využij dovolenou.',
        'Problém: Politika mě ničí → Řešení: soustřeď se na práci, ne na hry.',
      ],
    },
    entities: [
      { name: 'Korporát', type: 'CONCEPT', relation: 'PART_OF' },
      { name: 'Kariéra', type: 'CONCEPT', relation: 'RELATED_TO' },
    ],
  },
];

// 3. Vložení zlatých manuálů
console.log('\n2. Vkládám zlaté manuály...');
const insertNode = db.prepare(`
  INSERT INTO nodes (id, type, name, content, metadata, is_public, status, score, view_count, created_at, updated_at)
  VALUES (?, 'MANUAL', ?, ?, ?, 1, 'published', 100, 0, ?, ?)
`);
const insertTag = db.prepare(`INSERT OR IGNORE INTO tags (name) VALUES (?)`);
const getTag = db.prepare(`SELECT id FROM tags WHERE name = ?`);
const insertNodeTag = db.prepare(`INSERT OR IGNORE INTO node_tags (node_id, tag_id) VALUES (?, ?)`);
const insertEdge = db.prepare(`INSERT OR IGNORE INTO edges (id, from_node_id, to_node_id, relation_type, weight) VALUES (?, ?, ?, ?, 1.0)`);
const getNodeByName = db.prepare(`SELECT id FROM nodes WHERE name = ? LIMIT 1`);

let inserted = 0;
for (const m of goldenManuals) {
  // Přeskoč, pokud už existuje (idempotence)
  const existing = getNodeByName.get(m.title);
  if (existing) {
    console.log(`   ⏭️  Přeskočeno (existuje): ${m.title}`);
    continue;
  }

  const nodeId = randomUUID();
  const now = new Date().toISOString();
  const metadata = JSON.stringify({
    marketing: m.marketing,
    stats: m.stats,
    userId: null,
    createdAt: now,
    author: 'seed',
    golden: true,
  });

  insertNode.run(nodeId, m.title, JSON.stringify(m.content), metadata, now, now);

  // Tagy
  for (const tagName of m.tags) {
    insertTag.run(tagName);
    const tag = getTag.get(tagName);
    if (tag) insertNodeTag.run(nodeId, tag.id);
  }

  // Entity → edges
  for (const entity of m.entities) {
    let target = getNodeByName.get(entity.name);
    if (!target) {
      const targetId = randomUUID();
      db.prepare(`INSERT INTO nodes (id, type, name, content, metadata, is_public, status, score, view_count, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, 1, 'published', 0, 0, ?, ?)`)
        .run(targetId, entity.type, entity.name, JSON.stringify({ createdAt: now }), now, now);
      target = { id: targetId };
    }
    insertEdge.run(randomUUID(), nodeId, target.id, entity.relation);
  }

  inserted++;
  console.log(`   ✓ ${m.title}`);
}

console.log(`\n   ✓ Vloženo ${inserted} zlatých manuálů`);

// 4. Verifikace
console.log('\n=== VERIFIKACE ===');
const manualCount = db.prepare(`SELECT COUNT(*) as c FROM nodes WHERE type='MANUAL'`).get();
const goldenCount = db.prepare(`SELECT COUNT(*) as c FROM nodes WHERE type='MANUAL' AND json_extract(metadata, '$.golden') = 1`).get();
const edgeCount = db.prepare(`SELECT COUNT(*) as c FROM edges`).get();
console.log(`   Manuály celkem: ${manualCount.c}`);
console.log(`   Zlaté manuály: ${goldenCount.c}`);
console.log(`   Edges: ${edgeCount.c}`);

console.log('\n✅ Seed dokončen!');
db.close();
