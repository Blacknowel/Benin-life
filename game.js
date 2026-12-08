
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

/* EKO LIFE 3D */

const $ = id => document.getElementById(id);

let scene, camera, renderer, player;
let started = false;
let currentPlace = "home";
let cameraMode = 0;
let running = false;
let nearObject = null;
let interactables = [];
let npcs = [];
let cars = [];
let buildings = {};
let move = { x: 0, y: 0 };
let pointerTarget = null;
let lastTime = 0;
let account = null;

let data = {
  name: "Player",
  cash: 38000,
  job: "Unemployed",
  salary: 0,
  house: "Starter House",
  business: "",
  needs: {
    Hunger: 85,
    Energy: 90,
    Hygiene: 90,
    Happiness: 85,
    Social: 80
  },
  history: ["Starting balance: ₦38,000"]
};

const places = [
  ["home", "🏠", "My House", 0, 0],
  ["hospital", "🏥", "Hospital", 27, -22],
  ["park", "🌳", "City Park", -28, -22],
  ["school", "🏫", "School", 28, 25],
  ["market", "🛒", "City Market", -28, 25],
  ["police", "🚓", "Police Station", 0, -43],
  ["bank", "🏦", "Bank", 48, 0],
  ["restaurant", "🍽️", "Restaurant", -48, 0],
  ["beach", "🏖️", "Beach", 0, 48],
  ["petrol", "⛽", "Petrol Station", 48, 40]
];

function showAuth(mode) {
  $("loginForm").classList.toggle("hidden", mode !== "login");
  $("signupForm").classList.toggle("hidden", mode !== "signup");
  $("loginTab").classList.toggle("active", mode === "login");
  $("signupTab").classList.toggle("active", mode === "signup");
  $("authMessage").textContent = "";
}

function accounts() {
  try {
    return JSON.parse(localStorage.getItem("ekoLifeAccounts") || "{}");
  } catch {
    return {};
  }
}

function register() {
  const username = $("signupUsername").value.trim();
  const password = $("signupPassword").value;
  const character = $("signupCharacter").value.trim();

  if (username.length < 3) {
    return authMessage("Username must have at least 3 characters.");
  }

  if (password.length < 4) {
    return authMessage("Password must have at least 4 characters.");
  }

  const all = accounts();

  if (all[username]) {
    return authMessage("That username already exists.");
  }

  data.name = character || username;
  account = username;

  all[username] = {
    password,
    save: structuredClone(data)
  };

  localStorage.setItem("ekoLifeAccounts", JSON.stringify(all));
  startGame();
}

function login() {
  const username = $("loginUsername").value.trim();
  const password = $("loginPassword").value;
  const all = accounts();

  if (!all[username] || all[username].password !== password) {
    return authMessage("Incorrect username or password.");
  }

  account = username;

  if (all[username].save) {
    data = all[username].save;
  }

  startGame();
}

function authMessage(message) {
  $("authMessage").textContent = message;
}

function saveGame() {
  if (!account) return;

  const all = accounts();

  if (!all[account]) return;

  all[account].save = data;
  localStorage.setItem("ekoLifeAccounts", JSON.stringify(all));
}

async function startGame() {
  if (started) return;

  $("authMessage").textContent = "Opening your city...";

  try {
    await init3D();

    $("authScreen").classList.add("hidden");
    $("gameScreen").classList.remove("hidden");

    started = true;
    updateHUD();
    animate();
  } catch (error) {
    console.error(error);
    $("authMessage").textContent =
      "3D game could not start. Check your internet connection and reload.";
  }
}

/* INTERFACE */

function message(text) {
  const box = $("gameMessage");
  box.textContent = text;
  box.style.display = "block";

  clearTimeout(window.ekoMessageTimer);

  window.ekoMessageTimer = setTimeout(() => {
    box.style.display = "none";
  }, 2300);
}

function openPanel(id) {
  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.remove("show");
  });

  $(id).classList.add("show");

  if (id === "mapPanel") drawMap();
  if (id === "jobsPanel") drawJobs();
  if (id === "homesPanel") drawHomes();
  if (id === "businessPanel") drawBusiness();
  if (id === "bankPanel") drawBank();
  if (id === "needsPanel") drawNeeds();
}

function closePanels() {
  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.remove("show");
  });
}

function drawMap() {
  $("mapLocations").innerHTML = places.map(p => `
    <button onclick="travel('${p[0]}')">
      ${p[1]} ${p[2]}
    </button>
  `).join("");
}

