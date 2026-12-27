import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { csvSongLoader, provideViberatoMusicCatalog, ViberatoPlaybackService } from 'viberato-ui';

import { routes } from './app.routes';
import { RandomPlaybackService } from './random-playback.service';
import { provideAnimations } from '@angular/platform-browser/animations';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideAnimations(),
    provideViberatoMusicCatalog({ loadSongs: csvSongLoader('assets/songs.csv') }),
    RandomPlaybackService,
    { provide: ViberatoPlaybackService, useExisting: RandomPlaybackService }
  ]
};
