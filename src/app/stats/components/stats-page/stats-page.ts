import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SlotSymbol } from '../../../shared/components/slot-symbol/slot-symbol';
import { HistoryService } from '../../../history/services/history.service';
import { MachineService } from '../../../machines/services/machine.service';
import { summarize } from '../../utils/summarize';
import { computeParSheet } from '../../../machines/engine/slot-engine';

@Component({
  imports: [DecimalPipe, RouterLink, SlotSymbol],
  selector: 'app-stats-page',
  styleUrl: './stats-page.css',
  templateUrl: './stats-page.html',
})
export class StatsPage {
  private readonly history = inject(HistoryService);
  private readonly machineService = inject(MachineService);

  protected readonly overall = computed(() => summarize(this.history.all()));

  /** Summary for every machine that was played. Most played first. */
  protected readonly perMachine = computed(() => {
    const spins = this.history.all();
    return this.machineService
      .all()
      .map((machine) => ({
        machine,
        summary: summarize(spins.filter((s) => s.machineId === machine.id)),
        theoreticalRtp: computeParSheet(machine).rtp,
      }))
      .filter((row) => row.summary.spins > 0)
      .sort((a, b) => b.summary.spins - a.summary.spins);
  });
}
