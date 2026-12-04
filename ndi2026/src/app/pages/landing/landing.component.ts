import { Component, DestroyRef, ElementRef, effect, inject, untracked } from '@angular/core';
import { MuseumService } from '../../services/museum.service';
import { ChipsService } from '../../services/chips.service';
import { MUSEUM_WINGS, MuseumWing } from '../../data/museum.data';
import { LikeButtonComponent } from '../../components/like-button/like-button.component';

/** Temps de lecture d'un dossier (visible à 60 %) avant de gagner son jeton */
const READ_DELAY_MS = 1500;

@Component({
  selector: 'app-landing',
  standalone: true,
    imports: [LikeButtonComponent],
  templateUrl: './landing.component.html',
})
export class LandingComponent {
  readonly museumService = inject(MuseumService);
  readonly wings = MUSEUM_WINGS;

  private readonly chips = inject(ChipsService);
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  private observer?: IntersectionObserver;
  private readonly timers = new Map<Element, ReturnType<typeof setTimeout>>();

  constructor() {
    // En mode lore, chaque dossier lu (resté visible un moment) rapporte 1 jeton, une seule fois
    effect(() => {
      const lore = this.museumService.loreMode();
      this.museumService.filteredExhibits(); // la liste affichée change → on réobserve
      untracked(() => setTimeout(() => this.observeDossiers(lore)));
    });
    inject(DestroyRef).onDestroy(() => this.disconnect());
  }

  getWingLabel(wingId: MuseumWing): string {
    return this.wings.find((w) => w.id === wingId)?.label ?? wingId;
  }

  scrollToTimeline(): void {
    document.getElementById('timeline')?.scrollIntoView({ behavior: 'smooth' });
  }

  private observeDossiers(lore: boolean): void {
    this.disconnect();
    if (!lore || typeof IntersectionObserver === 'undefined') return;

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const id = el.dataset['years'];
          if (!id || this.chips.hasEarned('archive:' + id)) continue;

          if (entry.isIntersecting) {
            this.timers.set(
              el,
              setTimeout(() => this.chips.earnOnce('archive:' + id, 1, `dossier ${id} déclassifié`), READ_DELAY_MS),
            );
          } else {
            clearTimeout(this.timers.get(el));
            this.timers.delete(el);
          }
        }
      },
      { threshold: 0.6 },
    );
    this.host.querySelectorAll('[data-years]').forEach((el) => this.observer!.observe(el));
  }

  private disconnect(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
  }
}
