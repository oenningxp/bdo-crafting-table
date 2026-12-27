/* ================= the Black Spirit in 3D (Ancient Adventurer's face, desktop app only) =================
   public/models/black-spirit.glb (rigged, no animations of its own — made by the "Black Spirit model" workflow
   from assets-src/black-spirit/black-spirit.blend) drawn with three.js (public/vendor/bs3d.js, loaded only here).
   One WebGL renderer draws two views each frame, copied into two small canvases: the head on the round button
   and the bust at the top of the chat. Animations move the bones by code:
   idle (floats, breathes, looks around) · think · happy (answer ready) · sad (Knowledge not unlocked) · open (spins in). */
let BSV=null;
const bsLoad=()=>window.BS3D?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement("script");s.src="vendor/bs3d.js";s.onload=res;s.onerror=rej;document.head.appendChild(s)});
async function bsInit(){if(BSV||!AIAPP)return;BSV={state:"idle",st:0};
  try{await bsLoad();const {THREE,GLTFLoader}=window.BS3D;
    const g=await new GLTFLoader().loadAsync("models/black-spirit.glb");
    const R=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});R.setPixelRatio(1);R.setSize(256,256,false);R.outputColorSpace=THREE.SRGBColorSpace;
    const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xfff0d8,0x1a1520,2.3));
    const key=new THREE.DirectionalLight(0xffe2b0,3.2);key.position.set(1.2,2.4,2.2);sc.add(key);
    const rim=new THREE.DirectionalLight(0xd7b673,2.2);rim.position.set(-1.6,1.8,-1.4);sc.add(rim);
    const m=g.scene,root=new THREE.Group();root.add(m);sc.add(root);const B={};
    m.traverse(o=>{if(o.isBone){B[o.name]=o;o.userData.q0=o.quaternion.clone()}if(o.isMesh){o.frustumCulled=false}});
    const head=new THREE.Vector3();B.Bip01_Head.getWorldPosition(head);
    const camF=new THREE.PerspectiveCamera(28,1,.01,50),camH=new THREE.PerspectiveCamera(30,1,.01,50);
    camF.position.set(head.x,head.y+.02,head.z+2.3);camF.lookAt(head.x,head.y-.06,head.z);   // button: the head and horns
    camH.position.set(head.x,head.y-.03,head.z+2.05);camH.lookAt(head.x,head.y-.1,head.z);      // chat header: head and shoulders
    Object.assign(BSV,{THREE,R,sc,root,B,camF,camH,y0:root.position.y,cur:{},t0:performance.now(),last:0});
    for(const [id,img] of [["aiFab","bsF"],["aiPanel","bsH"]]){const host=document.getElementById(id);const im=host&&host.querySelector(id==="aiFab"?"img":".aih img");if(!im)continue;
      const c=document.createElement("canvas");c.id=img;c.width=c.height=256;c.className="bscv";im.replaceWith(c)}
    bsLoop()}
  catch(e){console.warn("Black Spirit 3D off:",e&&e.message);BSV=null}}
/* poses: bone → [x,y,z] radians added to the rest pose (axes found on this rig: Head x=nod y=tilt z=turn,
   UpperArm z=raise (R −, L +), Forearm z=bend (R −, L +), Spine1 x=hunch, jaw x=close) */
