import {
  Box3,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Texture,
  TextureLoader,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MUSEUM_EXHIBITS, MUSEUM_WINGS, MuseumExhibit, MuseumWing } from '../data/museum.data';
import { disposeObject } from '../utils/dispose';

export type WingId = Exclude<MuseumWing, 'all'>;

/** Un emplacement d'œuvre : un piédestal et un point d'accroche pour l'objet 3D */
export interface MuseumSlot {
  exhibit: MuseumExhibit;
  index: number; // rang chronologique global (0 = 2005)
  zoneId: WingId;
  base: Vector3; // position au sol du piédestal
  mount: Group; // groupe au sommet du piédestal : slot.mount.add(objet3D)
  label: Sprite; // étiquette icône + année
}

export interface MuseumZone {
  id: WingId;
  label: string;
  icon: string;
  color: number;
  center: Vector3;
  minX: number;
  maxX: number;
  slots: MuseumSlot[];
}

/** Réglages d'affichage d'un objet 3D posé sur un piédestal */
export interface ExhibitModelOptions {
  size?: number; // plus grande dimension de l'objet (défaut : EXHIBIT_SIZE)
  rotation?: [number, number, number]; // rotation en radians (x, y, z) pour orienter l'objet
}

interface WallRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
interface Solid {
  x: number;
  z: number;
  r: number;
}

/** Socle de secours (cylindres), remplacé par Piedestal.glb une fois chargé */
interface Pedestal {
  slot: MuseumSlot;
  parts: Mesh[];
  solid: Solid;
  accent: MeshStandardMaterial; // matériau coloré de l'aile
}

const WALL_H = 9; // hauteur des murs = hauteur du plafond
const WALL_T = 0.5;
const DEPTH = 30; // profondeur de la galerie (axe Z)
const HALF_D = DEPTH / 2;
const DOOR_WIDTH = 8; // portes entre les salles, centrées sur z = 0
const SLOT_SPACING = 4; // écart en X entre deux piédestaux consécutifs
const ROOM_PADDING = 5; // marge au début et à la fin de chaque salle
const SLOT_Z = 7; // les piédestaux alternent à z = -7 / +7
const PEDESTAL_R = 1; // rayon du socle de secours
const PEDESTAL_H = 1.2; // hauteur des piédestaux (le .glb est ramené à cette hauteur)
const EXHIBIT_SIZE = 1.2; // taille par défaut des objets posés sur les piédestaux

// Cadres suspendus au-dessus des piédestaux (Cadre.glb)
const FRAME_WIDTH = 2.4; // largeur du cadre (m)
const FRAME_CENTER_Y = 5.6; // hauteur du centre du cadre
const FRAME_TILT = 0.12; // inclinaison vers le bas (rad) pour mieux voir depuis le sol
const FRAME_BACK = 0; // recul vers le mur du fond (0 = juste au-dessus du piédestal)
const FRAME_CABLES = true; // deux câbles qui montent au plafond
/**
 * Zone de l'écran dans Cadre.glb, mesurée sur le modèle (unités du .glb) :
 * l'écran est un renfoncement sur la face -X, en retrait des bords de la coque.
 */
const SCREEN_INSET = { depth: 0.05, top: 0.088, bottom: 0.087, side: 0.058 };

const WALL_COLOR = 0x2b5cb0; // bleu des murs
const CEILING_COLOR = 0x1b2f5c; // bleu nuit du plafond

const WING_COLORS: Record<WingId, number> = {
  reliques: 0xf59e0b, // ambre
  tech: 0x38bdf8, // bleu clair
  ecologie: 0x34d399, // vert
  spatial: 0xd946ef, // fuchsia
};

export class Museum extends Group {
  readonly zones: MuseumZone[] = [];
  readonly slots: MuseumSlot[] = []; // triés par ordre chronologique
  readonly minX: number;
  readonly maxX: number;
  readonly start: Vector3; // point d'apparition d'Antoine
  readonly bounds: Box3; // volume intérieur du musée (sol → plafond)

