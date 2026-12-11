import { Machine } from '../models/machine';

export const REEL_COUNT = 3;
/** How many symbols of each reel are visible (above, on and below the payline). */
export const VISIBLE_ROWS = 3;

export type WinKind = 'triple' | 'pair' | 'none';

export interface SpinOutcome {
  /** Strip position where each reel stopped (the symbol on the payline). */
  stops: number[];
  /** Visible symbols of each reel, top to bottom. */
  window: string[][];
  /** Symbols on the payline (middle row). */
  line: string[];
  multiplier: number;
  win: number;
  kind: WinKind;
}

export interface ParSheet {
  /** Return to Player – the share of bets paid back as wins in the long run (0–1). */
  rtp: number;
  /** Probability that a spin pays anything (0–1). */
  hitFrequency: number;
  /** Standard deviation of the payout in bet multiples – a measure of volatility. */
  standardDeviation: number;
  /** Number of stops on each reel strip. */
  reelLengths: number[];
  /** Number of all possible stop combinations. */
  totalCombinations: number;
  maxMultiplier: number;
}

/* ---------- Reel strips ---------- */

/** Deterministic random generator – the strips must always have the same symbol order. */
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

/** Builds a reel strip from the symbol counts and shuffles it in a fixed way. */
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

/** Symbol on the strip, wrapping around the end (the strip is a loop). */
export function symbolAt(strip: string[], position: number): string {
  const n = strip.length;
  return strip[((position % n) + n) % n];
}

export function windowAt(strip: string[], stop: number): string[] {
  return [symbolAt(strip, stop - 1), symbolAt(strip, stop), symbolAt(strip, stop + 1)];
}

/* ---------- Random number generator ---------- */

/**
 * Uniform random integer 0 … max-1 from the cryptographic generator.
 * Rejecting values at the end of the range keeps some numbers from coming up more often.
 */
export function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

/* ---------- Wins ---------- */

/** Evaluates the payline from left to right. */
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

/* ---------- PAR sheet (machine math) ---------- */

/**
 * Computes the exact RTP, hit frequency and volatility by going through every symbol combination.
 *
 * Probability of combination (a, b, c) = (n₁(a) / L₁) · (n₂(b) / L₂) · (n₃(c) / L₃),
 * where nᵢ(s) is the count of symbol s on reel strip i and Lᵢ is the strip length.
 * RTP = Σ P(combination) · payout(combination).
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
