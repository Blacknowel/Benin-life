
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';

// ===================================
// ACCOUNT CONFIGURATION
// ===================================

// Replace these with your Supabase project details.
const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_KEY = 'YOUR_SUPABASE_ANON_KEY';

let supabase = null;

if(!SUPABASE_URL.startsWith('YOUR_') &&
   !SUPABASE_KEY.startsWith('YOUR_')){
  supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
}

let currentUser=null;
let playerName='Guest';

// ===================================
// AUTHENTICATION
// ===================================

let currentAuthMode='signup';

window.authMode=function(mode){
 currentAuthMode=mode;
 document.getElementById('authSubmit').textContent=
 mode==='signup'?'CREATE ACCOUNT':'LOG IN';
};

window.authenticate=async function(){
 const email=document.getElementById('email').value.trim();
 const password=document.getElementById('password').value;
 const output=document.getElementById('authMessage');

 if(!email || password.length<6){
  output.textContent='Enter a valid email and password (at least 6 characters).';
  return;
 }

 if(!supabase){
  output.textContent='Connect Supabase first. You can play as a guest.';
  return;
 }

 output.textContent='Please wait...';

 try{
  let result;

  if(currentAuthMode==='signup'){
   result=await supabase.auth.signUp({email,password});
  }else{
   result=await supabase.auth.signInWithPassword({email,password});
  }

  if(result.error) throw result.error;

  if(result.data.user){
   currentUser=result.data.user;
   playerName=email.split('@')[0];
   startGame();
  }else{
   output.textContent='Check your email to confirm your account.';
  }
 }catch(error){
  output.textContent=error.message;
 }
};

window.guestPlay=function(){
 currentUser=null;
 playerName='Guest Player';
 startGame();
};

window.logout=async function(){
 if(supabase && currentUser){
  await supabase.auth.signOut();
 }
 currentUser=null;
 document.getElementById('auth').style.display='flex';
 notify('You have logged out');
};

// ===================================
// GAME SCENE
// ===================================

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x86c8ed);
scene.fog=new THREE.Fog(0x86c8ed,60,180);

const camera=new THREE.PerspectiveCamera(
 60,innerWidth/innerHeight,.1,500
);
camera.position.set(13,15,19);

const renderer=new THREE.WebGLRenderer({
 antialias:true
});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.style.position='absolute';
renderer.domElement.style.inset='0';
renderer.domElement.style.zIndex='0';
document.body.appendChild(renderer.domElement);

const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.target.set(0,0,0);
controls.maxPolarAngle=Math.PI/2.05;
controls.minDistance=4;
controls.maxDistance=65;

scene.add(new THREE.HemisphereLight(0xffffff,0x64734b,2));

const sun=new THREE.DirectionalLight(0xffffff,2.5);
sun.position.set(-20,30,15);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
scene.add(sun);

// ===================================
// MATERIALS AND OBJECT HELPERS
// ===================================

function mat(color){
 return new THREE.MeshStandardMaterial({
  color,
  roughness:.82
 });
}

const materials={
 skin:mat(0x9b6748),
 shirt:mat(0x176bd0),
 pants:mat(0x262b39),
 wall:mat(0xe9dfce),
 floor:mat(0xc6a57b),
 wood:mat(0x795033),
 glass:mat(0x75b9d5),
 white:mat(0xf4f2e9),
 green:mat(0x268052),
 dark:mat(0x252b33)
};

const houseGroup=new THREE.Group();
const cityGroup=new THREE.Group();
const interiorGroup=new THREE.Group();
const npcGroup=new THREE.Group();
const carGroup=new THREE.Group();

scene.add(houseGroup,cityGroup,interiorGroup,npcGroup,carGroup);

function makeBox(parent,name,x,y,z,w,h,d,color,action){
 const mesh=new THREE.Mesh(
  new THREE.BoxGeometry(w,h,d),
  typeof color==='number'?mat(color):color
 );
 mesh.name=name;
 mesh.position.set(x,y,z);
 mesh.castShadow=true;
 mesh.receiveShadow=true;

 if(action){
  mesh.userData.action=action;
  mesh.userData.label=name;
 }

 parent.add(mesh);
 return mesh;
}

