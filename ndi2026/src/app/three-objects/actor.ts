import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject } from '../utils/dispose';

export class Actor extends Group {
  async load(url: string): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;

    if (!this.parent) {
      disposeObject(model);
      return;
    }

    // Diagnostic : un mesh par ligne (nom, sommets, taille, texture)
    model.traverse((o) => {
      if (!(o as Mesh).isMesh) return;
      const mesh = o as Mesh;
      const size = new Box3().setFromObject(mesh).getSize(new Vector3());
      const mat = mesh.material as MeshStandardMaterial;
      console.log(
        `[glb] "${mesh.name}"`,
        'sommets:',
        mesh.geometry.attributes['position'].count,
        'taille:',
        size.x.toFixed(2),
        size.y.toFixed(2),
        size.z.toFixed(2),
        'map:',
        !!mat.map,
      );
    });

    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.sub(center);
    model.scale.setScalar(2 / Math.max(size.x, size.y, size.z));

    this.add(model);
  }
}
