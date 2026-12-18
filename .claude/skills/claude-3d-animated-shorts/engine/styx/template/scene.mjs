import * as THREE from 'three';
import {createStyxActor,defineStyxCharacter} from '/styx/characters.mjs';
import {makeStyxEffects} from '/styx/effects.mjs';
import {makeEpisodePost} from '/post.js';
import {addStyxLighting} from '/styx/lighting.mjs';
import {createSkyDome,createSwayingTree} from '/styx/environment.mjs';
import {putProp,createPbrTextures,createCameraDirector} from '/styx/cinematic.mjs';

const query=new URLSearchParams(location.search);
const width=Number(query.get('w'))||540, height=Number(query.get('h'))||960;
const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true,powerPreference:'high-performance'});
renderer.setSize(width,height);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const compCanvas=document.createElement('canvas');
compCanvas.width=width;
compCanvas.height=height;
const compCtx=compCanvas.getContext('2d');
const scene=new THREE.Scene();
scene.background=new THREE.Color('#8cbed2');
const camera=new THREE.PerspectiveCamera(34,width/height,.04,70);
const {sun}=addStyxLighting(scene);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.normalBias=.02;
const plan=await fetch('./plan.json').then(r=>{
  if(!r.ok) throw new Error('Episode plan could not be loaded');
  return r.json();
});
const opening=plan.assets.environments.find(asset=>asset.id===plan.shots[0]?.environment);
let animateSet=()=>{};
if(opening?.path?.toLowerCase().endsWith('.glb')){
  const {loadStyxSet}=await import('/styx/set-model.mjs');
  const {root,animations}=await loadStyxSet(scene,new URL(opening.path,import.meta.url));
  const mixer=new THREE.AnimationMixer(root);
  for(const clip of animations)mixer.clipAction(clip).play();
  animateSet=seconds=>mixer.setTime(seconds);
}else{
  const pbr=createPbrTextures();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(45,45),new THREE.MeshStandardMaterial({map:pbr.concrete,roughness:.88}));
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  scene.add(floor);
  const sky=createSkyDome(scene,{radius:55,cloudCount:5,birdCount:2});
  const trees=[createSwayingTree(scene,-1.5,-3.1),createSwayingTree(scene,2.2,-4.4,{seed:6})];
  await putProp(scene,'kenney','pottedPlant',1.45,-1.2,0,{scale:1.25});
  animateSet=seconds=>{
    sky.update(seconds);
    for(const tree of trees)tree.update(seconds);
  };
}
const block=new THREE.Mesh(new THREE.BoxGeometry(.34,.72,.36),new THREE.MeshLambertMaterial({color:'#bf573c'}));
block.position.set(.61,.36,-.2);
block.castShadow=true;
block.receiveShadow=true;
scene.add(block);
const castResponse=await fetch('./cast.json');
if (!castResponse.ok) throw new Error('Episode cast could not be loaded');
const {lead,support}=await castResponse.json();
const engineer=createStyxActor(scene,{who:defineStyxCharacter(lead.id,lead),p:[-.42,0,0],expr:'proud',act:'present'});
const witness=createStyxActor(scene,{who:defineStyxCharacter(support.id,support),p:[.92,0,-.56],expr:'worried',act:'think'});
const staging={floorY:0,radius:.15,obstacles:[{minX:.44,maxX:.78,minZ:-.38,maxZ:-.02}]};
engineer.state.staging=staging;
witness.state.staging=staging;
witness.state.gaze=[.61,.7,-.2];
const effects=makeStyxEffects(scene);
const post=makeEpisodePost(renderer,scene,camera);
const cam=createCameraDirector(camera,post);
cam.setDOF({enabled:true,focus:5.6,aperture:.01});

function drawCaption(ctx,text,mode='normal'){
  if(!text)return;
  const padX=Math.round(width*0.06);
  const maxW=width-padX*2;
  const fontSize=Math.round(width*0.05);
  ctx.save();
  ctx.font=`900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.lineJoin='round';
  ctx.miterLimit=2;
  const words=text.split(' ');
  const lines=[];
  let line='';
  for(const w of words){
    const test=line?`${line} ${w}`:w;
    if(ctx.measureText(test).width>maxW&&line){lines.push(line);line=w;}
    else line=test;
  }
  if(line)lines.push(line);
  const lineH=Math.round(fontSize*1.24);
  const startY=Math.round(height*0.20);
  let fill='#ffffff';
  if(mode==='gold')fill='#fde047';
  else if(mode==='alert')fill='#ff6b6b';
  else if(mode==='accent')fill='#3effc8';
  ctx.shadowColor='rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur=Math.round(fontSize*0.28);
  ctx.shadowOffsetY=Math.round(fontSize*0.08);
  ctx.lineWidth=Math.max(7,Math.round(fontSize*0.22));
  ctx.strokeStyle='rgba(6, 12, 24, 0.96)';
  for(let i=0;i<lines.length;i++){
    const y=startY+i*lineH;
    ctx.strokeText(lines[i],width/2,y);
    ctx.fillStyle=fill;
    ctx.fillText(lines[i],width/2,y);
  }
  ctx.restore();
}

window.DUR=plan.duration;
window.frame=seconds=>{
  const frame=Math.round(seconds*plan.fps);
  const u=Math.min(1,seconds/Math.max(.1,plan.duration));
  cam.heroPushIn([-.25,1.65,6.0],[.15,1.72,5.3],[.15,.95,0],u,{fov:38,handheldT:seconds});
  animateSet(seconds);
  engineer.state.act=frame<20?'present':'cheer';
  engineer.state.hands={right:frame<20?'point':'open'};
  engineer.state.lf=frame<20?frame:frame-20;
  witness.state.act=frame<20?'think':'shrug';
  witness.state.expr=frame<20?'worried':'surprised';
  witness.state.lf=frame<20?frame:frame-20;
  effects.update(frame,{burst:{frame:20,origin:[.61,.72,-.2]},flow:{frame:46,end:119,origin:[.52,.54,-.04]}});
  post.render(seconds);
  compCtx.drawImage(renderer.domElement,0,0,width,height);
  const cap=(plan.tracks?.captions||[]).find(c=>frame>=c.start&&frame<=c.end);
  if(cap)drawCaption(compCtx,cap.text,'normal');
  return compCanvas.toDataURL('image/jpeg',.94);
};
window.ready=true;
