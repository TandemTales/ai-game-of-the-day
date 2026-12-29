// The live conductor. Use the same camera volume as the Cycles poses so that
// dropping to the pre-rendered performance won't move the dancer or the loom.
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';

// Frame 1 is at 1/24 s. The last key repeats frame 1. Start at the first key
// to keep both hands on the fingertip positions from the matching Cycles pose.
export function poseTime(clip, count) {
  const origin = Math.min(...clip.tracks.map(track => track.times[0]));
  const secondsPerFrame = (clip.duration - origin) / count;
  return frame => origin + frame * secondsPerFrame;
}

export async function open(holder, film, force, lost) {
  const canvas = document.createElement('canvas');
  const settings = {alpha: true, antialias: true, powerPreference: 'low-power'};
  const context = canvas.getContext('webgl2', settings);
  if (!context) return null;
  const info = context.getExtension('WEBGL_debug_renderer_info');
  const software = info && /swiftshader|llvmpipe|software|warp/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
  if (!force && software) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  const renderer = new T.WebGLRenderer({...settings, canvas, context});
  renderer.setClearColor(0, 0);
  const {scene: actor, animations} = await new GLTFLoader().loadAsync('assets/models/maestro.glb');
  const stage = new T.Scene();
  const camera = new T.OrthographicCamera(-1 / 3, 1 / 3, .5, -.5, .01, 8);
  camera.position.z = 3;
  function lamp(color, strength, x, y, z) {
    const light = new T.DirectionalLight(color, strength);
    light.position.set(x, y, z);
    stage.add(light);
    return light;
  }
  stage.add(new T.HemisphereLight(0xfff3e9, 0xcfd2ff, 1.33));
  lamp(0xffedd9, 2.76, 4, 5, 4);
  lamp(0xfff0e7, 1.31, -4, 2, 3);
  lamp(0xffd690, 3.53, -3, 4, -3);
  lamp(0x88e8ff, 2.96, 4, 1, -3);
  const footlights = lamp(0xffcd87, .82, 1, -4, 4);
  const flash = lamp(0xffb45d, 0, 1, 1, 4);
  const group = new T.Group();
  group.add(actor);
  group.scale.setScalar(1 / film.span);
  stage.add(group);
  actor.traverse(obj => {
    if (!obj.isMesh) return;
    obj.frustumCulled = false;
    for (const m of [].concat(obj.material)) {
      if (m.name.startsWith('Luminous')) {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = .85;
        m.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
        };
      }
      if (m.name === 'Gilt') {
        m.metalness = .53;
        m.roughness = .34;
      }
    }
  });
  const mixer = new T.AnimationMixer(actor);
  const action = mixer.clipAction(animations[0]);
  action.play();
  const timeAt = poseTime(animations[0], film.frames);
  function size() {
    const h = Math.max(30, Math.min(software ? 810 : 1728,
      Math.round(holder.clientHeight * Math.min(2.2, Math.max(1.35, devicePixelRatio)) / 3) * 3));
    if (h !== canvas.height) renderer.setSize(h * 2 / 3, h, false);
  }
  function show(frame, yaw, shine, tint) {
    size();
    group.rotation.y = Math.PI + yaw;
    mixer.setTime(timeAt(frame));
    footlights.intensity = .65 + .19 * Math.cos(frame * Math.PI / 6);
    flash.intensity = shine * 2.4;
    flash.color.set(tint);
    renderer.render(stage, camera);
  }
  function dispose() {
    canvas.remove();
    actor.traverse(obj => {
      if (!obj.isMesh) return;
      obj.geometry.dispose();
      for (const m of [].concat(obj.material)) m.dispose();
    });
    renderer.dispose();
  }
  size();
  show(0,0,0,'#ffffff');
  holder.append(canvas);
  canvas.addEventListener('webglcontextlost', lost, {once:true});
  return { show, dispose };
}
