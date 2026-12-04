import { Box3, Euler, MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three';

export type CameraMode = 'follow' | 'free';
type Walkable = (x: number, z: number) => boolean;

/** Ce que le rig attend du personnage (satisfait par Actor) */
export interface Walker extends Object3D {
  readonly walkSpeed: number;
  setWalking(on: boolean): void;
  setAirborne(on: boolean): void;
  update(dt: number): void;
}

const TURN_SPEED = 2; // rad/s : rotation d'Antoine (Q/D)
const U_TURN_SPEED = 6; // rad/s : vitesse du demi-tour (π ≈ 0,5 s)
const RECENTER_SPEED = 3; // plus grand = la caméra se replace plus vite derrière lui
const FREE_SPEED = 14; // vitesse de la freecam
const FOLLOW_DISTANCE = 3.5; // distance caméra → Antoine
const FOLLOW_PITCH = 0.3; // inclinaison de départ (rad) ≈ 17°
const LOOK_HEIGHT = 1.2; // pivot de la caméra à l'échelle 1 (multiplié par la taille d'Antoine)
const CAMERA_MARGIN = 0.5; // la caméra reste à cette distance des murs, du sol et du plafond

const GRAVITY = 24; // m/s²
const JUMP_VELOCITY = 7.5; // m/s : hauteur du saut = v² / (2g) ≈ 1,2
const JUMP_CAMERA_FOLLOW = 0.5; // part de la hauteur du saut que la caméra suit (0 = fixe, 1 = totalement)

const HANDLED = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'ShiftLeft',
  'ShiftRight',
]);

export class CameraRig {
  mode: CameraMode = 'follow';
  onModeChange?: (mode: CameraMode) => void;

  private readonly keys = new Set<string>();

  // Freecam
  private yaw = 0;
  private pitch = 0;

  // Caméra de suivi
  private followYaw = 0;
  private followPitch = FOLLOW_PITCH;

  // Demi-tour en cours : angle restant à parcourir (rad)
  private uTurnLeft = 0;

  // Saut : vitesse verticale d'Antoine (m/s)
  private velocityY = 0;

  private dragging = false;
  private readonly desired = new Vector3();
  private readonly look = new Vector3();
  private readonly move = new Vector3();
  private readonly limitMin = new Vector3();
  private readonly limitMax = new Vector3();

  constructor(
    private readonly camera: PerspectiveCamera,
    private readonly dom: HTMLElement,
    private readonly target: Walker, // Antoine
    private readonly walkable: Walkable, // collisions d'Antoine
    bounds: Box3, // volume intérieur du musée : la caméra n'en sort pas
  ) {
    camera.rotation.order = 'YXZ';
    this.limitMin.copy(bounds.min).addScalar(CAMERA_MARGIN);
    this.limitMax.copy(bounds.max).subScalar(CAMERA_MARGIN);
    this.followYaw = target.rotation.y + Math.PI; // départ : derrière Antoine

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);