function updateHUD() {
  $("hudName").textContent = data.name + " · " + data.job;
  $("hudLocation").textContent =
    places.find(p => p[0] === currentPlace)[2];

  $("hudMoney").textContent =
    "₦" + Number(data.cash).toLocaleString("en-NG");

  $("needBars").innerHTML =
    Object.entries(data.needs).map(([name, value]) => `
      <div class="need-row">
        ${name}: ${Math.round(value)}%
        <div class="need-track">
          <div class="need-fill" style="width:${value}%"></div>
        </div>
      </div>
    `).join("");

  saveGame();
}

function drawJobs() {
  const jobs = [
    ["Shop Assistant", 3500],
    ["Hospital Cleaner", 4000],
    ["Office Worker", 5000],
    ["Restaurant Worker", 3000],
    ["Delivery Worker", 4500]
  ];

  $("jobsList").innerHTML = jobs.map(j => `
    <div class="item-card">
      <b>${j[0]}</b><br>
      Salary: ₦${j[1].toLocaleString()}
      <button onclick="chooseJob('${j[0]}',${j[1]})">APPLY</button>
    </div>
  `).join("");
}

function chooseJob(name, salary) {
  data.job = name;
  data.salary = salary;
  updateHUD();
  message("You got the job: " + name);
}

function work() {
  if (!data.salary) {
    message("Choose a job first.");
    return;
  }

  data.cash += data.salary;
  data.history.unshift("Work payment: ₦" + data.salary);
  data.needs.Energy = Math.max(0, data.needs.Energy - 10);
  data.needs.Hunger = Math.max(0, data.needs.Hunger - 8);

  updateHUD();
  drawBank();
  message("You earned ₦" + data.salary.toLocaleString());
}

function drawHomes() {
  const homes = [
    ["Small Room", 9000],
    ["City Apartment", 25000],
    ["Lekki Apartment", 40000],
    ["Family Duplex", 90000]
  ];

  $("homesList").innerHTML = homes.map(h => `
    <div class="item-card">
      <b>${h[0]}</b><br>
      Price: ₦${h[1].toLocaleString()}
      <button onclick="buyHome('${h[0]}',${h[1]})">BUY HOUSE</button>
    </div>
  `).join("");
}

function buyHome(name, price) {
  if (data.cash < price) return message("Not enough money.");

  data.cash -= price;
  data.house = name;

  updateHUD();
  message("You bought " + name);
}

function drawBusiness() {
  const businesses = [
    ["Food Shop", 12000],
    ["Fashion Shop", 18000],
    ["Phone Shop", 24000]
  ];

  $("businessList").innerHTML = businesses.map(b => `
    <div class="item-card">
      <b>${b[0]}</b><br>
      Price: ₦${b[1].toLocaleString()}
      <button onclick="buyBusiness('${b[0]}',${b[1]})">OPEN BUSINESS</button>
    </div>
  `).join("");

  if (data.business) {
    $("businessList").innerHTML += `
      <div class="item-card">
        Your business: ${data.business}
        <button onclick="businessWork()">OPEN SHOP · EARN ₦2,500</button>
      </div>
    `;
  }
}

function buyBusiness(name, price) {
  if (data.business) return message("You already own a business.");
  if (data.cash < price) return message("Not enough money.");

  data.cash -= price;
  data.business = name;
  updateHUD();
  drawBusiness();
  message("Your business is open!");
}

function businessWork() {
  if (!data.business) return;

  data.cash += 2500;
  data.history.unshift("Business income: ₦2,500");
  updateHUD();
  drawBank();
  message("You earned ₦2,500.");
}

function drawBank() {
  $("bankDetails").innerHTML = `
    <h2>₦${data.cash.toLocaleString("en-NG")}</h2>
    <p>Account: ${account || "Local player"}</p>
    <h3>Recent activity</h3>
    ${data.history.slice(0, 12).map(x =>
      `<div class="item-card">${x}</div>`
    ).join("")}
  `;
}

function drawNeeds() {
  $("allNeeds").innerHTML = Object.entries(data.needs).map(([k, v]) => `
    <div class="item-card">${k}: ${Math.round(v)}%</div>
  `).join("");
}

function saveCharacter() {
  data.name = $("characterName").value.trim() || data.name;

  if (player) {
    player.userData.skin.material.color.set($("skinColour").value);
    player.userData.shirt.material.color.set($("shirtColour").value);
    player.userData.hair.material.color.set($("hairColour").value);
  }

  updateHUD();
  message("Character updated.");
}

/* 3D WORLD */

