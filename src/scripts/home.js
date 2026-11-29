import {
  AmbientLight, Color, DirectionalLight, Fog, Group, PerspectiveCamera,
  Scene, Vector3, WebGLRenderer,
} from 'three';
import { createDial, createStone, createStoneEnvironment } from './orbit-geometry.js';
import { createBrandStream } from './brand-stream.js';

const stage = document.querySelector('[data-orbit]');
const canvas = stage?.querySelector('[data-scene]');

if (canvas) {
  const drawStream = createBrandStream(stage.querySelector('[data-stream]'));
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (context) startOrbit(stage, canvas, context, drawStream);
}

function startOrbit(stage, canvas, context, drawStream) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new Scene();
  scene.environment = createStoneEnvironment();
  scene.fog = new Fog('#e4e7ea');
  const camera = new PerspectiveCamera(34, 1, 0.1, 40);
  const cameraDistance = 9;
  camera.position.z = cameraDistance;
  const instrument = new Group();
  instrument.rotation.set(-0.48, 0.74, 0.18);
  const dial = createDial();
  dial.renderOrder = -1;
  const stoneOrbit = new Group();
  // In the dial's coordinates, the far rim sits on the positive X/Y side.
  stoneOrbit.rotation.set(-0.135, 0.20, 0);
  stoneOrbit.position.z = 0.765;
  instrument.add(dial, stoneOrbit);
  scene.add(instrument);

  const keyLight = new DirectionalLight('#dce9ff', 2.35);
  keyLight.position.set(-3, 5, 5);
  const edgeLight = new DirectionalLight('#5c74d5', 1.28);
  edgeLight.position.set(5, -2, 1);
  scene.add(new AmbientLight('#98a9c3', 0.9), keyLight, edgeLight);

  const hues = JSON.parse(canvas.dataset.stoneHues);
  const stones = hues.map((hue, index) => {
    const stone = createStone(index, hue);
    const size = [0.275, 0.26, 0.285][index % 3];
    stone.scale.set(size * 0.74, size * 1.07, size * 0.86);
    stoneOrbit.add(stone);
    return { stone, phase: 1.72 + index * Math.PI * 2 / hues.length };
  });

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slate = new Color('#8191ac');
  const cobalt = new Color('#5b71cc');
  const world = new Vector3();
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let available = true;

  function paint() {
    if (!available) return;
    dial.rotation.z = -elapsed * 0.045;
    const stoneTurn = elapsed * 0.08;

    for (const { stone, phase } of stones) {
      const orbit = phase + stoneTurn;
      stone.position.set(1.80 * Math.cos(orbit), 1.82 * Math.sin(orbit), 0);
      stone.rotation.set(phase + stoneTurn * 1.8, phase * 0.55 + stoneTurn * 1.3, stoneTurn * 0.67);
    }

    instrument.updateMatrixWorld();
    for (const { stone } of stones) {
      world.setFromMatrixPosition(stone.matrixWorld);
      const close = Math.max(0, Math.min(1, (world.z + 1.2) / 2.9));
      stone.material.color.copy(slate).lerp(cobalt, close);
    }

    renderer.render(scene, camera);
    drawStream(elapsed);
  }

  function resize() {
    const width = stage.clientWidth || 1;
    const height = stage.clientHeight || 1;
    camera.aspect = width / height;
    camera.position.z = cameraDistance * Math.max(1, 0.88 / camera.aspect);
    // Keep the haze anchored to the orbit when narrow screens move the camera back.
    scene.fog.near = camera.position.z - 1.30;
    scene.fog.far = camera.position.z + 0.72;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    paint();
  }

  function syncMotion() {
    const active = available && !preference.matches && !document.hidden;
    if (active && !frame) frame = requestAnimationFrame(animate);
    if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
  }

  function animate(now) {
    elapsed += previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
    previousTime = now;
    paint();
    frame = requestAnimationFrame(animate);
  }

  preference.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  canvas.addEventListener('webglcontextlost', () => {
    available = false;
    stage.removeAttribute('data-ready');
    syncMotion();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    available = true;
    resize();
    stage.dataset.ready = '';
    syncMotion();
  });

  new ResizeObserver(resize).observe(stage);
  resize();
  stage.dataset.ready = '';
  syncMotion();
}
