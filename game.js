
import * as THREE from 'three';

const $ = id => document.getElementById(id);

let scene, camera, renderer, clock;
let player, car;
let houseGroup, roofGroup, cityGroup, interiorGroup, npcGroup, carGroup;
let currentPlace = 'home';
let currentAction = null;
let inCar = false;
let roofOpen = false;
let targetPosition = null;
let playerName = 'Resident';
let supabase = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const npcs = [];
const moveKeys = {};
let carSpeed = 0;

const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_KEY = 'YOUR_SUPABASE_ANON_KEY';

function showError(error) {
  console.error(error);
  $('loading').classList.add('hidden');
  $('authScreen').classList.add('hidden');
  $('errorScreen').classList.remove('hidden');
  $('errorText').textContent = error?.message || String(error);
}

function say(text) {
  $('message').textContent = text;
  $('message').classList.remove('hidden');
  clearTimeout(say.timer);
  say.timer = setTimeout(() => {
    $('message').classList.add('hidden');
  }, 3000);
}

function box(parent, name, x, y, z, w, h, d, color, action = null) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color })
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.label = name;

  if (action) {
    mesh.userData.action = action;
  }

  parent.add(mesh);
  return mesh;
}

function cylinder(parent, x, y, z, radius, height, color) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 16),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, x, y, z, radius, color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 16, 12),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makePlayer() {
  const group = new THREE.Group();

  cylinder(group, 0, 0.65, 0, 0.25, 0.8, 0x2475bd);
  sphere(group, 0, 1.25, 0, 0.23, 0x9a6847);

  box(group, 'Hair', 0, 1.43, 0, 0.35, 0.13, 0.35, 0x191919);

  const legs = box(group, 'Legs', 0, 0.17, 0, 0.32, 0.3, 0.22, 0x202b39);
  group.position.set(0, 0, 2.8);

  scene.add(group);
  return group;
}

function createHouse() {
  houseGroup = new THREE.Group();
  roofGroup = new THREE.Group();

  scene.add(houseGroup);
  scene.add(roofGroup);

  box(houseGroup, 'House floor', 0, -0.12, 0, 12, 0.25, 10, 0xc5a47c);

  // Outer walls
  box(houseGroup, 'Back wall', 0, 1.5, -5, 12, 3, 0.25, 0xe7dfce);
  box(houseGroup, 'Left wall', -6, 1.5, 0, 0.25, 3, 10, 0xe7dfce);
  box(houseGroup, 'Right wall', 6, 1.5, 0, 0.25, 3, 10, 0xe7dfce);
  box(houseGroup, 'Front wall', 0, 1.5, 5, 12, 3, 0xe7dfce);

  // Bedroom
  box(houseGroup, 'Bedroom bed', -3.5, 0.5, -2.5, 2.5, 0.5, 3, 0x79533c,
    { type: 'bed' });
  box(houseGroup, 'Pillow', -3.5, 0.82, -3.5, 1.2, 0.2, 0.6, 0xffffff);
  box(houseGroup, 'Wardrobe', -5, 1.2, -3.7, 1.2, 2.3, 1, 0x65442d,
    { type: 'wardrobe' });

  // Sitting room
  box(houseGroup, 'Sofa', 2.4, 0.5, 1.2, 3, 0.8, 1.1, 0x275c4c,
    { type: 'sofa' });
  box(houseGroup, 'TV stand', 2.4, 0.35, -1.3, 2, 0.6, 0x533b2c);
  box(houseGroup, 'Television', 2.4, 1.25, -1.3, 2, 1.2, 0x111820,
    { type: 'tv' });

  // Kitchen
  box(houseGroup, 'Kitchen counter', -2.5, 0.65, 2.8, 3, 1.2, 1, 0xb7b5a9);
  box(houseGroup, 'Fridge', -5, 1.1, 2.5, 1.2, 2.1, 1.1, 0xe5e8eb,
    { type: 'fridge' });
  box(houseGroup, 'Cooker', -1, 0.55, 3.8, 1.3, 1, 1, 0x333333,
    { type: 'cooker' });

  // Bathroom
  box(houseGroup, 'Bathroom sink', 4.2, 0.55, -3.4, 1, 1, 0.7, 0xffffff,
    { type: 'sink' });
  box(houseGroup, 'Toilet', 4.2, 0.4, -1.8, 0.8, 0.8, 1, 0xffffff,
    { type: 'toilet' });
  box(houseGroup, 'Shower', 5, 1, -4.4, 0.7, 2, 0.7, 0x8dcde0,
    { type: 'shower' });

  // Roof
  box(roofGroup, 'Roof', 0, 3.2, 0, 12.5, 0.3, 10.5, 0x4a3930);
  roofGroup.visible = true;
}

