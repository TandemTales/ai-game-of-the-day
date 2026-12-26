// Build a single local HTML file from the same classic scripts and WebPs
// used on the arcade. No bundler, remote fonts, server or API key required.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','rattletrap-express');
const file=path.resolve(process.argv[2]||path.join(root,'../node_modules/.cache/rattletrap-express/Rattletrap-Express.html'));
assert.notEqual(file,path.join(root,'index.html'));
assert.equal(path.extname(file).toLowerCase(),'.html');
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();
const art=Object.create(null);
for(const name of fs.readdirSync(path.join(root,'assets/art'))){
  if(!name.endsWith('.webp')||name==='departure.webp')continue;
  const img=fs.readFileSync(path.join(root,'assets/art',name));
  art[name.slice(0,-5)]='data:image/webp;base64,'+img.toString('base64');
}
function still(_,key){
  const data=art[key];
  assert.ok(data,'Missing or duplicated static artwork '+key);
  delete art[key];
  return data;
}
const css=read('assets/css/game.css').replace(/\.\.\/art\/(\w+)\.webp/g,still);
let page=read('index.html')
  .replace(/<link rel="preload".*\n/g,'')
  .replace('<link rel="stylesheet" href="assets/css/game.css">',()=>'<style>\n'+css+'\n</style>')
  .replace(/assets\/art\/(\w+)\.webp/g,still)
  .replace(/<a href="\.\.\/index.html".*?<\/a>/,'<span>Offline edition</span>')
  .replace(/<a href="\.\.\/leaderboard\.html.*?<\/a>/,'');
const key="const src=name=>'assets/art/'+name+'.webp';";
let packed=false;
page=page.replace(/<script src="(assets\/js\/\w+\.js)"><\/script>/g,(_,name)=>{
  let js=read(name);
  if(name.endsWith('illustration.js')){
    assert.ok(js.includes(key),'Check the artwork URL function before rebuilding');
    js=js.replace(key,()=>'const archive='+JSON.stringify(art)+';\n  const src=name=>archive[name];');
    packed=true;
  }
  if(name.endsWith('game.js')){
    // The exported edition has no site to submit to, even inside a local
    // HTTP file preview. Keep the local score receipt available there too.
    const online=js.indexOf('  let ticket;');
    const rank=js.indexOf('  $(\'rank\').onclick=async');
    const init=js.lastIndexOf('  save();hud();requestAnimationFrame(frame);');
    assert.ok(online!==-1&&rank>online&&init>rank);
    js=js.slice(0,rank)+
      "  $('rank').onclick=()=>{\n    label('message',R.total(book)+' points saved here. This edition plays offline.');\n    open('board');\n  };\n"+js.slice(init);
  }
  assert.doesNotMatch(js,/<\/script>/i);
  return '<script>\n'+js+'\n</script>';
});
assert.ok(packed);
assert.doesNotMatch(page,/(src|href)="(\.\.|assets)|url\(['"]?\.\.|fetch\(/);
fs.mkdirSync(path.dirname(file),{recursive:true});
fs.writeFileSync(file,page+'\n');
console.log('Saved',file,fs.statSync(file).size,'bytes');
