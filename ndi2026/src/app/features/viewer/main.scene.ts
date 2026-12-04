import { AmbientLight, Color, DirectionalLight, HemisphereLight, PointLight, Scene } from 'three';
import { Actor } from '../../three-objects/actor';
import { ExhibitModelOptions, Museum } from '../../three-objects/museum';
import { assetUrl } from '../../utils/assets';

const ACTOR_SCALE = 1.5; // taille d'Antoine (1 = taille du fichier .glb)

/** Image affichée dans le cadre du piédestal n (1 → <ASSETS_DIR>/canvas/001.webp) */
const frameImageUrl = (n: number) => assetUrl(`canvas/${String(n).padStart(3, '0')}.webp`);

const DIRECTIONAL_LIGHTS: { position: [number, number, number]; intensity: number }[] = [
  { position: [0, 20, 0], intensity: 2.5 }, // dessus
  { position: [0, 8, 15], intensity: 1.5 }, // devant
  { position: [0, 8, -15], intensity: 1.5 }, // derrière
  { position: [-15, 8, 0], intensity: 1.2 }, // gauche
  { position: [15, 8, 0], intensity: 1.2 }, // droite
];

// Objets 3D posés sur les piédestaux : un par œuvre (exhibitId = id dans museum.data.ts)
// main.scene.ts
const EXHIBIT_MODELS: { exhibitId: string; url: string; options?: ExhibitModelOptions }[] = [
  // 2022 : « Le Gouverneur à la Guitare »
  {
    exhibitId: '2022',
    url: assetUrl('models/Guitare.glb'),
    options: {
      size: 1.3,
      // Debout, manche vers le haut et cordes tournées vers le centre de l'allée (+Z) :
      rotation: [-0.25, -Math.PI / 2, Math.PI / 2],
    },
  },
];

export function createMainScene(scene: Scene): { actor: Actor; museum: Museum } {
  scene.background = new Color(0x1a2238);

  // Lumière d'ambiance
  scene.add(new HemisphereLight(0xffffff, 0x8892a8, 2));
  scene.add(new AmbientLight(0xffffff, 1));

  // Lumières directionnelles sous plusieurs angles
  for (const { position, intensity } of DIRECTIONAL_LIGHTS) {
    const light = new DirectionalLight(0xffffff, intensity);
    light.position.set(...position);
    scene.add(light);
  }

  const museum = new Museum(); // ajoute aussi deux lumières par salle
  scene.add(museum);
  void museum.loadPedestals(assetUrl('models/Piedestal.glb')); // remplace les socles de secours
  void museum.loadFrames(assetUrl('models/Cadre.glb'), frameImageUrl); // cadres + images au-dessus des piédestaux

  for (const { exhibitId, url, options } of EXHIBIT_MODELS) {
    void museum.loadExhibitModel(exhibitId, url, options);
  }

  const actor = new Actor();
  actor.position.copy(museum.start); // entrée de la première salle, pieds au sol
  actor.rotation.y = Math.PI / 2; // regarde vers +X, vers les salles suivantes
  actor.scale.setScalar(ACTOR_SCALE);

  // Lampe qui suit Antoine
  const lantern = new PointLight(0xfff0dd, 25, 12, 2);
  lantern.position.set(0, 3, 1);
  actor.add(lantern);

  scene.add(actor);
  void actor.load(assetUrl('models/antoine.glb'));

  return { actor, museum };
}
