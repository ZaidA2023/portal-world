import * as THREE from 'https://unpkg.com/three@0.154.0/build/three.module.js';

export function addHouse(scene, collidableObjects, portalTargets, position) {
  // Create a group for the house elements
  let houseGroup = new THREE.Group();
  houseGroup.position.set(-12, 2.5, -7); // Position the house group, raised by 2.5 to place on ground

  // Main house cube
  let geometry = new THREE.BoxGeometry(9, 5, 9); // Made deeper (z-axis) for better proportions
  let material = new THREE.MeshPhongMaterial({color: 0x6e638a}); // Using PhongMaterial for better lighting
  let cube = new THREE.Mesh(geometry, material);
  
  // Edge lines for the house
  let edges = new THREE.EdgesGeometry(geometry);
  let line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({color: 0xffffff}));
  
  // Add cube and edges to the group
  houseGroup.add(cube);
  houseGroup.add(line);
  
  // Roof - fixed geometry with proper parameters
  let roof = new THREE.ConeGeometry(7, 4, 4); // 4 segments for pyramid-like roof
  let roofMaterial = new THREE.MeshPhongMaterial({color: 0xd1d665});
  let roofMesh = new THREE.Mesh(roof, roofMaterial);
  roofMesh.position.set(0, 4.5, 0); // Position on top of house
  roofMesh.rotation.y = Math.PI/4; // Rotate for better alignment
  houseGroup.add(roofMesh);
  
  // Door
  let door = new THREE.PlaneGeometry(2, 3);
  let doorMaterial = new THREE.MeshPhongMaterial({color: 0x8B4513}); // Brown door
  let doorMesh = new THREE.Mesh(door, doorMaterial);
  doorMesh.position.set(0, -1, 4.01); // Position on front of house
  houseGroup.add(doorMesh);
  
  // Window
  let window = new THREE.PlaneGeometry(2, 1.5);
  let windowMaterial = new THREE.MeshPhongMaterial({
    color: 0x87CEFA,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide
  });
  let windowMesh = new THREE.Mesh(window, windowMaterial);
  windowMesh.position.set(2, 1, 4.01); // Position on front of house
  houseGroup.add(windowMesh);

  // Add the house to the scene
  scene.add(houseGroup);
  portalTargets.push(cube);
  portalTargets.push(roofMesh);
  portalTargets.push(doorMesh);
  portalTargets.push(windowMesh);
  // Add house to collidable objects
  if (collidableObjects) {
    collidableObjects.push({
      mesh: cube,
      type: 'box',
      size: new THREE.Vector3(9, 5, 9)
    });
  }
  return houseGroup;
}