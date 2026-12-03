import { Component, inject } from '@angular/core';
import { MuseumService } from '../../services/museum.service';
import { MUSEUM_WINGS, MuseumWing } from '../../data/museum.data';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [],
  templateUrl: './landing.component.html',
})
export class LandingComponent {
  readonly museumService = inject(MuseumService);
  readonly wings = MUSEUM_WINGS;

  getWingLabel(wingId: MuseumWing): string {
    return this.wings.find((w) => w.id === wingId)?.label ?? wingId;
  }

  scrollToTimeline(): void {
    document.getElementById('timeline')?.scrollIntoView({ behavior: 'smooth' });
  }
}