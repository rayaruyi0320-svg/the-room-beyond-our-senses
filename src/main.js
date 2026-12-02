import * as THREE from 'three';
import { setupAudio } from './audio.js';
import { createDogView } from './dog-view.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import { VIEW_HEIGHT, LOOK_HEIGHT, HUMAN_CROUCH_HEIGHT, DOG_COLOR_STRENGTH, DEUTERANOPIA_MATRIX, SCENT_SOURCES } from './settings.js';
import { walkWithCollision } from './navigation.js';
import { createScentLayer } from './scents.js';
import './style.css';
import { loadSavedScentLayers } from './saved-scents.js';

const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const strength = THREE.MathUtils.clamp(DOG_COLOR_STRENGTH, 0, 1);
const colorMatrix = DEUTERANOPIA_MATRIX.map((value, index) =>
  identity[index] * (1 - strength) + value * strength
);
const svgMatrix = [
  ...colorMatrix.slice(0, 3), 0, 0,
  ...colorMatrix.slice(3, 6), 0, 0,
  ...colorMatrix.slice(6, 9), 0, 0,
  0, 0, 0, 1, 0,
].join(' ');

const app = document.querySelector('#app');
app.innerHTML = `
  <svg class="filter-defs" aria-hidden="true" focusable="false">
    <defs>
      <filter id="dog-color-filter" color-interpolation-filters="linearRGB">
        <feColorMatrix type="matrix" values="${svgMatrix}" />
      </filter>
    </defs>
  </svg>
  <div id="viewport"></div>
  <div class="overlay">
    <h1>The Room Beyond Our Senses</h1>
    <p id="status" role="status" hidden></p>
    <div class="mode-switch" role="group" aria-label="Sensory perspective">
      <button type="button" data-mode="human" aria-pressed="true">Human</button>
      <button type="button" data-mode="dog" aria-pressed="false">Dog</button>
    </div>
    <p id="mode-description" hidden></p>
    <div id="scent-panel" hidden>
      <ul class="scent-legend">
        <li><span class="scent-key trail" style="background:#B88732"></span>Passage</li>
        <li><span class="scent-key cloud" style="background:#526CB3"></span>Contact</li>
        <li><span class="scent-key cluster" style="background:#E8DCA5"></span>Food</li>
        <li><span class="scent-key plant" style="background:#78996B"></span>Plants</li>
      </ul>
    </div>
    <p class="hint">WASD · drag to look · hold C to crouch</p>
  </div>
`;

const viewport = document.querySelector('#viewport');
const status = document.querySelector('#status');

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#171b20');

  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 100);
  camera.position.set(0, VIEW_HEIGHT.human, 0.5);
  camera.lookAt(0, LOOK_HEIGHT.human, -2);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.autoClear = false;
  const scentRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  scentRenderer.setClearColor(0x000000, 0);
  scentRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  scentRenderer.setSize(innerWidth, innerHeight);
  scentRenderer.domElement.className = "scent-canvas";
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  viewport.appendChild(renderer.domElement);
  viewport.appendChild(scentRenderer.domElement);

  scene.add(new SparkRenderer({ renderer }));
  const roomUrl = `${import.meta.env.BASE_URL}assets/room.spz`;
  const room = new SplatMesh({ url: roomUrl });
  scene.add(room);
  const scentScene = new THREE.Scene();
  const scents = createScentLayer(scentScene);
  const scentPanel = document.querySelector('#scent-panel');
  const dogView = createDogView(camera, renderer.domElement, VIEW_HEIGHT.dog);
  const humanView = createDogView(camera, renderer.domElement, VIEW_HEIGHT.human);
  humanView.setActive(true);
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.addEventListener('contextmenu', event => event.preventDefault());
  let currentMode = 'human';
  let audio;
  const pressedKeys = new Set();
  addEventListener('keydown', (event) => {
    if (event.target.closest?.('input, select, textarea')) return;
    const key = event.key.toLowerCase();
    if ('wasdc'.includes(key) && key.length === 1) {
      pressedKeys.add(key);
      event.preventDefault();
    }
  });
  addEventListener('keyup', (event) => pressedKeys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => pressedKeys.clear());
  addEventListener('focusin', () => pressedKeys.clear());
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const movement = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let previousTime = 0;

  const modeDescription = document.querySelector('#mode-description');
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  function setMode(mode) {
    if (mode === currentMode) return;
    const dog = mode === 'dog';
    pressedKeys.clear();
    humanView.setActive(false);
    dogView.setActive(false);
    currentMode = mode;
    audio?.setMode(mode);
    camera.position.y = VIEW_HEIGHT[mode];
    humanView.setHeight(VIEW_HEIGHT.human);
    if (dog) dogView.setActive(true);
    else humanView.setActive(true);
    document.querySelector('.hint').textContent = dog
      ? 'WASD · drag to look' : 'WASD · drag to look · hold C to crouch';
    renderer.domElement.classList.toggle('dog-color', dog);
    scents.group.visible = dog;
    scentPanel.hidden = !dog;

    for (const button of modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    modeDescription.textContent = dog
      ? 'Low viewpoint · human deuteranopia analogy, not a dog’s subjective experience'
      : 'Standing viewpoint · familiar visual space';
  }
  for (const button of modeButtons) {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  }

  if (import.meta.env.VITE_PUBLIC_NO_AUDIO !== 'true') {
    audio = setupAudio({camera, scene: scentScene});
  } else {
    document.querySelector('.overlay').insertAdjacentHTML('beforeend', '<p class="public-audio-note">Sound will be added after recording credits are verified.</p>');
  }
  loadSavedScentLayers(scents, SCENT_SOURCES);

  // Verify the file is served before treating a blank scene as a camera issue.
  fetch(roomUrl, { method: 'HEAD' })
    .then((response) => {
      if (!response.ok) throw new Error(`SPZ request returned ${response.status}`);
      status.textContent = 'Room file found · drag to inspect the scene';
    })
    .catch((error) => { status.textContent = `Could not load room: ${error.message}`; });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    scentRenderer.setSize(innerWidth, innerHeight);
  });

  renderer.setAnimationLoop((timeMs) => {
    const delta = Math.min((timeMs - previousTime) / 1000 || 0, 0.05);
    previousTime = timeMs;
    if (pressedKeys.size) {
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      right.crossVectors(forward, up).normalize();
      movement.set(0, 0, 0);
      if (pressedKeys.has('w')) movement.add(forward);
      if (pressedKeys.has('s')) movement.sub(forward);
      if (pressedKeys.has('d')) movement.add(right);
      if (pressedKeys.has('a')) movement.sub(right);
      if (movement.lengthSq()) {
        movement.normalize().multiplyScalar(delta * 0.9);
        walkWithCollision(camera.position, movement);
      }
    }
    if (currentMode === 'human') {
      const targetHeight = pressedKeys.has('c') ? HUMAN_CROUCH_HEIGHT : VIEW_HEIGHT.human;
      const height = THREE.MathUtils.damp(camera.position.y, targetHeight, 10, delta);
      humanView.setHeight(THREE.MathUtils.clamp(height, HUMAN_CROUCH_HEIGHT, VIEW_HEIGHT.human));
      humanView.update();
    } else dogView.update();
    scents.update(timeMs / 1000, camera);
    renderer.clear();
    renderer.render(scene, camera);
    scentRenderer.render(scentScene, camera);
  });
} catch (error) {
  status.textContent = `Could not start 3D viewer: ${error.message}`;
  console.error(error);
}