    this.snapToTarget();
  }

  toggle(): void {
    this.setMode(this.mode === 'follow' ? 'free' : 'follow');
  }

  /** Lance un demi-tour (sans effet si un demi-tour est déjà en cours ou en freecam) */
  uTurn(): void {
    if (this.mode !== 'follow' || this.uTurnLeft > 0) return;
    this.uTurnLeft = Math.PI;
  }

  /** Lance un saut (sans effet en l'air ou en freecam) */
  jump(): void {
    if (this.mode !== 'follow' || this.target.position.y > 0 || this.velocityY > 0) return;
    this.velocityY = JUMP_VELOCITY;
  }

  setMode(mode: CameraMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.uTurnLeft = 0;
    if (mode === 'free') {
      const e = new Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
      this.pitch = e.x;
      this.yaw = e.y;
    }
    this.onModeChange?.(mode);
  }

  update(dt: number): void {
    dt = Math.min(dt, 0.1);
    if (this.mode === 'follow') {
      this.moveTarget(dt);
      this.applyVertical(dt);
      this.updateFollow(dt);
    } else {
      this.target.setWalking(false);
      this.applyVertical(dt); // un saut en cours se termine même si on passe en freecam
      this.updateFree(dt);
    }
    this.target.update(dt); // fait avancer l'animation (idle / walk / jump)
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.dom.removeEventListener('pointerdown', this.onPointerDown);
    this.dom.removeEventListener('pointermove', this.onPointerMove);
    this.dom.removeEventListener('pointerup', this.onPointerUp);
  }

  // --- Mode suivi : Z marche, Q/D tournent, S demi-tour, Espace saute ---

  /** Hauteur du pivot de la caméra, proportionnelle à la taille d'Antoine */
  private get pivotHeight(): number {
    return LOOK_HEIGHT * this.target.scale.y;
  }

  private axis(): { x: number; z: number } {
    const k = this.keys;
    return {
      x:
        (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) -
        (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
      z:
        (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0),
    };
  }

  private moveTarget(dt: number): void {
    const { x, z } = this.axis();

    this.target.setWalking(z < 0); // Z / ↑ : marcher
    this.target.rotation.y -= x * TURN_SPEED * dt; // Q/D : tourner

    // Demi-tour : Antoine pivote vers la droite jusqu'à avoir fait 180°
    if (this.uTurnLeft > 0) {
      const step = Math.min(this.uTurnLeft, U_TURN_SPEED * dt);
      this.target.rotation.y -= step;
      this.uTurnLeft -= step;
    }

    const speed = this.target.walkSpeed;
    if (speed <= 0) return;

    // Le modèle regarde vers +Z. Axes testés séparément : il glisse le long des murs.
    const stepDist = speed * dt;
    const dx = Math.sin(this.target.rotation.y) * stepDist;
    const dz = Math.cos(this.target.rotation.y) * stepDist;
    const p = this.target.position;
    if (this.walkable(p.x + dx, p.z)) p.x += dx;
    if (this.walkable(p.x, p.z + dz)) p.z += dz;
  }

  // Gravité et atterrissage (le sol est à y = 0)
  private applyVertical(dt: number): void {
    const p = this.target.position;
    if (p.y > 0 || this.velocityY > 0) {
      this.velocityY -= GRAVITY * dt;
      p.y += this.velocityY * dt;
      if (p.y <= 0) {
        p.y = 0;
        this.velocityY = 0;
      }
    }
    this.target.setAirborne(p.y > 0);
  }

  private followPosition(out: Vector3): Vector3 {
    const p = this.target.position;
    const dirX = Math.sin(this.followYaw);
    const dirZ = Math.cos(this.followYaw);
    const reach = FOLLOW_DISTANCE * Math.cos(this.followPitch);

    // On s'éloigne d'Antoine pas à pas : un mur sur le trajet rapproche la caméra
    let dist = reach;
    for (let d = 0.5; d <= reach; d += 0.25) {
      if (!this.walkable(p.x + dirX * d, p.z + dirZ * d)) {
        dist = Math.max(0.3, d - 0.25);
        break;
      }
    }
    const height = Math.sin(this.followPitch) * FOLLOW_DISTANCE; // reste haute même si on se rapproche
    // La caméra ne suit qu'une partie du saut ; le regard, lui, suit Antoine en entier
    return out.set(
      p.x + dirX * dist,
      p.y * JUMP_CAMERA_FOLLOW + this.pivotHeight + height,
      p.z + dirZ * dist,
    );
  }

  private updateFollow(dt: number): void {
    if (!this.dragging) {
      const goal = this.target.rotation.y + Math.PI; // derrière Antoine
      const diff = Math.atan2(Math.sin(goal - this.followYaw), Math.cos(goal - this.followYaw));
      this.followYaw += diff * (1 - Math.exp(-RECENTER_SPEED * dt));
    }

    this.followPosition(this.desired);
    this.camera.position.lerp(this.desired, 1 - Math.exp(-10 * dt));
    this.camera.position.clamp(this.limitMin, this.limitMax); // jamais au-dessus du plafond
    this.look.copy(this.target.position);
    this.look.y += this.pivotHeight;
    this.camera.lookAt(this.look);
  }

  private snapToTarget(): void {
    this.followPosition(this.camera.position);
    this.camera.position.clamp(this.limitMin, this.limitMax);
    this.look.copy(this.target.position);
    this.look.y += this.pivotHeight;
    this.camera.lookAt(this.look);
  }

  // --- Mode freecam ---

  private updateFree(dt: number): void {
    const { x, z } = this.axis();
    const up =
      (this.keys.has('Space') ? 1 : 0) -
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);

    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.move.set(x, 0, z);
    if (this.move.lengthSq() > 0) {
      this.move.normalize().applyEuler(this.camera.rotation);
      this.camera.position.addScaledVector(this.move, FREE_SPEED * dt);
    }
    this.camera.position.y += up * FREE_SPEED * dt;

    // La freecam reste dans le volume du musée (murs, sol et plafond)
    this.camera.position.clamp(this.limitMin, this.limitMax);
  }

  // --- Entrées ---

  private isTyping(e: KeyboardEvent): boolean {
    const t = e.target;
    return (
      t instanceof HTMLElement &&
      (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
    );
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (this.isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyC') {
      if (!e.repeat) this.toggle();
      return;
    }
    // S / ↓ : demi-tour (une seule fois par appui, uniquement en mode suivi)
    if ((e.code === 'KeyS' || e.code === 'ArrowDown') && !e.repeat) {
      this.uTurn();
    }
    // Espace : saut (en freecam, la touche fait monter la caméra)
    if (e.code === 'Space' && !e.repeat) {
      this.jump();
    }
    if (HANDLED.has(e.code)) {
      this.keys.add(e.code);
      e.preventDefault(); // évite le défilement de la page (flèches, espace)
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.keys.clear();
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.dragging = true;
    this.dom.setPointerCapture(e.pointerId);
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging) return;
    if (this.mode === 'free') {
      this.yaw -= e.movementX * 0.003;
      this.pitch = MathUtils.clamp(this.pitch - e.movementY * 0.003, -1.5, 1.5);
    } else {
      this.followYaw -= e.movementX * 0.005;
      this.followPitch = MathUtils.clamp(this.followPitch + e.movementY * 0.005, 0.05, 1.2);
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    this.dragging = false;
    this.dom.releasePointerCapture(e.pointerId);
  };
}
