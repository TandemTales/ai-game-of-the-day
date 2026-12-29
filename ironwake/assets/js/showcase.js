// On-demand inspection bay inside the manual. The combat renderer keeps its
// own pilot, pose and clock, so browsing never moves the player in the mission.
import * as T from './vendor/three.module.min.js';
import { loadLifter } from './lifter.js';
const manual=document.getElementById('manual');
const canvas=document.getElementById('inspection');
const exhibit=document.getElementById('exhibit');
const brief=document.getElementById('briefing');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let bay,angle=-.46,drag=null,frameId=0;
function frame(now) {
  frameId=0;
  if (!manual.open || brief.hidden || !bay) return;
  const {rig,scene,camera,renderer}=bay;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if (!w || !h) return;
  if (w!==bay.w || h!==bay.h) {
    bay.w=w; bay.h=h;
    renderer.setSize(w,h,false);
    camera.left=-2.6*w/h;camera.right=2.6*w/h;
    camera.updateProjectionMatrix();
  }
  const time=still ? 0 : now*.001;
  const beat=time%6, swing=beat-3.3, shot=beat-4.9;
  rig.update({time,player:{angle:0,x:0,z:0,
    fireCooldown:shot>0 ? Math.max(0,.28-shot) : 0,
    punchCooldown:swing>0 ? Math.max(0,1.05-swing) : 0
  }},0,1,beat>.3 && beat<2.4 ? 1 : 0,1);
  rig.root.rotation.y=Math.PI+angle;
  renderer.render(scene,camera);
  if (!still) frameId=requestAnimationFrame(frame);
}
function schedule() { if (!frameId) frameId=requestAnimationFrame(frame); }
async function openBay() {
  if (!manual.open || brief.hidden) return;
  if (!bay) {
    const rig=await loadLifter();
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-5,5,2.6,-2.6,.1,60);
    camera.position.set(0,4.55,13);
    camera.lookAt(0,2.12,0);
    const ring=new T.Mesh(new T.RingGeometry(2.14,2.17,72),new T.MeshBasicMaterial({color:'#539fb1',side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;
    scene.add(rig.root,ring,new T.HemisphereLight(0xfff4e5,0x94bcdf,1.2));
    for (const [tint,power,x,y,z] of [[0xffe0b8,2.35,-4,8,5],[0x72dfff,2.5,3,5,-5],[0x98bbff,1.4,6,1,3]]) {
      const light=new T.DirectionalLight(tint,power);
      light.position.set(x,y,z);scene.add(light);
    }
    bay={scene,camera,renderer,rig};
    exhibit.hidden=false;
  }
  schedule();
}
let loading=false;
manual.addEventListener('toggle',async()=>{
  if (loading) return;
  loading=true;
  try { await openBay(); } catch { exhibit.hidden=true; }
  finally { loading=false; }
});
new ResizeObserver(schedule).observe(canvas);
canvas.addEventListener('pointerdown',e=>{ canvas.setPointerCapture(e.pointerId); drag={id:e.pointerId,x:e.clientX,start:angle}; });
canvas.addEventListener('pointermove',e=>{
  if (drag?.id===e.pointerId) { angle=drag.start+(e.clientX-drag.x)*.016; schedule(); }
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;});
canvas.addEventListener('keydown',e=>{
  if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
    e.stopPropagation(); e.preventDefault();
    angle+=e.key==='ArrowRight' ? .3 : -.3; schedule();
  }
});
exhibit.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
  angle=Number(button.dataset.look)*Math.PI/180; schedule();
}));