function makeSphere(parent,x,y,z,r,color){
 const mesh=new THREE.Mesh(
  new THREE.SphereGeometry(r,16,16),mat(color)
 );
 mesh.position.set(x,y,z);
 mesh.castShadow=true;
 parent.add(mesh);
 return mesh;
}

// ===================================
// HOUSE AND INTERIOR
// ===================================

makeBox(houseGroup,'House floor',0,0,0,14,.25,12,0xc5a47b);

makeBox(houseGroup,'Back wall',0,1.5,-6,14,3,.2,0xf0dfc3);
makeBox(houseGroup,'Left wall',-7,1.5,0,.2,3,12,0xf0dfc3);
makeBox(houseGroup,'Right wall',7,1.5,0,.2,3,12,0xf0dfc3);

makeBox(houseGroup,'Bedroom divider',3,1.5,-2,.2,3,8,0xd8c3a3);
makeBox(houseGroup,'Kitchen divider',-2,1.5,3,10,3,.2,0xd8c3a3);

const roof=makeBox(
 houseGroup,'Roof',0,3.3,0,14.5,.4,12.5,0x863e32
);

// Living room

makeBox(houseGroup,'Sofa',-3,.65,-3,3.5,1,1.5,0x267d5d,{
 type:'relax'
});

makeBox(houseGroup,'Sofa back',-3,1.3,-3.7,3.5,1,.3,0x195f46);

makeBox(houseGroup,'TV stand',1,.4,-4.8,2.5,.7,.8,0x69452e);

makeBox(houseGroup,'Television',1,1.5,-4.8,2,1.3,.15,0x101820,{
 type:'tv'
});

makeBox(houseGroup,'Coffee table',-3,.4,-1,2,.7,1,0x9b633a,{
 type:'table'
});

// Bedroom

makeBox(houseGroup,'Bed frame',4.7,.4,-3,3,.7,3.5,0x805336);

makeBox(houseGroup,'Bed',4.7,.8,-3,2.8,.3,3.3,0xb9d6e7,{
 type:'sleep'
});

makeBox(houseGroup,'Pillow',4.7,1,-4.2,1.3,.2,.7,0xffffff);

makeBox(houseGroup,'Wardrobe',5.8,1.3,.4,1.4,2.5,1.3,0x865b39,{
 type:'wardrobe'
});

// Kitchen

makeBox(houseGroup,'Kitchen cabinets',-4,.8,3.5,3,1.5,1,0x966b46);

makeBox(houseGroup,'Kitchen counter',-4,1.6,3.5,3.3,.2,1.2,0xe6e6e6);

makeBox(houseGroup,'Fridge',-5.5,1.3,1.5,1.2,2.5,1.1,0xe6ebed,{
 type:'fridge'
});

makeBox(houseGroup,'Cooker',-1.5,.7,3.5,1.3,1.3,1.3,0x393d42,{
 type:'cook'
});

// Bathroom

makeBox(houseGroup,'Bathroom floor',4,.2,4,5,.1,3,0x80b6c6);

makeBox(houseGroup,'Toilet',5,.5,4.5,.8,.9,1,0xffffff,{
 type:'toilet'
});

makeBox(houseGroup,'Shower',2.5,1,3.5,.7,2,.7,0x8fcbd8,{
 type:'shower'
});

// ===================================
// PLAYER CHARACTER
// ===================================

const player=new THREE.Group();
scene.add(player);

function bodyPart(x,y,z,w,h,d,material){
 const mesh=new THREE.Mesh(
  new THREE.BoxGeometry(w,h,d),material
 );
 mesh.position.set(x,y,z);
 mesh.castShadow=true;
 player.add(mesh);
 return mesh;
}

const head=makeSphere(player,0,1.8,0,.28,0x9b6748);

