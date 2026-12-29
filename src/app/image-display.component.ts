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
  signal,
  viewChild,
} from '@angular/core';
import { ImageDisplayService, ImageSource } from './image-display.service';

@Component({
  selector: 'app-image-display',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas role="img" [attr.aria-label]="label()"></canvas>`,
  styles: `
    :host { display: block; min-width: 0; padding: var(--b-space); }
    canvas { display: block; width: 100%; height: 0; }
  `,
})
export class ImageDisplayComponent {
  readonly source = input.required<ImageSource>();
  /** Accessible description of the image. */
  readonly label = input('');
  /** Node size in pixels. Smaller nodes show more detail. */
  readonly nodeSize = input(4);
  /** Negative display: dark pixels light up. */
  readonly invert = input(false, { transform: booleanAttribute });

  private readonly service = inject(ImageDisplayService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly image = signal<HTMLImageElement | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect((onCleanup) => {
      // Ignore a slow load if the source has changed in the meantime.
      let stale = false;
      onCleanup(() => (stale = true));
      this.image.set(null);
      this.service.load(this.source()).then(
        (image) => !stale && this.image.set(image),
        (error) => console.error('Could not load the image.', error),
      );
    });

    effect(() => this.render());

    afterNextRender(() => {
      // Redraw on width changes only, since drawing changes the height.
      let width = 0;
      const observer = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width === width) return;
        width = entry.contentRect.width;
        this.render();
      });
      observer.observe(this.canvas().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private render(): void {
    const canvas = this.canvas().nativeElement;
    const image = this.image();
    const nodeSize = this.nodeSize();
    const invert = this.invert();
    if (image) {
      this.service.draw(canvas, image, nodeSize, invert);
    } else {
      canvas.width = canvas.width; // clears the previous image
    }
  }
}
