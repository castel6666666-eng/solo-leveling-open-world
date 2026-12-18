import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();

export function loadModel(url, targetHeight = 1.8) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        // compute bounding box
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const h = size.y || 1;
        const scale = targetHeight / h;
        root.scale.setScalar(scale);
        // recompute box after scale
        const box2 = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        box2.getCenter(center);
        const minY = box2.min.y;

        // Detect rigged (skinned) models: baking geometry would break skinning.
        let skinned = false;
        root.traverse((o) => { if (o.isSkinnedMesh) skinned = true; });

        if (skinned) {
          // Don't touch geometry; store the lift needed to put feet on the ground.
          root.userData = root.userData || {};
          root.userData.feetOffset = -minY;
        } else {
          // Bake the grounding into the geometry so the model's origin sits on its feet.
          root.traverse((o) => {
            if (o.geometry && o.geometry.attributes && o.geometry.attributes.position) {
              const attr = o.geometry.attributes.position;
              for (let i = 0; i < attr.count; i++) attr.setY(i, attr.getY(i) - minY);
              attr.needsUpdate = true;
              if (o.geometry.computeBoundingBox) o.geometry.computeBoundingBox();
              if (o.geometry.computeBoundingSphere) o.geometry.computeBoundingSphere();
            }
          });
          root.userData = root.userData || {};
          root.userData.feetOffset = 0;
        }
        // center horizontally
        root.position.x -= center.x;
        root.position.z -= center.z;
        root.position.y = 0;
        // Ombres, rendu sans découpe et textures nettes.
        root.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.isSkinnedMesh) o.frustumCulled = false;
          if (!o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const mat of mats) {
            for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) {
              const tex = mat[key];
              if (tex) tex.anisotropy = 16;
            }
          }
        });
        // Keep animations accessible on the template (and its clones).
        root.userData.animations = gltf.animations || [];
        resolve(root);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

// Point d'accroche sur un os : les objets ajoutés au groupe utilisent les axes du
// modèle (x = droite, y = haut, z = avant) en mètres, et suivent l'animation.
export function boneSocket(root, boneName) {
  let bone = null;
  root.traverse((o) => { if (o.isBone && o.name === boneName) bone = o; });
  if (!bone) return null;
  root.updateMatrixWorld(true);
  const bq = new THREE.Quaternion();
  bone.getWorldQuaternion(bq);
  const rootQ = new THREE.Quaternion();
  root.getWorldQuaternion(rootQ);
  const bs = new THREE.Vector3();
  bone.getWorldScale(bs);
  const socket = new THREE.Group();
  socket.name = 'socket_' + boneName;
  socket.quaternion.copy(bq).invert().multiply(rootQ);
  socket.scale.setScalar(1 / (bs.x || 1));
  bone.add(socket);
  return socket;
}

// Clone a template and clone materials so per-instance changes (hit flash) are isolated.
// IMPORTANT: SkinnedMesh requires SkeletonUtils.clone() to rebind bones/skeleton.
// A plain Object3D.clone(true) keeps the template's skeleton, which makes characters invisible.
export function cloneModel(template) {
  let hasSkinned = false;
  template.traverse((o) => { if (o.isSkinnedMesh) hasSkinned = true; });
  const clone = hasSkinned ? cloneSkeleton(template) : template.clone(true);
  if (template.userData) clone.userData = Object.assign({}, template.userData);
  clone.traverse((o) => {
    if (o.isMesh && o.material) {
      if (Array.isArray(o.material)) {
        o.material = o.material.map((m) => m.clone());
      } else {
        o.material = o.material.clone();
      }
    }
  });
  return clone;
}