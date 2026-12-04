import { Component, input } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-machine-play',
  styleUrl: './machine-play.css',
  templateUrl: './machine-play.html',
})
export class MachinePlay {
  readonly id = input.required<string>();
}
