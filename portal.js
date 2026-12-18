import * as THREE from 'https://unpkg.com/three@0.154.0/build/three.module.js';
import { createObject } from './js/Utils.js';
import { setupEnvironment } from './js/Environment.js';


// Scene and camera setup
export let scene, camera, renderer;
let velocity = new THREE.Vector3();
let direction = new THREE.Vector3();
let move = { forward: false, backward: false, left: false, right: false, jump: false };
let camYaw = 0;
let camPitch = 0;
const camDir = new THREE.Vector3();
const camRight = new THREE.Vector3();

// Physics variables
const GRAVITY = 20;
const JUMP_FORCE = 8;
const PLAYER_HEIGHT = 1.8;
const PLAYER_RADIUS = 0.4;
let isGrounded = false;
let verticalVelocity = 0;
let playerCollider;

const clock = new THREE.Clock();

// Portal references
let portalBlue, portalOrange, borderBlue, borderOrange;
const raycaster = new THREE.Raycaster();

let portalTarget, portalTarget2;
let lastPortal = null;

// Debug helpers
let blueCamHelper, blueMarker;
let orangeCamHelper, orangeMarker;
let blueArrow, orangeArrow;
let mainCamHelper;
let playerMarker;
let topDownCamera;
let isTopDown = false;
let debug = false;
let currentlyRendering = false;
let debug_current_depth = 0;

// Clipping planes
let clipPlaneBlue, clipPlaneOrange;
let clipHelperBlue, clipHelperOrange;
let debugPlaneBlue, debugPlaneOrange;

// Collidable objects list
let collidableObjects = [];

// Portal hosts list
let portalTargets = [];

// Constants for recursive rendering
const MAX_RECURSION_DEPTH = 3;
const portalRenderTargets = {
  blue: [],
  orange: []
};
const portalCameras = {
  blue: [],
  orange: []
};

// Main functions
init();
animate();

/**
 * Main scene initialization function
 */
function init() {
  // Setup scene
  scene = new THREE.Scene();


  // Initialize clipping planes
  clipPlaneBlue = new THREE.Plane();
  clipPlaneOrange = new THREE.Plane();

  // Player camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, PLAYER_HEIGHT + 50, 0);


  // Create invisible player collider capsule
  playerCollider = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAYER_RADIUS, PLAYER_RADIUS, PLAYER_HEIGHT, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  playerCollider.position.copy(camera.position);
  playerCollider.position.y -= PLAYER_HEIGHT / 2;
  scene.add(playerCollider);

  // Top-down minimap camera
  topDownCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  topDownCamera.position.set(0, 30, 0);
  topDownCamera.lookAt(0, 0, 0);
  topDownCamera.up.set(0, 0, -1);

  // Renderer setup
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // Player marker
  playerMarker = createObject(
    new THREE.SphereGeometry(0.1),
    null,
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
  );
  scene.add(playerMarker);

  setupEnvironment(scene, collidableObjects, portalTargets);

  setupPortals();
  setupEventListeners();
  setupDebugHelpers();

  updateCameraDirection();
}

/**
 * Setup portal rendering and objects
 */
function setupPortals() {
  // Recursively render target/cameras setup
  for (let i = 0; i < MAX_RECURSION_DEPTH; i++) {
    portalRenderTargets.blue.push(new THREE.WebGLRenderTarget(window.innerWidth * 1.5, window.innerHeight * 1.5, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat
    }));
    portalRenderTargets.orange.push(new THREE.WebGLRenderTarget(window.innerWidth * 1.5, window.innerHeight * 1.5, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat
    }));
    portalCameras.blue.push(new THREE.PerspectiveCamera(75, 0.5, 0.1, 1000));
    portalCameras.orange.push(new THREE.PerspectiveCamera(75, 0.5, 0.1, 1000));
  }

  // Use base level textures
  portalTarget = portalRenderTargets.blue[0];
  portalTarget2 = portalRenderTargets.orange[0];

  // Mesh creation
  const portalGeo = new THREE.PlaneGeometry(1, 2);
  const borderGeo = new THREE.PlaneGeometry(1.1, 2.1);

  portalBlue = createObject(portalGeo, portalTarget2.texture);
  portalOrange = createObject(portalGeo, portalTarget.texture);

  const borderMatBlue = new THREE.MeshBasicMaterial({ color: 0x00ffff });
  const borderMatOrange = new THREE.MeshBasicMaterial({ color: 0xff8000 });

  borderBlue = createObject(borderGeo, null, borderMatBlue);
  borderOrange = createObject(borderGeo, null, borderMatOrange);

  // Render ordering
  portalBlue.renderOrder = 2;
  portalOrange.renderOrder = 2;
  borderBlue.renderOrder = 1;
  borderOrange.renderOrder = 1;
}

