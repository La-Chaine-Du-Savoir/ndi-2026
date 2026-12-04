import { Injectable, signal } from '@angular/core';

interface LikesPayload {
  likes?: unknown;
}

@Injectable({
  providedIn: 'root',
})
export class LikesService {
  private readonly _likes = signal<number | null>(null);
  private readonly _available = signal<boolean>(false);
  private version = 0;

  readonly likes = this._likes.asReadonly();
  readonly available = this._available.asReadonly();

  async refresh(abortSignal?: AbortSignal): Promise<void> {
    const requestVersion = ++this.version;

    try {
      const response = await fetch('/api/likes', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: abortSignal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.includes('application/json')) {
        if (requestVersion === this.version && this._likes() === null) {
          this._available.set(false);
        }
        return;
      }

      const data = (await response.json()) as LikesPayload;
      if (abortSignal?.aborted || requestVersion !== this.version) {
        return;
      }

      if (typeof data?.likes === 'number' && Number.isFinite(data.likes)) {
        this._likes.set(data.likes);
        this._available.set(true);
      } else if (this._likes() === null) {
        this._available.set(false);
      }
    } catch {
      // Silencieux si le backend est indisponible ou si la requête est annulée.
      if (!abortSignal?.aborted && requestVersion === this.version && this._likes() === null) {
        this._available.set(false);
      }
    }
  }

  like(): void {
    if (!this._available()) {
      return;
    }

    // Invalide tout GET en cours pour ne pas écraser l'incrément optimiste.
    this.version++;
    this._likes.update((current) => (current ?? 0) + 1);
    void this.sendLike();
  }

  private async sendLike(): Promise<void> {
    try {
      const response = await fetch('/api/likes', {
        method: 'POST',
        keepalive: true,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        this.rollback();
      }
    } catch {
      this.rollback();
    }
  }

  private rollback(): void {
    this._likes.update((current) => (current !== null && current > 0 ? current - 1 : current));
  }
}
