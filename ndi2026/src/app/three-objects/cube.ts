import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';

export class Cube extends Mesh<BoxGeometry, MeshStandardMaterial> {
  constructor(size = 1.6) {
    super(
      new BoxGeometry(size, size, size),
      new MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45, metalness: 0.15 }),
    );
  }

  update(delta: number): void {
    this.rotation.x += delta * 0.45;
    this.rotation.y += delta * 0.75;
  }
}

