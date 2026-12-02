import * as THREE from 'three';

// Shared first-person head-look limits; artistic, not anatomical measurements.
const MAX_PITCH = THREE.MathUtils.degToRad(70);
export function applyDogLook(camera, yaw, pitch, height) {
  camera.position.y = height;
  camera.rotation.set(THREE.MathUtils.clamp(pitch, -MAX_PITCH, MAX_PITCH), yaw, 0, 'YXZ');
}

export function createDogView(camera, canvas, height) {
  let active = false, pointer = null, lastX = 0, lastY = 0, yaw = 0, pitch = 0;
  function stop() {
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    pointer = null;
  }
  canvas.addEventListener('pointerdown', event => {
    if (!active || event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId; lastX = event.clientX; lastY = event.clientY;
    canvas.setPointerCapture(pointer); event.preventDefault();
  });
  canvas.addEventListener('pointermove', event => {
    if (!active || event.pointerId !== pointer) return;
    yaw -= (event.clientX - lastX) * 0.003;
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - lastY) * 0.003, -MAX_PITCH, MAX_PITCH);
    lastX = event.clientX; lastY = event.clientY;
    applyDogLook(camera, yaw, pitch, height);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, event => {
    if (event.pointerId === pointer) stop();
  });
  canvas.addEventListener('wheel', event => { if (active) event.preventDefault(); }, {passive:false});
  window.addEventListener('blur', stop);
  return {
    setActive(value) {
      stop(); active = value;
      if (active) {
        const angles = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
        yaw = angles.y; pitch = THREE.MathUtils.clamp(angles.x, -MAX_PITCH, MAX_PITCH);
        applyDogLook(camera, yaw, pitch, height);
      }
    },
    setHeight(value) { if (Number.isFinite(value)) height = value; },
    update() { if (active) applyDogLook(camera, yaw, pitch, height); },
  };
}
