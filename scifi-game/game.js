// Neon Frontier - Sci-Fi Shooter
// Three.js based 3D browser game

// ==================== GLOBALS ====================
let scene, camera, renderer, clock;
let player, playerBody;
let npcs = [];
let buildings = [];
let bullets = [];
let particles = [];
let muzzleFlashes = [];
let pickups = [];

const WORLD_SIZE = 300;
const BUILDING_COUNT = 60;
const NPC_COUNT = 15;
const GRAVITY = -25;
const JUMP_FORCE = 10;
const PLAYER_SPEED = 12;
const SPRINT_MULTIPLIER = 1.8;
const BULLET_SPEED = 120;
const FIRE_RATE = 0.12;
const DAMAGE = 25;

let playerState = {
  hp: 100,
  maxHp: 100,
  ammo: 30,
  maxAmmo: 30,
  reserve: 120,
  score: 0,
  velocity: new THREE.Vector3(),
  onGround: true,
  isSprinting: false,
  lastShot: 0,
  isReloading: false,
  reloadTime: 1.5,
  kills: 0,
};

let keys = {};
let mouse = { x: 0, y: 0 };
let isPointerLocked = false;
let yaw = 0, pitch = 0;
let gameStarted = false;

// ==================== INITIALIZATION ====================

function init() {
  clock = new THREE.Clock();
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050510);
  scene.fog = new THREE.FogExp2(0x050510, 0.008);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 2, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: document.getElementById('game-canvas'),
    antialias: true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputEncoding = THREE.sRGBEncoding;

  setupLighting();
  createGround();
  createSkybox();
  createBuildings();
  createNPCs();
  createDecorations();
  createPickups();

  window.addEventListener('resize', onResize);
  document.addEventListener('keydown', e => { keys[e.code] = true; handleKeyPress(e); });
  document.addEventListener('keyup', e => keys[e.code] = false);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('click', onClick);
  document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === renderer.domElement;
  });

  updateLoadingProgress(100, 'Ready!');
  document.getElementById('start-btn').style.display = 'block';
}

function startGame() {
  document.getElementById('loading-screen').style.display = 'none';
  renderer.domElement.requestPointerLock();
  gameStarted = true;
  animate();
}

function updateLoadingProgress(pct, text) {
  document.getElementById('loading-progress').style.width = pct + '%';
  document.getElementById('loading-text').textContent = text;
}

// ==================== LIGHTING ====================

function setupLighting() {
  const ambient = new THREE.AmbientLight(0x111133, 0.4);
  scene.add(ambient);

  const moon = new THREE.DirectionalLight(0x4466aa, 0.6);
  moon.position.set(50, 80, 30);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 0.5;
  moon.shadow.camera.far = 200;
  moon.shadow.camera.left = -80;
  moon.shadow.camera.right = 80;
  moon.shadow.camera.top = 80;
  moon.shadow.camera.bottom = -80;
  scene.add(moon);

  const hemi = new THREE.HemisphereLight(0x0044aa, 0x002211, 0.3);
  scene.add(hemi);
}

// ==================== MATERIALS ====================

function createPBRMaterial(color, metalness, roughness, emissive, emissiveIntensity) {
  return new THREE.MeshStandardMaterial({
    color: color,
    metalness: metalness || 0.5,
    roughness: roughness || 0.5,
    emissive: emissive || 0x000000,
    emissiveIntensity: emissiveIntensity || 0,
  });
}

function createNeonMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: 2,
    metalness: 0.1,
    roughness: 0.2,
  });
}

// ==================== WORLD BUILDING ====================

function createGround() {
  const groundGeo = new THREE.PlaneGeometry(WORLD_SIZE * 2, WORLD_SIZE * 2, 50, 50);
  const groundMat = createPBRMaterial(0x0a0a14, 0.8, 0.3);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Grid lines on ground
  const gridHelper = new THREE.GridHelper(WORLD_SIZE * 2, 80, 0x003344, 0x001122);
  gridHelper.position.y = 0.01;
  scene.add(gridHelper);
}

function createSkybox() {
  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const starCount = 3000;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 200 + Math.random() * 200;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    positions[i*3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i*3+1] = Math.abs(r * Math.cos(phi));
    positions[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
    const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.15, 0.8, 0.5 + Math.random() * 0.5);
    colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const starMat = new THREE.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, opacity: 0.8 });
  scene.add(new THREE.Points(starGeo, starMat));
}