function material(colour) {
  return new THREE.MeshStandardMaterial({
    color: colour,
    roughness: 0.85
  });
}

function cube(parent, x, y, z, w, h, d, colour) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material(colour)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function plane(parent, x, y, z, w, d, colour) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    material(colour)
  );

  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, x, y, z, radius, colour) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 16, 12),
    material(colour)
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function makeCharacter() {
  const group = new THREE.Group();

  const shirt = cube(group, 0, 1.35, 0, .65, .85, .38, "#187b57");
  const skin = sphere(group, 0, 2.12, 0, .28, "#8d563a");
  const hair = sphere(group, 0, 2.30, 0, .29, "#211914");

  cube(group, -.18, .55, 0, .23, .75, .25, "#293b50");
  cube(group, .18, .55, 0, .23, .75, .25, "#293b50");
  cube(group, -.18, .12, -.04, .28, .18, .4, "#252525");
  cube(group, .18, .12, -.04, .28, .18, .4, "#252525");

  group.userData = {
    shirt: { material: shirt.material },
    skin: { material: skin.material },
    hair: { material: hair.material }
  };

  return group;
}

function makeTree(parent, x, z) {
  cube(parent, x, .8, z, .3, 1.6, .3, "#765035");
  sphere(parent, x, 2, z, .9, "#397c48");
}

function makeFurniture(parent, type, x, z) {
  const obj = new THREE.Group();
  obj.position.set(x, 0, z);
  parent.add(obj);

  if (type === "Bed") {
    cube(obj, 0, .35, 0, 2.5, .5, 3, "#79523b");
    cube(obj, 0, .68, 0, 2.4, .18, 2.8, "#f2e7d6");
    cube(obj, 0, .83, -1.1, 2.1, .15, .65, "#ffffff");
  }

  if (type === "Sofa") {
    cube(obj, 0, .4, 0, 3, .7, 1, "#34765c");
    cube(obj, 0, 1, -.4, 3, 1, .3, "#34765c");
    cube(obj, -1.35, .8, 0, .3, .8, .9, "#28614a");
    cube(obj, 1.35, .8, 0, .3, .8, .9, "#28614a");
  }

  if (type === "TV") {
    cube(obj, 0, .7, 0, 2, .2, .5, "#76513a");
    cube(obj, 0, 1.7, 0, 2, 1.3, .12, "#161b20");
  }

  if (type === "Kitchen") {
    cube(obj, 0, .65, 0, 2.5, 1.3, 1.1, "#e2e4d9");
    cube(obj, 0, 1.35, 0, 2.5, .12, 1.15, "#333b3a");
  }

  if (type === "Shower") {
    cube(obj, 0, 1, 0, 1.2, 2, .12, "#9dc8ce");
    cube(obj, 0, .12, 0, 1.5, .2, 1.5, "#d8e1e0");
  }

  if (type === "Desk") {
    cube(obj, 0, .85, 0, 2, .15, 1, "#875b39");
    cube(obj, 0, .4, 0, .12, .8, .12, "#875b39");
  }

  if (type === "Bench") {
    cube(obj, 0, .6, 0, 2, .2, .7, "#80553a");
    cube(obj, 0, 1, -.25, 2, .8, .2, "#80553a");
  }

  if (type === "Counter" || type === "Reception") {
    cube(obj, 0, .8, 0, 3, 1.6, .9, "#b6a58c");
  }

  obj.userData.label = type;
  interactables.push(obj);
  return obj;
}

function makeInterior(kind) {
  const group = new THREE.Group();

  plane(group, 0, .03, 0, 15, 13, "#c5b9a3");

  // Three walls, leaving the front open for viewing.
  cube(group, 0, 2, -6.5, 15, 4, .25, "#e5dfd1");
  cube(group, -7.4, 2, 0, .25, 4, 13, "#e5dfd1");
  cube(group, 7.4, 2, 0, .25, 4, 13, "#e5dfd1");

  const roof = cube(group, 0, 4.2, 0, 15, .2, 13, "#815a3e");
  roof.visible = false;

  if (kind === "home") {
    makeFurniture(group, "Bed", -4, 3);
    makeFurniture(group, "Sofa", -3, -1);
    makeFurniture(group, "TV", 0, -4.5);
    makeFurniture(group, "Kitchen", 5, -3);
    makeFurniture(group, "Shower", 5, 3.5);
    makeFurniture(group, "Desk", 1, 3.5);
  }

  if (kind === "hospital") {
    makeFurniture(group, "Reception", 0, -3.8);
    makeFurniture(group, "Bench", -3, 1.5);
    makeFurniture(group, "Bench", 3, 1.5);
    makeFurniture(group, "Bed", 0, 4);
  }

  if (kind === "school") {
    for (let x = -4; x <= 4; x += 4) {
      makeFurniture(group, "Desk", x, -2);
      makeFurniture(group, "Desk", x, 2);
    }
  }

  if (kind === "market" || kind === "restaurant" || kind === "petrol") {
    makeFurniture(group, "Counter", 0, -3);
    makeFurniture(group, "Counter", -4, 1);
    makeFurniture(group, "Counter", 4, 1);
  }

  if (kind === "bank" || kind === "police") {
    makeFurniture(group, "Reception", 0, -3);
    makeFurniture(group, "Desk", -3, 1);
    makeFurniture(group, "Desk", 3, 1);
  }

  if (kind === "park" || kind === "beach") {
    makeFurniture(group, "Bench", -3, 1);
    makeFurniture(group, "Bench", 3, 1);
    makeTree(group, -5, -4);
    makeTree(group, 5, -4);
  }

  group.userData.roof = roof;
  return group;
}

