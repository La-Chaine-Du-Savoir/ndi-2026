import { inject, Injectable, NgZone } from '@angular/core';
import { Clock, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

@Injectable()
export class EngineService {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.1, 100);
  readonly clock = new Clock();

  private readonly ngZone = inject(NgZone);
  renderer!: WebGLRenderer;
  private controls?: OrbitControls;
  private resizeObserver?: ResizeObserver;
  private animationFrameId?: number;
  private updateCallbacks: Array<(delta: number) => void> = [];

  init(canvas: HTMLCanvasElement): void {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.camera.position.set(4, 3, 6);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;

    const container = canvas.parentElement;
    if (container) {
      this.resizeObserver = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) return;
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
      });
      this.resizeObserver.observe(container);

      const { width, height } = container.getBoundingClientRect();
      if (width > 0 && height > 0) {
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
      }
    }

    this.ngZone.runOutsideAngular(() => this.animate());
  }

  onUpdate(callback: (delta: number) => void): void {
    this.updateCallbacks.push(callback);
  }

  destroy(): void {
    if (this.animationFrameId !== undefined) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
    this.updateCallbacks = [];
    this.renderer?.dispose();
  }

  private animate(): void {
    const delta = this.clock.getDelta();
    this.controls?.update();
    for (const callback of this.updateCallbacks) callback(delta);
    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = requestAnimationFrame(() => this.animate());
  }
}