function createBuildings() {
  updateLoadingProgress(30, 'Generating city...');
  
  const buildingColors = [0x0a0a1a, 0x0d0d20, 0x080818, 0x0c0c22, 0x111128];
  const neonColors = [0x00ffff, 0xff00ff, 0x00ff88, 0xff3366, 0x4488ff, 0xffaa00];
  
  for (let i = 0; i < BUILDING_COUNT; i++) {
    const w = 5 + Math.random() * 15;
    const h = 10 + Math.random() * 50;
    const d = 5 + Math.random() * 15;
    const x = (Math.random() - 0.5) * WORLD_SIZE * 1.5;
    const z = (Math.random() - 0.5) * WORLD_SIZE * 1.5;

    // Skip if too close to spawn
    if (Math.abs(x) < 15 && Math.abs(z) < 15) continue;

    const buildingGroup = new THREE.Group();
    
    // Main body
    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    const bodyMat = createPBRMaterial(
      buildingColors[Math.floor(Math.random() * buildingColors.length)],
      0.9, 0.2
    );
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    buildingGroup.add(body);

    // Windows (emissive panels)
    const windowColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    const windowRows = Math.floor(h / 4);
    const windowCols = Math.floor(w / 3);
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowCols; col++) {
        if (Math.random() > 0.6) continue;
        const winGeo = new THREE.PlaneGeometry(1.5, 1.2);
        const winMat = createNeonMaterial(windowColor);
        winMat.emissiveIntensity = 0.3 + Math.random() * 0.7;
        
        // Front face
        const win = new THREE.Mesh(winGeo, winMat);
        win.position.set(
          -w/2 + 1.5 + col * 3,
          2 + row * 4,
          d/2 + 0.05
        );
        buildingGroup.add(win);

        // Back face
        const winBack = win.clone();
        winBack.position.z = -d/2 - 0.05;
        winBack.rotation.y = Math.PI;
        buildingGroup.add(winBack);
      }
    }

    // Neon trim on edges
    if (Math.random() > 0.5) {
      const trimColor = neonColors[Math.floor(Math.random() * neonColors.length)];
      const trimGeo = new THREE.BoxGeometry(w + 0.3, 0.15, d + 0.3);
      const trimMat = createNeonMaterial(trimColor);
      
      for (let t = 0; t < 3; t++) {
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.y = h * (0.3 + t * 0.3);
        buildingGroup.add(trim);
      }
    }

    // Rooftop antenna/structure
    if (Math.random() > 0.4) {
      const antennaGeo = new THREE.CylinderGeometry(0.1, 0.1, 5 + Math.random() * 10, 6);
      const antennaMat = createPBRMaterial(0x333344, 0.9, 0.3);
      const antenna = new THREE.Mesh(antennaGeo, antennaMat);
      antenna.position.y = h + 2.5;
      buildingGroup.add(antenna);

      // Blinking light
      const lightGeo = new THREE.SphereGeometry(0.3, 8, 8);
      const lightMat = createNeonMaterial(0xff0000);
      const light = new THREE.Mesh(lightGeo, lightMat);
      light.position.y = h + 7;
      light.userData.blink = true;
      light.userData.blinkOffset = Math.random() * Math.PI * 2;
      buildingGroup.add(light);
    }

    // Neon sign on some buildings
    if (Math.random() > 0.7) {
      addNeonSign(buildingGroup, w, h, d, neonColors);
    }

    // Point light for neon glow
    if (Math.random() > 0.5) {
      const ptLight = new THREE.PointLight(windowColor, 2, 25);
      ptLight.position.set(0, h * 0.5, d/2 + 2);
      buildingGroup.add(ptLight);
    }

    buildingGroup.position.set(x, 0, z);
    scene.add(buildingGroup);
    buildings.push({
      mesh: buildingGroup,
      bounds: { x: x, z: z, hw: w/2 + 0.5, hd: d/2 + 0.5, h: h }
    });
  }
}

function addNeonSign(group, w, h, d, neonColors) {
  const signColor = neonColors[Math.floor(Math.random() * neonColors.length)];
  const signs = ['CYBER', 'NEXUS', 'TECH', 'NEON', 'DATA', 'SYNC', 'CORE', 'FLUX', 'GRID', 'ZERO'];
  const signText = signs[Math.floor(Math.random() * signs.length)];
  
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 256, 64);
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const hex = '#' + new THREE.Color(signColor).getHexString();
  ctx.fillStyle = hex;
  ctx.shadowColor = hex;
  ctx.shadowBlur = 15;
  ctx.fillText(signText, 128, 32);
  
  const texture = new THREE.CanvasTexture(canvas);
  const signGeo = new THREE.PlaneGeometry(w * 0.8, w * 0.2);
  const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(0, h * 0.6, d/2 + 0.1);
  group.add(signMesh);
}

