import * as THREE from 'three';
import sources from './audio-sources.json';

// Published sound layout. Edit audio-sources.json to revise the authored mix.
export function setupAudio({camera, scene}) {
  let context, listener, dogLimiter, mode = 'human', playing = false, generation = 0;
  const nodes = new Map();
  const filters = new Map();
  const pending = new Map();
  const button = document.createElement('button');
  button.className = 'audio-toggle';
  button.type = 'button';
  button.textContent = 'Enable sound';
  button.setAttribute('aria-pressed', 'false');
  document.body.append(button);
  const status = document.querySelector('#status');

  function update(item) {
    const node = nodes.get(item.id);
    if (!node) return;
    const dog = mode === 'dog';
    const {low, high} = filters.get(item.id);
    high.frequency.setValueAtTime(Math.min(item.dogFrequency, context.sampleRate * .45), context.currentTime);
    high.gain.setValueAtTime(item.dogBoost, context.currentTime);
    if ((node.getFilter() === low) !== dog) node.setFilters(dog ? [low, high] : []);
    node.setVolume(Math.min(1, item.volume * (dog ? item.dogLevel : 1)));
    node.setRefDistance(item.refDistance);
    node.setRolloffFactor(item.rolloff * (dog ? item.dogDistanceFactor : 1));
    node.setDetune(dog ? item.dogPitch : 0);
  }
  function stop() {
    for (const node of nodes.values()) if (node.isPlaying) node.stop();
    playing = false;
    button.textContent = 'Enable sound';
    button.setAttribute('aria-pressed', 'false');
  }
  async function unlock() {
    if (!listener) {
      listener = new THREE.AudioListener();
      camera.add(listener);
      context = listener.context;
      dogLimiter = context.createDynamicsCompressor();
      Object.assign(dogLimiter.threshold, {value: -10});
      dogLimiter.knee.value = 6;
      dogLimiter.ratio.value = 12;
      dogLimiter.attack.value = .003;
      dogLimiter.release.value = .2;
      if (mode === 'dog') listener.setFilter(dogLimiter);
    }
    await context.resume();
  }
  async function getNode(item) {
    if (nodes.has(item.id)) return nodes.get(item.id);
    if (pending.has(item.id)) return pending.get(item.id);
    const job = (async () => {
      const response = await fetch(item.url);
      if (!response.ok) throw new Error(`Could not load ${item.name}`);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      const node = new THREE.PositionalAudio(listener);
      const low = context.createBiquadFilter();
      low.type = 'lowshelf'; low.frequency.value = 180; low.gain.value = -8;
      const high = context.createBiquadFilter();
      high.type = 'highshelf';
      filters.set(item.id, {low, high});
      node.setBuffer(buffer);
      node.setDistanceModel('inverse');
      node.setLoop(item.loop);
      node.position.fromArray(item.position);
      scene.add(node);
      nodes.set(item.id, node);
      update(item);
      return node;
    })();
    pending.set(item.id, job);
    try { return await job; } finally { pending.delete(item.id); }
  }
  async function start() {
    const token = ++generation;
    try {
      await unlock();
      const ready = await Promise.all(sources.filter(item => item.enabled).map(getNode));
      if (token !== generation) return;
      for (const node of ready) node.play();
      playing = ready.length > 0;
      button.textContent = playing ? 'Mute sound' : 'Enable sound';
      button.setAttribute('aria-pressed', String(playing));
    } catch (error) {
      stop();
      status.hidden = false;
      status.textContent = error.message;
    }
  }
  button.onclick = () => { if (playing) { generation++; stop(); } else start(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { generation++; stop(); } });
  return {
    setMode(value) {
      mode = value;
      if (listener) {
        if (mode === 'dog') listener.setFilter(dogLimiter);
        else listener.removeFilter();
      }
      for (const item of sources) update(item);
    },
  };
}
