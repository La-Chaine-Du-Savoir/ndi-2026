import { AnimationAction, AnimationClip, AnimationMixer, Group, LoopOnce } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject } from '../utils/dispose';

const WALK_BASE_SPEED = 1.15; // m/s quand « Walk » joue à timeScale 1 et à l'échelle 1 (pieds sans glisse)
const FADE = 0.3; // durée des fondus entre animations (s)

export class Actor extends Group {
  /** Accélère l'animation ET le déplacement ensemble (2 ≈ 2,3 m/s à l'échelle 1) */
  walkTimeScale = 2;

  private mixer?: AnimationMixer;
  private idle?: AnimationAction;
  private walk?: AnimationAction;
  private jump?: AnimationAction; // optionnel : seulement si le .glb contient un clip « Jump »
  private current?: AnimationAction;
  private walking = false;
  private airborne = false;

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
    const jumpClip = AnimationClip.findByName(gltf.animations, 'Jump'); // optionnel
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

    if (jumpClip) {
      this.jump = this.mixer.clipAction(jumpClip);
      this.jump.setLoop(LoopOnce, 1);
      this.jump.clampWhenFinished = true; // garde la dernière pose jusqu'à l'atterrissage
    }

    this.refresh(); // joue l'animation correspondant à l'état actuel (idle au départ)
  }

  setWalking(on: boolean): void {
    this.walking = on;
    this.refresh();
  }

  /** true pendant un saut : joue le clip « Jump » s'il existe */
  setAirborne(on: boolean): void {
    this.airborne = on;
    this.refresh();
  }

  /**
   * Vitesse de déplacement actuelle (m/s), proportionnelle à la taille du personnage
   * (sinon les pieds glissent quand on l'agrandit). Au sol, elle suit le poids du clip
   * Walk pendant les fondus ; en l'air, elle est constante tant qu'on avance.
   */
  get walkSpeed(): number {
    const walk = this.walk;
    if (!walk) return 0;
    const full = WALK_BASE_SPEED * walk.timeScale * this.scale.y;
    if (this.airborne) return this.walking ? full : 0;
    return walk.isRunning() ? full * walk.getEffectiveWeight() : 0;
  }

  update(dt: number): void {
    this.mixer?.update(dt);
  }

  // Choisit l'animation selon l'état (saut > marche > repos) et fait un fondu vers elle
  private refresh(): void {
    const next = this.airborne && this.jump ? this.jump : this.walking ? this.walk : this.idle;
    if (!next || next === this.current) return;

    next.reset().play();
    this.current?.crossFadeTo(next, FADE, false);
    this.current = next;
  }
}