function createDecorations() {
  updateLoadingProgress(60, 'Adding details...');
  
  // Street lights
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() - 0.5) * WORLD_SIZE * 1.4;
    const z = (Math.random() - 0.5) * WORLD_SIZE * 1.4;
    
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 6, 6);
    const poleMat = createPBRMaterial(0x333344, 0.9, 0.3);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 3, z);
    pole.castShadow = true;
    scene.add(pole);
    
    // Lamp
    const lampGeo = new THREE.SphereGeometry(0.4, 8, 8);
    const lampColor = Math.random() > 0.5 ? 0x00ffff : 0xff00ff;
    const lampMat = createNeonMaterial(lampColor);
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(x, 6.2, z);
    scene.add(lamp);
    
    const ptLight = new THREE.PointLight(lampColor, 1.5, 20);
    ptLight.position.copy(lamp.position);
    scene.add(ptLight);
  }

  // Floating hologram billboards
  for (let i = 0; i < 8; i++) {
    const x = (Math.random() - 0.5) * WORLD_SIZE;
    const z = (Math.random() - 0.5) * WORLD_SIZE;
    
    const holoGeo = new THREE.PlaneGeometry(8, 5);
    const holoCanvas = document.createElement('canvas');
    holoCanvas.width = 512;
    holoCanvas.height = 320;
    const hCtx = holoCanvas.getContext('2d');
    
    const gradient = hCtx.createLinearGradient(0, 0, 512, 320);
    gradient.addColorStop(0, 'rgba(0, 255, 255, 0.3)');
    gradient.addColorStop(0.5, 'rgba(255, 0, 255, 0.3)');
    gradient.addColorStop(1, 'rgba(0, 255, 128, 0.3)');
    hCtx.fillStyle = gradient;
    hCtx.fillRect(0, 0, 512, 320);
    
    hCtx.font = 'bold 36px monospace';
    hCtx.textAlign = 'center';
    hCtx.fillStyle = '#0ff';
    hCtx.shadowColor = '#0ff';
    hCtx.shadowBlur = 10;
    const ads = ['NEON FRONTIER', 'UPGRADE NOW', 'NEW SECTOR', 'JOIN THE GRID', 'CYBERNET 2.0'];
    hCtx.fillText(ads[Math.floor(Math.random() * ads.length)], 256, 160);
    
    const holoTex = new THREE.CanvasTexture(holoCanvas);
    const holoMat = new THREE.MeshBasicMaterial({
      map: holoTex, transparent: true, opacity: 0.6, side: THREE.DoubleSide
    });
    const holo = new THREE.Mesh(holoGeo, holoMat);
    holo.position.set(x, 15 + Math.random() * 10, z);
    holo.userData.floatOffset = Math.random() * Math.PI * 2;
    holo.userData.isHologram = true;
    scene.add(holo);
  }

  // Ground details - hexagonal pads
  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * WORLD_SIZE;
    const z = (Math.random() - 0.5) * WORLD_SIZE;
    const padGeo = new THREE.CylinderGeometry(2, 2, 0.1, 6);
    const padMat = createPBRMaterial(0x0a1520, 0.7, 0.3, 0x00ffff, 0.3);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(x, 0.05, z);
    scene.add(pad);
  }

  // Hovering drones (decorative)
  for (let i = 0; i < 5; i++) {
    const droneGroup = new THREE.Group();
    const droneBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 8, 6),
      createPBRMaterial(0x222244, 0.9, 0.2, 0x00ffff, 0.5)
    );
    droneGroup.add(droneBody);
    
    const droneLight = new THREE.PointLight(0x00ffff, 1, 15);
    droneLight.position.y = -0.3;
    droneGroup.add(droneLight);
    
    droneGroup.position.set(
      (Math.random() - 0.5) * WORLD_SIZE,
      20 + Math.random() * 15,
      (Math.random() - 0.5) * WORLD_SIZE
    );
    droneGroup.userData.isDrone = true;
    droneGroup.userData.origin = droneGroup.position.clone();
    droneGroup.userData.phase = Math.random() * Math.PI * 2;
    scene.add(droneGroup);
  }
}

// ==================== NPCs ====================

const NPC_NAMES = ['Unit-7', 'Hex-9', 'Nova', 'Cipher', 'Blitz', 'Volt', 'Prism', 'Echo', 'Ash', 'Flux', 'Grid', 'Wire', 'Byte', 'Iris', 'Zion'];

const NPC_DIALOGUES = {
  idle: [
    "This sector is quiet... too quiet.",
    "Have you been to the upper grid? It's chaos.",
    "The core mainframe went down last cycle.",
    "Watch your six. Raiders patrol at night.",
    "Need supplies? Check the drop zones.",
    "I've seen things in the deep grid...",
    "Stay sharp, stranger.",
    "Another wanderer in the neon waste.",
  ],
  scared: [
    "Don't shoot! I'm unarmed!",
    "Please, I don't want trouble!",
    "Whoa, easy there!",
    "I'm just a civilian!",
    "Back off!",
  ],
  hostile: [
    "You'll regret that!",
    "Target acquired!",
    "Engaging hostile!",
    "You messed with the wrong unit!",
    "Taking you down!",
  ],
  hurt: [
    "Argh! Why?!",
    "I'll remember this!",
    "You're making a mistake!",
    "Cease fire!",
  ],
  dead: [
    "System... shutting... down...",
    "Critical failure...",
    "Error... fatal...",
  ]
};

function createNPCMesh(colorScheme) {
  const group = new THREE.Group();
  
  // Body
  const bodyGeo = new THREE.BoxGeometry(0.8, 1.2, 0.5);
  const bodyMat = createPBRMaterial(colorScheme.body, 0.7, 0.3, colorScheme.glow, 0.3);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.1;
  body.castShadow = true;
  group.add(body);
  
  // Head
  const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const headMat = createPBRMaterial(colorScheme.head, 0.6, 0.3);
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 2;
  head.castShadow = true;
  group.add(head);
  
  // Visor
  const visorGeo = new THREE.PlaneGeometry(0.45, 0.15);
  const visorMat = createNeonMaterial(colorScheme.glow);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 2.05, 0.26);
  group.add(visor);
  
  // Legs
  for (let side = -1; side <= 1; side += 2) {
    const legGeo = new THREE.BoxGeometry(0.3, 0.8, 0.35);
    const legMat = createPBRMaterial(colorScheme.body, 0.7, 0.3);
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(side * 0.22, 0.4, 0);
    leg.castShadow = true;
    group.add(leg);
  }
  
  // Arms
  for (let side = -1; side <= 1; side += 2) {
    const armGeo = new THREE.BoxGeometry(0.2, 0.9, 0.25);
    const armMat = createPBRMaterial(colorScheme.body, 0.7, 0.3);
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(side * 0.55, 1.1, 0);
    arm.castShadow = true;
    arm.userData.isArm = true;
    arm.userData.side = side;
    group.add(arm);
  }
  
  // Shoulder pads
  for (let side = -1; side <= 1; side += 2) {
    const padGeo = new THREE.BoxGeometry(0.35, 0.15, 0.4);
    const padMat = createPBRMaterial(colorScheme.accent, 0.8, 0.2, colorScheme.glow, 0.2);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(side * 0.55, 1.7, 0);
    group.add(pad);
  }
  
  return group;
}

