
import * as THREE from 'three';
import { OrbitControls } from
'three/addons/controls/OrbitControls.js';

// ERROR HANDLING

const errorBox = document.getElementById('error');

function showError(error) {
  errorBox.style.display = 'block';
  errorBox.textContent =
    'EKO LIFE ERROR:\n' + String(error);
  document.getElementById('loading').style.display = 'none';
}

window.addEventListener('error', e => showError(e.message));
window.addEventListener('unhandledrejection', e => showError(e.reason));

// SCENE

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 45, 150);

const camera = new THREE.PerspectiveCamera(
  60, innerWidth / innerHeight, 0.1, 500
);
camera.position.set(13, 16, 20);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

// CAMERA

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI / 2.05;
controls.minDistance = 5;
controls.maxDistance = 60;

// LIGHTING

scene.add(new THREE.HemisphereLight(0xffffff, 0x64734b, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 3);
sunlight.position.set(-15, 25, 15);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
scene.add(sunlight);

// HELPERS

function material(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85
  });
}

function box(name, x, y, z, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material(color)
  );

  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// WORLD

box('Ground', 0, -0.4, 0, 200, 0.5, 200, 0x568248);

// HOUSE FLOOR

box('Floor', 0, 0, 0, 14, 0.3, 12, 0xd5b58a);

// WALLS

box('Back wall', 0, 1.5, -6, 14, 3, .2, 0xf0dfc3);
box('Left wall', -7, 1.5, 0, .2, 3, 12, 0xf0dfc3);
box('Right wall', 7, 1.5, 0, .2, 3, 12, 0xf0dfc3);
box('Bedroom divider', 3, 1.5, -2, .2, 3, 8, 0xe5d0ae);
box('Kitchen divider', -2, 1.5, 3, 10, 3, .2, 0xe5d0ae);

// ROOF

const roof = box(
  'Roof', 0, 3.3, 0, 14.5, .4, 12.5, 0x853d32
);

// FURNITURE

// Living room
box('Sofa', -3, .65, -3, 3.5, 1, 1.5, 0x27805e);
box('Sofa back', -3, 1.3, -3.7, 3.5, 1.1, .3, 0x176449);
box('TV stand', 1, .4, -4.8, 2.5, .7, .8, 0x69452e);
box('TV', 1, 1.5, -4.8, 2, 1.3, .15, 0x151a22);
box('Coffee table', -3, .4, -1, 2, .7, 1, 0x9b633a);

// Bedroom
box('Bed frame', 4.7, .4, -3, 3, .7, 3.5, 0x805336);
box('Mattress', 4.7, .8, -3, 2.8, .3, 3.3, 0xb9d6e7);
box('Pillow', 4.7, 1, -4.2, 1.3, .2, .7, 0xffffff);
box('Wardrobe', 5.8, 1.3, .4, 1.4, 2.5, 1.3, 0x865b39);

// Kitchen
box('Kitchen cabinets', -4, .8, 3.5, 3, 1.5, 1, 0x966b46);
box('Kitchen counter', -4, 1.6, 3.5, 3.3, .2, 1.2, 0xe6e6e6);
box('Fridge', -5.5, 1.3, 1.5, 1.2, 2.5, 1.1, 0xe6ebed);
box('Cooker', -1.5, .7, 3.5, 1.3, 1.3, 1.3, 0x393d42);

// Bathroom
box('Bathroom floor', 4, .2, 4, 5, .1, 3, 0x80b6c6);
box('Toilet', 5, .5, 4.5, .8, .9, 1, 0xffffff);
box('Shower', 2.5, 1, 3.5, .7, 2, .7, 0x8fcbd8);

// CHARACTER

const player = new THREE.Group();
scene.add(player);

const skin = material(0x9d6949);
const shirt = material(0x176bd0);
const pants = material(0x252b3c);

function part(parent, x, y, z, w, h, d, mat) {
  const object = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d), mat
  );
  object.position.set(x, y, z);
  object.castShadow = true;
  parent.add(object);
  return object;
}

// Head
const head = new THREE.Mesh(
  new THREE.SphereGeometry(.28, 24, 24),
  skin
);
head.position.y = 1.8;
player.add(head);

// Body and limbs
part(player, 0, 1.2, 0, .65, .8, .35, shirt);

const leftArm = part(player, -.43, 1.2, 0, .18, .75, .2, skin);
const rightArm = part(player, .43, 1.2, 0, .18, .75, .2, skin);

const leftLeg = part(player, -.18, .48, 0, .22, .7, .25, pants);
const rightLeg = part(player, .18, .48, 0, .22, .7, .25, pants);

player.position.set(-3, 0, 0);

// CITY

function createBuilding(x, z, w, h, d, color) {
  const building = box(
    'City building', x, h/2, z, w, h, d, color
  );

  // Windows
  for(let floor=1; floor<h/2; floor++) {
    for(let side=-1; side<=1; side++) {
      const window = box(
        'Building window',
        x + side*w/4,
        floor*2,
        z - d/2 - .02,
        .7, .8, .08,
        0x76b9d4
      );
    }
  }
}

