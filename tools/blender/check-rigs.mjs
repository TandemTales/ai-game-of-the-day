// Run from the repository root with Node 22.14+ and three r185 installed.
// Check the packed files that ship, including every sampled skeleton track.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { playFrames, loopClip } from '../../src/rig-time.js';

const cycles = new Set(['nova-striker', 'crimson-descent', 'lumen-pinnacle', 'zephyr-circuit']);
const loader = new GLTFLoader();
// This Node pass checks skeletons and animation curves. The rendered model
// tests in a browser also exercise the image decoder and real materials.
loader.register(() => ({
  name: 'rig-check',
  loadTexture: () => Promise.resolve(new T.Texture())
}));
let count = 0, samples = 0, loops = 0, worst = 0;

async function check(game, file) {
  const bytes = readFileSync(file);
  const { scene, animations } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  assert.equal(animations.length, 1, file);
  const clip = animations[0];
  let skins = 0;
  scene.traverse(o => {
    if (o.isSkinnedMesh && o.skeleton.bones.length) skins++;
  });
  assert.ok(skins, file);
  const first = Math.min(...clip.tracks.map(track => track.times[0]));
  assert.ok(Math.abs(first * 24 - 1) < 1e-5, file);
  if (cycles.has(game)) {
    const loop = loopClip(clip);
    assert.equal(loop, loopClip(clip));
    const nova = game === 'nova-striker';
    assert.ok(Math.abs(loop.duration - (nova ? 3 : 2)) < 1e-5, file);
    if (nova) {
      // Idle and discharge are independently playable parts of one clip.
      for (const track of loop.tracks) {
        const curve = track.createInterpolant();
        const start = Array.from(curve.evaluate(0));
        for (const t of [2, 3]) {
          const pose = curve.evaluate(t);
          const same = start.every((x, i) => Math.abs(x - pose[i]) < 1e-4);
          const flipped = track.name.endsWith('.quaternion') &&
            start.every((x, i) => Math.abs(x + pose[i]) < 1e-4);
          assert.ok(same || flipped, file + ' seam at ' + t + 's on ' + track.name);
        }
      }
    }
    assert.equal(Math.min(...loop.tracks.map(track => track.times[0])), 0, file);
    assert.equal(Math.min(...clip.tracks.map(track => track.times[0])), first, file);
    loops++;
  }
  const mixer = new T.AnimationMixer(scene);
  const show = playFrames(mixer, clip);
  const tracks = clip.tracks.map(track => {
    const { nodeName, propertyName } = T.PropertyBinding.parseTrackName(track.name);
    const bone = scene.getObjectByName(nodeName);
    assert.ok(bone && bone[propertyName], file + ' ' + track.name);
    return { node: bone[propertyName], name: track.name, curve: track.createInterpolant() };
  });
  const end = Math.round(clip.duration * 24);
  // Include the final key, a seek past it, backwards seeks and subframe poses.
  for (const frame of [end, end + 1, 1, 23.75, ...Array.from({ length: end }, (_, i) => i + 1)]) {
    show(frame);
    for (const { node, name, curve } of tracks) {
      const values = curve.evaluate(Math.min(frame / 24, clip.duration));
      const actual = node.toArray();
      for (let i = 0; i < values.length; ++i) {
        const error = Math.abs(actual[i] - values[i]);
        if (!(error < 1e-4)) assert.fail(file + ' ' + name + ' at ' + frame + ', error ' + error);
        worst = Math.max(error, worst);
      }
      samples++;
    }
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  count++;
}

const filter = process.argv.slice(2);
for (const game of filter.length ? filter : readdirSync('.')) {
  const assets = game + '/assets';
  if (!existsSync(assets)) continue;
  for (const file of readdirSync(assets, { recursive: true })) {
    if (file.endsWith('.glb')) await check(game, assets + '/' + file);
  }
}
assert.ok(count, 'No rig files found');
console.log({ rigs: count, loops, samples, worst });