function createNPCs() {
  updateLoadingProgress(50, 'Spawning NPCs...');
  
  const colorSchemes = [
    { body: 0x1a1a3a, head: 0x222244, accent: 0x333366, glow: 0x00ffff },
    { body: 0x2a1a2a, head: 0x332233, accent: 0x443355, glow: 0xff00ff },
    { body: 0x1a2a1a, head: 0x223322, accent: 0x335533, glow: 0x00ff88 },
    { body: 0x2a2a1a, head: 0x333322, accent: 0x444433, glow: 0xffaa00 },
    { body: 0x1a1a2a, head: 0x222233, accent: 0x333344, glow: 0x4488ff },
  ];
  
  for (let i = 0; i < NPC_COUNT; i++) {
    let x, z;
    do {
      x = (Math.random() - 0.5) * WORLD_SIZE * 1.2;
      z = (Math.random() - 0.5) * WORLD_SIZE * 1.2;
    } while (Math.abs(x) < 10 && Math.abs(z) < 10);
    
    const scheme = colorSchemes[Math.floor(Math.random() * colorSchemes.length)];
    const mesh = createNPCMesh(scheme);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    
    const isHostile = Math.random() > 0.6;
    
    npcs.push({
      mesh: mesh,
      name: NPC_NAMES[i % NPC_NAMES.length],
      hp: 100,
      maxHp: 100,
      state: isHostile ? 'patrol' : 'idle', // idle, patrol, scared, hostile, fleeing, dead
      hostile: isHostile,
      speed: 2 + Math.random() * 3,
      detectRange: 25,
      attackRange: 20,
      lastAttack: 0,
      attackCooldown: 1.5 + Math.random(),
      patrolTarget: new THREE.Vector3(
        x + (Math.random() - 0.5) * 30,
        0,
        z + (Math.random() - 0.5) * 30
      ),
      patrolOrigin: new THREE.Vector3(x, 0, z),
      dialogueCooldown: 0,
      damageFlash: 0,
      walkCycle: Math.random() * Math.PI * 2,
      colorScheme: scheme,
    });
  }
}

// ==================== PICKUPS ====================

function createPickups() {
  updateLoadingProgress(70, 'Placing pickups...');
  
  for (let i = 0; i < 10; i++) {
    const type = Math.random() > 0.5 ? 'health' : 'ammo';
    const x = (Math.random() - 0.5) * WORLD_SIZE;
    const z = (Math.random() - 0.5) * WORLD_SIZE;
    
    const geo = new THREE.OctahedronGeometry(0.4, 0);
    const color = type === 'health' ? 0x00ff00 : 0xffaa00;
    const mat = createNeonMaterial(color);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 1, z);
    scene.add(mesh);
    
    const light = new THREE.PointLight(color, 1, 8);
    light.position.copy(mesh.position);
    scene.add(light);
    
    pickups.push({
      mesh: mesh,
      light: light,
      type: type,
      active: true,
      respawnTimer: 0,
    });
  }
}

// ==================== INPUT ====================

function onMouseMove(e) {
  if (!isPointerLocked) return;
  const sens = 0.002;
  yaw -= e.movementX * sens;
  pitch -= e.movementY * sens;
  pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, pitch));
}

function onClick() {
  if (!gameStarted) return;
  if (!isPointerLocked) {
    renderer.domElement.requestPointerLock();
    return;
  }
  shoot();
}

function handleKeyPress(e) {
  if (!gameStarted) return;
  if (e.code === 'Space' && playerState.onGround) {
    playerState.velocity.y = JUMP_FORCE;
    playerState.onGround = false;
  }
  if (e.code === 'KeyR' && !playerState.isReloading) {
    reload();
  }
  if (e.code === 'KeyE') {
    interact();
  }
  if (e.code === 'KeyH') {
    const info = document.getElementById('controls-info');
    info.style.display = info.style.display === 'block' ? 'none' : 'block';
  }
}

// ==================== SHOOTING ====================

function shoot() {
  if (playerState.isReloading) return;
  if (playerState.ammo <= 0) { reload(); return; }
  
  const now = clock.getElapsedTime();
  if (now - playerState.lastShot < FIRE_RATE) return;
  playerState.lastShot = now;
  playerState.ammo--;
  
  updateAmmoDisplay();
  
  // Bullet
  const direction = new THREE.Vector3(0, 0, -1);
  direction.applyQuaternion(camera.quaternion);
  
  // Small spread
  direction.x += (Math.random() - 0.5) * 0.02;
  direction.y += (Math.random() - 0.5) * 0.02;
  direction.z += (Math.random() - 0.5) * 0.02;
  direction.normalize();
  
  const bulletGeo = new THREE.SphereGeometry(0.06, 4, 4);
  const bulletMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
  const bullet = new THREE.Mesh(bulletGeo, bulletMat);
  bullet.position.copy(camera.position);
  scene.add(bullet);
  
  // Tracer
  const tracerGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 4);
  tracerGeo.rotateX(Math.PI / 2);
  const tracerMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.6 });
  const tracer = new THREE.Mesh(tracerGeo, tracerMat);
  tracer.position.copy(bullet.position);
  tracer.quaternion.copy(camera.quaternion);
  scene.add(tracer);
  
  bullets.push({
    mesh: bullet,
    tracer: tracer,
    velocity: direction.clone().multiplyScalar(BULLET_SPEED),
    life: 2,
  });
  
  // Muzzle flash
  createMuzzleFlash();
  
  // Raycast for hit detection
  const raycaster = new THREE.Raycaster(camera.position.clone(), direction, 0, 100);
  checkBulletHits(raycaster);
}

