import { Component, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { STARTING_CREDITS, WalletService } from '../../../shared/services/wallet.service';
import { HistoryService } from '../../../history/services/history.service';

type PendingAction = 'credits' | 'history' | 'all' | null;

@Component({
  imports: [NgTemplateOutlet],
  selector: 'app-settings-page',
  styleUrl: './settings-page.css',
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  protected readonly wallet = inject(WalletService);
  protected readonly history = inject(HistoryService);
  protected readonly startingCredits = STARTING_CREDITS;

  /** Akcia, ktorá čaká na potvrdenie druhým kliknutím. */
  protected readonly pending = signal<PendingAction>(null);
  protected readonly message = signal('');

  protected ask(action: Exclude<PendingAction, null>): void {
    this.message.set('');
    this.pending.set(action);
  }

  protected cancel(): void {
    this.pending.set(null);
  }

  protected confirm(): void {
    switch (this.pending()) {
      case 'credits':
        this.wallet.reset();
        this.message.set(`Kredity boli nastavené na ${STARTING_CREDITS} kr.`);
        break;
      case 'history':
        this.history.clear();
        this.message.set('História bola vymazaná.');
        break;
      case 'all':
        this.wallet.reset();
        this.history.clear();
        this.message.set('Hra bola resetovaná na začiatok.');
        break;
    }
    this.pending.set(null);
  }
}