/**
 * Setup event listeners for controls
 */
function setupEventListeners() {
  // Portal placement on click
  window.addEventListener('mousedown', (e) => {
    raycaster.setFromCamera({ x: 0, y: 0 }, camera);
    const intersects = raycaster.intersectObjects(portalTargets, false);

    for (let i = 0; i < intersects.length; i++) {
      const hit = intersects[i];
      if (hit.face == null) {
        continue;
      }

      const isBlue = e.button === 0;
      const portal = isBlue ? portalBlue : portalOrange;
      const border = isBlue ? borderBlue : borderOrange;

      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const portalOffset = normal.clone().multiplyScalar(0.002);
      const borderOffset = normal.clone().multiplyScalar(0.001);

      portal.normal = normal;
      if(hit.point.y - 1.05 < 0 && normal.y != 1) {
        hit.point.y = 1.05;
      }
      portal.position.copy(hit.point.clone().add(portalOffset));
      border.position.copy(hit.point.clone().add(borderOffset));

      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      portal.quaternion.copy(quat);
      border.quaternion.copy(quat);

      scene.add(portal);
      scene.add(border);
      break;
    }
  });

  // Enable mouse lock for FPS-style control
  document.body.addEventListener('click', () => {
    document.body.requestPointerLock();
  });

  // Camera rotation with mouse
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === document.body)
      document.addEventListener('mousemove', onMouseMove);
    else
      document.removeEventListener('mousemove', onMouseMove);
  });

  // Movement key controls
  window.addEventListener('keydown', e => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') isTopDown = !isTopDown;
    if (e.code === 'KeyQ') debug = !debug;

    // Number keys 1–9 to switch debug textures
    if (e.code.startsWith('Digit')) {
      const depth = parseInt(e.code.replace('Digit', '')) - 1;

      if (depth >= 0 && depth < MAX_RECURSION_DEPTH) {
        debugPlaneBlue.material.map = portalRenderTargets.blue[depth].texture;
        debugPlaneBlue.material.needsUpdate = true;

        debugPlaneOrange.material.map = portalRenderTargets.orange[depth].texture;
        debugPlaneOrange.material.needsUpdate = true;

        scene.remove(blueCamHelper);
        blueCamHelper = new THREE.CameraHelper(portalCameras.blue[depth]);
        scene.add(blueCamHelper);
        scene.remove(orangeCamHelper);
        orangeCamHelper = new THREE.CameraHelper(portalCameras.orange[depth]);
        scene.add(orangeCamHelper);
        debug_current_depth = depth;
        console.log(`Switched debug textures to depth ${depth}`);
      }
    }

    setMove(e.code, true);
  });

  window.addEventListener('keyup', e => {
    // if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') isTopDown = false;
    // if (e.code === 'KeyQ') debug = false;

    setMove(e.code, false);
  });
}

/**
 * Setup debug visualization helpers
 */
