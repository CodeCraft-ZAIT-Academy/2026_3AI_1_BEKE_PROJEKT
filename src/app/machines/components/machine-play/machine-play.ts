import { Component, DestroyRef, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SlotSymbol } from '../../../shared/components/slot-symbol/slot-symbol';
import { MachineService } from '../../services/machine.service';
import { WalletService } from '../../../shared/services/wallet.service';
import { HistoryService } from '../../../history/services/history.service';
import { Machine, VOLATILITY_LABELS } from '../../models/machine';
import { symbolLabel } from '../../data/symbol-art';
import {
  REEL_COUNT,
  SpinOutcome,
  computeParSheet,
  getStrips,
  spin,
  symbolAt,
  windowAt,
} from '../../engine/slot-engine';

/** How long the first reel spins and how much longer each next one spins (ms). */
const FIRST_REEL_MS = 1100;
const NEXT_REEL_MS = 420;
/** How many symbols pass the window of the first reel; each next reel passes a few more. */
const FIRST_REEL_TRAVEL = 16;
const NEXT_REEL_TRAVEL = 6;
/** A win from this multiplier up is celebrated as a "big win". */
const BIG_WIN_MULTIPLIER = 20;

type ReelPhase = 'idle' | 'ready' | 'rolling';

interface ReelView {
  /** Symbols on the strip, top to bottom. At rest these are exactly the 3 visible ones. */
  symbols: string[];
  phase: ReelPhase;
  durationMs: number;
}

@Component({
  imports: [RouterLink, DecimalPipe, SlotSymbol],
  selector: 'app-machine-play',
  styleUrl: './machine-play.css',
  templateUrl: './machine-play.html',
  host: {
    '[style.--from]': 'machine()?.colors?.from',
    '[style.--to]': 'machine()?.colors?.to',
    '(document:keydown.space)': 'onSpaceKey($event)',
  },
})
export class MachinePlay {
  /** Parameter from the URL /machine/:id */
  readonly id = input.required<string>();

  private readonly machineService = inject(MachineService);
  private readonly history = inject(HistoryService);
  protected readonly wallet = inject(WalletService);

  protected readonly machine = computed(() => this.machineService.getById(Number(this.id())));
  protected readonly par = computed(() => {
    const machine = this.machine();
    return machine ? computeParSheet(machine) : null;
  });

  /** When the machine changes, the bet is set to its minimum. */
  protected readonly bet = linkedSignal(() => this.machine()?.minBet ?? 1);

  protected readonly reels = linkedSignal<ReelView[]>(() => {
    const machine = this.machine();
    if (!machine) {
      return [];
    }
    return getStrips(machine).map((strip, i) => ({
      symbols: windowAt(strip, i * 7),
      phase: 'idle' as ReelPhase,
      durationMs: 0,
    }));
  });

  protected readonly spinning = signal(false);
  protected readonly lastOutcome = signal<SpinOutcome | null>(null);
  protected readonly lastWin = computed(() => (this.spinning() ? 0 : (this.lastOutcome()?.win ?? 0)));
  protected readonly bigWin = computed(
    () => !this.spinning() && (this.lastOutcome()?.multiplier ?? 0) >= BIG_WIN_MULTIPLIER,
  );

  protected readonly canSpin = computed(() => !this.spinning() && this.wallet.canAfford(this.bet()));

  /** Paytable rows, starting with the rarest symbol. */
  protected readonly paytable = computed(() => {
    const machine = this.machine();
    if (!machine) {
      return [];
    }
    return machine.symbols
      .map((symbol, i) => ({ symbol, ...machine.paytable[i], counts: machine.reels.map((r) => r[i]) }))
      .reverse();
  });

  protected readonly volatilityLabels = VOLATILITY_LABELS;
  protected readonly symbolLabel = symbolLabel;

  /** Bulbs around the machine sign. */
  protected readonly bulbs = Array.from({ length: 16 });

  protected readonly leverPulled = signal(false);

