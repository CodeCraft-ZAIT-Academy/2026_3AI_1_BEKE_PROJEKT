import { describe, expect, it } from 'vitest';
import { MACHINES } from '../data/machines';
import { computeParSheet, evaluateLine, getStrips, spin, windowAt } from './slot-engine';

describe('slot engine', () => {
  it('every machine has an RTP between 95 % and 97 %', () => {
    for (const machine of MACHINES) {
      const par = computeParSheet(machine);
      expect(par.rtp).toBeGreaterThan(0.95);
      expect(par.rtp).toBeLessThan(0.97);
    }
  });

  it('a reel strip contains exactly the given symbol counts', () => {
    const machine = MACHINES[0];
    getStrips(machine).forEach((strip, reel) => {
      machine.symbols.forEach((symbol, i) => {
        expect(strip.filter((s) => s === symbol).length).toBe(machine.reels[reel][i]);
      });
    });
  });

  it('evaluates three of a kind, a left pair and a loss', () => {
    const machine = MACHINES[0];
    const [cherry, lemon, , , , seven] = machine.symbols;
    expect(evaluateLine(machine, [seven, seven, seven])).toEqual({ multiplier: 150, kind: 'triple' });
    expect(evaluateLine(machine, [cherry, cherry, lemon])).toEqual({ multiplier: 1, kind: 'pair' });
    expect(evaluateLine(machine, [lemon, cherry, cherry])).toEqual({ multiplier: 0, kind: 'none' });
  });

  it('the reel window wraps around the end of the strip', () => {
    expect(windowAt(['A', 'B', 'C', 'D'], 0)).toEqual(['D', 'A', 'B']);
    expect(windowAt(['A', 'B', 'C', 'D'], 3)).toEqual(['C', 'D', 'A']);
  });

  it('spin returns win = bet × multiplier for the stops', () => {
    const machine = MACHINES[1];
    const outcome = spin(machine, 4, () => 0);
    const strips = getStrips(machine);
    expect(outcome.line).toEqual(strips.map((s) => s[0]));
    expect(outcome.win).toBe(4 * outcome.multiplier);
  });
});
