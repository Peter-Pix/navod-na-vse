"use client";
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

// 6 fází × 15 s = 90 s. Po poslední fázi se cyklí zpět (indeterminovaně),
// dokud nedorazí odpověď z API. Žádné falešné "hotovo".
//
// Texty jsou schválně lidské (Apple styl) — jako by návod psal člověk,
// ne stroj. Krátké, konkrétní věty, personalizované podle user inputu.

const STAGE_DURATION = 15000;       // zpomaleno 3× (5s → 15s) → ~90s na 6 fází
const REDUCED_STAGE_DURATION = 2000; // accessibility fallback (stále pomalé)

const cinematicEase = [0.16, 1, 0.3, 1] as const;

const stageVariants = {
  enter: { opacity: 0, y: 40, filter: 'blur(20px)', scale: 0.95 },
  center: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 },
  exit: { opacity: 0, y: -40, filter: 'blur(20px)', scale: 0.95 },
};

// Normalizuje user input pro čitelný název.
// Odstraní úvodní "návod na", "jak", "co", "kdy" atd. a vrátí čistý topic.
function humanize(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'tohle';

  // Odstraníme úvodní slova, která nejsou součástí tématu
  const stopwords = ['jak', 'co', 'kdy', 'kde', 'proč', 'návod', 'na', 'do', 'k', 'o', 's', 'z', 'se', 'si', 'jaký', 'jaká', 'jaké', 'jakým', 'jakou'];
  let words = trimmed.toLowerCase().split(/\s+/);

  // Odstraníme úvodní stopwords (ale ne všechny — necháme aspoň 1 slovo)
  while (words.length > 1 && stopwords.includes(words[0])) {
    words.shift();
  }

  // Odstraníme stopwords i z konce (např. "se starat o" → "starat")
  while (words.length > 1 && stopwords.includes(words[words.length - 1])) {
    words.pop();
  }

  // Zkrátíme na max 3 slova pro čitelnost
  if (words.length > 3) {
    words = words.slice(0, 3);
  }

  return words.join(' ');
}

// Vrací lidsky znějící fáze, personalizované podle user query.
function getStages(query: string) {
  const topic = humanize(query);

  return [
    {
      label: 'Vytvářím manuál',
      lines: [
        `› zjišťuju, jak se používá ${topic}`,
        '› rozkoukávám se v tom',
        '› hledám, co je důležité',
        '✓ mám jasno',
      ],
    },
    {
      label: `Jak se používá ${topic}`,
      lines: [
        '› přemýšlím, kde začít',
        '› skládám kroky za sebe',
        '› vyhazuju zbytečnosti',
        '✓ struktura sedí',
      ],
    },
    {
      label: `Dokonalý manuál: ${topic}`,
      lines: [
        '› píšu úvod, co dá smysl',
        '› vysvětluju, než popisuju',
        '› ladím první dojem',
        '✓ úvod stojí za to',
      ],
    },
    {
      label: 'Detailní instrukce',
      lines: [
        '› rozepisuju každý krok',
        '› dávám pozor na detaily',
        '› přidávám praktický tipy',
        '✓ detaily sedí',
      ],
    },
    {
      label: 'Varování a řešení problémů',
      lines: [
        '› hledám, co se může pokazit',
        '› připravuju řešení předem',
        '› píšu varování, ať se nezraníš',
        '✓ jsem připravený',
      ],
    },
    {
      label: 'Dělám to pečlivě',
      lines: [
        '› uhlazuju text, ať se čte',
        '› kontroluju, jestli to dává smysl',
        '› dolaďuju poslední detaily',
        '✓ je to hotové',
      ],
    },
  ];
}

interface CinematicLoaderProps {
  query?: string;
  steps?: string[];
}

