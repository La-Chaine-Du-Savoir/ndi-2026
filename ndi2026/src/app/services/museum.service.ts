import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { MUSEUM_EXHIBITS, MuseumWing } from '../data/museum.data';
import { ChipsService } from './chips.service';

@Injectable({
  providedIn: 'root'
})
export class MuseumService {
  private readonly chips = inject(ChipsService);

  readonly loreMode = signal<boolean>(false);
  readonly selectedWing = signal<MuseumWing>('all');
  readonly warningModalOpen = signal<boolean>(false);
  private readonly hasAcceptedWarning = signal<boolean>(false);

  constructor() {
    // Pose data-lore sur <html> : active la variante Tailwind `lore:` dans toute l'appli
    effect(() => {
      if (typeof document !== 'undefined') {
        document.documentElement.toggleAttribute('data-lore', this.loreMode());
      }
    });
  }

  readonly filteredExhibits = computed(() => {
    const wing = this.selectedWing();
    if (wing === 'all') return MUSEUM_EXHIBITS;
    return MUSEUM_EXHIBITS.filter((exhibit) => exhibit.wing === wing);
  });

  toggleLoreMode(): void {
    if (!this.loreMode()) {
      if (this.hasAcceptedWarning()) {
        this.loreMode.set(true);
      } else {
        this.warningModalOpen.set(true);
      }
    } else {
      this.loreMode.set(false);
    }
  }

  confirmLoreMode(): void {
    this.hasAcceptedWarning.set(true);
    this.loreMode.set(true);
    this.chips.earnOnce('lore:first', 3, 'archives secrètes ouvertes');
    this.warningModalOpen.set(false);
  }

  cancelLoreMode(): void {
    this.warningModalOpen.set(false);
  }

  selectWing(wing: MuseumWing): void {
    this.selectedWing.set(wing);
  }
}