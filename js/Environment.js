import * as THREE from 'https://unpkg.com/three@0.154.0/build/three.module.js';
import { createObject } from './Utils.js';

export function setupEnvironment(scene, collidableObjects, portalTargets) {
  // Create icosahedron (low-poly sphere)
  const radius = 100;
  const detail = 0; // Level of subdivision
  
  // Start with icosahedron
  const geometry = new THREE.IcosahedronGeometry(radius, detail);
  // Create a material with flat shading
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,        
    roughness: 0.3,
    transparent: true,        // Enable transparency
    opacity: 0.7,          
    side: THREE.DoubleSide    // Render both sides
  });
  // Create the icosahedron mesh
  const icosahedron = new THREE.Mesh(geometry, material);
  scene.add(icosahedron);
  
  // Add wireframe to see the edges clearly
  const wireframe = new THREE.LineSegments(
    new THREE.WireframeGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 1 })
  );
  icosahedron.add(wireframe);
  
  // Add to collidable objects
  collidableObjects.push({
    mesh: icosahedron,
    type: 'sphere',
    radius: radius
  });
  portalTargets.push(icosahedron);
  const boundingGeometry = new THREE.IcosahedronGeometry(150, 0);
  const boundingMaterial = new THREE.MeshPhongMaterial({ 
    color: 0x82C8E5,
    flatShading: true,
    emissive: 0x82C8E5,
    side: THREE.DoubleSide
  })
  scene.add(new THREE.Mesh(boundingGeometry, boundingMaterial));
  // Create rotating animation for icosahedron
  scene.userData.animateObjects = scene.userData.animateObjects || [];
  scene.userData.animateObjects.push({
    object: icosahedron,
    animate: function(deltaTime) {
      this.object.rotation.y += 0.08 * deltaTime;
    }
  });

  // Create the floor
  const floor = createObject(
    new THREE.PlaneGeometry(radius*2.2, radius*2.2), 
    null, 
    new THREE.MeshPhysicalMaterial({ 
      color: 0x3D3D3D, 
      transparent: true,
      opacity: 0.6
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 3;
  scene.add(floor);
  
  // Add floor to collidable objects
  collidableObjects.push({
    mesh: floor,
    type: 'plane',
    normal: new THREE.Vector3(0, 1, 0)
  });
  portalTargets.push(floor);

  // ===== Create a futuristic rectangular city/structure =====
  
  // Create central tower
  const centralTower = createRectangularTower(
    15, 30, 15,
    0, 15, 0,
    0x335577,
    scene, collidableObjects, portalTargets
  );
  
  // Create outer ring of smaller towers
  const towerCount = 8;
  const radius1 = 30;
  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2;
    const x = Math.sin(angle) * radius1;
    const z = Math.cos(angle) * radius1;
    
    const height = 10 + Math.random() * 15;
    const width = 3 + Math.random() * 2;
    const depth = 3 + Math.random() * 2;
    
    createRectangularTower(
      width, height, depth,
      x, height/2, z,
      0x559988,
      scene, collidableObjects, portalTargets
    );
  }
  
  // Create outer ring of medium towers
  const towerCount2 = 12;
  const radius2 = 50;
  for (let i = 0; i < towerCount2; i++) {
    const angle = (i / towerCount2) * Math.PI * 2 + (Math.PI / towerCount2);
    const x = Math.sin(angle) * radius2;
    const z = Math.cos(angle) * radius2;
    
    const height = 8 + Math.random() * 12;
    const width = 4 + Math.random() * 3;
    const depth = 4 + Math.random() * 3;
    
    createRectangularTower(
      width, height, depth,
      x, height/2, z,
      0x778855,
      scene, collidableObjects, portalTargets
    );
  }
  
  // Add connecting bridges between some towers
  createBridges(scene, collidableObjects, portalTargets);
  
  // Add floating platforms
  createFloatingPlatforms(scene, collidableObjects, portalTargets);
  
  // Add monoliths
  createMonoliths(scene, collidableObjects, portalTargets);
  
  // Lighting
  const light = new THREE.HemisphereLight(0xffffff, 0x444444, 1.0);
  light.position.set(0, 20, 0);
  scene.add(light);
  
  // Add directional lights from different angles for dramatic shadows
  const dirLight1 = new THREE.DirectionalLight(0xffddcc, 1);
  dirLight1.position.set(5, 10, 7.5);
  scene.add(dirLight1);
  
  const dirLight2 = new THREE.DirectionalLight(0xccddff, 0.8);
  dirLight2.position.set(-15, 8, -7);
  scene.add(dirLight2);
  
  // Add point lights for accents
  const pointLight1 = new THREE.PointLight(0x33aaff, 1, 50);
  pointLight1.position.set(0, 20, 0);
  scene.add(pointLight1);
  
  const pointLight2 = new THREE.PointLight(0xff8833, 1, 30);
  pointLight2.position.set(30, 5, 30);
  scene.add(pointLight2);
}

// Helper function to create a rectangular tower
function createRectangularTower(width, height, depth, x, y, z, color, scene, collidableObjects, portalTargets) {
  const tower = createObject(
    new THREE.BoxGeometry(width, height, depth),
    null,
    new THREE.MeshPhongMaterial({ 
      color: color,
      flatShading: true,
      shininess: 70
    })
  );
  tower.position.set(x, y, z);
  scene.add(tower);
  
  collidableObjects.push({
    mesh: tower,
    type: 'box',
    size: new THREE.Vector3(width, height, depth)
  });
  portalTargets.push(tower);
  
  return tower;
}

// Create connecting bridges between towers
function createBridges(scene, collidableObjects, portalTargets) {
  // Bridge 1: Central to edge
  const bridge1 = createObject(
    new THREE.BoxGeometry(25, 1, 3),
    null,
    new THREE.MeshPhongMaterial({ color: 0xaaccee })
  );
  bridge1.position.set(12.5, 15, 0);
  scene.add(bridge1);
  collidableObjects.push({
    mesh: bridge1,
    type: 'box',
    size: new THREE.Vector3(25, 1, 3)
  });
  portalTargets.push(bridge1);
  
  // Bridge 2: Another direction
  const bridge2 = createObject(
    new THREE.BoxGeometry(3, 1, 20),
    null,
    new THREE.MeshPhongMaterial({ color: 0xaaccee })
  );
  bridge2.position.set(0, 12, 10);
  scene.add(bridge2);
  collidableObjects.push({
    mesh: bridge2,
    type: 'box',
    size: new THREE.Vector3(3, 1, 20)
  });
  portalTargets.push(bridge2);
  
  // Bridge 3: Diagonal
  const bridge3 = createObject(
    new THREE.BoxGeometry(20, 1, 3),
    null,
    new THREE.MeshPhongMaterial({ color: 0xaaccee })
  );
  bridge3.position.set(-15, 10, -15);
  bridge3.rotation.y = Math.PI / 4;
  scene.add(bridge3);
  collidableObjects.push({
    mesh: bridge3,
    type: 'box',
    size: new THREE.Vector3(20, 1, 3)
  });
  portalTargets.push(bridge3);
  
  // Bridge 4: Elevated cross bridge
  const bridge4 = createObject(
    new THREE.BoxGeometry(35, 1, 4),
    null,
    new THREE.MeshPhongMaterial({ color: 0xaadcee })
  );
  bridge4.position.set(-17.5, 18, 20);
  scene.add(bridge4);
  collidableObjects.push({
    mesh: bridge4,
    type: 'box',
    size: new THREE.Vector3(35, 1, 4)
  });
  portalTargets.push(bridge4);
}

// Create floating platforms
function createFloatingPlatforms(scene, collidableObjects, portalTargets) {
  // Platform 1
  const platform1 = createObject(
    new THREE.BoxGeometry(10, 1, 10),
    null,
    new THREE.MeshPhongMaterial({ color: 0x88ccaa })
  );
  platform1.position.set(20, 7, -15);
  scene.add(platform1);
  collidableObjects.push({
    mesh: platform1,
    type: 'box',
    size: new THREE.Vector3(10, 1, 10)
  });
  portalTargets.push(platform1);
  
  // Platform 2
  const platform2 = createObject(
    new THREE.BoxGeometry(8, 1, 8),
    null,
    new THREE.MeshPhongMaterial({ color: 0xaa88cc })
  );
  platform2.position.set(-18, 12, 5);
  scene.add(platform2);
  collidableObjects.push({
    mesh: platform2,
    type: 'box',
    size: new THREE.Vector3(8, 1, 8)
  });
  portalTargets.push(platform2);
  
  // Platform 3 - elevated platform
  const platform3 = createObject(
    new THREE.BoxGeometry(12, 1, 12),
    null,
    new THREE.MeshPhongMaterial({ color: 0xccaa88 })
  );
  platform3.position.set(0, 25, -25);
  scene.add(platform3);
  collidableObjects.push({
    mesh: platform3,
    type: 'box',
    size: new THREE.Vector3(12, 1, 12)
  });
  portalTargets.push(platform3);
}

// Create monoliths
function createMonoliths(scene, collidableObjects, portalTargets) {
  // Create several monoliths in a circular pattern
  const monolithCount = 5;
  const monolithRadius = 65;
  
  for (let i = 0; i < monolithCount; i++) {
    const angle = (i / monolithCount) * Math.PI * 2;
    const x = Math.sin(angle) * monolithRadius;
    const z = Math.cos(angle) * monolithRadius;
    
    const height = 35 + Math.random() * 15;
    const width = 2 + Math.random();
    const depth = 8 + Math.random() * 4;
    
    const monolith = createObject(
      new THREE.BoxGeometry(width, height, depth),
      null,
      new THREE.MeshPhongMaterial({ 
        color: 0x333333,
        flatShading: true,
        shininess: 90
      })
    );
    monolith.position.set(x, height/2, z);
    monolith.rotation.y = angle + Math.PI/2;
    scene.add(monolith);
    
    collidableObjects.push({
      mesh: monolith,
      type: 'box',
      size: new THREE.Vector3(width, height, depth)
    });
    portalTargets.push(monolith);
  }
  
  // Add a single grand monolith
  const grandMonolith = createObject(
    new THREE.BoxGeometry(4, 60, 4),
    null,
    new THREE.MeshPhongMaterial({ 
      color: 0x111111, 
      emissive: 0x222266,
      emissiveIntensity: 0.2,
      shininess: 100
    })
  );
  grandMonolith.position.set(-40, 30, -40);
  scene.add(grandMonolith);
  
  collidableObjects.push({
    mesh: grandMonolith,
    type: 'box',
    size: new THREE.Vector3(4, 60, 4)
  });
  portalTargets.push(grandMonolith);
}