import { Component, DestroyRef, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MachineService } from '../../services/machine.service';
import { WalletService } from '../../../shared/services/wallet.service';
import { HistoryService } from '../../../history/services/history.service';
import { REEL_COUNT, SpinOutcome, TRIPLE_MULTIPLIERS, VOLATILITY_CONFIG, pickSymbol, spin } from '../../engine/slot-engine';

const SPIN_TICK_MS = 80;
const FIRST_REEL_STOP_MS = 700;
const NEXT_REEL_DELAY_MS = 350;

@Component({
  imports: [RouterLink],
  selector: 'app-machine-play',
  styleUrl: './machine-play.css',
  templateUrl: './machine-play.html',
})
export class MachinePlay {
  /** Parameter z URL /automat/:id */
  readonly id = input.required<string>();

  private readonly machineService = inject(MachineService);
  private readonly history = inject(HistoryService);
  protected readonly wallet = inject(WalletService);

  protected readonly machine = computed(() => this.machineService.getById(Number(this.id())));

  /** Stávka sa pri zmene automatu nastaví na jeho minimum. */
  protected readonly bet = linkedSignal(() => this.machine()?.minBet ?? 1);

  protected readonly reels = linkedSignal<string[]>(() => {
    const symbols = this.machine()?.symbols ?? [];
    return Array.from({ length: REEL_COUNT }, (_, i) => symbols[i] ?? '❔');
  });

  protected readonly spinning = signal(false);
  /** Koľko valcov sa už zastavilo počas aktuálneho spinu. */
  protected readonly stoppedReels = signal(REEL_COUNT);
  protected readonly lastOutcome = signal<SpinOutcome | null>(null);

  protected readonly canSpin = computed(
    () => !this.spinning() && this.wallet.canAfford(this.bet()),
  );

  protected readonly paytable = computed(() => {
    const machine = this.machine();
    if (!machine) {
      return [];
    }
    const factor = VOLATILITY_CONFIG[machine.volatility].tripleFactor;
    return machine.symbols
      .map((symbol, i) => ({ symbol, multiplier: TRIPLE_MULTIPLIERS[i] * factor }))
      .reverse();
  });

  protected readonly pairMultiplier = computed(() => {
    const machine = this.machine();
    return machine ? VOLATILITY_CONFIG[machine.volatility].pairMultiplier : 0;
  });

  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  protected changeBet(delta: number): void {
    const machine = this.machine();
    if (!machine || this.spinning()) {
      return;
    }
    const next = Math.min(machine.maxBet, Math.max(machine.minBet, this.bet() + delta));
    this.bet.set(next);
  }

  protected setBet(value: number): void {
    if (!this.spinning()) {
      this.bet.set(value);
    }
  }

  protected spin(): void {
    const machine = this.machine();
    const bet = this.bet();
    if (!machine || !this.canSpin() || !this.wallet.withdraw(bet)) {
      return;
    }

    const outcome = spin(machine, bet);
    this.spinning.set(true);
    this.stoppedReels.set(0);
    this.lastOutcome.set(null);

    // Kým sa valec nezastaví, strieda náhodné symboly.
    const ticker = setInterval(() => {
      const stopped = this.stoppedReels();
      this.reels.update((current) =>
        current.map((symbol, i) => (i < stopped ? symbol : pickSymbol(machine))),
      );
    }, SPIN_TICK_MS);
    this.timers.push(ticker);

    for (let i = 0; i < REEL_COUNT; i++) {
      const stopAt = FIRST_REEL_STOP_MS + i * NEXT_REEL_DELAY_MS;
      this.timers.push(
        setTimeout(() => {
          this.reels.update((current) => current.map((s, j) => (j === i ? outcome.result[i] : s)));
          this.stoppedReels.set(i + 1);
          if (i === REEL_COUNT - 1) {
            this.finishSpin(machine.id, bet, outcome);
          }
        }, stopAt),
      );
    }
  }

  private finishSpin(machineId: number, bet: number, outcome: SpinOutcome): void {
    this.clearTimers();
    this.wallet.deposit(outcome.win);
    this.history.add({ machineId, bet, result: outcome.result, win: outcome.win });
    this.lastOutcome.set(outcome);
    this.spinning.set(false);
  }

  private clearTimers(): void {
    for (const timer of this.timers) {
      clearTimeout(timer);
      clearInterval(timer);
    }
    this.timers = [];
  }
}
