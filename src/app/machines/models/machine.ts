export type Volatility = 'low' | 'medium' | 'high';

/** Výplata ako násobok stávky. */
export interface SymbolPay {
  /** Prvé dva valce zľava rovnaké (tretí iný). 0 = neplatí. */
  pair: number;
  /** Všetky tri valce rovnaké. */
  triple: number;
}

export interface MachineColors {
  /** Farby pozadia automatu (gradient). */
  from: string;
  to: string;
  /** Zvýrazňujúca farba (žiara, rámik). */
  accent: string;
}

export interface Machine {
  id: number;
  name: string;
  theme: string;
  /** Symboly od najčastejšieho po najvzácnejší. */
  symbols: string[];
  /**
   * Počet výskytov každého symbolu na páse každého valca – `reels[valec][symbol]`.
   * Tieto čísla (3 × 6 = 18 neznámych) spolu s výplatnou tabuľkou určujú RTP automatu.
   */
  reels: number[][];
  /** Výplaty pre každý symbol, v rovnakom poradí ako `symbols`. */
  paytable: SymbolPay[];
  minBet: number;
  maxBet: number;
  volatility: Volatility;
  colors: MachineColors;
}

export const VOLATILITY_LABELS: Record<Volatility, string> = {
  low: 'nízka',
  medium: 'stredná',
  high: 'vysoká',
};
