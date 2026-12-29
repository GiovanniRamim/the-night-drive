import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DigitalDisplayComponent } from './digital-display.component';

/** A digital display whose columns light up with playback. An invisible range input handles seeking. */
@Component({
  selector: 'app-segment-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DigitalDisplayComponent],
  template: `
    <app-digital-display [progress]="progress()" [letterSize]="25" [borderColumns]="0" />
    <input
      type="range"
      aria-label="Seek"
      min="0"
      step="1"
      [max]="duration()"
      [value]="currentTime()"
      [disabled]="!duration()"
      (input)="seek.emit(+range.value)"
      #range
    />
  `,
  styles: `
    :host { position: relative; display: block; }
    :host:focus-within { outline: 2px solid var(--b-accent); outline-offset: 2px; }
    app-digital-display { padding: 0; }
    input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; appearance: none; }
    /* A thin thumb makes the clicked column match the seek position. */
    input::-webkit-slider-thumb { appearance: none; width: 1px; height: 100%; }
    input::-moz-range-thumb { width: 1px; height: 100%; border: 0; }
    input:disabled { cursor: default; }
  `,
})
export class SegmentProgressComponent {
  readonly currentTime = input(0);
  readonly duration = input(0);
  readonly seek = output<number>();

  readonly progress = computed(() =>
    this.duration() ? this.currentTime() / this.duration() : 0,
  );
}