function createMuzzleFlash() {
  const flashGeo = new THREE.PlaneGeometry(0.5, 0.5);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x00ffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide
  });
  const flash = new THREE.Mesh(flashGeo, flashMat);
  const offset = new THREE.Vector3(0.3, -0.2, -0.8);
  offset.applyQuaternion(camera.quaternion);
  flash.position.copy(camera.position).add(offset);
  flash.quaternion.copy(camera.quaternion);
  scene.add(flash);
  muzzleFlashes.push({ mesh: flash, life: 0.05 });
}

function checkBulletHits(raycaster) {
  for (const npc of npcs) {
    if (npc.state === 'dead') continue;
    
    const npcParts = [];
    npc.mesh.traverse(child => {
      if (child.isMesh) npcParts.push(child);
    });
    
    const hits = raycaster.intersectObjects(npcParts);
    if (hits.length > 0) {
      damageNPC(npc, DAMAGE);
      showHitMarker();
      createHitParticles(hits[0].point);
      break;
    }
  }
}

function damageNPC(npc, damage) {
  npc.hp -= damage;
  npc.damageFlash = 0.2;
  
  // Flash red
  npc.mesh.traverse(child => {
    if (child.isMesh && child.material) {
      child.material._origEmissive = child.material.emissive.clone();
      child.material.emissive.set(0xff0000);
      child.material.emissiveIntensity = 2;
    }
  });
  
  if (npc.hp <= 0) {
    killNPC(npc);
  } else {
    // React to being hit
    if (npc.hostile) {
      npc.state = 'hostile';
      showNPCDialogue(npc, 'hostile');
    } else {
      if (Math.random() > 0.3) {
        npc.state = 'fleeing';
        showNPCDialogue(npc, 'scared');
      } else {
        npc.state = 'hostile';
        npc.hostile = true;
        showNPCDialogue(npc, 'hostile');
      }
    }
  }
}

function killNPC(npc) {
  npc.state = 'dead';
  npc.hp = 0;
  playerState.score += 100;
  playerState.kills++;
  updateScore();
  
  showNPCDialogue(npc, 'dead');
  addKillFeed(npc.name);
  
  // Death animation - fall over
  const tween = { progress: 0 };
  npc.mesh.userData.deathTween = tween;
  
  // Spawn pickup on death
  if (Math.random() > 0.5) {
    spawnPickup(npc.mesh.position.clone(), Math.random() > 0.5 ? 'health' : 'ammo');
  }
  
  // Respawn after 15 seconds
  setTimeout(() => respawnNPC(npc), 15000);
}

function respawnNPC(npc) {
  npc.hp = npc.maxHp;
  npc.state = npc.hostile ? 'patrol' : 'idle';
  npc.mesh.rotation.set(0, 0, 0);
  npc.mesh.position.set(
    npc.patrolOrigin.x + (Math.random() - 0.5) * 20,
    0,
    npc.patrolOrigin.z + (Math.random() - 0.5) * 20
  );
  
  // Reset materials
  npc.mesh.traverse(child => {
    if (child.isMesh && child.material && child.material._origEmissive) {
      child.material.emissive.copy(child.material._origEmissive);
      child.material.emissiveIntensity = child.material._origIntensity || 0.3;
    }
  });
}

