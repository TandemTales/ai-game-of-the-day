// 68 poses at twelve frames/sec, with idle, line clear, rewind and rest clips.
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../..');
const size = 320;
const cells = Array.from({length:68}, (_,i)=>({
  input: path.join(root,'.wrangler/models/horologist-pose-'+String(i).padStart(2,'0')+'.png'),
  left: i%8*size, top: Math.floor(i/8)*size
}));
sharp({ create: { width: size*8, height: size*9, channels: 4,
  background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(cells).webp({ quality: 89, alphaQuality: 91 })
  .toFile(path.join(root,'gearwell/assets/art/timekeeper.webp'))
  .then(console.log)
  .catch(err=>{console.error(err);process.exitCode=1;});