function createCity() {
  cityGroup = new THREE.Group();
  scene.add(cityGroup);

  box(cityGroup, 'City ground', 0, -0.2, 0, 100, 0.3, 100, 0x647c58);
  box(cityGroup, 'Road', 0, -0.01, 0, 100, 0.08, 9, 0x33383b);

  for (let i = -4; i <= 4; i++) {
    box(cityGroup, 'Road marking', i * 10, 0.04, 0, 4, 0.02, 0.18, 0xffffff);
  }

  const buildings = [
    ['Shopping Mall', -17, -12, 12, 8, 0x9caab2, 'mall'],
    ['Supermarket', 17, -12, 10, 8, 0xe0b44c, 'supermarket'],
    ['Restaurant', -17, 13, 10, 8, 0xb75b3e, 'restaurant'],
    ['Hospital', 17, 13, 12, 9, 0xe5e8ee, 'hospital'],
    ['School', -34, 0, 12, 10, 0xd6b76b, 'school'],
    ['Hotel', 34, 0, 12, 10, 0xa8b9c8, 'hotel'],
    ['Police Station', 0, -28, 13, 9, 0x6e8ba9, 'police']
  ];

  for (const [name, x, z, w, d, color, place] of buildings) {
    const building = box(
      cityGroup, name, x, 3, z, w, 6, d, color,
      { type: 'building', place }
    );

    box(cityGroup, 'Building door', x, 0.9, z + d / 2 + 0.06,
      2, 1.8, 0.2, 0x49372a, { type: 'building', place });

    box(cityGroup, 'Building window', x - 3, 3.7, z + d / 2 + 0.08,
      1.7, 1.5, 0.15, 0x78c5d9);

    box(cityGroup, 'Building window', x + 3, 3.7, z + d / 2 + 0.08,
      1.7, 1.5, 0.15, 0x78c5d9);
  }

  // Trees
  for (let i = 0; i < 18; i++) {
    const x = (Math.random() - 0.5) * 85;
    const z = (Math.random() - 0.5) * 85;

    cylinder(cityGroup, x, 1, z, 0.25, 2, 0x60452e);
    sphere(cityGroup, x, 2.5, z, 1.2, 0x31834a);
  }
}

function createNPCs() {
  npcGroup = new THREE.Group();
  scene.add(npcGroup);

  for (let i = 0; i < 8; i++) {
    const npc = new THREE.Group();

    cylinder(npc, 0, 0.65, 0, 0.23, 0.8,
      [0x2467a5, 0xb64b37, 0x4b8854, 0x9c69ad][i % 4]);

    sphere(npc, 0, 1.25, 0, 0.22, 0x986b4d);

    npc.position.set(
      (Math.random() - 0.5) * 45,
      0,
      (Math.random() - 0.5) * 45
    );

    npc.userData.action = { type: 'npc' };
    npc.userData.label = 'City resident';
    npcGroup.add(npc);

    npcs.push({
      object: npc,
      direction: Math.random() * Math.PI * 2,
      timer: 0
    });
  }
}

function createCar() {
  carGroup = new THREE.Group();
  scene.add(carGroup);

  car = new THREE.Group();

  box(car, 'Car body', 0, 0.65, 0, 3.2, 0.7, 5, 0xc72d2d);
  box(car, 'Car roof', 0, 1.35, -0.3, 2.5, 0.9, 2.6, 0x9ab9c4);
  box(car, 'Car front glass', 0, 1.35, 1.05, 2.2, 0.7, 0.1, 0x9ab9c4);

  for (const x of [-1.5, 1.5]) {
    for (const z of [-1.6, 1.6]) {
      const wheel = cylinder(car, x, 0.4, z, 0.42, 0.25, 0x171717);
      wheel.rotation.z = Math.PI / 2;
    }
  }

  car.position.set(4, 0, 7);
  carGroup.add(car);
}