  /** Text on the LED strip below the reels. */
  protected readonly message = computed(() => {
    if (this.spinning()) {
      return 'Good luck!';
    }
    const outcome = this.lastOutcome();
    if (outcome && outcome.win > 0) {
      const label = this.bigWin() ? 'Big win' : 'Win';
      const count = outcome.kind === 'triple' ? 3 : 2;
      return `${label} ${outcome.win} · ${count}× ${symbolLabel(outcome.line[0])}`;
    }
    if (!this.wallet.canAfford(this.bet())) {
      return 'Not enough credits';
    }
    return outcome ? 'Try again' : 'Press Spin or pull the lever';
  });

  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  /** Whether a symbol on the payline is part of the winning combination. */
  protected isWinningCell(reelIndex: number, row: number): boolean {
    const outcome = this.lastOutcome();
    if (this.spinning() || row !== 1 || !outcome) {
      return false;
    }
    return outcome.kind === 'triple' || (outcome.kind === 'pair' && reelIndex < 2);
  }

  protected stripTransform(reel: ReelView): string {
    if (reel.phase !== 'ready') {
      return 'translateY(0)';
    }
    // At first the bottom of the strip (the previous result) is visible, then the strip rolls down.
    const shift = ((reel.symbols.length - 3) / reel.symbols.length) * 100;
    return `translateY(-${shift}%)`;
  }

  protected changeBet(delta: number): void {
    const machine = this.machine();
    if (!machine || this.spinning()) {
      return;
    }
    this.bet.set(Math.min(machine.maxBet, Math.max(machine.minBet, this.bet() + delta)));
  }

  protected setBet(value: number): void {
    const machine = this.machine();
    if (!machine || this.spinning() || !Number.isFinite(value)) {
      return;
    }
    this.bet.set(Math.min(machine.maxBet, Math.max(machine.minBet, Math.round(value))));
  }

  protected onSpaceKey(event: Event): void {
    const target = event.target as HTMLElement | null;
    // On buttons and form fields, let the space bar do what it normally does.
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }
    event.preventDefault();
    this.spin();
  }

  protected pullLever(): void {
    if (!this.canSpin()) {
      return;
    }
    this.leverPulled.set(true);
    this.spin();
    this.timers.push(setTimeout(() => this.leverPulled.set(false), 650));
  }

  protected spin(): void {
    const machine = this.machine();
    const bet = this.bet();
    if (!machine || !this.canSpin() || !this.wallet.withdraw(bet)) {
      return;
    }

    const outcome = spin(machine, bet);
    this.spinning.set(true);
    this.lastOutcome.set(null);

    // 1. Build a long strip: [new result, symbols passing by, old result].
    this.reels.update((current) =>
      current.map((reel, i) => this.buildRollingReel(machine, outcome, reel, i)),
    );

    // 2. After rendering, start the animation – the strip moves down and stops on the new result.
    this.timers.push(
      setTimeout(() => {
        this.reels.update((current) => current.map((reel) => ({ ...reel, phase: 'rolling' as ReelPhase })));
      }, 30),
    );

    // 3. When the last reel stops, settle the spin.
    const lastStop = 30 + FIRST_REEL_MS + (REEL_COUNT - 1) * NEXT_REEL_MS;
    this.timers.push(setTimeout(() => this.finishSpin(machine.id, bet, outcome), lastStop + 60));
  }

  private buildRollingReel(machine: Machine, outcome: SpinOutcome, reel: ReelView, i: number): ReelView {
    const strip = getStrips(machine)[i];
    const stop = outcome.stops[i];
    const travel = FIRST_REEL_TRAVEL + i * NEXT_REEL_TRAVEL;
    // Symbols follow in exactly the order they have on the real strip.
    const passing = Array.from({ length: travel + 3 }, (_, k) => symbolAt(strip, stop - 1 + k));
    const previous = reel.symbols.slice(-3);
    return {
      symbols: [...passing, ...previous],
      phase: 'ready',
      durationMs: FIRST_REEL_MS + i * NEXT_REEL_MS,
    };
  }

  private finishSpin(machineId: number, bet: number, outcome: SpinOutcome): void {
    this.clearTimers();
    this.reels.set(
      outcome.window.map((symbols) => ({ symbols, phase: 'idle' as ReelPhase, durationMs: 0 })),
    );
    this.wallet.deposit(outcome.win);
    this.history.add({ machineId, bet, result: outcome.line, win: outcome.win });
    this.lastOutcome.set(outcome);
    this.spinning.set(false);
  }

  private clearTimers(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers = [];
  }
}
