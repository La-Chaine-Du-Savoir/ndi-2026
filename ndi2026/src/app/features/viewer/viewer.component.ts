import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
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

  constructor(readonly engine: EngineService) {}

  ngAfterViewInit(): void {
    if (!this.canvas) return;

    this.engine.init(this.canvas.nativeElement);
    const cube = createMainScene(this.engine.scene);
    this.engine.onUpdate((delta) => cube.update(delta));
  }

  ngOnDestroy(): void {
    disposeObject(this.engine.scene);
    this.engine.scene.clear();
    this.engine.destroy();
  }
}

