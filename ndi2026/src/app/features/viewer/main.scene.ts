import { AmbientLight, Color, DirectionalLight, HemisphereLight, Scene } from 'three';
import { Actor } from '../../three-objects/actor';

export function createMainScene(scene: Scene): Actor {
  scene.background = new Color(0x1a2238);

  // Ambiance forte et uniforme
  scene.add(new HemisphereLight(0xffffff, 0xffffff, 2.2));
  scene.add(new AmbientLight(0xffffff, 1.2));

  // Principale : dessus, légèrement devant
  const top = new DirectionalLight(0xffffff, 3);
  top.position.set(0, 8, 3);
  scene.add(top);

  // Remplissages gauche et droite, côté caméra
  const left = new DirectionalLight(0xffffff, 2);
  left.position.set(-5, 2, 5);
  scene.add(left);

  const right = new DirectionalLight(0xffffff, 2);
  right.position.set(5, 2, 5);
  scene.add(right);

  const actor = new Actor();
  scene.add(actor);
  void actor.load('assets/models/antoine.glb');
  return actor;
}
