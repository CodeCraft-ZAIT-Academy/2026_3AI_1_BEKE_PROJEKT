import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MachineService } from '../../services/machine.service';
import { Volatility } from '../../models/machine';

@Component({
  imports: [RouterLink],
  selector: 'app-machine-list',
  styleUrl: './machine-list.css',
  templateUrl: './machine-list.html',
})
export class MachineList {
  protected readonly machines = inject(MachineService).all;

  protected readonly volatilityLabel: Record<Volatility, string> = {
    low: 'Nízka',
    medium: 'Stredná',
    high: 'Vysoká',
  };
}
