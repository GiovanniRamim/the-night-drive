import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

const SEGMENTS = 192;

/** A row of bars that light up with playback. An invisible range input handles seeking. */
@Component({
  selector: 'app-segment-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (segment of segments; track segment) {
      <span [class.lit]="segment < lit()"></span>
    }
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
    :host { position: relative; display: flex; justify-content: space-between; gap: 1px; height: 2rem; }
    :host:focus-within { outline: 2px solid var(--b-accent); outline-offset: 2px; }
    span { flex: 0 1 3px; background: var(--b-text); opacity: 0.12; }
    span.lit { opacity: 1; }
    input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    input:disabled { cursor: default; }
  `,
})
export class SegmentProgressComponent {
  readonly currentTime = input(0);
  readonly duration = input(0);
  readonly seek = output<number>();

  readonly segments = Array.from({ length: SEGMENTS }, (_, index) => index);
  readonly lit = computed(() =>
    this.duration() ? Math.round((this.currentTime() / this.duration()) * SEGMENTS) : 0,
  );
}