function setupDebugHelpers() {
  // Clip plane visualizers
  clipHelperBlue = new THREE.PlaneHelper(clipPlaneBlue, 5, 0x00ffff);
  clipHelperOrange = new THREE.PlaneHelper(clipPlaneOrange, 5, 0xff8000);

  scene.add(clipHelperBlue);
  scene.add(clipHelperOrange);

  // Main camera helper
  mainCamHelper = new THREE.CameraHelper(camera);
  mainCamHelper.material.color.set(0xff00ff); // Magenta for visibility

  // Debug texture planes
  const debugMaterialBlue = new THREE.MeshBasicMaterial({
    map: portalRenderTargets.blue[0].texture
  });

  const debugMaterialOrange = new THREE.MeshBasicMaterial({
    map: portalRenderTargets.orange[0].texture
  });

  debugPlaneBlue = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), debugMaterialBlue);
  debugPlaneOrange = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), debugMaterialOrange);

  // Position in front of the camera view (like UI overlays)
  debugPlaneBlue.position.set(-0.7, 0.7, -1); // top-left-ish
  debugPlaneOrange.position.set(0.7, 0.7, -1); // top-right-ish

  // parent to the camera so they follow it
  camera.add(debugPlaneBlue);
  camera.add(debugPlaneOrange);
  scene.add(camera);
  scene.add(mainCamHelper);

  // Create and add camera helpers
  blueCamHelper = new THREE.CameraHelper(portalCameras.blue[0]);
  scene.add(blueCamHelper);

  // Portal camera markers
  const camMarkerGeo = new THREE.ConeGeometry(0.1, 0.2, 5);

  blueMarker = new THREE.Mesh(
    camMarkerGeo,
    new THREE.MeshBasicMaterial({ color: 0x00ffff })
  );
  blueMarker.rotation.x = Math.PI / 2;
  scene.add(blueMarker);

  // Orange‐side CameraHelper
  orangeCamHelper = new THREE.CameraHelper(portalCameras.orange[0]);
  scene.add(orangeCamHelper);

  // Cone marker for orange portal camera
  orangeMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.2, 5),
    new THREE.MeshBasicMaterial({ color: 0xff8000 })
  );
  orangeMarker.rotation.x = Math.PI / 2;
  scene.add(orangeMarker);

  // ArrowHelpers to show forward vectors (length 1 unit)
  blueArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),  // dir, will be set each frame
    new THREE.Vector3(),          // origin, updated each frame
    1,                            // length
    0x00ffff                      // color
  );

  orangeArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(),
    1,
    0xff8000
  );

  scene.add(blueArrow, orangeArrow);
}

/**
 * Mouse movement handler for camera rotation
 */
function onMouseMove(e) {
  camYaw -= e.movementX * 0.002;
  camPitch -= e.movementY * 0.002;
  camPitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camPitch));
  updateCameraDirection();
}

/**
 * Handle movement key input
 */
function setMove(code, val) {
  switch (code) {
    case 'KeyW': move.forward = val; break;
    case 'KeyS': move.backward = val; break;
    case 'KeyA': move.left = val; break;
    case 'KeyD': move.right = val; break;
    case 'Space': move.jump = val; break;
  }
}

/**
 * Updates direction vectors based on pitch/yaw
 */
function updateCameraDirection() {
  const quat = new THREE.Quaternion();
  quat.setFromEuler(new THREE.Euler(camPitch, camYaw, 0, 'YXZ'));
  camera.quaternion.copy(quat);

  camDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  camRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
}

/**
 * Physics collision detection with portal passthrough
 */
function checkCollisions(nextPosition) {
  const playerPosition = nextPosition.clone();
  playerPosition.y -= PLAYER_HEIGHT / 2; // Adjust to match collider center
  
  // First check if we're trying to pass through a portal
  // If so, we'll skip collision detection for that portal
  let isPassingThroughBluePortal = false;
  let isPassingThroughOrangePortal = false;
  
  if (portalBlue && portalBlue.parent) {
    const localPosBlue = playerPosition.clone().sub(portalBlue.position);
    localPosBlue.applyQuaternion(portalBlue.quaternion.clone().invert());
    if (portalBlue.normal.y == 1) {
      // Portal is on the floor
      const playerAbovePortal = camera.position.y > portalBlue.position.y;
      const withinPortalBounds =
        Math.abs(localPosBlue.x) < 0.5 &&
        Math.abs(localPosBlue.z) < 1.0 &&
        localPosBlue.y > -PLAYER_RADIUS &&
        localPosBlue.y < PLAYER_RADIUS;

      isPassingThroughBluePortal = playerAbovePortal && withinPortalBounds;
    } else {
      isPassingThroughBluePortal =
        Math.abs(localPosBlue.x) < 0.5 &&
        Math.abs(localPosBlue.y) < 1.0 &&
        localPosBlue.z > -PLAYER_RADIUS &&
        localPosBlue.z < PLAYER_RADIUS;
    }
  }
  
  if (portalOrange && portalOrange.parent) {
    const localPosOrange = playerPosition.clone().sub(portalOrange.position);
    localPosOrange.applyQuaternion(portalOrange.quaternion.clone().invert());
    if (portalOrange.normal.y == 1) {
      // Portal is on the floor
      const playerAbovePortal = camera.position.y > portalOrange.position.y;
      const withinPortalBounds =
        Math.abs(localPosOrange.x) < 0.5 &&
        Math.abs(localPosOrange.z) < 1.0 &&
        localPosOrange.y > -PLAYER_RADIUS &&
        localPosOrange.y < PLAYER_RADIUS;

      isPassingThroughOrangePortal = playerAbovePortal && withinPortalBounds;
    } else {
      isPassingThroughOrangePortal =
        Math.abs(localPosOrange.x) < 0.5 &&
        Math.abs(localPosOrange.y) < 1.0 &&
        localPosOrange.z > -PLAYER_RADIUS &&
        localPosOrange.z < PLAYER_RADIUS;
    }
  }
  
  for (const obj of collidableObjects) {
    // Skip collision checks with objects that have portals on them when player is passing through
    if (obj.mesh && (isPassingThroughBluePortal || isPassingThroughOrangePortal)) {
      continue;
    }
    
    switch (obj.type) {
      case 'box':
        handleBoxCollision(obj, playerPosition, nextPosition);
        break;
        
      case 'plane':
        handlePlaneCollision(obj, playerPosition, nextPosition);
        break;
    }
  }
  
  return nextPosition;
}