bodyPart(0,1.2,0,.65,.8,.35,materials.shirt);

const leftArm=bodyPart(-.43,1.2,0,.18,.75,.2,materials.skin);
const rightArm=bodyPart(.43,1.2,0,.18,.75,.2,materials.skin);

const leftLeg=bodyPart(-.18,.48,0,.22,.7,.25,materials.pants);
const rightLeg=bodyPart(.18,.48,0,.22,.7,.25,materials.pants);

player.position.set(-3,0,0);

// ===================================
// CITY BUILDINGS
// ===================================

const locations=[
 'Lagos Island',
 'Lekki',
 'Victoria Island',
 'Yaba',
 'Ikeja',
 'Shopping Mall',
 'Supermarket',
 'Restaurant',
 'Hospital',
 'Police Station',
 'School',
 'Hotel'
];

const destinationTypes={
 'Lagos Island':'city',
 'Lekki':'city',
 'Victoria Island':'city',
 'Yaba':'city',
 'Ikeja':'city',
 'Shopping Mall':'mall',
 'Supermarket':'supermarket',
 'Restaurant':'restaurant',
 'Hospital':'hospital',
 'Police Station':'police',
 'School':'school',
 'Hotel':'hotel'
};

function building(x,z,w,h,d,color,name,type){
 const group=new THREE.Group();
 group.position.set(x,0,z);
 cityGroup.add(group);

 makeBox(group,name,0,h/2,0,w,h,d,color);

 makeBox(group,'Entrance',0,1.1,d/2+.05,w*.25,2,.15,0x51392c,{
  type:'building',
  destination:type
 });

 makeBox(group,'Sign',0,h-.5,d/2+.1,w*.65,.5,.12,0x263d35,{
  type:'building',
  destination:type
 });
}

building(-17,-15,10,12,9,0xd5ad81,'Apartments','house');
building(0,-20,12,17,10,0xd9dfe3,'Shopping Mall','mall');
building(17,-15,9,9,9,0xe1aa72,'Restaurant','restaurant');
building(-20,15,10,13,9,0xd9e1e8,'Hospital','hospital');
building(0,19,11,10,9,0xd4c19d,'Supermarket','supermarket');
building(19,15,9,12,9,0xd2d9df,'Hotel','hotel');

makeBox(cityGroup,'Main road',0,.02,28,100,.15,13,0x41454b);

for(let i=0;i<15;i++){
 makeBox(cityGroup,'Road line',-45+i*7,.12,28,3,.03,.2,0xffffff);
}

// ===================================
// CITY INTERIORS
// ===================================

let currentInterior=null;

function clearInterior(){
 while(interiorGroup.children.length){
  const object=interiorGroup.children[0];
  interiorGroup.remove(object);
 }
}

