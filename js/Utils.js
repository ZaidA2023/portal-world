import * as THREE from 'https://unpkg.com/three@0.154.0/build/three.module.js';
import { portalShader } from './Shader.js';

/**
 * Create a scene object
 */
export function createObject(geometry = null, texture = null, material = null, cull = true) {
  // This is part of the floor and walls
  if(!cull) material.side = THREE.DoubleSide;
  if(material != null) return new THREE.Mesh(geometry, material);

  const shader = new THREE.ShaderMaterial({
    ...portalShader,
    uniforms: {
      ...portalShader.uniforms,
      tPortal: { value: texture },
      portalMatrix: { value: new THREE.Matrix4() }
    },
    side: THREE.FrontSide,
    transparent: true
  });

  return new THREE.Mesh(geometry, shader);
}