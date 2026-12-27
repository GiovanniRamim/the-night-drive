import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { csvSongLoader, provideViberatoMusicCatalog } from 'viberato-ui';

import { routes } from './app.routes';
import { provideAnimations } from '@angular/platform-browser/animations';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideAnimations(),
    provideViberatoMusicCatalog({ loadSongs: csvSongLoader('assets/songs.csv') })
  ]
};