  private readonly wallMaterial = new MeshStandardMaterial({ color: WALL_COLOR, roughness: 0.9 });
  private readonly stoneMaterial = new MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.8 });
  private readonly wallRects: WallRect[] = [];
  private readonly solids: Solid[] = [];
  private readonly pedestals: Pedestal[] = [];

  constructor() {
    super();

    // Ailes dans l'ordre de leur première œuvre (donc chronologique)
    const firstIndex = (id: WingId) => MUSEUM_EXHIBITS.findIndex((e) => e.wing === id);
    const wings = MUSEUM_WINGS.filter(
      (w): w is { id: WingId; label: string; icon: string } => w.id !== 'all',
    )
      .filter((w) => firstIndex(w.id) >= 0)
      .sort((a, b) => firstIndex(a.id) - firstIndex(b.id));

    const rooms = wings.map((wing) => {
      const exhibits = MUSEUM_EXHIBITS.filter((e) => e.wing === wing.id); // ordre chronologique du fichier
      return { wing, exhibits, length: exhibits.length * SLOT_SPACING + 2 * ROOM_PADDING };
    });

    // Galerie centrée sur l'origine, qui s'étend le long de X
    const total = rooms.reduce((sum, r) => sum + r.length, 0);
    this.minX = -total / 2;
    this.maxX = total / 2;
    this.start = new Vector3(this.minX + 7, 0, 0);
    this.bounds = new Box3(
      new Vector3(this.minX, 0, -HALF_D),
      new Vector3(this.maxX, WALL_H, HALF_D),
    );

    this.buildOuterWalls();
    this.buildCeiling();

    let x = this.minX;
    rooms.forEach((room, i) => {
      this.buildZone(room.wing, room.exhibits, x, room.length);
      x += room.length;
      if (i < rooms.length - 1) this.addPartition(x);
    });

    this.slots.sort((a, b) => a.index - b.index);
  }

  /**
   * Charge Piedestal.glb et remplace les socles de secours par des clones du modèle.
   * À appeler après avoir ajouté le musée à la scène.
   */
  async loadPedestals(url: string): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(url).catch(() => null);
    if (!gltf) {
      console.warn(`[Museum] ${url} introuvable : socles de secours conservés`);
      return;
    }

    // Musée détruit pendant le chargement : on libère et on s'arrête
    if (!this.parent) {
      disposeObject(gltf.scene);
      return;
    }

    // Modèle centré en XZ, posé à y = 0, ramené à PEDESTAL_H de haut
    const model = gltf.scene;
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    console.info(
      '[Museum] taille native du piédestal :',
      size.x.toFixed(2),
      size.y.toFixed(2),
      size.z.toFixed(2),
    );

    model.position.set(-center.x, -box.min.y, -center.z);
    const template = new Group();
    template.add(model);

    const k = PEDESTAL_H / size.y;
    template.scale.setScalar(k);
    const radius = (Math.max(size.x, size.z) * k) / 2; // empreinte au sol, pour les collisions

    for (const p of this.pedestals) {
      const { x, z } = p.slot.base;

      const instance = template.clone(true);
      instance.position.set(x, 0, z);
      instance.rotation.y = z < 0 ? 0 : Math.PI; // fait face au centre de la galerie
      this.add(instance);

      // Anneau lumineux au sol : garde la couleur de l'aile
      const ring = new Mesh(new RingGeometry(radius + 0.15, radius + 0.45, 48), p.accent);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.02, z);
      this.add(ring);

      p.slot.mount.position.y = PEDESTAL_H + 0.02;
      p.solid.r = radius;

      for (const part of p.parts) {
        this.remove(part);
        part.geometry.dispose();
      }
    }
    this.stoneMaterial.dispose();
    this.pedestals.length = 0;
  }

  /**
   * Charge un objet 3D et le pose au sommet du piédestal d'une œuvre : centré, posé dessus,
   * ramené à la taille demandée. L'étiquette d'année remonte au-dessus de l'objet.
   */
  async loadExhibitModel(
    exhibitId: string,
    url: string,
    options: ExhibitModelOptions = {},
  ): Promise<void> {
    const slot = this.slotById(exhibitId);
    if (!slot) {
      console.warn(
        `[Museum] aucune œuvre « ${exhibitId} » pour ${url}. Identifiants valides :`,
        this.slots.map((s) => s.exhibit.id),
      );
      return;
    }

    const gltf = await new GLTFLoader().loadAsync(url).catch(() => null);
    if (!gltf) {
      console.warn(`[Museum] ${url} introuvable`);
      return;
    }

    // Musée détruit pendant le chargement : on libère et on s'arrête
    if (!this.parent) {
      disposeObject(gltf.scene);
      return;
    }

    // On oriente d'abord, puis on mesure : le centrage et la pose tiennent compte de la rotation
    const model = gltf.scene;
    model.rotation.set(...(options.rotation ?? [0, 0, 0]));
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    console.info(
      `[Museum] ${url} : taille native`,
      size.x.toFixed(2),
      size.y.toFixed(2),
      size.z.toFixed(2),
    );

    model.position.set(-center.x, -box.min.y, -center.z); // centré en XZ, base posée sur le piédestal

    const holder = new Group();
    holder.add(model);
    const k = (options.size ?? EXHIBIT_SIZE) / Math.max(size.x, size.y, size.z);
    holder.scale.setScalar(k);
    slot.mount.add(holder);

    // L'étiquette passe au-dessus de l'objet s'il est plus haut qu'elle
    const top = PEDESTAL_H + 0.1 + size.y * k;
    slot.label.position.y = Math.max(slot.label.position.y, top + 0.8);
  }

  /**
   * Suspend un cadre (Cadre.glb) au-dessus de chaque piédestal, avec son image.
   * `imageUrl(n)` donne l'image du piédestal n (1 = première œuvre chronologique).
   * Une image manquante laisse simplement l'écran éteint.
   */
  async loadFrames(modelUrl: string, imageUrl: (pedestalNumber: number) => string): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(modelUrl).catch(() => null);
    if (!gltf) {
      console.warn(`[Museum] ${modelUrl} introuvable : pas de cadres`);
      return;
    }
    if (!this.parent) {
      disposeObject(gltf.scene);
      return;
    }

    // Modèle centré sur l'origine
    const model = gltf.scene;
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.set(-center.x, -center.y, -center.z);

    // L'écran : un plan dans le renfoncement, face à -X (repère du modèle)
    const screenW = size.z - 2 * SCREEN_INSET.side;
    const screenH = size.y - SCREEN_INSET.top - SCREEN_INSET.bottom;
    const screenX = -size.x / 2 + SCREEN_INSET.depth - 0.002; // juste devant le fond du renfoncement
    const screenY = (SCREEN_INSET.bottom - SCREEN_INSET.top) / 2;

    const k = FRAME_WIDTH / size.z; // le cadre fait FRAME_WIDTH de large
    const frameH = size.y * k;

    const loader = new TextureLoader();
    const cableGeometry = new CylinderGeometry(0.012, 0.012, 1, 6);
    const cableMaterial = new MeshStandardMaterial({ color: 0x111827, metalness: 0.8, roughness: 0.4 });

    for (const slot of this.slots) {
      const n = slot.index + 1;
      const { x, z } = slot.base;

      // Position dans la salle, face au centre de l'allée (z = 0)
      const holder = new Group();
      holder.position.set(x, FRAME_CENTER_Y, z + Math.sign(z) * FRAME_BACK);
      holder.rotation.y = z < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.add(holder);

      // Cadre + écran, légèrement inclinés vers le bas
      const tilt = new Group();
      tilt.rotation.z = FRAME_TILT;
      tilt.scale.setScalar(k);
      tilt.add(model.clone(true));
      holder.add(tilt);

      const screenMaterial = new MeshBasicMaterial({ color: 0x0a0c6b, toneMapped: false });
      const screen = new Mesh(new PlaneGeometry(screenW, screenH), screenMaterial);
      screen.rotation.y = -Math.PI / 2; // face à -X, comme le renfoncement
      screen.position.set(screenX, screenY, 0);
      tilt.add(screen);

      if (FRAME_CABLES) {
        const length = WALL_H - (FRAME_CENTER_Y + frameH / 2);
        for (const side of [-1, 1]) {
          const cable = new Mesh(cableGeometry, cableMaterial);
          cable.scale.y = length;
          cable.position.set(0, frameH / 2 + length / 2, side * FRAME_WIDTH * 0.35);
          holder.add(cable);
        }
      }

      const url = imageUrl(n);
      loader
        .loadAsync(url)
        .then((texture) => {
          if (!this.parent) {
            texture.dispose();
            return;
          }
          texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = 8; // reste net vu de biais
          coverFit(texture, screenW / screenH);
          screenMaterial.map = texture;
          screenMaterial.color.set(0xffffff);
          screenMaterial.needsUpdate = true;
        })
        .catch(() => console.warn(`[Museum] image du piédestal ${n} introuvable : ${url}`));
    }
  }

  zoneById(id: WingId): MuseumZone | undefined {
    return this.zones.find((z) => z.id === id);
  }

  /** Salle dans laquelle se trouve la position x */
  zoneAt(x: number): MuseumZone | undefined {
    return this.zones.find((z) => x >= z.minX && x < z.maxX);
  }

  slotById(exhibitId: string): MuseumSlot | undefined {
    return this.slots.find((s) => s.exhibit.id === exhibitId);
  }

  /** Piédestal le plus proche (dans un rayon maxDist), pour déclencher une interaction */
  nearestSlot(x: number, z: number, maxDist = 3): MuseumSlot | undefined {
    let best: MuseumSlot | undefined;
    let bestDist = maxDist;
    for (const slot of this.slots) {
      const d = Math.hypot(slot.base.x - x, slot.base.z - z);
      if (d < bestDist) {
        bestDist = d;
        best = slot;
      }
    }
    return best;
  }

  /** Collision simple : false si la position (avec un rayon) touche un mur, un piédestal ou sort du musée */
  isWalkable(x: number, z: number, radius = 0.8): boolean {
    if (x < this.minX + radius || x > this.maxX - radius || Math.abs(z) > HALF_D - radius)
      return false;
    if (
      this.wallRects.some(
        (r) =>
          x > r.minX - radius && x < r.maxX + radius && z > r.minZ - radius && z < r.maxZ + radius,
      )
    )
      return false;
    return !this.solids.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + radius);
  }

  // --- Murs et plafond ---

  // Mur axé sur X ou Z, défini par ses deux extrémités
  private addWall(x1: number, z1: number, x2: number, z2: number): void {
    const t = WALL_T / 2;
    this.wallRects.push({
      minX: Math.min(x1, x2) - t,
      maxX: Math.max(x1, x2) + t,
      minZ: Math.min(z1, z2) - t,
      maxZ: Math.max(z1, z2) + t,
    });

    const dx = x2 - x1;
    const dz = z2 - z1;
    const wall = new Mesh(new BoxGeometry(Math.hypot(dx, dz), WALL_H, WALL_T), this.wallMaterial);
    wall.position.set((x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2);
    wall.rotation.y = -Math.atan2(dz, dx);
    this.add(wall);
  }

  private buildOuterWalls(): void {
    const e = WALL_T / 2; // dépasse un peu pour fermer les coins
    this.addWall(this.minX - e, -HALF_D, this.maxX + e, -HALF_D); // côté -Z
    this.addWall(this.minX - e, HALF_D, this.maxX + e, HALF_D); // côté +Z
    this.addWall(this.minX, -HALF_D - e, this.minX, HALF_D + e); // bout de gauche
    this.addWall(this.maxX, -HALF_D - e, this.maxX, HALF_D + e); // bout de droite
  }

  // Plafond d'un seul tenant. Une seule face (vers le bas) : visible de l'intérieur seulement.
  private buildCeiling(): void {
    const ceiling = new Mesh(
      new PlaneGeometry(this.maxX - this.minX + WALL_T, DEPTH + WALL_T),
      new MeshStandardMaterial({ color: CEILING_COLOR, roughness: 1 }),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set((this.minX + this.maxX) / 2, WALL_H, 0);
    this.add(ceiling);
  }

  // Cloison entre deux salles, avec une porte au centre
  private addPartition(x: number): void {
    this.addWall(x, -HALF_D, x, -DOOR_WIDTH / 2);
    this.addWall(x, DOOR_WIDTH / 2, x, HALF_D);
  }

  // --- Salles et piédestaux ---

  private buildZone(
    wing: { id: WingId; label: string; icon: string },
    exhibits: MuseumExhibit[],
    x0: number,
    length: number,
  ): void {
    const color = WING_COLORS[wing.id];
    const cx = x0 + length / 2;

    const zone: MuseumZone = {
      id: wing.id,
      label: wing.label,
      icon: wing.icon,
      color,
      center: new Vector3(cx, 0, 0),
      minX: x0,
      maxX: x0 + length,
      slots: [],
    };
    this.zones.push(zone);

    // Sol teinté
    const floor = new Mesh(
      new PlaneGeometry(length, DEPTH),
      new MeshStandardMaterial({
        color: new Color(0x1e2433).lerp(new Color(color), 0.25),
        roughness: 1,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, 0);
    this.add(floor);

    // Deux lumières par salle, teintées à la couleur de l'aile, sous le plafond
    const lightColor = new Color(color).lerp(new Color(0xffffff), 0.6);
    for (const f of [0.25, 0.75]) {
      const light = new PointLight(lightColor, 130, 40, 2);
      light.position.set(x0 + length * f, WALL_H - 1, 0);
      this.add(light);
    }

    // Titre de la salle, flottant au centre
    const title = this.createLabel(`${wing.icon} ${wing.label}`, color, 1024, 20);
    title.position.set(cx, WALL_H - 2.5, 0);
    this.add(title);

    // Piédestaux : un par œuvre, dans l'ordre chronologique, en zigzag
    const accent = new MeshStandardMaterial({
      color,
      roughness: 0.4,
      emissive: color,
      emissiveIntensity: 0.25,
    });
    exhibits.forEach((exhibit, i) => {
      const x = x0 + ROOM_PADDING + SLOT_SPACING * (i + 0.5);
      const z = (i % 2 === 0 ? -1 : 1) * SLOT_Z;
      zone.slots.push(this.addPedestal(zone, exhibit, x, z, color, accent));
    });
  }

  private addPedestal(
    zone: MuseumZone,
    exhibit: MuseumExhibit,
    x: number,
    z: number,
    color: number,
    accent: MeshStandardMaterial,
  ): MuseumSlot {
    // Socle de secours, remplacé par Piedestal.glb dans loadPedestals()
    const body = new Mesh(
      new CylinderGeometry(PEDESTAL_R, PEDESTAL_R * 1.1, PEDESTAL_H, 32),
      this.stoneMaterial,
    );
    body.position.set(x, PEDESTAL_H / 2, z);
    this.add(body);

    const cap = new Mesh(
      new CylinderGeometry(PEDESTAL_R * 1.15, PEDESTAL_R * 1.15, 0.1, 32),
      accent,
    );
    cap.position.set(x, PEDESTAL_H + 0.05, z);
    this.add(cap);

    // Point d'accroche de l'œuvre
    const mount = new Group();
    mount.position.set(x, PEDESTAL_H + 0.1, z);
    this.add(mount);

    // Étiquette : icône + année
    const label = this.createLabel(`${exhibit.icon} ${exhibit.year}`, color, 512, 5);
    label.position.set(x, PEDESTAL_H + 1.8, z);
    this.add(label);

    const solid: Solid = { x, z, r: PEDESTAL_R * 1.15 };
    this.solids.push(solid);

    const slot: MuseumSlot = {
      exhibit,
      index: MUSEUM_EXHIBITS.indexOf(exhibit),
      zoneId: zone.id,
      base: new Vector3(x, 0, z),
      mount,
      label,
    };
    this.slots.push(slot);
    this.pedestals.push({ slot, parts: [body, cap], solid, accent });
    return slot;
  }

  // Étiquette flottante, toujours face à la caméra
  private createLabel(
    text: string,
    color: number,
    canvasWidth: number,
    worldWidth: number,
  ): Sprite {
    const height = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `#${new Color(color).getHexString()}`;
    ctx.fillText(text, canvasWidth / 2, height / 2);

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const sprite = new Sprite(
      new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
    );
    sprite.scale.set(worldWidth, (worldWidth * height) / canvasWidth, 1);
    return sprite;
  }
}

/** Recadre la texture pour remplir l'écran sans la déformer (équivalent de object-fit: cover) */
function coverFit(texture: Texture, targetAspect: number): void {
  const image = texture.image as { width: number; height: number } | undefined;
  if (!image?.width || !image?.height) return;
  const aspect = image.width / image.height;
  if (aspect > targetAspect) {
    texture.repeat.set(targetAspect / aspect, 1);
    texture.offset.set((1 - texture.repeat.x) / 2, 0);
  } else {
    texture.repeat.set(1, aspect / targetAspect);
    texture.offset.set(0, (1 - texture.repeat.y) / 2);
  }
}