function bsPose(st,t,e){const s=Math.sin,P={};
  const idle={Bip01_Head:[s(t*.9)*.04,s(t*.7)*.06,s(t*.45)*.22],Bip01_Spine1:[s(t*1.8)*.03,0,0],
    Bip01_R_UpperArm:[0,0,-.12+s(t*1.3)*.05],Bip01_L_UpperArm:[0,0,.12-s(t*1.3+1)*.05],Bip01_R_Forearm:[0,0,-.2],Bip01_L_Forearm:[0,0,.2],
    B_jaw_down_all:[(s(t*.37)>.92?0:.15),0,0]};
  if(st==="think")return {Bip01_Head:[.12+s(t*3)*.04,.28,.1],Bip01_Spine1:[.06,0,0],Bip01_R_UpperArm:[0,0,-.55],Bip01_R_Forearm:[0,0,-1.85],
    Bip01_L_UpperArm:[0,0,.18],Bip01_L_Forearm:[0,0,.3],B_jaw_down_all:[.3,0,0],_y:s(t*2.2)*.015};
  if(st==="happy"){const k=Math.max(0,1-e/1.5),hop=Math.abs(s(e*8))*.09*k;
    return {Bip01_Head:[-.18,s(e*9)*.08*k,0],Bip01_R_UpperArm:[0,0,-1.1*k-.12*(1-k)],Bip01_L_UpperArm:[0,0,1.1*k+.12*(1-k)],Bip01_R_Forearm:[0,0,-.6*k],Bip01_L_Forearm:[0,0,.6*k],
      B_jaw_down_all:[s(e*14)>0?0:.3,0,0],_y:hop}}
  if(st==="sad")return {Bip01_Head:[.45,-.12,0],Bip01_Spine1:[.18,0,0],Bip01_R_UpperArm:[0,0,.08],Bip01_L_UpperArm:[0,0,-.08],Bip01_R_Forearm:[0,0,-.05],Bip01_L_Forearm:[0,0,.05],B_jaw_down_all:[.4,0,0],_s:.93,_y:s(t*.9)*.01};
  return Object.assign(idle,{_y:s(t*1.6)*.035})}
function bsState(st){if(!BSV)return;BSV.state=st;BSV.st=performance.now()}
function bsLoop(){if(!BSV||!BSV.R)return;requestAnimationFrame(bsLoop);const now=performance.now();
  if(document.hidden||now-BSV.last<33)return;const dt=Math.min(.1,(now-(BSV.last||now))/1000);BSV.last=now; // ~30 fps, nothing while the app is in the background
  const t=(now-BSV.t0)/1000,e=(now-BSV.st)/1000;let st=BSV.state;
  if(st==="happy"&&e>1.6)st=BSV.state="idle";if(st==="sad"&&e>3)st=BSV.state="idle";
  const {THREE,B,root}=BSV,P=bsPose(st==="open"?"idle":st,t,e),k=1-Math.pow(.0005,dt); // ease towards the pose
  const names=new Set([...Object.keys(P),...Object.keys(BSV.cur)]);
  for(const n of names){if(n[0]==="_"){BSV.cur[n]=(BSV.cur[n]??(n==="_s"?1:0))+((P[n]??(n==="_s"?1:0))-(BSV.cur[n]??(n==="_s"?1:0)))*k;continue}
    const b=B[n];if(!b)continue;const c=BSV.cur[n]||(BSV.cur[n]=[0,0,0]),p=P[n]||[0,0,0];for(let i=0;i<3;i++)c[i]+=(p[i]-c[i])*k;
    b.quaternion.copy(b.userData.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(c[0],c[1],c[2])))}
  let sc=BSV.cur._s??1,ry=0;if(st==="open"){const q=Math.min(1,e/.8),ez=1-Math.pow(1-q,3);ry=(1-ez)*Math.PI*2;sc*=.35+.65*ez;if(q>=1)BSV.state="idle"}
  root.rotation.y=ry;root.scale.setScalar(sc);root.position.y=BSV.y0+(BSV.cur._y||0);
  for(const [id,cam] of [["bsF",BSV.camF],["bsH",BSV.camH]]){const c=document.getElementById(id);if(!c||!c.getClientRects().length)continue; // shown (the button is position:fixed, so no offsetParent)
    BSV.R.render(BSV.sc,cam);const x=c.getContext("2d");x.clearRect(0,0,256,256);x.drawImage(BSV.R.domElement,0,0)}}
if(AIAPP)setTimeout(()=>{if(!LS.get("bdoct-noai",false))bsInit()},1200);