function makeBuilding(kind, x, z) {
  const group = new THREE.Group();
  scene.add(group);
  group.position.set(x, 0, z);

  const colours = {
    home: "#d8bb9b",
    hospital: "#e7e8df",
    school: "#d9a94e",
    market: "#d18d51",
    police: "#b9c9d4",
    bank: "#a8b4ad",
    restaurant: "#c4774c",
    petrol: "#deded4"
  };

  const outside = new THREE.Group();
  group.add(outside);

  if (kind === "park") {
    plane(outside, 0, .02, 0, 23, 23, "#65a65b");
    for (let x = -8; x <= 8; x += 8) {
      makeTree(outside, x, -7);
      makeTree(outside, x, 7);
    }
    makeFurniture(outside, "Bench", -4, 0);
    makeFurniture(outside, "Bench", 4, 0);
  } else if (kind === "beach") {
    plane(outside, 0, .02, 0, 25, 22, "#dfc58b");
    plane(outside, 0, .03, -13, 25, 5, "#4cacc4");
    makeTree(outside, -7, 5);
    makeTree(outside, 7, 5);
    makeFurniture(outside, "Bench", 0, -2);
  } else {
    plane(outside, 0, .02, 0, 19, 16, "#a1a69d");

    cube(outside, 0, 2.3, 0, 15, 4.6, 12, colours[kind]);
    cube(outside, 0, 4.65, 0, 15.4, .2, 12.4, "#424a47");

    for (let x = -5; x <= 5; x += 3) {
      for (let y = 1.3; y <= 3.3; y += 1.4) {
        cube(outside, x, y, -6.08, 1, .7, .08, "#79b8c6");
      }
    }

    cube(outside, 0, .8, 6.1, 3, 1.6, .1, "#3b443e");

    if (kind === "hospital") {
      cube(outside, 0, 4.9, 0, 3, .5, .2, "#ffffff");
      cube(outside, 0, 4.9, 0, .5, 2, .2, "#d84c4c");
    }

    if (kind === "school") {
      cube(outside, 0, 4.9, 0, 4, .5, .2, "#f5df9b");
    }

    if (kind === "police") {
      cube(outside, 0, 4.9, 0, 4, .5, .2, "#263e6b");
    }

    if (kind === "bank") {
      for (let x = -4; x <= 4; x += 4) {
        cube(outside, x, 2.5, 6.2, .3, 3, .3, "#e6d8bb");
      }
    }

    if (kind === "market") {
      for (let x = -5; x <= 5; x += 3) {
        cube(outside, x, 3.5, 0, 2, .2, 13, "#e3a54b");
      }
    }

    if (kind === "restaurant") {
      cube(outside, 0, 4.9, 0, 4, .5, .2, "#b34d39");
    }

    if (kind === "petrol") {
      cube(outside, 0, 2.7, 6, 4, 5, .4, "#e4e3dc");
      cube(outside, 0, 5.4, 6, 5, .3, .7, "#d13c35");
    }
  }

  const inside = makeInterior(kind);
  group.add(inside);
  inside.visible = false;

  group.userData = {
    outside,
    inside,
    kind
  };

  return group;
}

function makeRoad() {
  plane(scene, 0, .01, 0, 180, 180, "#77936d");

  plane(scene, 0, .05, 0, 180, 9, "#555b59");
  plane(scene, 0, .06, 0, 9, 180, "#555b59");

  for (let i = -80; i < 85; i += 10) {
    cube(scene, i, .08, 0, .2, .03, 3, "#f1d35d");
    cube(scene, 0, .08, i, 3, .03, .2, "#f1d35d");
  }

  for (let x = -70; x <= 70; x += 18) {
    makeTree(scene, x, 12);
    makeTree(scene, x, -12);
  }
}

