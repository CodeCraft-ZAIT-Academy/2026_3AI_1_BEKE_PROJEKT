export interface SymbolArt {
  src: string;
  label: string;
  /** Wide symbol (e.g. BAR) that gets more horizontal room. */
  wide?: boolean;
}

/**
 * Symbols drawn as images. Symbols that are not listed here are shown as emoji.
 * Classic symbols: Molly "Cougarmint" Willits, CC-BY 3.0 (see public/symbols/classic/CREDITS.txt).
 */
export const SYMBOL_ART: Record<string, SymbolArt> = {
  cherry: { src: 'symbols/classic/cherry.png', label: 'Cherry' },
  lemon: { src: 'symbols/classic/lemon.png', label: 'Lemon' },
  bar: { src: 'symbols/classic/bar.png', label: 'Bar', wide: true },
  melon: { src: 'symbols/classic/melon.png', label: 'Melon' },
  bell: { src: 'symbols/classic/bell.png', label: 'Bell' },
  seven: { src: 'symbols/classic/seven.png', label: 'Seven' },
};

/** Readable name of a symbol (for screen readers and the LED strip). */
export function symbolLabel(symbol: string): string {
  return SYMBOL_ART[symbol]?.label ?? symbol;
}