/**
 * Handle collision with box objects
 */
function handleBoxCollision(obj, playerPosition, nextPosition) {
  const box = obj.mesh;
  const boxSize = obj.size.clone().multiplyScalar(0.5); // Half extents
  
  // Transform player position to box local space
  const boxWorldInverse = new THREE.Matrix4().copy(box.matrixWorld).invert();
  const localPlayerPos = playerPosition.clone().applyMatrix4(boxWorldInverse);
  
  // Check if player is inside box bounds (considering player radius)
  if (Math.abs(localPlayerPos.x) < boxSize.x + PLAYER_RADIUS && 
      Math.abs(localPlayerPos.y) < boxSize.y + PLAYER_HEIGHT/2 && 
      Math.abs(localPlayerPos.z) < boxSize.z + PLAYER_RADIUS) {
    
    // Find the axis with minimum penetration
    const penX = boxSize.x + PLAYER_RADIUS - Math.abs(localPlayerPos.x);
    const penY = boxSize.y + PLAYER_HEIGHT/2 - Math.abs(localPlayerPos.y);
    const penZ = boxSize.z + PLAYER_RADIUS - Math.abs(localPlayerPos.z);
    
    // Push out in the direction of minimum penetration
    if (penX <= penY && penX <= penZ) {
      const pushDir = new THREE.Vector3(Math.sign(localPlayerPos.x), 0, 0);
      pushDir.applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(box.matrixWorld));
      nextPosition.addScaledVector(pushDir, penX);
    } else if (penY <= penX && penY <= penZ) {
      // Handle Y collision for grounding
      const pushDir = new THREE.Vector3(0, Math.sign(localPlayerPos.y), 0);
      pushDir.applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(box.matrixWorld));
      nextPosition.addScaledVector(pushDir, penY);
      
      // Only set isGrounded when colliding with top of object
      if (localPlayerPos.y > 0) {
        isGrounded = true;
        verticalVelocity = 0;
      }
    } else {
      const pushDir = new THREE.Vector3(0, 0, Math.sign(localPlayerPos.z));
      pushDir.applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(box.matrixWorld));
      nextPosition.addScaledVector(pushDir, penZ);
    }
  }
}
/**
 * Handle collision with plane objects (walls, floors)
 */
function handlePlaneCollision(obj, playerPosition, nextPosition) {
  const plane = obj.mesh;
  const normal = obj.normal.clone();
  
  // Distance from player to plane
  const planePoint = plane.position.clone();
  const playerToPlane = playerPosition.clone().sub(planePoint);
  const distance = playerToPlane.dot(normal);
  
  // Check if within plane bounds (assuming 100x100 floor)
  // Transform player to local plane coordinates
  const localPos = playerPosition.clone().sub(plane.position);
  localPos.applyQuaternion(plane.quaternion.clone().invert());
  
  // For a 100x100 plane centered at origin, check if within -50 to 50 bounds
  const withinBounds = 
    Math.abs(localPos.x) <= 50 && 
    Math.abs(localPos.z) <= 50;
  
  // If player is within collision distance and inside plane bounds
  if (distance < PLAYER_RADIUS && withinBounds) {
    // Push player out along normal
    nextPosition.addScaledVector(normal, PLAYER_RADIUS - distance);
    isGrounded = true;
    // Check if this is the ground
    if (normal.y > 0.5) {
      verticalVelocity = 0;
    }
  }
}


