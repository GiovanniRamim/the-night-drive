import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

/** 7x7 icons drawn with the display's nodes. */
const ICONS = {
  random: ['....#..', '##..##.', '..#.###', '...#...', '..#.###', '##..##.', '....#..'],
  search: ['.###...', '#...#..', '#...#..', '#...#..', '.###...', '....##.', '.....##'],
  video: ['#######', '#.....#', '#.#...#', '#.###.#', '#.#...#', '#.....#', '#######'],
  thumbnail: ['#######', '#...#.#', '#.....#', '#.#...#', '#.##.##', '#######', '#######'],
  hidden: ['..###..', '.#...#.', '#.#.#.#', '#..#..#', '#.#.#.#', '.#...#.', '..###..'],
  repository: ['...###.', '...#..#', '...#...', '...#...', '.###...', '####...', '.##....'],
  queue: ['#####..', '.......', '#####..', '.......', '###..#.', '....###', '###..#.'],
  playlist: ['#.#####', '.......', '#.#####', '.......', '#.#####', '.......', '#.#####'],
  history: ['..###..', '.#.#.#.', '#..#..#', '#..####', '#.....#', '.#...#.', '..###..'],
  previous: ['#.....#', '#....##', '#..####', '#.#####', '#..####', '#....##', '#.....#'],
  play: ['.#.....', '.###...', '.####..', '.#####.', '.####..', '.###...', '.#.....'],
  pause: ['.##.##.', '.##.##.', '.##.##.', '.##.##.', '.##.##.', '.##.##.', '.##.##.'],
  stop: ['.......', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.......'],
  next: ['#.....#', '##....#', '####..#', '#####.#', '####..#', '##....#', '#.....#'],
};

export type DigitalIcon = keyof typeof ICONS;

/** 5x7 glyphs: one base-32 digit per row, each digit being a 5-bit mask. */
const GLYPHS: Record<string, string> = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'sihhhis', E: 'vgguggv', F: 'vgguggg',
  G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv',
  M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
  S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh',
  Y: 'hhha444', Z: 'v1248gv',
  '0': 'ehjlphe', '1': '4c4444e', '2': 'eh1248v', '3': 'v2421he', '4': '26aiv22',
  '5': 'vgu11he', '6': '68guhhe', '7': 'v124888', '8': 'ehhehhe', '9': 'ehhf12c',
  ' ': '0000000', '.': '00000cc', ',': '0000c48', "'": 'c480000', '"': 'aaa0000',
  '!': '4444404', '?': 'eh12404', '-': '000v000', '(': '2488842', ')': '8422248',
  ':': '0cc0cc0', '&': 'cik8lid', '/': '01248g0', '+': '044v440', '#': 'aavavaa',
  '[': 'e88888e', ']': 'e22222e', _: '000000v', '*': '04lel40',
};

const CHAR_COLUMNS = 6; // 5 for the glyph, 1 for spacing
const SCROLL_MS = 90;

