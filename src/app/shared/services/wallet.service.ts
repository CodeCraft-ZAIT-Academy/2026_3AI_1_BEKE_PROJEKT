import { Injectable, computed, effect, signal } from '@angular/core';
import { loadFromStorage, saveToStorage } from './storage';

const STORAGE_KEY = 'lucky-reels.credits';
export const STARTING_CREDITS = 1000;

@Injectable({ providedIn: 'root' })
export class WalletService {
  private readonly credits = signal<number>(loadFromStorage(STORAGE_KEY, STARTING_CREDITS));

  readonly balance = this.credits.asReadonly();
  readonly isBroke = computed(() => this.credits() <= 0);

  constructor() {
    effect(() => saveToStorage(STORAGE_KEY, this.credits()));
  }

  canAfford(amount: number): boolean {
    return amount > 0 && amount <= this.credits();
  }

  /** Deducts the bet. Returns false if there are not enough credits. */
  withdraw(amount: number): boolean {
    if (!this.canAfford(amount)) {
      return false;
    }
    this.credits.update((c) => c - amount);
    return true;
  }

  deposit(amount: number): void {
    if (amount > 0) {
      this.credits.update((c) => c + amount);
    }
  }

  reset(): void {
    this.credits.set(STARTING_CREDITS);
  }
}
