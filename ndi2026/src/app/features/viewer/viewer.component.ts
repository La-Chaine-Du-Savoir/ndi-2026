import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { CameraMode, CameraRig } from '../../core/three/camera-rig';
import { EngineService } from '../../core/three/engine.service';
import { ChipsService } from '../../services/chips.service';
import { Museum } from '../../three-objects/museum';
import { disposeObject } from '../../utils/dispose';
import { createMainScene } from './main.scene';

@Component({
  selector: 'app-viewer',
  imports: [],
  providers: [EngineService],
  templateUrl: './viewer.component.html',
})
export class ViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true })
  private readonly canvas?: ElementRef<HTMLCanvasElement>;

  readonly mode = signal<CameraMode>('follow');
  private rig?: CameraRig;
  private readonly chips = inject(ChipsService);
  private lastVisitCheck = 0;

  constructor(
    readonly engine: EngineService,
    private readonly zone: NgZone,
  ) {}

  ngAfterViewInit(): void {
    if (!this.canvas) return;
    const canvas = this.canvas.nativeElement;

    this.engine.init(canvas);
    const { actor, museum } = createMainScene(this.engine.scene);

    // Les listeners clavier/souris tournent hors zone Angular (pas de détection de changements à chaque touche)
    this.zone.runOutsideAngular(() => {
      this.rig = new CameraRig(
        this.engine.camera,
        canvas,
        actor,
        (x, z) => museum.isWalkable(x, z),
        museum.bounds,
      );
      this.rig.onModeChange = (m) => this.zone.run(() => this.mode.set(m));
    });

    this.engine.onUpdate((delta) => {
      this.rig?.update(delta);
      this.checkVisit(actor.position.x, actor.position.z, museum);
    });
  }

  /** Approcher une œuvre en 3D rapporte 1 jeton, une seule fois par œuvre */
  private checkVisit(x: number, z: number, museum: Museum): void {
    const now = performance.now();
    if (now - this.lastVisitCheck < 300) return; // inutile de tester à chaque image
    this.lastVisitCheck = now;

    const slot = museum.nearestSlot(x, z, 3);
    if (!slot) return;
    const key = 'museum:' + slot.exhibit.id;
    if (this.chips.hasEarned(key)) return;
    this.zone.run(() => this.chips.earnOnce(key, 1, `œuvre ${slot.exhibit.year} visitée`));
  }

  toggleCamera(): void {
    this.rig?.toggle();
  }

  ngOnDestroy(): void {
    this.rig?.dispose();
    disposeObject(this.engine.scene);
    this.engine.scene.clear();
    this.engine.destroy();
  }
}