/**
 * Check for portal teleports
 */
/**
 * Check for portal teleports
 */
function checkPortalTeleport(enterPortal, exitPortal) {
  if (!enterPortal || !exitPortal || !enterPortal.parent || !exitPortal.parent) return;

  // Get local position relative to enter portal
  const localPos = camera.position.clone().sub(enterPortal.position);
  localPos.applyQuaternion(enterPortal.quaternion.clone().invert());
  
  // Check if crossing portal - generalized to work with any orientation
  const crossingPortal =
    Math.abs(localPos.x) < 0.5 &&     // Within width bounds
    Math.abs(localPos.y) < 1.0 &&     // Within height bounds
    Math.abs(localPos.z) < 0.3;       // Within depth bounds for crossing
  
  if (crossingPortal) {
    // Check if we're moving toward the portal
    const relVel = direction.clone().applyQuaternion(enterPortal.quaternion.clone().invert());
    const isEnterFloorPortal = Math.abs(enterPortal.normal.y) > 0.5;
    const isExitFloorPortal = Math.abs(exitPortal.normal.y) > 0.5;
    
    // Adjust movement check based on portal orientation
    const movingToward = isEnterFloorPortal ? 
      (enterPortal.normal.y > 0 ? verticalVelocity < 0 : verticalVelocity > 0) : 
      relVel.z < 0;
    
    if (!movingToward) return;
    if (lastPortal === enterPortal) return;

    // --- POSITION TRANSFORMATION ---
    
    // 1. Get relative position in enter portal's local space
    const invEnterQuat = enterPortal.quaternion.clone().invert();
    const relPos = camera.position.clone().sub(enterPortal.position).applyQuaternion(invEnterQuat);
    
    // 2. Reflect position through the portal plane
    relPos.x = -relPos.x;
    
    // 3. Add an offset to prevent falling through floor portals
    // This is crucial for floor->floor or wall->floor transitions
    if (isExitFloorPortal) {
      // Add a small offset in the direction of the exit portal's normal
      // to prevent falling through the floor
      const safetyOffset = 3; 
      relPos.z += safetyOffset;
    }
    
    // 4. Transform to exit portal space and world position
    const newWorldPos = relPos.clone().applyQuaternion(exitPortal.quaternion).add(exitPortal.position);
    camera.position.copy(newWorldPos);

    // --- ORIENTATION TRANSFORMATION ---
    
    // 1. Calculate the rotation that transforms from enter portal's orientation to exit portal's orientation
    const portalToPortalRot = exitPortal.quaternion.clone().multiply(invEnterQuat);
    
    // 2. Apply 180° rotation around Y axis in portal space
    const portalSpaceFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    
    // 3. Complete rotation transformation
    const totalRotation = exitPortal.quaternion.clone()
                          .multiply(portalSpaceFlip)
                          .multiply(invEnterQuat);
    
    // 4. Apply to camera orientation
    const newViewQuat = totalRotation.clone().multiply(camera.quaternion);
    camera.quaternion.copy(newViewQuat);

    // --- VELOCITY TRANSFORMATION ---
    
    // 1. Transform direction vector
    direction.applyQuaternion(totalRotation);
    
    // 2. Handle vertical velocity based on portal orientations
    if (isEnterFloorPortal && isExitFloorPortal) {
      // Floor to floor - simply invert vertical velocity
      verticalVelocity *= -1;
    } else if (isEnterFloorPortal && !isExitFloorPortal) {
      // Floor to wall - convert vertical velocity to forward movement
      const temp = verticalVelocity;
      verticalVelocity = 0;
      direction.z -= temp * 0.1; // Scale factor may need adjustment
    } else if (!isEnterFloorPortal && isExitFloorPortal) {
      // Wall to floor - convert forward momentum to vertical
      const temp = direction.z;
      direction.z = 0;
      verticalVelocity = -temp * 10; // Scale to make sure we don't immediately fall
    }
    
    // Update camera direction vectors
    camDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    camRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();

    // Recalculate yaw/pitch from new quaternion
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    camYaw = euler.y;
    camPitch = euler.x;

    // Update player collider
    playerCollider.position.copy(camera.position);
    playerCollider.position.y -= PLAYER_HEIGHT / 2;
    playerCollider.quaternion.copy(camera.quaternion);

    // Mark that we just came out of the exit portal
    lastPortal = exitPortal;
    
    // Force update of direction vectors
    updateCameraDirection();

  } else if (lastPortal === enterPortal) {
    // Check if we've moved away from the portal we just exited
    if (localPos.z > 0.5) {
      lastPortal = null;
    }
  }
}
/**
 * Main render loop
 */