const buildingColors = [
  0xd8b58b, 0xe8e5dc, 0xd2a27c,
  0xc6d1d7, 0xe4b88e
];

for(let i=0; i<12; i++) {
  const x = -24 + i*4.5;
  createBuilding(
    x, -17, 4, 6 + (i%4)*3, 5,
    buildingColors[i%buildingColors.length]
  );

  createBuilding(
    x, 18, 4, 7 + (i%3)*4, 5,
    buildingColors[(i+2)%buildingColors.length]
  );
}

// ROADS

box('Road', 0, .02, 27, 100, .15, 12, 0x44484c);

for(let i=0; i<14; i++) {
  box('Road marking', -45+i*7, .11, 27, 3, .03, .18, 0xffffff);
}

// TREES

function makeTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.2, .3, 2, 10),
    material(0x70472b)
  );
  trunk.position.set(x, 1, z);
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 12, 12),
    material(0x28763b)
  );
  leaves.position.set(x, 2.5, z);
  scene.add(leaves);
}

for(let i=0; i<12; i++) {
  makeTree(-20+i*4, 11);
  makeTree(-20+i*4, -12);
}

// GAME STATE

let outside = false;
let roofOpen = false;
let cameraMode = 0;
let movementTime = 0;

// MESSAGES

function notify(text) {
  const message = document.getElementById('message');
  message.textContent = text;
  message.style.display = 'block';

  clearTimeout(window.messageTimer);
  window.messageTimer = setTimeout(() => {
    message.style.display = 'none';
  }, 2200);
}

// PLAYER MOVEMENT

window.movePlayer = function(dx, dz) {
  const speed = outside ? 1.5 : .8;

  player.position.x += dx * speed;
  player.position.z += dz * speed;

  if(!outside) {
    player.position.x = THREE.MathUtils.clamp(
      player.position.x, -6, 6
    );
    player.position.z = THREE.MathUtils.clamp(
      player.position.z, -5, 5
    );
  }

  movementTime = 1;
};

// ROOF

window.toggleRoof = function() {
  roofOpen = !roofOpen;
  roof.visible = !roofOpen;
  notify(roofOpen ? 'Roof removed!' : 'Roof restored!');
};

// CAMERA

window.toggleCamera = function() {
  cameraMode = (cameraMode+1)%3;

  if(cameraMode===0) {
    camera.position.set(13,16,20);
  } else if(cameraMode===1) {
    camera.position.set(0,10,12);
  } else {
    camera.position.set(0,3,5);
  }

  controls.target.copy(player.position);
};

// HOME

window.goHome = function() {
  outside = false;
  player.position.set(-3,0,0);
  roof.visible = !roofOpen;
  controls.target.set(0,0,0);
  notify('Welcome home!');
};

// OUTSIDE

window.goOutside = function() {
  outside = true;
  roof.visible = false;
  player.position.set(0,0,25);
  controls.target.set(0,0,25);
  notify('Welcome outside!');
};

// CITY

window.openCity = function() {
  document.getElementById('cityMenu').style.display='block';
};

window.closeCity = function() {
  document.getElementById('cityMenu').style.display='none';
};

window.travel = function(place) {
  closeCity();
  outside = true;
  roof.visible = false;
  player.position.set(0,0,25);
  controls.target.set(0,0,25);
  notify('Welcome to '+place);
};

// TAP TO MOVE

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const floorPlane = new THREE.Plane(
  new THREE.Vector3(0,1,0), 0
);

renderer.domElement.addEventListener('pointerdown', event => {
  if(event.target !== renderer.domElement) return;

  pointer.x = (event.clientX/innerWidth)*2-1;
  pointer.y = -(event.clientY/innerHeight)*2+1;

  raycaster.setFromCamera(pointer,camera);

  const target = new THREE.Vector3();

  if(raycaster.ray.intersectPlane(floorPlane,target)) {
    if(!outside &&
      Math.abs(target.x)<6 &&
      Math.abs(target.z)<5) {
      player.position.x=target.x;
      player.position.z=target.z;
    }
  }
});

// KEYBOARD MOVEMENT

window.addEventListener('keydown', event => {
  if(event.key==='ArrowUp' || event.key==='w') movePlayer(0,-1);
  if(event.key==='ArrowDown' || event.key==='s') movePlayer(0,1);
  if(event.key==='ArrowLeft' || event.key==='a') movePlayer(-1,0);
  if(event.key==='ArrowRight' || event.key==='d') movePlayer(1,0);
});

// RESIZE

window.addEventListener('resize', () => {
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});

// ANIMATION

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  if(movementTime>0) {
    leftLeg.rotation.x=Math.sin(time*12)*.5;
    rightLeg.rotation.x=-Math.sin(time*12)*.5;
    movementTime-=.04;
  } else {
    leftLeg.rotation.x=0;
    rightLeg.rotation.x=0;
  }

  controls.update();
  renderer.render(scene,camera);
}

animate();

document.getElementById('loading').style.display='none';

notify('Welcome to EKO LIFE 3D!');
