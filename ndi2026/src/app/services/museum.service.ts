import { Injectable, computed, signal } from '@angular/core';
import { MUSEUM_EXHIBITS, MuseumWing } from '../data/museum.data';

@Injectable({
  providedIn: 'root'
})
export class MuseumService {
  // État réactif
  readonly loreMode = signal<boolean>(false);
  readonly selectedWing = signal<MuseumWing>('all');

  // Liste filtrée automatiquement
  readonly filteredExhibits = computed(() => {
    const wing = this.selectedWing();
    if (wing === 'all') return MUSEUM_EXHIBITS;
    return MUSEUM_EXHIBITS.filter((exhibit) => exhibit.wing === wing);
  });

  toggleLoreMode(): void {
    this.loreMode.update((current) => !current);
  }

  selectWing(wing: MuseumWing): void {
    this.selectedWing.set(wing);
  }
}