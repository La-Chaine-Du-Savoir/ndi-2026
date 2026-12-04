import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TcgComponent } from './tcg.component';
import { TcgService } from '../../services/tcg.service';

describe('TcgComponent', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TcgComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders grouped demo card stacks and opens/closes the floating pack overlay on click', async () => {
    const fixture = TestBed.createComponent(TcgComponent);
    const component = fixture.componentInstance;
    const tcgService = TestBed.inject(TcgService);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Cartes à Collectionner');
    expect(compiled.textContent).toContain('Ouvrir le booster offert');
    expect(compiled.textContent).toContain('Les chances du casino');
    expect(compiled.textContent).toContain('2 raretés');

    const cardComponents = compiled.querySelectorAll('app-tcg-card');
    expect(cardComponents.length).toBe(5);
    expect(compiled.querySelectorAll('.tcg-metallic-rare').length).toBe(1);
    expect(compiled.querySelectorAll('.tcg-metallic-purple').length).toBe(1);
    expect(compiled.querySelectorAll('.tcg-metallic-gold').length).toBe(1);
    expect(compiled.querySelectorAll('.tcg-star-layer').length).toBe(1);
    expect(tcgService.totalOwnedCards()).toBe(6);

    const stackedItem = component.displayedGalleryItems().find((i) => i.card.id === 'tcg-005');
    expect(stackedItem).toBeDefined();
    if (stackedItem) {
      component.onGalleryCardClick(stackedItem);
      fixture.detectChanges();

      const overlay = compiled.querySelector('[aria-labelledby="pack-overlay-title"]');
      expect(overlay).not.toBeNull();
      expect(overlay?.querySelectorAll('app-tcg-card').length).toBe(2);

      (overlay as HTMLElement).click();
      fixture.detectChanges();
      expect(compiled.querySelector('[aria-labelledby="pack-overlay-title"]')).toBeNull();
    }
  });
});
