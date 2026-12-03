import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { CameraMode, CameraRig } from '../../core/three/camera-rig';
import { EngineService } from '../../core/three/engine.service';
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

    this.engine.onUpdate((delta) => this.rig?.update(delta));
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
