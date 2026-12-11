import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SlotSymbol } from '../../../shared/components/slot-symbol/slot-symbol';
import { HistoryService } from '../../services/history.service';
import { MachineService } from '../../../machines/services/machine.service';

@Component({
  imports: [DatePipe, RouterLink, SlotSymbol],
  selector: 'app-history-page',
  styleUrl: './history-page.css',
  templateUrl: './history-page.html',
})
export class HistoryPage {
  private readonly history = inject(HistoryService);
  private readonly machineService = inject(MachineService);

  protected readonly machines = this.machineService.all;

  /** 0 = all machines */
  protected readonly machineFilter = signal(0);

  protected readonly spins = computed(() => {
    const filter = this.machineFilter();
    const all = this.history.all();
    return filter === 0 ? all : all.filter((s) => s.machineId === filter);
  });

  protected readonly hasAnySpins = computed(() => this.history.all().length > 0);

  protected machineName(id: number): string {
    return this.machineService.getById(id)?.name ?? `Machine #${id}`;
  }

  protected onFilterChange(event: Event): void {
    this.machineFilter.set(Number((event.target as HTMLSelectElement).value));
  }
}
