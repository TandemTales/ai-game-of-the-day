// 92 poses at twelve frames/sec for idle, run, cast, guard, hit and cheer.
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../..');
const width = 336, height = 432;
const cells = Array.from({length:92}, (_,i)=>({
  input: path.join(root,'.wrangler/models/briar-pose-'+String(i).padStart(2,'0')+'.png'),
  left: i%12*width, top: Math.floor(i/12)*height
}));
sharp({ create: { width: width*12, height: height*8, channels: 4,
  background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(cells).webp({ quality: 90, alphaQuality: 91 })
  .toFile(path.join(root,'midnight-menagerie/assets/briar.webp'))
  .then(console.log)
  .catch(err=>{console.error(err);process.exitCode=1;});
