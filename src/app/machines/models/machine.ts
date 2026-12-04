export type Volatility = 'low' | 'medium' | 'high';

export interface Machine {
  id: number;
  name: string;
  theme: string;
  symbols: string[];
  minBet: number;
  maxBet: number;
  volatility: Volatility;
}