function createInterior(type){
 clearInterior();

 houseGroup.visible=false;
 cityGroup.visible=false;
 npcGroup.visible=false;
 carGroup.visible=false;

 const floorColor=0xd0b48f;

 makeBox(interiorGroup,'Interior floor',0,-.15,0,18,.3,16,floorColor);
 makeBox(interiorGroup,'Interior back wall',0,2,-8,18,4,.3,0xe8dfd0);
 makeBox(interiorGroup,'Interior left wall',-9,2,0,.3,4,16,0xe8dfd0);
 makeBox(interiorGroup,'Interior right wall',9,2,0,.3,4,16,0xe8dfd0);

 player.position.set(0,0,5);

 if(type==='mall'){
  makeBox(interiorGroup,'Mall shop counter',-4,1,0,4,2,1,0x795033,{
   type:'shop'
  });
  makeBox(interiorGroup,'Clothing display',4,1,0,3,2,1,0xb37eaa,{
   type:'shop'
  });
  makeBox(interiorGroup,'Mall seating',0,.5,3,4,1,2,0x287c65,{
   type:'relax'
  });
  for(let i=0;i<4;i++){
   makeBox(interiorGroup,'Mall display',-6+i*4,.7,-4,2,1.4,1,0xc6a16f,{
    type:'shop'
   });
  }
 }

 if(type==='supermarket'){
  for(let i=0;i<3;i++){
   makeBox(interiorGroup,'Supermarket shelf',-5+i*5,1,0,2,2.2,5,0x987047,{
    type:'shop'
   });
  }
  makeBox(interiorGroup,'Checkout counter',5,.6,-5,3,1.2,1,0x305f43,{
   type:'shop'
  });
 }

 if(type==='restaurant'){
  makeBox(interiorGroup,'Restaurant counter',0,1,-5,8,2,1,0x805132,{
   type:'food'
  });
  for(let i=0;i<3;i++){
   makeBox(interiorGroup,'Dining table',-5+i*5,.6,1,2,1.2,2,0x8b5938,{
    type:'food'
   });
   makeBox(interiorGroup,'Dining chair',-5+i*5,.5,3,1,1,.8,0x38634a);
  }
 }

 if(type==='hospital'){
  makeBox(interiorGroup,'Hospital reception',0,1,-5,7,2,1,0xb9c9d5,{
   type:'talk'
  });
  makeBox(interiorGroup,'Hospital bed',-4,.5,1,3,1,4,0xe7f1f5,{
   type:'rest'
  });
  makeBox(interiorGroup,'Hospital chair',4,.6,1,2,1.2,2,0x64859a,{
   type:'relax'
  });
 }

 if(type==='police'){
  makeBox(interiorGroup,'Police desk',0,1,-4,5,2,1,0x4a634f,{
   type:'talk'
  });
  makeBox(interiorGroup,'Police chair',0,.6,0,2,1.2,2,0x263f53);
 }

 if(type==='school'){
  makeBox(interiorGroup,'Teacher desk',0,.6,-5,4,1.2,2,0x805333);
  for(let i=0;i<3;i++){
   makeBox(interiorGroup,'School desk',-5+i*5,.5,0,2,1,2,0x9a704b,{
    type:'study'
   });
  }
 }

 if(type==='hotel'){
  makeBox(interiorGroup,'Hotel bed',0,.7,0,4,1.3,5,0x9bb9d0,{
   type:'sleep'
  });
  makeBox(interiorGroup,'Hotel wardrobe',6,1.4,-4,2,2.8,1.2,0x805333,{
   type:'wardrobe'
  });
  makeBox(interiorGroup,'Hotel table',-5,.5,-3,2,1,2,0x805333);
 }

 currentInterior=type;
 notify('Entered '+type+' interior');
}

// ===================================
// NPC CHARACTERS
// ===================================

const npcs=[];

function createNPC(x,z){
 const npc=new THREE.Group();
 npc.position.set(x,0,z);

 const body=new THREE.Mesh(
  new THREE.CapsuleGeometry(.28,.65,4,8),
  mat([0x2878b7,0x9a4778,0x477e4c,0xb67b36][npcs.length%4])
 );
 body.position.y=1.05;
 npc.add(body);

 const face=new THREE.Mesh(
  new THREE.SphereGeometry(.23,12,12),
  mat(0x956447)
 );
 face.position.y=1.65;
 npc.add(face);

 npc.userData={
  targetX:x+Math.random()*8-4,
  targetZ:z+Math.random()*8-4,
  talk:true
 };

 npcGroup.add(npc);
 npcs.push(npc);
}

for(let i=0;i<12;i++){
 createNPC(-20+Math.random()*40,-12+Math.random()*35);
}

// ===================================
// CAR
// ===================================

const car=new THREE.Group();
carGroup.add(car);

makeBox(car,'Car body',0,.8,0,2.3,.8,4,0xc52e32);
makeBox(car,'Car roof',0,1.5,-.2,1.8,.8,2,0x303b4a);
makeBox(car,'Front windscreen',0,1.5,1,.05,.6,.1,0x83c7df);

