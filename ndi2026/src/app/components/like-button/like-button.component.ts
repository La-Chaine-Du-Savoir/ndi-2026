import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { LikesService } from '../../services/likes.service';
import { MuseumService } from '../../services/museum.service';

@Component({
  selector: 'app-like-button',
  template: `
    @if (likesService.available()) {
      <button
        type="button"
        (click)="onLike()"
        [attr.aria-label]="ariaLabel()"
        class="group inline-flex cursor-pointer items-center gap-2.5 border px-5 py-3 font-mono text-sm font-semibold tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        [class]="
          museumService.loreMode()
            ? 'border-abyss/30 bg-white/70 text-abyss hover:border-stamp hover:text-stamp focus-visible:outline-stamp'
            : 'border-mist/25 bg-white/[0.04] text-mist hover:border-lagoon hover:text-white focus-visible:outline-lagoon'
        "
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          class="h-4 w-4 transition-transform duration-150"
          [class]="heartClass()"
          [attr.fill]="hasLiked() ? 'currentColor' : 'none'"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
          />
        </svg>
        <span class="tabular-nums">{{ count() }}</span>
      </button>
    }
  `,
})
export class LikeButtonComponent implements OnInit {
  readonly likesService = inject(LikesService);
  readonly museumService = inject(MuseumService);
  private readonly destroyRef = inject(DestroyRef);

  readonly hasLiked = signal(false);
  readonly pulsing = signal(false);

  readonly count = computed(() => this.likesService.likes() ?? 0);
  readonly ariaLabel = computed(() => {
    const n = this.count();
    return `Aimer le musée (${n} ${n > 1 ? 'likes' : 'like'})`;
  });
  readonly heartClass = computed(() => {
    const color = this.museumService.loreMode()
      ? this.hasLiked()
        ? 'text-stamp'
        : 'text-abyss/70 group-hover:text-stamp'
      : this.hasLiked()
        ? 'text-rose-400'
        : 'text-lagoon group-hover:text-rose-400';
    return this.pulsing() ? `${color} scale-125` : color;
  });

  private pulseTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    const controller = new AbortController();
    this.destroyRef.onDestroy(() => {
      controller.abort();
      if (this.pulseTimer !== null) {
        clearTimeout(this.pulseTimer);
      }
    });
    void this.likesService.refresh(controller.signal);
  }

  onLike(): void {
    this.hasLiked.set(true);
    this.pulsing.set(true);
    if (this.pulseTimer !== null) {
      clearTimeout(this.pulseTimer);
    }
    this.pulseTimer = setTimeout(() => {
      this.pulsing.set(false);
      this.pulseTimer = null;
    }, 160);

    this.likesService.like();
  }
}
