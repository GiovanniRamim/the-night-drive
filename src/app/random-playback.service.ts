import { inject, Injectable, signal } from '@angular/core';
import { ViberatoCatalogService, ViberatoPlaybackService } from 'viberato-ui';

/** Adds a random mode to the library's playback. */
@Injectable()
export class RandomPlaybackService extends ViberatoPlaybackService {
  private readonly library = inject(ViberatoCatalogService);
  readonly random = signal(false);

  /** Also called by the library when a song ends. */
  override next(): void {
    const others = this.library.songs().filter((song) => song.id !== this.currentSong()?.id);
    if (this.random() && others.length) {
      this.play(others[Math.floor(Math.random() * others.length)]);
    } else {
      super.next();
    }
  }
}