function makeCar(x, z, colour) {
  const car = new THREE.Group();

  cube(car, 0, .7, 0, 4, .8, 2, colour);
  cube(car, 0, 1.35, -.05, 2.2, .65, 1.7, "#9dc5cc");

  for (const xx of [-1.3, 1.3]) {
    for (const zz of [-1, 1]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(.35, .35, .2, 12),
        material("#202020")
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(xx, .35, zz);
      car.add(wheel);
    }
  }

  car.position.set(x, 0, z);
  car.userData.startX = x;
  scene.add(car);
  cars.push(car);
}

function makeNPC(x, z, shirtColour) {
  const npc = makeCharacter();
  npc.userData.shirt.material.color.set(shirtColour);
  npc.position.set(x, 0, z);
  npc.userData.walkOffset = Math.random() * 10;
  scene.add(npc);
  npcs.push(npc);
}

/* INITIALIZE 3D */

async function init3D() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#a9c6c0");
  scene.fog = new THREE.Fog("#a9c6c0", 70, 180);

  camera = new THREE.PerspectiveCamera(
    55,
    innerWidth / innerHeight,
    .1,
    300
  );

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;

  $("game").appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight("#f0f4e9", "#77705b", 2));

  const sun = new THREE.DirectionalLight("#ffe4bd", 2);
  sun.position.set(-20, 35, 20);
  scene.add(sun);

  makeRoad();

  for (const p of places) {
    buildings[p[0]] = makeBuilding(p[0], p[3], p[4]);
  }

  player = makeCharacter();
  scene.add(player);

  const npcColours = [
    "#d94b4b", "#4169a1", "#a45e9a",
    "#e0a13d", "#367b57", "#777777"
  ];

  for (let i = 0; i < 9; i++) {
    makeNPC(
      -10 + i * 2.5,
      -9 - (i % 3) * 3,
      npcColours[i % npcColours.length]
    );
  }

  makeCar(-20, 0, "#d8b53d");
  makeCar(30, 0, "#cf5145");
  makeCar(0, 30, "#426c9d");

  enterPlace("home");

  window.addEventListener("resize", resizeGame);
  setupJoystick();
  setupTapMovement();

  $("characterName").value = data.name;
  updateHUD();
}

function resizeGame() {
  if (!renderer) return;

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

/* ENTER BUILDINGS */

function enterPlace(kind) {
  if (!buildings[kind]) return;

  currentPlace = kind;
  interactables = [];

  for (const [name, building] of Object.entries(buildings)) {
    const isCurrent = name === kind;

    building.userData.outside.visible = !isCurrent;
    building.userData.inside.visible = isCurrent;

    if (building.userData.inside.userData.roof) {
      building.userData.inside.userData.roof.visible = false;
    }
  }

  const p = places.find(x => x[0] === kind);

  player.position.set(p[3], 0, p[4] + 2);
  pointerTarget = null;

  $("placeTitle").textContent = p[2].toUpperCase() + " · ROOF VIEW";

  closePanels();
  updateHUD();
}

function travel(kind) {
  enterPlace(kind);
  message("Welcome to " + places.find(p => p[0] === kind)[2]);
}

/* MOVEMENT AND CAMERA */

function changeCamera() {
  cameraMode = (cameraMode + 1) % 3;

  const names = ["ROOF VIEW", "FOLLOW VIEW", "FIRST PERSON"];
  message(names[cameraMode]);
}

function toggleRun() {
  running = !running;
  $("runButton").textContent = running ? "WALK" : "RUN";
}

function setupJoystick() {
  const joy = $("joystick");
  const knob = $("joystickKnob");
  let active = false;

  function updatePosition(e) {
    const rect = joy.getBoundingClientRect();

    let x = e.clientX - rect.left - rect.width / 2;
    let y = e.clientY - rect.top - rect.height / 2;

    const max = 28;
    const length = Math.hypot(x, y);

    if (length > max) {
      x = x / length * max;
      y = y / length * max;
    }

    move.x = x / max;
    move.y = y / max;
    knob.style.transform = `translate(${x}px,${y}px)`;
  }

  joy.addEventListener("pointerdown", e => {
    active = true;
    joy.setPointerCapture(e.pointerId);
    updatePosition(e);
  });

  joy.addEve