for(const x of [-1,1]){
 for(const z of [-1.25,1.25]){
  const wheel=new THREE.Mesh(
   new THREE.CylinderGeometry(.42,.42,.25,16),
   mat(0x17191b)
  );
  wheel.rotation.z=Math.PI/2;
  wheel.position.set(x,.45,z);
  car.add(wheel);
 }
}

car.position.set(5,0,25);

// ===================================
// GAME STATE
// ===================================

let outside=false;
let roofOpen=false;
let inCar=false;
let selectedObject=null;
let cameraMode=0;
let gameStarted=false;
let playerCash=50000;

function notify(text){
 const el=document.getElementById('message');
 el.textContent=text;
 el.style.display='block';
 clearTimeout(window.noticeTimer);
 window.noticeTimer=setTimeout(()=>{
  el.style.display='none';
 },2600);
}

function startGame(){
 document.getElementById('auth').style.display='none';
 document.getElementById('playerInfo').textContent='👤 '+playerName;
 gameStarted=true;
 notify('Welcome to EKO LIFE!');
}

// ===================================
// INTERACTION SYSTEM
// ===================================

function selectObject(object){
 selectedObject=object;
 const data=object.userData;

 document.getElementById('interactionText').textContent=
 data.label||object.name||'Interact';

 document.getElementById('interaction').style.display='block';
}

window.hideInteraction=function(){
 selectedObject=null;
 document.getElementById('interaction').style.display='none';
};

window.performInteraction=function(){
 if(!selectedObject)return;

 const data=selectedObject.userData;
 hideInteraction();

 switch(data.type){

  case 'sleep':
   notify('You are sleeping. Good night! 🌙');
   player.position.set(4.7,0,-2);
   break;

  case 'relax':
   notify('You are relaxing on the sofa.');
   break;

  case 'tv':
   notify('Television switched on 📺');
   break;

  case 'fridge':
   notify('Fridge opened! You found food.');
   break;

  case 'cook':
   notify('Cooking your favourite meal 🍲');
   break;

  case 'shower':
   notify('You are taking a shower 🚿');
   break;

  case 'toilet':
   notify('Bathroom interaction');
   break;

  case 'wardrobe':
   notify('Wardrobe opened. Outfit changing coming soon.');
   break;

  case 'table':
   notify('You are sitting at the table.');
   break;

  case 'shop':
   notify('Welcome! You are browsing the shop.');
   break;

  case 'food':
   notify('You ordered food at the restaurant.');
   break;

  case 'talk':
   notify('Welcome! How can we help you?');
   break;

  case 'study':
   notify('You are studying.');
   break;

  case 'rest':
   notify('You are resting.');
   break;

  case 'building':
   createInterior(data.destination);
   break;

  case 'npc':
   notify(data.name+': Hello! Welcome to Eko City.');
   break;
 }
};

// ===================================
// RAYCASTING
// ===================================

const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown',event=>{
 if(!gameStarted)return;

 pointer.x=(event.clientX/innerWidth)*2-1;
 pointer.y=-(event.clientY/innerHeight)*2+1;

 raycaster.setFromCamera(pointer,camera);

 const objects=[
  ...(currentInterior?interiorGroup.children:
  outside?cityGroup.children:houseGroup.children),
  ...npcGroup.children
 ];

 const hits=raycaster.intersectObjects(objects,true);

 if(hits.length){
  let object=hits[0].object;

  while(object && !object.userData.action &&
        !object.userData.talk && object.parent){
   object=object.parent;
  }

  if(object?.userData.action){
   selectObject(object);
  }else if(object?.userData.talk){
   selectedObject=object;
   document.getElementById('interactionText').textContent=
   'Talk to '+(object.userData.name||'NPC');
   document.getElementById('interaction').style.display='block';
  }
 }
});

// ===================================
// MOVEMENT
// ===================================

