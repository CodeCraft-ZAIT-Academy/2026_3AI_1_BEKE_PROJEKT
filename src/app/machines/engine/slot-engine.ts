import { Machine } from '../models/machine';

export const REEL_COUNT = 3;
/** Koľko symbolov z každého valca je vidieť (nad čiarou, na čiare, pod čiarou). */
export const VISIBLE_ROWS = 3;

export type WinKind = 'triple' | 'pair' | 'none';

export interface SpinOutcome {
  /** Pozícia na páse, kde sa každý valec zastavil (symbol na výhernej čiare). */
  stops: number[];
  /** Viditeľné symboly každého valca zhora nadol. */
  window: string[][];
  /** Symboly na výhernej čiare (stredný riadok). */
  line: string[];
  multiplier: number;
  win: number;
  kind: WinKind;
}

export interface ParSheet {
  /** Return to Player – aká časť stávok sa dlhodobo vráti vo výhrach (0 – 1). */
  rtp: number;
  /** Pravdepodobnosť, že spin niečo vyplatí (0 – 1). */
  hitFrequency: number;
  /** Smerodajná odchýlka výplaty v násobkoch stávky – miera volatility. */
  standardDeviation: number;
  /** Počet zastávok na páse každého valca. */
  reelLengths: number[];
  /** Počet všetkých možných kombinácií zastávok. */
  totalCombinations: number;
  maxMultiplier: number;
}

/* ---------- Pásy valcov ---------- */

/** Deterministický generátor náhodných čísel – pásy musia mať vždy rovnaké poradie symbolov. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Poskladá pás valca podľa počtov symbolov a pevne ho zamieša. */
export function buildStrip(symbols: string[], counts: number[], seed: number): string[] {
  const strip = symbols.flatMap((symbol, i) => Array<string>(counts[i]).fill(symbol));
  const random = seededRandom(seed);
  for (let i = strip.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [strip[i], strip[j]] = [strip[j], strip[i]];
  }
  return strip;
}

const stripCache = new Map<number, string[][]>();

export function getStrips(machine: Machine): string[][] {
  let strips = stripCache.get(machine.id);
  if (!strips) {
    strips = machine.reels.map((counts, reel) =>
      buildStrip(machine.symbols, counts, machine.id * 1000 + reel),
    );
    stripCache.set(machine.id, strips);
  }
  return strips;
}

/** Symbol na páse s pretočením cez koniec (pás je kruh). */
export function symbolAt(strip: string[], position: number): string {
  const n = strip.length;
  return strip[((position % n) + n) % n];
}

export function windowAt(strip: string[], stop: number): string[] {
  return [symbolAt(strip, stop - 1), symbolAt(strip, stop), symbolAt(strip, stop + 1)];
}

/* ---------- Generátor náhodných čísel ---------- */

/**
 * Rovnomerné náhodné celé číslo 0 … max-1 z kryptografického generátora.
 * Odmietanie hodnôt na konci rozsahu zabraňuje tomu, aby niektoré čísla padali častejšie.
 */
export function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

/* ---------- Výhry ---------- */

/** Vyhodnotí výhernú čiaru zľava doprava. */
export function evaluateLine(machine: Machine, line: string[]): { multiplier: number; kind: WinKind } {
  const [a, b, c] = line.map((symbol) => machine.symbols.indexOf(symbol));
  if (a === b && b === c) {
    return { multiplier: machine.paytable[a].triple, kind: 'triple' };
  }
  if (a === b && machine.paytable[a].pair > 0) {
    return { multiplier: machine.paytable[a].pair, kind: 'pair' };
  }
  return { multiplier: 0, kind: 'none' };
}

export function spin(machine: Machine, bet: number, rng: (max: number) => number = randomInt): SpinOutcome {
  const strips = getStrips(machine);
  const stops = strips.map((strip) => rng(strip.length));
  const window = strips.map((strip, i) => windowAt(strip, stops[i]));
  const line = window.map((column) => column[1]);
  const { multiplier, kind } = evaluateLine(machine, line);
  return { stops, window, line, multiplier, win: bet * multiplier, kind };
}

/* ---------- PAR sheet (matematika automatu) ---------- */

/**
 * Spočíta presné RTP, frekvenciu výhier a volatilitu prejdením všetkých kombinácií symbolov.
 *
 * Pravdepodobnosť kombinácie (a, b, c) = (n₁(a) / L₁) · (n₂(b) / L₂) · (n₃(c) / L₃),
 * kde nᵢ(s) je počet symbolu s na páse valca i a Lᵢ je dĺžka pásu.
 * RTP = Σ P(kombinácia) · výplata(kombinácia).
 */
export function computeParSheet(machine: Machine): ParSheet {
  const reelLengths = machine.reels.map((counts) => counts.reduce((sum, n) => sum + n, 0));
  const symbolCount = machine.symbols.length;
  let expected = 0;
  let expectedSquare = 0;
  let hitFrequency = 0;

  for (let a = 0; a < symbolCount; a++) {
    for (let b = 0; b < symbolCount; b++) {
      for (let c = 0; c < symbolCount; c++) {
        const probability =
          (machine.reels[0][a] / reelLengths[0]) *
          (machine.reels[1][b] / reelLengths[1]) *
          (machine.reels[2][c] / reelLengths[2]);
        const { multiplier } = evaluateLine(machine, [
          machine.symbols[a],
          machine.symbols[b],
          machine.symbols[c],
        ]);
        expected += probability * multiplier;
        expectedSquare += probability * multiplier * multiplier;
        if (multiplier > 0) {
          hitFrequency += probability;
        }
      }
    }
  }

  return {
    rtp: expected,
    hitFrequency,
    standardDeviation: Math.sqrt(expectedSquare - expected * expected),
    reelLengths,
    totalCombinations: reelLengths.reduce((product, n) => product * n, 1),
    maxMultiplier: Math.max(...machine.paytable.map((p) => p.triple)),
  };
}
