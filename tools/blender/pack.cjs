// Optional final pass with @gltf-transform/{core,functions,extensions} 4.5.1.
// Quantization is supported natively by the bundled GLTFLoader.
const {NodeIO} = require('@gltf-transform/core');
const {ALL_EXTENSIONS} = require('@gltf-transform/extensions');
const {quantize, weld, dedup, prune, simplify} = require('@gltf-transform/functions');
(async () => {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const files = process.argv.slice(2);
  const optimize = files[0] === '--compact';
  if (optimize) files.shift();
  for (const file of files) {
    const doc = await io.read(file);
    const {statSync} = require('node:fs');
    const size = statSync(file).size;
    await doc.transform(weld(),dedup());
    if (optimize) {
      // Optional meshoptimizer 1.2.0 pass for figures used in crowds.
      const {MeshoptSimplifier}=require('meshoptimizer');
      await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:.32,error:.0016}));
    }
    await doc.transform(quantize({quantizePosition:14}), prune());
    if (!doc.getRoot().listAnimations().length || !doc.getRoot().listSkins().length)
      throw Error('Missing rig or animation in '+file);
    await io.write(file, doc);
    console.log(file, size, 'to', statSync(file).size);
  }
})();