window.movePlayer=function(dx,dz){
 if(!gameStarted)return;

 if(inCar){
  car.position.x+=dx*1.5;
  car.position.z+=dz*1.5;
  player.position.copy(car.position);
  player.position.y=0;
  controls.target.copy(car.position);
  return;
 }

 player.position.x+=dx*.8;
 player.position.z+=dz*.8;

 if(!currentInterior && !outside){
  player.position.x=THREE.MathUtils.clamp(player.position.x,-6,6);
  player.position.z=THREE.MathUtils.clamp(player.position.z,-5,5);
 }

};

// ===================================
// ROOF AND CAMERA
// ===================================

window.toggleRoof=function(){
 roofOpen=!roofOpen;
 roof.visible=!roofOpen;
 notify(roofOpen?'Roof removed. House interior visible.':'Roof restored.');
};

window.toggleCamera=function(){
 cameraMode=(cameraMode+1)%3;

 if(cameraMode===0){
  camera.position.set(13,15,19);
 }else if(cameraMode===1){
  camera.position.set(0,9,12);
 }else{
  camera.position.set(0,3,5);
 }

 controls.target.copy(player.position);
};

// ===================================
// TRAVEL
// ===================================

window.goHome=function(){
 currentInterior=null;
 outside=false;
 inCar=false;

 houseGroup.visible=true;
 cityGroup.visible=true;
 npcGroup.visible=false;
 carGroup.visible=false;
 interiorGroup.visible=false;

 roof.visible=!roofOpen;
 player.position.set(-3,0,0);
 controls.target.set(0,0,0);

 notify('Welcome back home.');
};

window.goOutside=function(){
 currentInterior=null;
 outside=true;
 inCar=false;

 houseGroup.visible=false;
 cityGroup.visible=true;
 npcGroup.visible=true;
 carGroup.visible=true;
 interiorGroup.visible=false;

 player.position.set(0,0,25);
 controls.target.set(0,0,25);

 notify('Welcome to Eko City!');
};

window.openCity=function(){
 document.getElementById('cityMenu').style.display='block';
};

window.closeCity=function(){
 document.getElementById('cityMenu').style.display='none';
};

const list=document.getElementById('locationList');

locations.forEach(name=>{
 const button=document.createElement('button');
 button.textContent='📍 '+name;
 button.onclick=()=>travel(name);
 list.appendChild(button);
});

window.travel=function(place){
 closeCity();

 const type=destinationTypes[place];

 if(type==='city'){
  goOutside();
  notify('Welcome to '+place);
 }else{
  outside=false;
  inCar=false;
  houseGroup.visible=false;
  cityGroup.visible=false;
  npcGroup.visible=false;
  carGroup.visible=false;
  interiorGroup.visible=true;
  createInterior(type);
  controls.target.set(0,0,0);
 }
};

// ===================================
// VEHICLE
// ===================================

window.enterCar=function(){
 if(!outside){
  notify('Go outside to use your car.');
  return;
 }

 inCar=true;
 player.position.copy(car.position);
 notify('You entered your car. Use the movement buttons to drive.');
};

window.exitCar=function(){
 if(!inCar)return;
 inCar=false;
 player.position.x=car.position.x+2;
 player.position.z=car.position.z;
 notify('You exited your car.');
};

// ===================================
// NPC AI
// ===================================

function updateNPCs(delta){
 if(!outside || currentInterior)return;

 for(const npc of npcs){
  const data=npc.userData;
  const dx=data.targetX-npc.position.x;
  const dz=data.targetZ-npc.position.z;
  const distance=Math.hypot(dx,dz);

  if(distance<.5){
   data.targetX=THREE.MathUtils.clamp(
    npc.position.x+Math.random()*12-6,-35,35
   );
   data.targetZ=THREE.MathUtils.clamp(
    npc.position.z+Math.random()*12-6,-10,40
   );
  }else{
   npc.position.x+=(dx/distance)*delta*.8;
   npc.position.z+=(dz/distance)*delta*.8;
  }
 }
}

// ===================================
// KEYBOARD CONTROLS
// ===================================

window.addEventListener('keydown',event=>{
 c
