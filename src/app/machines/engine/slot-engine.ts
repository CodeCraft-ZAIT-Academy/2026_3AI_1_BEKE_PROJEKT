import { Machine, Volatility } from '../models/machine';

export const REEL_COUNT = 3;

/** Násobok stávky za tri rovnaké symboly. Index = poradie symbolu v automate (čím ďalej, tým vzácnejší). */
export const TRIPLE_MULTIPLIERS = [5, 10, 15, 25, 50, 100];

interface VolatilityConfig {
  /** Váhy symbolov: čím väčšia váha, tým častejšie symbol padne. */
  weights: number[];
  /** Koeficient pre výhru za tri rovnaké symboly. */
  tripleFactor: number;
  /** Násobok stávky za dva rovnaké symboly. */
  pairMultiplier: number;
}

/**
 * Nízka volatilita = častejšie, ale menšie výhry.
 * Vysoká volatilita = výhry zriedka, ale väčšie.
 */
export const VOLATILITY_CONFIG: Record<Volatility, VolatilityConfig> = {
  low: { weights: [30, 25, 20, 13, 8, 4], tripleFactor: 1, pairMultiplier: 1 },
  medium: { weights: [34, 26, 18, 12, 7, 3], tripleFactor: 1.25, pairMultiplier: 0.5 },
  high: { weights: [38, 28, 17, 10, 5, 2], tripleFactor: 1.5, pairMultiplier: 0 },
};

export interface SpinOutcome {
  result: string[];
  win: number;
  kind: 'triple' | 'pair' | 'none';
}

/** Vyberie náhodný symbol podľa váh. `random` sa dá podstrčiť v testoch. */
export function pickSymbol(machine: Machine, random: () => number = Math.random): string {
  const weights = VOLATILITY_CONFIG[machine.volatility].weights;
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = random() * total;

  for (let i = 0; i < machine.symbols.length; i++) {
    roll -= weights[i];
    if (roll < 0) {
      return machine.symbols[i];
    }
  }
  return machine.symbols[machine.symbols.length - 1];
}

export function calculateWin(machine: Machine, result: string[], bet: number): SpinOutcome {
  const config = VOLATILITY_CONFIG[machine.volatility];
  const counts = new Map<string, number>();
  for (const symbol of result) {
    counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  }

  for (const [symbol, count] of counts) {
    if (count === REEL_COUNT) {
      const index = machine.symbols.indexOf(symbol);
      const win = Math.floor(bet * TRIPLE_MULTIPLIERS[index] * config.tripleFactor);
      return { result, win, kind: 'triple' };
    }
  }

  if ([...counts.values()].some((c) => c === 2)) {
    const win = Math.floor(bet * config.pairMultiplier);
    return { result, win, kind: win > 0 ? 'pair' : 'none' };
  }

  return { result, win: 0, kind: 'none' };
}

export function spin(machine: Machine, bet: number, random: () => number = Math.random): SpinOutcome {
  const result = Array.from({ length: REEL_COUNT }, () => pickSymbol(machine, random));
  return calculateWin(machine, result, bet);
}