@Component({
  selector: 'app-digital-display',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas
      #canvas
      role="img"
      [attr.aria-hidden]="icon() || progress() !== null ? 'true' : null"
      [attr.aria-label]="text()"
      [style.height]="fill() ? '100%' : (letterSize() * (bordered() ? 11 : 9)) / 7 + 'px'"
    ></canvas>
    @if (icon(); as name) {
      <button
        type="button"
        [title]="label() || name"
        [attr.aria-label]="label() || name"
        [attr.aria-pressed]="toggled()"
        (click)="press()"
      ></button>
    }`,
  styles: `
    :host {
      display: block;
      position: relative;
      min-width: 0;
      padding: var(--b-space);
    }
    canvas { display: block; width: 100%; }
    button { position: absolute; inset: 0; width: 100%; border: 0; background: transparent; cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--b-text); }
    button { -webkit-tap-highlight-color: transparent; }
    :host(.corner-box)::after {
      --line: linear-gradient(var(--b-text) 0 0);
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        var(--line) top left, var(--line) top right,
        var(--line) bottom left, var(--line) bottom right;
      background-size: 0.75rem 2px;
      background-repeat: no-repeat;
    }
    :host(.corner-box)::before {
      --line: linear-gradient(var(--b-text) 0 0);
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        var(--line) top left, var(--line) top right,
        var(--line) bottom left, var(--line) bottom right;
      background-size: 2px 0.75rem;
      background-repeat: no-repeat;
    }
  `,
  host: { '[class.corner-box]': 'cornerBox()' },
})
export class DigitalDisplayComponent {
  readonly text = input('');
  /** Letter height in pixels. Smaller letters fit more text. */
  readonly letterSize = input(24);
  /** Scrolls text that doesn't fit the panel. */
  readonly slideText = input(false, { transform: booleanAttribute });
  /** Negative display: the background nodes light up and the letters stay off. */
  readonly invert = input(false, { transform: booleanAttribute });
  /** Fills the container's height with nodes, keeping the letter size. */
  readonly fill = input(false, { transform: booleanAttribute });
  /** Blank node columns between the text and the left and right borders. */
  readonly borderColumns = input(1);
  /** Draws a bounding box bracket in each corner. */
  readonly cornerBox = input(false, { transform: booleanAttribute });
  /** Lights the outer ring of nodes around the content. */
  readonly bordered = input(false, { transform: booleanAttribute });
  /** Turns the display into a button showing this icon instead of text. */
  readonly icon = input<DigitalIcon>();
  /** Accessible name of the icon button. */
  readonly label = input('');
  /** Pressed state of a toggle button, announced to screen readers. */
  readonly toggled = input<boolean | null>(null);
  /** From 0 to 1. Turns the display into segments: one per node column, lit up to this point. */
  readonly progress = input<number | null>(null);
  readonly pressed = output<void>();
  /** True for a moment after a click, to invert the display. */
  private readonly flashing = signal(false);
  private flashTimer?: ReturnType<typeof setTimeout>;

  press(): void {
    clearTimeout(this.flashTimer);
    this.flashing.set(true);
    this.flashTimer = setTimeout(() => this.flashing.set(false), 150);
    this.pressed.emit();
  }

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private timer?: ReturnType<typeof setInterval>;
  private offset = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => this.show(this.text()));

    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.show(this.text()));
      observer.observe(this.canvas()!.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => clearInterval(this.timer));
  }

  /** Draws the text, scrolling it if enabled and wider than the panel. */
  private show(text: string): void {
    const slide = this.slideText();
    clearInterval(this.timer);
    this.timer = undefined;
    this.offset = 0;

    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;

    const icon = this.icon();
    const lit = icon ? this.iconColumns(icon) : this.toColumns(text);
    const columns = Math.floor(canvas.clientWidth / this.nodeSize(canvas)) - 2 * this.inset();
    this.draw(lit);

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!icon && slide && lit.length >= columns && !reducedMotion) {
      this.timer = setInterval(() => {
        this.offset = (this.offset + 1) % (lit.length + CHAR_COLUMNS * 3);
        this.draw(lit);
      }, SCROLL_MS);
    }
  }

  /** Converts the title into one 7-bit mask per dot column. */
  private toColumns(text: string): number[] {
    // Strip accents so that, for example, "Ö" is displayed as "O".
    const chars = [...text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()];
    return chars.flatMap((char) => {
      const rows = [...(GLYPHS[char] ?? GLYPHS['?'])].map((row) => parseInt(row, 32));
      return Array.from({ length: CHAR_COLUMNS }, (_, x) =>
        rows.reduce((mask, row, y) => mask | (((row >> (4 - x)) & (x < 5 ? 1 : 0)) << y), 0),
      );
    });
  }

  private iconColumns(icon: DigitalIcon): number[] {
    return Array.from({ length: 7 }, (_, x) =>
      ICONS[icon].reduce((mask, row, y) => mask | (Number(row[x] === '#') << y), 0),
    );
  }

  private nodeSize(canvas: HTMLCanvasElement): number {
    return this.fill()
      ? this.letterSize() / 7
      : canvas.clientHeight / (this.bordered() ? 11 : 9);
  }

  /** Blank columns on each side, leaving a gap inside the lit border. */
  private inset(): number {
    return this.bordered() ? Math.max(2, this.borderColumns()) : this.borderColumns();
  }

  private draw(lit: number[]): void {
    const canvas = this.canvas()?.nativeElement;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!context || !width || !height) return;

    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);

    // Fit a whole number of nodes to the canvas, so none are cut off at the edges.
    const size = this.nodeSize(canvas);
    const columns = Math.max(1, Math.round(width / size));
    const bordered = this.bordered();
    const rows = Math.max(bordered ? 11 : 7, Math.round(height / size));
    const stepX = width / columns;
    const stepY = height / rows;
    const top = Math.floor((rows - 7) / 2);
    const loop = lit.length + CHAR_COLUMNS * 3;
    const scrolling = this.timer !== undefined;
    const color = getComputedStyle(canvas).color;
    context.fillStyle = color;
    const invert = this.invert() !== this.flashing();
    const border = this.inset();
    const progress = this.progress();
    const segments = progress === null ? 0 : Math.round(progress * columns);

    for (let x = 0; x < columns; x++) {
      const index = x - border;
      const inside = index >= 0 && x < columns - border;
      const mask = progress !== null
        ? (x < segments ? 0b1111111 : 0)
        : this.icon()
        ? (lit[x - Math.floor((columns - lit.length) / 2)] ?? 0) // icons are centered
        : inside
          ? (lit[scrolling ? (index + this.offset) % loop : index] ?? 0)
          : 0;
      for (let y = 0; y < rows; y++) {
        const on = y >= top && y < top + 7 && ((mask >> (y - top)) & 1) === 1;
        const edge = bordered && (x === 0 || y === 0 || x === columns - 1 || y === rows - 1);
        context.globalAlpha = (on || edge) !== invert ? 1 : 0.12;
        // A proportional gap keeps small dots visible.
        context.fillRect(x * stepX, y * stepY, stepX * 0.8, stepY * 0.8);
      }
    }
  }
}
