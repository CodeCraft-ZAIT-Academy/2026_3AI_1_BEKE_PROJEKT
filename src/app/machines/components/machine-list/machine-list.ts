import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SlotSymbol } from '../../../shared/components/slot-symbol/slot-symbol';
import { MachineService } from '../../services/machine.service';
import { VOLATILITY_LABELS } from '../../models/machine';
import { computeParSheet } from '../../engine/slot-engine';

@Component({
  imports: [RouterLink, DecimalPipe, SlotSymbol],
  selector: 'app-machine-list',
  styleUrl: './machine-list.css',
  templateUrl: './machine-list.html',
})
export class MachineList {
  private readonly machineService = inject(MachineService);

  protected readonly volatilityLabels = VOLATILITY_LABELS;

  protected readonly cards = computed(() =>
    this.machineService.all().map((machine) => ({ machine, par: computeParSheet(machine) })),
  );
}
