// Blender bakes the first frame of these rigs at 1/24 s, with pose numbers
// matching the timeline markers in the editable scene. Set the action clock
// directly so the very last frame of an attack can't wrap to the idle pose.
export function playFrames(mixer, clip) {
  const action = mixer.clipAction(clip).play();
  return frame => {
    action.time = Math.min(clip.duration, Math.max(0, frame / 24));
    mixer.update(0);
  };
}

// Continuously animated models have the same pose at both ends. Strip the
// leading hold once per shared clip so the motion repeats at the authored
// speed. Preserve the unmodified glTF for absolute-frame sampling.
const loops = new WeakMap();
export function loopClip(clip) {
  if (!loops.has(clip)) {
    const copy = clip.clone();
    const start = Math.min(...copy.tracks.map(track => track.times[0]));
    for (const track of copy.tracks) track.shift(-start);
    copy.resetDuration();
    loops.set(clip, copy);
  }
  return loops.get(clip);
}
