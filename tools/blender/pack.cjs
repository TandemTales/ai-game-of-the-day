// Optional final pass with @gltf-transform/{core,functions,extensions} 4.5.1.
// Quantization is supported natively by the bundled GLTFLoader.
const {NodeIO} = require('@gltf-transform/core');
const {ALL_EXTENSIONS} = require('@gltf-transform/extensions');
const {textureCompress, quantize, weld, dedup, prune, simplify, simplifyPrimitive} = require('@gltf-transform/functions');
(async () => {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const files = process.argv.slice(2);
  const optimize = files[0] === '--compact';
  if (optimize) files.shift();
  // Preserve long shading seams on large curved surfaces like the survey
  // ship. Keep these materials full resolution while simplifying fittings.
  const keep = optimize && files[0]?.startsWith('--keep=')
    ? new Set(files.shift().slice(7).split(',')) : null;
  const textile = files[0] === '--textile';
  if (textile) files.shift();
  for (const file of files) {
    const doc = await io.read(file);
    const {statSync} = require('node:fs');
    const size = statSync(file).size;
    await doc.transform(weld(),dedup());
    if (optimize) {
      // Optional meshoptimizer 1.2.0 pass for figures used in crowds.
      const {MeshoptSimplifier}=require('meshoptimizer');
      const options={simplifier:MeshoptSimplifier,ratio:.32,error:.0016};
      if (!keep) await doc.transform(simplify(options));
      else {
        await MeshoptSimplifier.ready;
        const matched=new Set();
        for (const mesh of doc.getRoot().listMeshes()) {
          for (const prim of mesh.listPrimitives()) {
            const name=prim.getMaterial()?.getName();
            if (keep.has(name)) matched.add(name);
            else simplifyPrimitive(prim,options);
          }
        }
        if (matched.size!==keep.size) throw Error('Unknown material in --keep for '+file);
      }
    }
    // The opaque wool and feather swatches are packed losslessly in
    // the .blend. They have no alpha and use colour texture sampling.
    if (textile) {
      await doc.transform(textureCompress({ encoder:require('sharp'),
        slots:/^baseColorTexture$/, targetFormat:'jpeg', quality:88 }));
    }
    await doc.transform(quantize({quantizePosition:14}), prune());
    if (!doc.getRoot().listAnimations().length || !doc.getRoot().listSkins().length)
      throw Error('Missing rig or animation in '+file);
    // An invalid active colour layer can produce an apparently valid skin
    // with white albedo on every vertex. Catch this before publishing.
    if (doc.getRoot().listMaterials().some(m=>m.getName()==='Luminous glass')) {
      const tints=new Set(),value=[];
      for (const mesh of doc.getRoot().listMeshes()) {
        for (const prim of mesh.listPrimitives()) {
          const colors=prim.getAttribute('COLOR_0');
          if (!colors) continue;
          for (let i=0;i<colors.getCount() && tints.size<2;i++) {
            colors.getElement(i,value);
            tints.add(value.slice(0,3).join(','));
          }
        }
      }
      if(tints.size<2) throw Error('Missing colour variation in '+file);
    }
    await io.write(file, doc);
    console.log(file, size, 'to', statSync(file).size);
  }
})();
