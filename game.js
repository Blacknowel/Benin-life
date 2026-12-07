
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { OrbitControls } from
'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 35, 100);

const camera = new THREE.PerspectiveCamera(
55, innerWidth / innerHeight, 0.1, 500
);

camera.position.set(12, 14, 17);

const renderer = new THREE.WebGLRenderer({
antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI / 2.05;

// LIGHTS

scene.add(new THREE.HemisphereLight(0xffffff, 0x63734c, 2));

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(-10, 20, 10);
sun.castShadow = true;
scene.add(sun);

// MATERIALS

function material(color) {
return new THREE.MeshStandardMaterial({color});
}

function cube(name, x, y, z, sx, sy, sz, color) {
const object = new THREE.Mesh(
new THREE.BoxGeometry(sx, sy, sz),
material(color)
);

object.name = name;
object.position.set(x, y, z);
object.castShadow = true;
object.receiveShadow = true;
scene.add(object);

return object;
}

// GROUND

cube('Grass', 0, -0.3, 0, 200, 0.5, 200, 0x54834a);

// HOUSE FLOOR

cube('House floor', 0, 0, 0, 14, 0.3, 12, 0xd9c29b);

// ROOMS

// Living room
cube('Living room wall', 0, 1.5, -6, 14, 3, .2, 0xe6d7bd);
cube('Left wall', -7, 1.5, 0, .2, 3, 12, 0xe6d7bd);

// Bedroom divider
cube('Bedroom wall', 3, 1.5, -2, .2, 3, 8, 0xd8c3a3);

// Kitchen divider
cube('Kitchen wall', -2, 1.5, 2, 10, 3, .2, 0xd8c3a3);

// RIGHT WALL
const rightWall = cube(
'Right wall', 7, 1.5, 0, .2, 3, 12, 0xe6d7bd
);

// FURNITURE

// Sofa
cube('Sofa', -3, .7, -3, 3.5, 1.1, 1.5, 0x277c62);
cube('Sofa back', -3, 1.35, -3.7, 3.5, 1.2, .35, 0x23684e);

// Television
cube('TV stand', 1, .5, -4.7, 2, .7, .7, 0x593e29);
cube('Television', 1, 1.6, -4.7, 1.8, 1.3, .15, 0x161b23);

// Bed
cube('Bed frame', 4.7, .45, -3, 3, .7, 3.5, 0x78533c);
cube('Mattress', 4.7, .9, -3, 2.8, .3, 3.3, 0xb5d7ed);
cube('Pillow', 4.7, 1.1, -4.2, 1.3, .25, .7, 0xffffff);

// Wardrobe
cube('Wardrobe', 5.8, 1.4, .5, 1.4, 2.7, 1.3, 0x84532f);

// Kitchen cabinets
cube('Kitchen cabinet', -4, .8, 3.5, 3, 1.5, 1, 0x9b7048);
cube('Kitchen counter', -4, 1.7, 3.5, 3.3, .2, 1.2, 0xe2e2e2);

// Fridge
cube('Fridge', -5.5, 1.4, 1.5, 1.2, 2.7, 1.1, 0xe4e9eb);

// Cooker
cube('Cooker', -1.5, .7, 3.5, 1.3, 1.3, 1.3, 0x393d42);

// Bathroom
cube('Bathroom tiles', 4, .02, 4, 5, .1, 3, 0x9bbcc8);

cube('Toilet', 5, .5, 4.5, .8, .9, 1, 0xffffff);
cube('Shower', 2.5, 1, 3.5, .7, 2, .7, 0x8fcbd8);

// ROOF

const roof = cube(
'Roof', 0, 3.3, 0, 14.5, .4, 12.5, 0x7a3930
);

// CHARACTER

const player = new THREE.Group();
scene.add(player);

const skin = material(0x9c6244);
const clothes = material(0x1765bb);
const trousers = material(0x242b3b);

function bodyPart(x,y,z,sx,sy,sz,mat) {
const part = new THREE.Mesh(
new THREE.BoxGeometry(sx,sy,sz),mat
);
part.position.set(x,y,z);
part.castShadow = true;
player.add(part);
return part;
}

// Head
const head = new THREE.Mesh(
new THREE.SphereGeometry(.28,20,20),skin
);
head.position.y = 1.75;
head.castShadow = true;
player.add(head);

// Body
bodyPart(0,1.2,0,.65,.8,.35,clothes);

// Arms
const leftArm = bodyPart(-.43,1.2,0,.18,.75,.2,skin);
const rightArm = bodyPart(.43,1.2,0,.18,.75,.2,skin);

// Legs
const leftLeg = bodyPart(-.18,.48,0,.22,.7,.25,trousers);
const rightLeg = bodyPart(.18,.48,0,.22,.7,.25,trousers);

player.position.set(-3,0,0);

// CITY BUILDINGS

const buildings = [];

function createBuilding(x,z,width,height,depth,color) {
const building = cube(
'City building',x,height/2,z,width,height,depth,color
);
buildings.push(building);
}

// Surrounding city
for(let i=0;i<14;i++){
const x = (i%7)*8-25;
const z = i<7?-17:17;
createBuilding(x,z,5,5+Math.random()*12,5,
[0xd4a67c,0xe5e0d5,0xc4c9d0,0xd48b60][i%4]);
}

// Road
cube('City road',0,.01,25,100,.15,12,0x44484c);

// ROAD MARKINGS
for(let i=0;i<15;i++){
cube('Road line',-45+i*7,.1,25,.3,.03,2,0xffffff);
}

// TREES

function tree(x,z) {
const trunk = new THREE.Mesh(
new THREE.CylinderGeometry(.2,.3,2,8),
material(0x694329)
);
trunk.position.set(x,1,z);
scene.add(trunk);

const leaves = new THREE.Mesh(
new THREE.SphereGeometry(1.3,10,10),
material(0x28723b)
);
leaves.position.set(x,2.6,z);
scene.add(leaves);
}

for(let i=0;i<12;i++){
tree(-20+i*4,10);
tree(-20+i*4,-12);
}

// MOVEMENT

let outside = false;
let roofVisible = true;
let moving = false;

function movePlayer(dx,dz) {
if(!outside){
player.position.x += dx*.8;
player.position.z += dz*.8;
player.position.x = THREE.MathUtils.clamp(player.position.x,-6,6);
player.position.z = THREE.MathUtils.clamp(player.position.z,-5,5);
}else{
player.position.x += dx;
player.position.z += dz;
}

moving = true;
setTimeout(()=>moving=false,300);
}

window.movePlayer = movePlayer;

// ROOF

window.toggleRoof = function() {
roofVisible = !roofVisible;
roof.visible = roofVisible;
notify(roofVisible?'Roof closed':'Roof removed: View your entire house');
};

// CAMERA

let cameraMode = 0;

window.toggleCamera = function() {
cameraMode = (cameraMode+1)%3;

if(cameraMode===0){
camera.position.set(12,14,17);
}else if(cameraMode===1){
camera.position.set(0,9,12);
}else{
camera.position.set(0,3,5);
}

controls.target.copy(player.position);
notify('Camera view changed');
};

// HOME

window.goHome = function() {
outside = false;
scene.background.set(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb,35,100);

player.position.set(-3,0,0);
roof.visible = roofVisible;

controls.target.set(0,0,0);
notify('Welcome back home');
};

// OUTSIDE

window.goOutside = function() {
outside = true;
roof.visible = false;

player.position.set(0,0,22);
scene.background.set(0x87ceeb);

controls.target.set(0,0,22);
notify('You are outside your house');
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
goOutside();

player.position.set(
Math.random()*15-7,0,22
);

controls.target.copy(player.position);
notify('Welcome to '+place);
};

// MESSAGE

function notify(text) {
const box=document.getElementById('message');
box.textContent=text;
box.style.display='block';

clearTimeout(window.msgTimer);
window.msgTimer=setTimeout(()=>{
box.style.display='none';
},2200);
}

// TAP TO MOVE

const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
const floor=new THREE.Plane(
new THREE.Vector3(0,1,0),0
);

renderer.domElement.addEventListener('pointerdown',e=>{
if(e.target!==renderer.domElement)return;

pointer.x=(e.clientX/innerWidth)*2-1;
pointer.y=-(e.clientY/innerHeight)*2+1;

raycaster.setFromCamera(pointer,camera);

const point=new THREE.Vector3();
if(raycaster.ray.intersectPlane(floor,point)){
if(!outside &&
Math.abs(point.x)<6.5 &&
Math.abs(point.z)<5.5){
player.position.x=point.x;
player.position.z=point.z;
}
}
});

// RESIZE

window.addEventListener('resize',()=>{
camera.aspect=innerWidth/innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(innerWidth,innerHeight);
});

// ANIMATION

const clock=new THREE.Clock();

function animate(){
requestAnimationFrame(animate);

const time=clock.getElapsedTime();

if(moving){
leftLeg.rotation.x=Math.sin(time*12)*.6;
rightLeg.rotation.x=-Math.sin(time*12)*.6;
}else{
leftLeg.rotation.x=0;
rightLeg.rotation.x=0;
}

controls.update();
renderer.render(scene,camera);
}

animate();

document.getElementById('loading').style.display='none';

     
