import { Component, computed, input } from '@angular/core';
import { SYMBOL_ART } from '../../../machines/data/symbol-art';

/** One reel symbol – an image if the symbol has artwork, otherwise the emoji itself. */
@Component({
  selector: 'app-slot-symbol',
  host: { '[class.wide]': 'art()?.wide' },
  template: `
    @if (art(); as a) {
      <img [src]="a.src" [alt]="a.label" draggable="false" />
    } @else {
      <span role="img" [attr.aria-label]="symbol()">{{ symbol() }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      width: 1.15em;
      height: 1em;
      line-height: 1;
      vertical-align: middle;
    }

    :host(.wide) {
      width: 1.7em;
    }

    :host(.wide) img {
      width: 100%;
    }

    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 0.04em 0.03em rgb(0 0 0 / 0.35));
    }
  `,
})
export class SlotSymbol {
  readonly symbol = input.required<string>();
  protected readonly art = computed(() => SYMBOL_ART[this.symbol()]);
}
