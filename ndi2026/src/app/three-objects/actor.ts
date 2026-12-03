import { AnimationAction, AnimationClip, AnimationMixer, Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject } from '../utils/dispose';

const WALK_BASE_SPEED = 1.15; // m/s quand « Walk » joue à timeScale 1 et à l'échelle 1 (pieds sans glisse)
const FADE = 0.3; // durée du fondu idle ↔ walk (s)

export class Actor extends Group {
  /** Accélère l'animation ET le déplacement ensemble (2 ≈ 2,3 m/s à l'échelle 1) */
  walkTimeScale = 2;

  private mixer?: AnimationMixer;
  private idle?: AnimationAction;
  private walk?: AnimationAction;
  private walking = false;

  async load(url: string): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;

    // Composant détruit pendant le chargement : on libère et on s'arrête
    if (!this.parent) {
      disposeObject(model);
      return;
    }
    this.add(model);

    const idleClip = AnimationClip.findByName(gltf.animations, 'Idle');
    const walkClip = AnimationClip.findByName(gltf.animations, 'Walk');
    if (!idleClip || !walkClip) {
      console.warn(
        '[Actor] clips Idle/Walk introuvables :',
        gltf.animations.map((a) => a.name),
      );
      return;
    }

    this.mixer = new AnimationMixer(model);
    this.idle = this.mixer.clipAction(idleClip);
    this.walk = this.mixer.clipAction(walkClip);
    this.walk.timeScale = this.walkTimeScale;
    this.idle.play();
  }

  setWalking(on: boolean): void {
    if (!this.idle || !this.walk || on === this.walking) return;
    this.walking = on;
    const [from, to] = on ? [this.idle, this.walk] : [this.walk, this.idle];
    to.reset().play();
    from.crossFadeTo(to, FADE, false);
  }

  /**
   * Vitesse de déplacement actuelle (m/s), proportionnelle au poids du clip Walk pendant le fondu
   * et à la taille du personnage (sinon les pieds glissent quand on l'agrandit).
   */
  get walkSpeed(): number {
    const walk = this.walk;
    if (!walk || !walk.isRunning()) return 0;
    return WALK_BASE_SPEED * walk.timeScale * walk.getEffectiveWeight() * this.scale.y;
  }

  update(dt: number): void {
    this.mixer?.update(dt);
  }
}