export default function CinematicLoader({ query = '', steps = [] }: CinematicLoaderProps) {
  const shouldReduceMotion = useReducedMotion();
  const [currentStage, setCurrentStage] = useState(0);

  const stageDuration = shouldReduceMotion ? REDUCED_STAGE_DURATION : STAGE_DURATION;

  // Fáze se přepočítají při změně query (a stabilizují přes useMemo).
  // Když máme reálné body osnovy (steps), zobrazíme je jako fáze — loader
  // pak ukazuje skutečné kroky manuálu, ne generické. Jinak generické fáze.
  const stages = useMemo(() => {
    if (steps && steps.length > 0) {
      // Rozdělíme body do skupin po 3-4 (každá skupina = jedna fáze)
      const groups: { label: string; lines: string[] }[] = [];
      const chunkSize = 3;
      for (let i = 0; i < steps.length; i += chunkSize) {
        const chunk = steps.slice(i, i + chunkSize);
        groups.push({
          label: i === 0 ? 'Vytvářím manuál' : `Pokračuji v manuálu`,
          lines: [
            ...chunk.map((s) => `› ${s}`),
            '✓ hotovo',
          ],
        });
      }
      return groups;
    }
    return getStages(query);
  }, [query, steps]);

  // Indeterminovaný cyklus: prochází fázemi a po poslední se vrací na začátek,
  // dokud není loader odpojen (když API vrátí odpověď).
  useEffect(() => {
    let timer: number;
    const advance = () => {
      setCurrentStage((prev) => (prev + 1) % stages.length);
      timer = window.setTimeout(advance, stageDuration);
    };
    timer = window.setTimeout(advance, stageDuration);
    return () => window.clearTimeout(timer);
  }, [stageDuration, stages.length]);

  // Floating particles (memoized to avoid restart jank)
  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 5,
        delay: Math.random() * 6,
        duration: 8 + Math.random() * 10,
        drift: (Math.random() - 0.5) * 50,
        opacity: 0.3 + Math.random() * 0.4,
      })),
    []
  );

  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-slate-900 bg-slate-950 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] min-h-[440px]">
      {/* Ambient breathing glow */}
      <motion.div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        animate={shouldReduceMotion ? undefined : { opacity: [0.2, 0.5, 0.2], scale: [1, 1.1, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 40%, rgba(59,130,246,0.2), transparent 70%)',
          filter: 'blur(30px)',
        }}
      />

      {/* Scan beam */}
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden
          className="absolute top-0 bottom-0 w-24 -ml-12 pointer-events-none z-[5]"
          initial={{ left: '0%', opacity: 0 }}
          animate={{ left: ['0%', '100%'], opacity: [0, 0.6, 0.6, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', times: [0, 0.4, 0.6, 1] }}
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.35), transparent)',
            filter: 'blur(6px)',
          }}
        />
      )}

      {/* Floating particles */}
      {!shouldReduceMotion && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
          {particles.map((p) => (
            <motion.span
              key={p.id}
              className="absolute rounded-full bg-blue-400"
              style={{ left: `${p.left}%`, width: p.size, height: p.size, opacity: p.opacity }}
              initial={{ bottom: '-5%', opacity: 0 }}
              animate={{ bottom: '105%', x: p.drift, opacity: [0, p.opacity, 0] }}
              transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
            />
          ))}
        </div>
      )}

      {/* Progress ring — indeterminovaný (rotuje a pulzuje, nemá falešné % dokončení) */}
      <motion.div
        aria-hidden
        className="absolute -inset-1.5 rounded-xl pointer-events-none"
        style={{
          background: 'conic-gradient(from 0deg, rgba(59,130,246,0.5), transparent 30%)',
          WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
          mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
        }}
        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
      />

      {/* Center content */}
      <div className="relative z-10 text-center">
        <div aria-live="polite" className="min-h-[160px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStage}
              variants={stageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 2.2, ease: cinematicEase }}
            >
              <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-white mb-2">
                {stages[currentStage].label}
              </h2>
              <p className="text-xs text-blue-300 uppercase tracking-widest mb-6">
                Návod na Vše — vytvářím to pro tebe
              </p>

              {/* Terminal readout */}
              <div className="mx-auto max-w-md text-left font-mono text-sm space-y-1.5">
                {stages[currentStage].lines.map((line, i) => (
                  <motion.p
                    key={line}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.0 + i * 2.0, duration: 0.9 }}
                    className={line.startsWith('✓') ? 'text-green-400' : 'text-blue-200'}
                  >
                    {line}
                  </motion.p>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Indeterminovaný progress bar — pulsuje, neukazuje falešné procento */}
        <div className="mt-8">
          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 to-blue-300"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
          <p className="mt-3 text-[10px] text-slate-400 font-mono uppercase tracking-widest flex items-center justify-center gap-1.5">
            <span>Dělám to pečlivě, bude to bomba</span>
            {/* 3 animované tečky (running) — plynule se rozsvěcují a zhasínají */}
            <span className="inline-flex gap-1" aria-hidden>
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className="inline-block w-1 h-1 rounded-full bg-blue-300"
                  animate={{ opacity: [0.15, 1, 0.15], scale: [0.8, 1, 0.8] }}
                  transition={{ duration: 1.6, repeat: Infinity, delay: dot * 0.5, ease: 'easeInOut' }}
                />
              ))}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
