import { Injectable, effect, signal } from '@angular/core';
import { Spin } from '../models/spin';
import { loadFromStorage, saveToStorage } from '../../shared/services/storage';

const STORAGE_KEY = 'lucky-reels.history';

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly spins = signal<Spin[]>(loadFromStorage<Spin[]>(STORAGE_KEY, []));

  /** Všetky spiny, najnovší prvý. */
  readonly all = this.spins.asReadonly();

  constructor() {
    effect(() => saveToStorage(STORAGE_KEY, this.spins()));
  }

  add(spin: Omit<Spin, 'id' | 'date'>): Spin {
    const record: Spin = {
      ...spin,
      id: Date.now(),
      date: new Date().toISOString(),
    };
    this.spins.update((list) => [record, ...list]);
    return record;
  }

  clear(): void {
    this.spins.set([]);
  }
}
