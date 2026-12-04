import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LikesService } from '../../services/likes.service';
import { LikeButtonComponent } from './like-button.component';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('LikeButtonComponent', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LikeButtonComponent],
    }).compileComponents();

    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('reste silencieux et masqué si le serveur répond du HTML ou une 404 (hors backend)', async () => {
    fetchSpy.mockResolvedValue(
      new Response('<!doctype html><html></html>', {
        status: 404,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );

    const fixture = TestBed.createComponent(LikeButtonComponent);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    expect(TestBed.inject(LikesService).available()).toBe(false);
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('affiche les likes serveur et incrémente immédiatement au clic sans attendre POST', async () => {
    let resolvePost!: (resp: Response) => void;
    fetchSpy.mockImplementation((_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return new Promise<Response>((resolve) => {
          resolvePost = resolve;
        });
      }
      return Promise.resolve(jsonResponse({ likes: 42 }));
    });

    const fixture = TestBed.createComponent(LikeButtonComponent);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement | null;
    expect(button).not.toBeNull();
    expect(button?.textContent).toContain('42');

    // Clic -> incrément optimiste immédiat avant la fin du POST
    button?.click();
    fixture.detectChanges();
    expect(button?.textContent).toContain('43');

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/likes',
      expect.objectContaining({ method: 'POST', keepalive: true }),
    );

    resolvePost(jsonResponse({ likes: 43 }));
    await flushAsync();
    fixture.detectChanges();
    expect(button?.textContent).toContain('43');
  });

  it('rafraîchit le compteur à chaque remontage du composant (retour de route)', async () => {
    let serverCount = 10;
    fetchSpy.mockImplementation(() => Promise.resolve(jsonResponse({ likes: serverCount })));

    const first = TestBed.createComponent(LikeButtonComponent);
    first.detectChanges();
    await flushAsync();
    first.detectChanges();
    expect(first.nativeElement.querySelector('button')?.textContent).toContain('10');
    first.destroy();

    serverCount = 17;
    const second = TestBed.createComponent(LikeButtonComponent);
    second.detectChanges();
    await flushAsync();
    second.detectChanges();
    expect(second.nativeElement.querySelector('button')?.textContent).toContain('17');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    second.destroy();
  });

  it('reste silencieux et masqué en cas d’erreur réseau', async () => {
    fetchSpy.mockRejectedValue(new TypeError('Failed to fetch'));

    const fixture = TestBed.createComponent(LikeButtonComponent);
    fixture.detectChanges();
    await flushAsync();
    fixture.detectChanges();

    expect(TestBed.inject(LikesService).available()).toBe(false);
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
