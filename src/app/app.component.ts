import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RandomPlaybackService } from './random-playback.service';
import {
  GenericTableColumn,
  Song,
  ViberatoButtonComponent,
  ViberatoCatalogService,
  ViberatoCreatePlaylistDirective,
  ViberatoDeletePlaylistDirective,
  ViberatoGenericTableComponent,
  ViberatoLoaderComponent,
  ViberatoModalComponent,
  ViberatoNextSongDirective,
  ViberatoPanelComponent,
  ViberatoPlayPauseToggleButtonComponent,
  ViberatoPlaylistService,
  ViberatoPreviousSongDirective,
  ViberatoQueueService,
  ViberatoRemoveFromQueueDirective,
  ViberatoRemoveSongFromPlaylistDirective,
  ViberatoSearchForSongDirective,
  ViberatoSongsRecordService,
  ViberatoStopSongDirective,
  ViberatoYoutubeFrameComponent,
  ViberatoYoutubeService,
} from 'viberato-ui';
import { DigitalDisplayComponent, DigitalIcon } from './digital-display.component';
import { SegmentProgressComponent } from './segment-progress.component';

type Tab = 'Repository' | 'Queue' | 'Playlists' | 'Song records';

function formatTime(seconds: number): string {
  const total = Math.floor(seconds || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

@Component({
  selector: 'app-root',
  imports: [
    ViberatoButtonComponent,
    ViberatoCreatePlaylistDirective,
    ViberatoDeletePlaylistDirective,
    ViberatoGenericTableComponent,
    ViberatoLoaderComponent,
    ViberatoModalComponent,
    ViberatoNextSongDirective,
    ViberatoPanelComponent,
    ViberatoPlayPauseToggleButtonComponent,
    ViberatoPreviousSongDirective,
    ViberatoRemoveFromQueueDirective,
    ViberatoRemoveSongFromPlaylistDirective,
    ViberatoSearchForSongDirective,
    DigitalDisplayComponent,
    SegmentProgressComponent,
    ViberatoStopSongDirective,
    ViberatoYoutubeFrameComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  readonly catalog = inject(ViberatoCatalogService);
  readonly playback = inject(RandomPlaybackService);
  readonly searchOpen = signal(false);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  readonly playlists = inject(ViberatoPlaylistService);
  readonly queue = inject(ViberatoQueueService);
  readonly records = inject(ViberatoSongsRecordService);
  readonly youtube = inject(ViberatoYoutubeService);

  readonly tabs: Tab[] = ['Repository', 'Queue', 'Playlists', 'Song records'];
  readonly tabIcons: Record<Tab, DigitalIcon> = {
    Repository: 'repository',
    Queue: 'queue',
    Playlists: 'playlist',
    'Song records': 'history',
  };
  readonly tab = signal<Tab>('Repository');
  readonly displayTitle = computed(() => {
    const song = this.playback.currentSong();
    return song ? [song.artist, song.title].filter(Boolean).join(' - ') : '';
  });
  readonly displayTime = computed(
    () => `${formatTime(this.playback.currentTime())} - ${formatTime(this.playback.duration())}`
  );
  readonly query = signal('');
  readonly newName = signal('');
  readonly confirmId = signal('');
  readonly selectedId = signal('');
  readonly selected = computed(() =>
    this.playlists.playlists().find((p) => p.id === this.selectedId())
  );
  readonly columns: readonly GenericTableColumn<Song>[] = [
    { label: 'Title', value: (song) => song.title },
    { label: 'Artist', value: (song) => song.artist },
    { label: 'Year', value: (song) => song.year },
  ];

  constructor() {
    this.catalog.load();
    effect(() => this.searchInput()?.nativeElement.focus());
  }

  closeSearchOnBackdrop(event: Event): void {
    if (event.target === event.currentTarget) this.searchOpen.set(false);
  }
}