function spawnPickup(pos, type) {
  const geo = new THREE.OctahedronGeometry(0.4, 0);
  const color = type === 'health' ? 0x00ff00 : 0xffaa00;
  const mat = createNeonMaterial(color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  mesh.position.y = 1;
  scene.add(mesh);
  
  const light = new THREE.PointLight(color, 1, 8);
  light.position.copy(mesh.position);
  scene.add(light);
  
  pickups.push({ mesh, light, type, active: true, respawnTimer: 0 });
}

function reload() {
  if (playerState.reserve <= 0 || playerState.ammo === playerState.maxAmmo) return;
  playerState.isReloading = true;
  
  setTimeout(() => {
    const needed = playerState.maxAmmo - playerState.ammo;
    const available = Math.min(needed, playerState.reserve);
    playerState.ammo += available;
    playerState.reserve -= available;
    playerState.isReloading = false;
    updateAmmoDisplay();
  }, playerState.reloadTime * 1000);
}

function interact() {
  // Find nearest NPC within range
  for (const npc of npcs) {
    if (npc.state === 'dead') continue;
    const dist = camera.position.distanceTo(npc.mesh.position);
    if (dist < 5) {
      showNPCDialogue(npc, npc.state === 'hostile' ? 'hostile' : 'idle');
      return;
    }
  }
}

// ==================== NPC AI ====================

function updateNPCs(dt) {
  const playerPos = camera.position;
  
  for (const npc of npcs) {
    if (npc.state === 'dead') {
      // Death animation
      if (npc.mesh.rotation.x > -Math.PI / 2) {
        npc.mesh.rotation.x -= dt * 3;
        if (npc.mesh.rotation.x < -Math.PI / 2) npc.mesh.rotation.x = -Math.PI / 2;
      }
      continue;
    }
    
    // Damage flash recovery
    if (npc.damageFlash > 0) {
      npc.damageFlash -= dt;
      if (npc.damageFlash <= 0) {
        npc.mesh.traverse(child => {
          if (child.isMesh && child.material && child.material._origEmissive) {
            child.material.emissive.copy(child.material._origEmissive);
            child.material.emissiveIntensity = child.material._origIntensity || 0.3;
          }
        });
      }
    }
    
    // Dialogue cooldown
    if (npc.dialogueCooldown > 0) npc.dialogueCooldown -= dt;
    
    const distToPlayer = npc.mesh.position.distanceTo(playerPos);
    const dirToPlayer = new THREE.Vector3().subVectors(playerPos, npc.mesh.position).normalize();
    
    switch (npc.state) {
      case 'idle':
        // Walk cycle animation
        npc.walkCycle += dt * 2;
        animateNPCIdle(npc, dt);
        
        // React if player gets close
        if (distToPlayer < npc.detectRange) {
          if (distToPlayer < 5 && npc.dialogueCooldown <= 0) {
            showNPCDialogue(npc, 'idle');
            npc.dialogueCooldown = 10;
          }
          // Look at player
          const targetAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
          npc.mesh.rotation.y = lerpAngle(npc.mesh.rotation.y, targetAngle, dt * 3);
        }
        break;
        
      case 'patrol':
        npc.walkCycle += dt * 4;
        animateNPCWalk(npc, dt);
        
        const dirToTarget = new THREE.Vector3().subVectors(npc.patrolTarget, npc.mesh.position);
        dirToTarget.y = 0;
        
        if (dirToTarget.length() < 2) {
          npc.patrolTarget.set(
            npc.patrolOrigin.x + (Math.random() - 0.5) * 40,
            0,
            npc.patrolOrigin.z + (Math.random() - 0.5) * 40
          );
        } else {
          dirToTarget.normalize();
          npc.mesh.position.x += dirToTarget.x * npc.speed * dt;
          npc.mesh.position.z += dirToTarget.z * npc.speed * dt;
          const angle = Math.atan2(dirToTarget.x, dirToTarget.z);
          npc.mesh.rotation.y = lerpAngle(npc.mesh.rotation.y, angle, dt * 5);
        }
        
        // Detect player
        if (distToPlayer < npc.detectRange) {
          npc.state = 'hostile';
          showNPCDialogue(npc, 'hostile');
        }
        break;
        
      case 'hostile':
        npc.walkCycle += dt * 6;
        
        // Face and move toward player
        const attackAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
        npc.mesh.rotation.y = lerpAngle(npc.mesh.rotation.y, attackAngle, dt * 8);
        
        if (distToPlayer > npc.attackRange) {
          // Move toward player
          npc.mesh.position.x += dirToPlayer.x * npc.speed * 1.5 * dt;
          npc.mesh.position.z += dirToPlayer.z * npc.speed * 1.5 * dt;
          animateNPCWalk(npc, dt);
        } else {
          // Attack
          const now = clock.getElapsedTime();
          if (now - npc.lastAttack > npc.attackCooldown) {
            npc.lastAttack = now;
            npcAttack(npc);
          }
        }
        
        // Lose aggro at distance
        if (distToPlayer > npc.detectRange * 2) {
          npc.state = npc.hostile ? 'patrol' : 'idle';
        }
        break;
        
      case 'fleeing':
        npc.walkCycle += dt * 8;
        animateNPCWalk(npc, dt);
        
        // Run away from player
        const fleeDir = new THREE.Vector3().subVectors(npc.mesh.position, playerPos).normalize();
        npc.mesh.position.x += fleeDir.x * npc.speed * 2 * dt;
        npc.mesh.position.z += fleeDir.z * npc.speed * 2 * dt;
        
        const fleeAngle = Math.atan2(fleeDir.x, fleeDir.z);
        npc.mesh.rotation.y = lerpAngle(npc.mesh.rotation.y, fleeAngle, dt * 8);
        
        // Stop fleeing if far enough
        if (distToPlayer > npc.detectRange * 1.5) {
          npc.state = 'idle';
        }
        break;
        
      case 'scared':
        // Cower in place
        if (distToPlayer > npc.detectRange) {
          npc.state = 'idle';
        }
        const scareAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
        npc.mesh.rotation.y = lerpAngle(npc.mesh.rotation.y, scareAngle, dt * 5);
        break;
    }
    
    // Keep on ground and within bounds
    npc.mesh.position.y = 0;
    npc.mesh.position.x = THREE.MathUtils.clamp(npc.mesh.position.x, -WORLD_SIZE, WORLD_SIZE);
    npc.mesh.position.z = THREE.MathUtils.clamp(npc.mesh.position.z, -WORLD_SIZE, WORLD_SIZE);
  }
}

function animateNPCIdle(npc, dt) {
  npc.mesh.traverse(child => {
    if (child.userData.isArm) {
      child.rotation.x = Math.sin(npc.walkCycle) * 0.1;
    }
  });
}

function animateNPCWalk(npc, dt) {
  npc.mesh.traverse(child => {
    if (child.userData.isArm) {
      child.rotation.x = Math.sin(npc.walkCycle) * 0.5 * child.userData.side;
    }
  });
}

function npcAttack(npc) {
  // NPC shoots at player
  const dir = new THREE.Vector3().subVectors(camera.position, npc.mesh.position).normalize();
  dir.x += (Math.random() - 0.5) * 0.15;
  dir.y += (Math.random() - 0.5) * 0.15;
  dir.z += (Math.random() - 0.5) * 0.15;
  
  const bulletGeo = new THREE.SphereGeometry(0.05, 4, 4);
  const bulletMat = new THREE.MeshBasicMaterial({ color: 0xff3300 });
  const bullet = new THREE.Mesh(bulletGeo, bulletMat);
  bullet.position.copy(npc.mesh.position);
  bullet.position.y += 1.5;
  scene.add(bullet);
  
  bullets.push({
    mesh: bullet,
    tracer: null,
    velocity: dir.multiplyScalar(BULLET_SPEED * 0.6),
    life: 2,
    isEnemy: true,
    damage: 8 + Math.random() * 7,
  });
}

// ==================== UI ====================

function showNPCDialogue(npc, category) {
  const dialogues = NPC_DIALOGUES[category];
  if (!dialogues) return;
  const text = dialogues[Math.floor(Math.random() * dialogues.length)];
  
  const el = document.getElementById('npc-dialogue');
  el.querySelector('.npc-name').textContent = npc.name;
  el.querySelector('.npc-text').textContent = text;
  el.style.display = 'block';
  
  setTimeout(() => { el.style.display = 'none'; }, 3000);
}

function showHitMarker() {
  const el = document.getElementById('hit-marker');
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 100);
}

