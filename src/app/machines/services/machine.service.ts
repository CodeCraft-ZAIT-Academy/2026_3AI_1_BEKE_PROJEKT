import { Injectable, signal } from '@angular/core';
import { Machine } from '../models/machine';
import { MACHINES } from '../data/machines';

@Injectable({ providedIn: 'root' })
export class MachineService {
  private readonly machines = signal<Machine[]>(MACHINES);

  readonly all = this.machines.asReadonly();

  getById(id: number): Machine | undefined {
    return this.machines().find((m) => m.id === id);
  }
}
