import { AmbientLight, Color, DirectionalLight, Scene } from 'three';
import { Cube } from '../../three-objects/cube';

export function createMainScene(scene: Scene): Cube {
  scene.background = new Color(0x1e293b);

  const cube = new Cube();
  cube.position.y = 0.5;
  scene.add(cube);

  scene.add(new AmbientLight(0xffffff, 1.4));

  const directionalLight = new DirectionalLight(0xffffff, 2.2);
  directionalLight.position.set(5, 8, 6);
  scene.add(directionalLight);

  return cube;
}