function animate() {
  requestAnimationFrame(animate);
  const deltaTime = clock.getDelta(); // Use a THREE.Clock
  
  if (scene.userData.animateObjects) {
    for (const animObj of scene.userData.animateObjects) {
      animObj.animate(deltaTime);
    }
  }

  updateDebugVisibility();
  handlePlayerMovement(deltaTime);
  handlePortals();
  updateHelperPositions();
  renderScene();
}

/**
 * Update visibility of debug objects
 */
function updateDebugVisibility() {
  mainCamHelper.visible = debug;
  blueCamHelper.visible = debug;
  orangeCamHelper.visible = debug;

  if (!currentlyRendering) {
    debugPlaneBlue.visible = debug;
    debugPlaneOrange.visible = debug;
  }
  clipHelperBlue.visible = debug;
  clipHelperOrange.visible = debug;

  blueMarker.visible = debug;
  orangeMarker.visible = debug;

  blueArrow.visible = debug;
  orangeArrow.visible = debug;
}

/**
 * Handle player movement physics
 */
function handlePlayerMovement(delta) {
  direction.set(0, 0, 0);

  // Calculate movement direction
  const flatCamDir = camDir.clone();
  flatCamDir.y = 0;
  flatCamDir.normalize();
  
  if (move.forward) direction.add(flatCamDir);
  if (move.backward) direction.addScaledVector(flatCamDir, -1);
  if (move.right) direction.add(camRight);
  if (move.left) direction.addScaledVector(camRight, -1);

  // Normalize only if we're actually moving
  if (direction.lengthSq() > 0) direction.normalize();

  const moveSpeed = 5 * delta;
  velocity.copy(direction).multiplyScalar(moveSpeed);

  // Handle jump input
  if (move.jump && isGrounded) {
    verticalVelocity = JUMP_FORCE;
    isGrounded = false;
  }

  // Apply gravity
  //if(verticalVelocity > 0 && !isGrounded) {
    verticalVelocity -= GRAVITY * delta;
  // } else {
  //   verticalVelocity -= GRAVITY/16 * delta;
  // }

  // Calculate next position with horizontal movement
  const nextPosition = camera.position.clone().add(velocity);

  // Apply vertical movement
  nextPosition.y += verticalVelocity * delta;

  // Check collisions and adjust position
  const finalPosition = checkCollisions(nextPosition);
  camera.position.copy(finalPosition);

  // Update physics collider position
  playerCollider.position.copy(camera.position);
  playerCollider.position.y -= PLAYER_HEIGHT / 2; // Center height
  playerCollider.quaternion.copy(camera.quaternion);
}

/**
 * Handle portal rendering and teleportation
 */
function handlePortals() {
  if (portalBlue && portalOrange && portalBlue.parent && portalOrange.parent) {
    renderPortalsRecursive();
    checkPortalTeleport(portalBlue, portalOrange);
    checkPortalTeleport(portalOrange, portalBlue);
  }
}

/**
 * Update helper object positions
 */
function updateHelperPositions() {
  // Update camera helpers
  blueCamHelper.update();
  orangeCamHelper.update();
  mainCamHelper.update();

  blueMarker.position.copy(portalCameras.blue[debug_current_depth].position);
  blueMarker.quaternion.copy(portalCameras.blue[debug_current_depth].quaternion);

  orangeMarker.position.copy(portalCameras.orange[debug_current_depth].position);
  orangeMarker.quaternion.copy(portalCameras.orange[debug_current_depth].quaternion);

  // Update Blue Arrow
  blueArrow.position.copy(portalCameras.blue[debug_current_depth].position);
  const blueDir = new THREE.Vector3(0, 0, -1)
    .applyQuaternion(portalCameras.blue[debug_current_depth].quaternion)
    .normalize();
  blueArrow.setDirection(blueDir);

  // Update Orange Arrow
  orangeArrow.position.copy(portalCameras.orange[debug_current_depth].position);
  const orangeDir = new THREE.Vector3(0, 0, -1)
    .applyQuaternion(portalCameras.orange[debug_current_depth].quaternion)
    .normalize();
  orangeArrow.setDirection(orangeDir);

  playerMarker.position.copy(camera.position);
  playerMarker.position.y = 0.1; // Slightly above ground
}