function showDamageOverlay() {
  const el = document.getElementById('damage-overlay');
  el.style.opacity = '1';
  setTimeout(() => { el.style.opacity = '0'; }, 300);
}

function addKillFeed(name) {
  const feed = document.getElementById('kill-feed');
  const entry = document.createElement('div');
  entry.className = 'kill-entry';
  entry.textContent = `You eliminated ${name}`;
  feed.appendChild(entry);
  setTimeout(() => entry.remove(), 4000);
}

function updateAmmoDisplay() {
  document.getElementById('ammo-text').textContent = playerState.ammo;
  document.getElementById('ammo-reserve').textContent = playerState.reserve;
  document.getElementById('weapon-name').textContent = playerState.isReloading ? 'RELOADING...' : 'PLASMA RIFLE';
}

function updateScore() {
  document.getElementById('score-text').textContent = playerState.score;
}

function updateHealthUI() {
  document.getElementById('hp-text').textContent = Math.max(0, Math.round(playerState.hp));
  document.getElementById('health-fill').style.width = (playerState.hp / playerState.maxHp * 100) + '%';
  
  if (playerState.hp < 30) {
    document.getElementById('health-fill').style.background = 'linear-gradient(90deg, #f00, #f44)';
  } else {
    document.getElementById('health-fill').style.background = 'linear-gradient(90deg, #0f0, #0ff)';
  }
}

function updateMinimap() {
  const canvas = document.getElementById('minimap-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 150, 150);
  
  ctx.fillStyle = 'rgba(0, 10, 20, 0.8)';
  ctx.fillRect(0, 0, 150, 150);
  
  const scale = 150 / (WORLD_SIZE * 0.8);
  const cx = 75, cy = 75;
  const px = camera.position.x, pz = camera.position.z;
  
  // Buildings
  ctx.fillStyle = 'rgba(0, 100, 150, 0.5)';
  for (const b of buildings) {
    const bx = cx + (b.bounds.x - px) * scale;
    const bz = cy + (b.bounds.z - pz) * scale;
    if (bx > -10 && bx < 160 && bz > -10 && bz < 160) {
      ctx.fillRect(bx - 2, bz - 2, 4, 4);
    }
  }
  
  // NPCs
  for (const npc of npcs) {
    if (npc.state === 'dead') continue;
    const nx = cx + (npc.mesh.position.x - px) * scale;
    const nz = cy + (npc.mesh.position.z - pz) * scale;
    if (nx > 0 && nx < 150 && nz > 0 && nz < 150) {
      ctx.fillStyle = npc.state === 'hostile' ? '#f00' : '#0f0';
      ctx.beginPath();
      ctx.arc(nx, nz, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  // Pickups
  ctx.fillStyle = '#ff0';
  for (const p of pickups) {
    if (!p.active) continue;
    const ux = cx + (p.mesh.position.x - px) * scale;
    const uz = cy + (p.mesh.position.z - pz) * scale;
    if (ux > 0 && ux < 150 && uz > 0 && uz < 150) {
      ctx.fillRect(ux - 1, uz - 1, 2, 2);
    }
  }
  
  // Player (center, with direction)
  ctx.fillStyle = '#0ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  
  // Direction indicator
  ctx.strokeStyle = '#0ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - Math.sin(yaw) * 10, cy - Math.cos(yaw) * 10);
  ctx.stroke();
}

// ==================== PARTICLES ====================

function createHitParticles(position) {
  for (let i = 0; i < 8; i++) {
    const geo = new THREE.SphereGeometry(0.05, 4, 4);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ffff, transparent: true, opacity: 1,
    });
    const particle = new THREE.Mesh(geo, mat);
    particle.position.copy(position);
    scene.add(particle);
    
    particles.push({
      mesh: particle,
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        Math.random() * 5,
        (Math.random() - 0.5) * 8
      ),
      life: 0.5 + Math.random() * 0.3,
    });
  }
}

// ==================== PLAYER ====================

function updatePlayer(dt) {
  const moveDir = new THREE.Vector3();
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  
  if (keys['KeyW']) moveDir.add(forward);
  if (keys['KeyS']) moveDir.sub(forward);
  if (keys['KeyA']) moveDir.sub(right);
  if (keys['KeyD']) moveDir.add(right);
  
  if (moveDir.length() > 0) moveDir.normalize();
  
  playerState.isSprinting = keys['ShiftLeft'] || keys['ShiftRight'];
  const speed = PLAYER_SPEED * (playerState.isSprinting ? SPRINT_MULTIPLIER : 1);
  
  const newPos = camera.position.clone();
  newPos.x += moveDir.x * speed * dt;
  newPos.z += moveDir.z * speed * dt;
  
  // Collision with buildings
  let canMove = true;
  for (const b of buildings) {
    if (newPos.x > b.bounds.x - b.bounds.hw && newPos.x < b.bounds.x + b.bounds.hw &&
        newPos.z > b.bounds.z - b.bounds.hd && newPos.z < b.bounds.z + b.bounds.hd &&
        camera.position.y < b.bounds.h) {
      canMove = false;
      break;
    }
  }
  
  if (canMove) {
    camera.position.x = newPos.x;
    camera.position.z = newPos.z;
  }
  
  // Gravity
  playerState.velocity.y += GRAVITY * dt;
  camera.position.y += playerState.velocity.y * dt;
  
  if (camera.position.y <= 2) {
    camera.position.y = 2;
    playerState.velocity.y = 0;
    playerState.onGround = true;
  }
  
  // World bounds
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -WORLD_SIZE, WORLD_SIZE);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -WORLD_SIZE, WORLD_SIZE);
  
  // Camera rotation
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  
  // Head bob
  if (moveDir.length() > 0 && playerState.onGround) {
    const bobSpeed = playerState.isSprinting ? 12 : 8;
    const bobAmount = playerState.isSprinting ? 0.05 : 0.03;
    camera.position.y += Math.sin(clock.getElapsedTime() * bobSpeed) * bobAmount;
  }
  
  // Health regen
  if (playerState.hp < playerState.maxHp) {
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + dt * 2);
    updateHealthUI();
  }
}

