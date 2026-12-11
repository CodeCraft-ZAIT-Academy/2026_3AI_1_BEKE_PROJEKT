import { Spin } from '../../history/models/spin';

export interface SpinSummary {
  spins: number;
  totalBet: number;
  totalWin: number;
  /** Výhry mínus stávky. */
  net: number;
  /** Koľko percent stávok sa vrátilo vo výhrach. */
  returnPercent: number;
  /** Počet spinov, kde výhra bola väčšia ako stávka. */
  winningSpins: number;
  winRatePercent: number;
  biggestWin: number;
}

export function summarize(spins: Spin[]): SpinSummary {
  const totalBet = spins.reduce((sum, s) => sum + s.bet, 0);
  const totalWin = spins.reduce((sum, s) => sum + s.win, 0);
  const winningSpins = spins.filter((s) => s.win > s.bet).length;

  return {
    spins: spins.length,
    totalBet,
    totalWin,
    net: totalWin - totalBet,
    returnPercent: totalBet > 0 ? (totalWin / totalBet) * 100 : 0,
    winningSpins,
    winRatePercent: spins.length > 0 ? (winningSpins / spins.length) * 100 : 0,
    biggestWin: spins.reduce((max, s) => Math.max(max, s.win), 0),
  };
}
