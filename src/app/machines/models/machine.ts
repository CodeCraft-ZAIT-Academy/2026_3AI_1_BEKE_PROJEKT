export type Volatility = 'low' | 'medium' | 'high';

/** Payout as a multiple of the bet. */
export interface SymbolPay {
  /** First two reels from the left match (third differs). 0 = no payout. */
  pair: number;
  /** All three reels match. */
  triple: number;
}

export interface MachineColors {
  /** Cabinet paint colors (gradient). */
  from: string;
  to: string;
  /** Highlight color. */
  accent: string;
}

export interface Machine {
  id: number;
  name: string;
  theme: string;
  /** Symbols from the most common to the rarest. */
  symbols: string[];
  /**
   * How many times each symbol appears on each reel strip – `reels[reel][symbol]`.
   * These numbers (3 × 6 = 18 unknowns) together with the paytable determine the machine's RTP.
   */
  reels: number[][];
  /** Payouts for each symbol, in the same order as `symbols`. */
  paytable: SymbolPay[];
  minBet: number;
  maxBet: number;
  volatility: Volatility;
  colors: MachineColors;
}

export const VOLATILITY_LABELS: Record<Volatility, string> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
};