function clearInterior() {
  while (interiorGroup.children.length) {
    const obj = interiorGroup.children[0];
    interiorGroup.remove(obj);
    obj.traverse(child => {
      child.geometry?.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
  }
}

function createInterior(place) {
  clearInterior();

  box(interiorGroup, 'Interior floor', 0, -0.15, 0, 18, 0.3, 16, 0xd0b58c);
  box(interiorGroup, 'Interior back wall', 0, 2, -8, 18, 4, 0.3, 0xe8e5dc);
  box(interiorGroup, 'Interior left wall', -9, 2, 0, 0.3, 4, 16, 0xe8e5dc);
  box(interiorGroup, 'Interior right wall', 9, 2, 0, 0.3, 4, 16, 0xe8e5dc);

  const titles = {
    mall: 'Shopping Mall',
    supermarket: 'Supermarket',
    restaurant: 'Restaurant',
    hospital: 'Hospital',
    school: 'School',
    hotel: 'Hotel',
    police: 'Police Station'
  };

  if (place === 'mall' || place === 'supermarket') {
    box(interiorGroup, 'Shop counter', 0, 0.7, -4, 8, 1.3, 1.3, 0x8a5b3a,
      { type: 'shop' });

    for (let i = 0; i < 4; i++) {
      box(interiorGroup, 'Shop shelf', -6 + i * 4, 1, 1, 1.2, 2, 3,
        0x8d9c9d, { type: 'shop' });
    }
  }

  if (place === 'restaurant') {
    box(interiorGroup, 'Restaurant counter', 0, 0.8, -5, 7, 1.5, 1,
      0x795039, { type: 'food' });

    for (const x of [-5, 0, 5]) {
      box(interiorGroup, 'Restaurant table', x, 0.8, 1, 2.5, 0.2, 2,
        0x754b2d, { type: 'food' });
    }
  }

  if (place === 'hospital') {
    box(interiorGroup, 'Reception desk', 0, 0.7, -5, 7, 1.2, 1.2,
      0xffffff, { type: 'reception' });

    for (let i = 0; i < 3; i++) {
      box(interiorGroup, 'Hospital bed', -5 + i * 5, 0.5, 1,
        2.5, 0.5, 4, 0xffffff, { type: 'hospitalbed' });
    }
  }

  if (place === 'school') {
    box(interiorGroup, 'Teacher board', 0, 2.2, -7.5, 7, 2.5, 0.2,
      0x236c4c, { type: 'study' });

    for (let i = 0; i < 4; i++) {
      box(interiorGroup, 'Student desk', -5 + i * 3.3, 0.8, 0,
        2, 0.4, 1.5, 0x79532e, { type: 'study' });
    }
  }

  if (place === 'hotel') {
    box(interiorGroup, 'Hotel bed', 0, 0.5, 0, 4, 0.5, 3,
      0x79533c, { type: 'bed' });

    box(interiorGroup, 'Hotel television', 0, 1.7, -6,
      3, 1.5, 0.2, 0x111820, { type: 'tv' });
  }

  if (place === 'police') {
    box(interiorGroup, 'Police desk', 0, 0.7, -4, 6, 1.3, 1.2,
      0x536d85, { type: 'reception' });
  }

  $('locationName').textContent = titles[place] || place;
}

function showInteraction(action, label) {
  currentAction = action;
  $('objectName').textContent = label || 'Object';
  $('objectDescription').textContent = 'What would you like to do?';
  $('interactionPanel').classList.remove('hidden');
}

function performAction() {
  if (!currentAction) return;

  const type = currentAction.type;

  switch (type) {
    case 'bed':
      say('You are sleeping. Rest time!');
      player.visible = false;
      setTimeout(() => {
        player.visible = true;
        say('You have woken up feeling rested.');
      }, 2500);
      break;

    case 'sofa':
      say('You are sitting on the sofa.');
      break;

    case 'tv':
      say('The television is now on.');
      break;

    case 'fridge':
      say('You opened the fridge.');
      break;

    case 'cooker':
      say('You are using the cooker.');
      break;

    case 'wardrobe':
      say('You opened your wardrobe.');
      break;

    case 'sink':
      say('You are washing your hands.');
      break;

    case 'toilet':
      say('Bathroom interaction.');
      break;

    case 'shower':
      say('You are taking a shower.');
      break;

    case 'npc':
      say('Hello! Welcome to Lagos. How are you?');
      break;

    case 'building':
      travel(currentAction.place);
      break;

    case 'shop':
      say('Welcome! You are browsing the shop.');
      break;

    case 'food':
      say('You ordered food at the restaurant.');
      break;

    case 'reception':
      say('Welcome. How can we help you?');
      break;

    case 'hospitalbed':
      say('You are resting on the hospital bed.');
      break;

    case 'study':
      say('You are studying.');
      break;

    case 'car':
      enterCar();
      break;
  }

  $('interactionPanel').classList.add('hidden');
}

function travel(place) {
  currentPlace = place;
  inCar = false;
  carSpeed = 0;

  houseGroup.visible = false;
  roofGroup.visible = false;
  cityGroup.visible = false;
  npcGroup.visible = false;
  carGroup.visible = false;
  interiorGroup.visible = true;

  createInterior(place);

  player.position.set(0, 0, 5);
  player.visible = true;

  $('locationMenu').classList.add('hidden');
  $('drivingControls').classList.add('hidden');
  $('locationName').textContent = place;
  say('You arrived at ' + place + '.');
}

function goHome() {
  currentPlace = 'home';
  inCar = false;

  houseGroup.visible = true;
  cityGroup.visible = true;
  npcGroup.visible = false;
  carGroup.visible = false;
  interiorGroup.visible = false;
  roofGroup.visible = !roofOpen;

  player.visible = true;
  player.position.set(0, 0, 2.8);

  $('locationName').textContent = 'Your House';
  $('drivingControls').classList.add('hidden');
}

function goOutside() {
  currentPlace = 'outside';
  houseGroup.visible = false;
  roofGroup.visible = false;
  cityGroup.visible = true;
  npcGroup.visible = true;
  carGroup.visible = true;
  interiorGroup.visible = false;

  player.visible = true;
  player.position.set(0, 0, 5);

  $('locationName').textContent = 'Lagos City';
  $('drivingControls').classList.add('hidden');
}

function enterCar() {
  if (currentPlace !== 'outside') {
    say('Go outside first to use your car.');
    return;
  }

  inCar = true;
  player.visible = false;
  carSpeed = 0;
  $('drivingControls').classList.remove('hidden');
  say('You entered your car.');
}

function exitCar() {
  inCar = false;
  player.visible = true;
  player.position.set(car.position.x + 3, 0, car.position.z);
  $('drivingControls').classList.add('hidden');
  say('You left the car.');
}

function findAction(object) {
  let current = object;

  while (current) {
    if (current.userData?.action) {
      return current.userData.action;
    }
    current = current.parent;
  }

  return null;
}

function onCanvasClick(event) {
  if (!renderer || !camera) return;

  const rect = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const visibleGroups = [];

  if (currentPlace === 'home') {
    visibleGroups.push(houseGroup, roofGroup);
  } else if (currentPlace === 'outside') {
    visibleGroups.push(cityGroup, npcGroup, carGroup);
  } else {
    visibleGroups.push(interiorGroup);
  }

  const objects = [];
  for (const group of visibleGroups) {
    group.traverse(obj => {
      if (obj.isMesh) objects.push(obj);
    });
  }

  const hits = raycaster.intersectObjects(objects, false);

  if (!hits.length) {
    if (!inCar && currentPlace !== 'outside') {
      targetPosition = new THREE.Vector3(
        pointer.x * 4,
        0,
        pointer.y * 4
      );
    }
    return;
  }

  const hit = hits[0].object;
  const action = findAction(hit);

  if (action) {
    showInteraction(action, hit.userData.label);
  } else if (!inCar) {
    const point = hits[0].point;
    targetPosition = new THREE.Vector3(point.x, 0, point.z);
  }
}

function setupControls() {
  $('guestBtn').addEventListener('click', () => {
    playerName = 'Guest Resident';
    startGame();
  });

  $('loginBtn').addEventListener('click', () => authenticate('login'));
  $('signupBtn').addEventListener('click', () => authenticate('signup'));

  $('homeBtn').onclick = goHome;
  $('outsideBtn').onclick = goOutside;

  $('cityBtn').onclick = () => {
    $('locationMenu').classList.toggle('hidden');
  };

  $('closeLocations').onclick = () => {
    $('locationMenu').classList.add('hidden');
  };

  document.querySelectorAll('[data-place]').forEach(button => {
    button.onclick = () => travel(button.dataset.place);
  });

  $('roofBtn').onclick = () => {
    if (currentPlace !== 'home') {
      say('The roof control works at home.');
      return;
    }

    roofOpen = !roofOpen;
    roofGroup.visible = !roofOpen;
    say(roofOpen ? 'Roof opened. You can see inside!' : 'Roof closed.');
  };

  $('useBtn').onclick = performAction;

  $('closeInteraction').onclick = () => {
    $('interactionPanel').classList.add('hidden');
  };

  $('exitCar').onclick = exitCar;

  $('driveForward').onpointerdown = () => carSpeed = 0.16;
  $('driveForward').onpointerup = () => carSpeed = 0;
  $('driveForward').onpointerleave = () => carSpeed = 0;

  $('driveBack').onpointerdown = () => carSpeed = -0.12;
  $('driveBack').onpointerup = () => carSpeed = 0;
  $('driveBack').onpointerleave = () => carSpeed = 0;

  $('driveLeft').onclick = () => car.rotation.y += 0.12;
  $('driveRight').onclick = () => car.rotation.y -= 0.12;

  const movementButtons = [
    ['moveForward', 'forward'],
    ['moveBack', 'back'],
    ['moveLeft', 'left'],
    ['moveRight', 'right']
  ];

  for (const [id, direction] of movementButtons) {
    const button = $(id);
    button.onpointerdown = () => moveKeys[direction] = true;
    button.onpointerup = () => moveKeys[direction] = false;
    button.onpointerleave = () => moveKeys[direction] = false;
    button.onpointercancel = () => moveKeys[direction] = false;
  }
}

async function authenticate(mode) {
  const email = $('email').value.trim();
  const password = $('password').value;

  if (!email || !password) {
    $('authMessage').textContent = 'Enter your email and password.';
    return;
  }

  if (SUPABASE_URL.includes('YOUR_SUPABASE') ||
      SUPABASE_KEY.includes('YOUR_SUPABASE')) {
    $('authMessage').textContent =
      'Add your Supabase URL and anon key in game.js to use online accounts. Guest Play is available now.';
    return;
  }

  try {
    $('authMessage').textContent = 'Connecting...';

    if (!supabase) {
      const module = await import(
        'https://esm.sh/@supabase/supabase-js@2'
      );
      supabase = module.createClient(SUPABASE_URL, SUPABASE_KEY);
    }

    let result;

    if (mode === 'signup') {
      result = await supabase.auth.signUp({ email, password });

      if (result.error) throw result.error;

      if (result.data.user && !result.data.session) {
        $('authMessage').textContent =
          'Account created. Check your email to confirm, then log in.';
        return;
      }
    } else {
      result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
    }

    if (result.data.session) {
      playerName = email.split('@')[0];
      startGame();
    } else {
      $('authMessage').textContent =
        'Check your email for account confirmation.';
    }
  } catch (error) {
    $('authMessage').textContent = error.message;
  }
}

function startGame() {
  $('authScreen').classList.add('hidden');
  $('loading').classList.add('hidden');
  $('gameUI').classList.remove('hidden');
  $('playerName').textContent = playerName;
  say('Welcome to EKO LIFE!');
}

function updatePlayer(delta) {
  if (inCar) {
    car.position.x += Math.sin(car.rotation.y) * carSpeed;
    car.position.z += Math.cos(car.rotation.y) * carSpeed;
    return;
  }

  if (targetPosition) {
    const direction = targetPosition.clone().sub(player.position);
    direction.y = 0;

    if (direction.length() < 0.25) {
      targetPosition = null;
    } else {
      direction.normalize();
      player.position.addScaledVector(direction, delta * 3);
      player.rotation.y = Math.atan2(direction.x, direction.z);
    }
  }

  const movement = new THREE.Vector3();

  if (moveKeys.forward) movement.z -= 1;
  if (moveKeys.back) movement.z += 1;
  if (moveKeys.left) movement.x -= 1;
  if (moveKeys.right) movement.x += 1;

  if (movement.length() > 0) {
    movement.normalize();
    player.position.addScaledVector(movement, delta * 4);
    player.rotation.y = Math.atan2(movement.x, movement.z);
  }

  player.position.x = THREE.MathUtils.clamp(player.position.x, -5, 5);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -4, 4);
}

function updateNPCs(delta) {
  for (const npc of npcs) {
    if (!npcGroup.visible) continue;

    npc.timer -= delta;

    if (npc.timer <= 0) {
      npc.direction = Math.random() * Math.PI * 2;
      npc.timer = 2 + Math.random() * 4;
    }

    npc.object.position.x += Math.sin(npc.direction) * delta * 0.7;
    npc.object.position.z += Math.cos(npc.direction) * delta * 0.7;
  }
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  updatePlayer(delta);
  updateNPCs(delta);

  let cameraTarget;

  if (inCar) {
    cameraTarget = car.position.clone();
  } else {
    cameraTarget = player.position.clone();
  }

  if (currentPlace === 'outside') {
    camera.position.lerp(
      new THREE.Vector3(cameraTarget.x + 12, 12, cameraTarget