/**
 * Render the scene
 */
function renderScene() {
  if (isTopDown) {
    topDownCamera.position.set(camera.position.x, 30, camera.position.z);
    topDownCamera.lookAt(camera.position.x, 0, camera.position.z);
    renderer.render(scene, topDownCamera);
  } else {
    renderer.render(scene, camera);
  }
}

function renderPortalsRecursive() {
  debugPlaneBlue.visible = false;
  debugPlaneOrange.visible = false;
  currentlyRendering = true;
  
  // Skip rendering if player is too far from portals
  const distToBluePortal = portalBlue && portalBlue.parent ? 
    camera.position.distanceTo(portalBlue.position) : Infinity;
  const distToOrangePortal = portalOrange && portalOrange.parent ? 
    camera.position.distanceTo(portalOrange.position) : Infinity;
  
  // If player is far from both portals, skip detailed rendering
  if (distToBluePortal > 20 && distToOrangePortal > 20) {
    // Just render the first level for distant views
    // This greatly improves performance when far from portals
    const depth = 0;
    
    // Update portal cameras
    updatePortalCamera(camera, portalBlue, portalOrange, portalCameras.orange[depth]);
    updatePortalCamera(camera, portalOrange, portalBlue, portalCameras.blue[depth]);
    
    // Create clipping planes using the alternate method
    // For blue portal camera (viewing through orange portal)
    const blueNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(portalOrange.quaternion);
    clipPlaneOrange.setFromNormalAndCoplanarPoint(
      blueNormal,
      portalOrange.position.clone().add(blueNormal.clone().multiplyScalar(0.01))
    );

    // For orange portal camera (viewing through blue portal)
    const orangeNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(portalBlue.quaternion);
    clipPlaneBlue.setFromNormalAndCoplanarPoint(
      orangeNormal,
      portalBlue.position.clone().add(orangeNormal.clone().multiplyScalar(0.01))
    );

    // Update portal matrix uniforms for projective texturing
    portalOrange.material.uniforms.portalMatrix.value
      .copy(portalCameras.blue[depth].projectionMatrix)
      .multiply(portalCameras.blue[depth].matrixWorldInverse);
    portalBlue.material.uniforms.portalMatrix.value
      .copy(portalCameras.orange[depth].projectionMatrix)
      .multiply(portalCameras.orange[depth].matrixWorldInverse);
    
    // Render just the first level
    renderer.localClippingEnabled = true;
    renderer.clippingPlanes = [clipPlaneBlue];
    renderer.setRenderTarget(portalRenderTargets.blue[depth]);
    renderer.render(scene, portalCameras.blue[depth]);
    
    renderer.clippingPlanes = [clipPlaneOrange];
    renderer.setRenderTarget(portalRenderTargets.orange[depth]);
    renderer.render(scene, portalCameras.orange[depth]);
    
    // Clear clipping state
    renderer.clippingPlanes = [];
    renderer.setRenderTarget(null);
    
    // Update the portal textures
    portalBlue.material.uniforms.tPortal.value = portalRenderTargets.orange[0].texture;
    portalOrange.material.uniforms.tPortal.value = portalRenderTargets.blue[0].texture;
    
    // Update helpers
    clipHelperBlue.plane.copy(clipPlaneBlue);
    clipHelperBlue.updateMatrixWorld(true);

    clipHelperOrange.plane.copy(clipPlaneOrange);
    clipHelperOrange.updateMatrixWorld(true);
    
    debugPlaneBlue.visible = debug;
    debugPlaneOrange.visible = debug;
    currentlyRendering = false;
    return;
  }
  
  // Continue with original recursive rendering logic for close distances
  for (let depth = MAX_RECURSION_DEPTH - 1; depth >= 0; depth--) {
    const isLast = depth === MAX_RECURSION_DEPTH - 1;

    if (isLast) {
      portalBlue.visible = false;
      portalOrange.visible = false;
    } else {
      portalBlue.visible = true;
      portalOrange.visible = true;

      portalBlue.material.uniforms.tPortal.value = portalRenderTargets.orange[depth + 1].texture;
      portalOrange.material.uniforms.tPortal.value = portalRenderTargets.blue[depth + 1].texture;
    }

    // Update portal cameras
    for (let i = 0; i <= depth; i++) {
      updatePortalCamera(i == 0 ? camera : portalCameras.orange[depth], portalBlue, portalOrange, portalCameras.orange[depth]);
      updatePortalCamera(i == 0 ? camera : portalCameras.blue[depth], portalOrange, portalBlue, portalCameras.blue[depth]);
    }

    // Create clipping planes using the alternate method
    const blueNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(portalOrange.quaternion);
    clipPlaneOrange.setFromNormalAndCoplanarPoint(
      blueNormal,
      portalOrange.position.clone().add(blueNormal.clone().multiplyScalar(0.01))
    );

    const orangeNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(portalBlue.quaternion);
    clipPlaneBlue.setFromNormalAndCoplanarPoint(
      orangeNormal,
      portalBlue.position.clone().add(orangeNormal.clone().multiplyScalar(0.01))
    );

    // Update portal matrix uniforms for projective texturing
    portalOrange.material.uniforms.portalMatrix.value
      .copy(portalCameras.blue[depth].projectionMatrix)
      .multiply(portalCameras.blue[depth].matrixWorldInverse);
    portalBlue.material.uniforms.portalMatrix.value
      .copy(portalCameras.orange[depth].projectionMatrix)
      .multiply(portalCameras.orange[depth].matrixWorldInverse);

    // --- RENDER BLUE ---
    renderer.localClippingEnabled = true;
    renderer.clippingPlanes = [clipPlaneBlue];

    renderer.setRenderTarget(portalRenderTargets.blue[depth]);
    renderer.render(scene, portalCameras.blue[depth]);

    // --- RENDER ORANGE ---
    renderer.clippingPlanes = [clipPlaneOrange];

    renderer.setRenderTarget(portalRenderTargets.orange[depth]);
    renderer.render(scene, portalCameras.orange[depth]);

    // Clear clipping state
    renderer.clippingPlanes = [];
    renderer.setRenderTarget(null);

    // DEBUG: update helpers
    clipHelperBlue.plane.copy(clipPlaneBlue);
    clipHelperBlue.updateMatrixWorld(true);

    clipHelperOrange.plane.copy(clipPlaneOrange);
    clipHelperOrange.updateMatrixWorld(true);
  }

  // Restore final portal textures for the top-level shader view
  portalBlue.material.uniforms.tPortal.value = portalRenderTargets.orange[0].texture;
  portalOrange.material.uniforms.tPortal.value = portalRenderTargets.blue[0].texture;
  debugPlaneBlue.visible = debug;
  debugPlaneOrange.visible = debug;
  currentlyRendering = false;
}

/**
 * Update portal cameras
 */
function updatePortalCamera(viewCamera, fromPortal, toPortal, portalCamera) {
  // --- POSITION ---
  const invFromQuat = fromPortal.quaternion.clone().invert();
  const relativePosition = fromPortal.position.clone().sub(viewCamera.position).applyQuaternion(invFromQuat);

  // Mirror position across portal
  relativePosition.y *= -1;

  // Apply destination portal transform
  relativePosition.applyQuaternion(toPortal.quaternion);
  portalCamera.position.copy(toPortal.position.clone().add(relativePosition));
  // portalCamera.position.copy(toPortal.position.clone());

  // --- ORIENTATION ---
  const relativeRotation = viewCamera.quaternion.clone().premultiply(invFromQuat);
  const flipQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  relativeRotation.premultiply(flipQuat);
  portalCamera.quaternion.copy(toPortal.quaternion.clone().multiply(relativeRotation));

  // --- PROJECTION ---
  portalCamera.fov = viewCamera.fov;
  portalCamera.aspect = viewCamera.aspect;
  portalCamera.near = viewCamera.near;
  portalCamera.far = viewCamera.far;
  portalCamera.updateProjectionMatrix();
  portalCamera.updateMatrixWorld();
}