// ==================== BULLETS ====================

function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.mesh.position.add(b.velocity.clone().multiplyScalar(dt));
    if (b.tracer) {
      b.tracer.position.copy(b.mesh.position);
    }
    b.life -= dt;
    
    // Enemy bullet - check if hits player
    if (b.isEnemy) {
      const dist = b.mesh.position.distanceTo(camera.position);
      if (dist < 1.5) {
        playerState.hp -= b.damage;
        updateHealthUI();
        showDamageOverlay();
        b.life = 0;
        
        if (playerState.hp <= 0) {
          playerState.hp = playerState.maxHp;
          playerState.ammo = playerState.maxAmmo;
          playerState.score = Math.max(0, playerState.score - 50);
          camera.position.set(0, 2, 0);
          updateScore();
          updateAmmoDisplay();
        }
      }
    }
    
    if (b.life <= 0) {
      scene.remove(b.mesh);
      if (b.tracer) scene.remove(b.tracer);
      bullets.splice(i, 1);
    }
  }
}

// ==================== PARTICLES UPDATE ====================

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.mesh.position.add(p.velocity.clone().multiplyScalar(dt));
    p.velocity.y -= 10 * dt;
    p.life -= dt;
    p.mesh.material.opacity = p.life / 0.8;
    
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
    }
  }
  
  // Muzzle flashes
  for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
    muzzleFlashes[i].life -= dt;
    if (muzzleFlashes[i].life <= 0) {
      scene.remove(muzzleFlashes[i].mesh);
      muzzleFlashes.splice(i, 1);
    }
  }
}

// ==================== PICKUPS UPDATE ====================

function updatePickups(dt) {
  for (const p of pickups) {
    if (!p.active) continue;
    
    p.mesh.rotation.y += dt * 2;
    p.mesh.position.y = 1 + Math.sin(clock.getElapsedTime() * 2) * 0.3;
    
    const dist = camera.position.distanceTo(p.mesh.position);
    if (dist < 2) {
      if (p.type === 'health' && playerState.hp < playerState.maxHp) {
        playerState.hp = Math.min(playerState.maxHp, playerState.hp + 30);
        updateHealthUI();
        p.active = false;
        p.mesh.visible = false;
        p.light.visible = false;
        setTimeout(() => {
          p.active = true;
          p.mesh.visible = true;
          p.light.visible = true;
        }, 20000);
      } else if (p.type === 'ammo') {
        playerState.reserve += 30;
        updateAmmoDisplay();
        p.active = false;
        p.mesh.visible = false;
        p.light.visible = false;
        setTimeout(() => {
          p.active = true;
          p.mesh.visible = true;
          p.light.visible = true;
        }, 20000);
      }
    }
  }
}

// ==================== WORLD ANIMATIONS ====================

function updateWorldAnimations(dt) {
  const time = clock.getElapsedTime();
  
  scene.traverse(child => {
    // Blinking lights
    if (child.userData.blink) {
      child.material.emissiveIntensity = (Math.sin(time * 3 + child.userData.blinkOffset) + 1) * 0.5 + 0.3;
    }
    
    // Floating holograms
    if (child.userData.isHologram) {
      child.position.y += Math.sin(time * 0.5 + child.userData.floatOffset) * 0.005;
      child.rotation.y = Math.sin(time * 0.2 + child.userData.floatOffset) * 0.3;
    }
    
    // Drones
    if (child.userData.isDrone) {
      const origin = child.userData.origin;
      child.position.x = origin.x + Math.sin(time * 0.3 + child.userData.phase) * 20;
      child.position.z = origin.z + Math.cos(time * 0.4 + child.userData.phase) * 20;
      child.position.y = origin.y + Math.sin(time * 0.8 + child.userData.phase) * 3;
    }
  });
}

// ==================== UTILITY ====================

function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ==================== GAME LOOP ====================

function animate() {
  requestAnimationFrame(animate);
  
  const dt = Math.min(clock.getDelta(), 0.05);
  
  if (gameStarted) {
    updatePlayer(dt);
    updateNPCs(dt);
    updateBullets(dt);
    updateParticles(dt);
    updatePickups(dt);
    updateWorldAnimations(dt);
    updateMinimap();
  }
  
  renderer.render(scene, camera);
}

// ==================== INIT ====================

updateLoadingProgress(10, 'Loading engine...');
setTimeout(() => {
  updateLoadingProgress(20, 'Setting up scene...');
  init();
}, 100);
