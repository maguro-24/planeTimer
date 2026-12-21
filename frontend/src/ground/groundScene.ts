// @ts-nocheck
// Low-poly, PS2-style airport ground scene for the window view (transparent canvas, ground elements only).
// Ported from the standalone preview. Needs: npm i three@0.128.0 @types/three@0.128.0
// (pinned to r128 so lighting and shading match the preview exactly)
import * as THREE from "three";

const D=Math.PI/180,sm=u=>u*u*(3-2*u),lp=(a,b,u)=>a+(b-a)*u,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const mc={},mat=(c,e=0)=>mc[c+'_'+e]||(mc[c+'_'+e]=new THREE.MeshPhongMaterial({color:c,flatShading:true,emissive:e,specular:0,shininess:0}));
const glass=new THREE.MeshBasicMaterial({color:0x7aa7c7}),lampM=new THREE.MeshBasicMaterial({color:0xffffff}),ambM=new THREE.MeshBasicMaterial({color:0xffc060}),blueM=new THREE.MeshBasicMaterial({color:0x3a7bff});
const C=(id,n,d,v,o)=>({id,n,d,v,...o});
const PRE={
takeoff:{s:{x:0,z:0,yaw:90*D,alt:0},rw:['hold',220,'rot',1700],tx:['taxi','hold'],c:[
// ground part = 600 s (backend taxi_out), air part = 300 s (backend climb)
C('gate','Parked at gate',20,[0,0]),
C('push','Pushback',50,[0,2.5],{k:'b',rev:1,dy:-90,ys:1}),
C('disc','Engine start, tug disconnect',40,[0,0]),
C('taxi','Taxiing to runway',8,[0,9]),C('a1','Taxiing to runway',100,[9,9]),C('a2','Taxiing to runway',6,[9,6]),
C('a3','Holding short',4,[6,0]),C('a4','Holding short',25,[0,0]),C('a5','Taxiing to runway',4,[0,6]),
C('b1','Taxiing to runway',10.5,[6,6],{dy:-90}),
C('b2','Taxiing to runway',20,[6,9]),C('b3','Taxiing to runway',40,[9,9]),C('b4','Taxiing to runway',6,[9,6]),
C('b5','Taxiing to runway',10.5,[6,6],{dy:90}),
C('c1','Taxiing to runway',6,[6,9]),C('fill','Taxiing to runway',209,[9,9]),C('c2','Taxiing to runway',5,[9,6]),
C('t4','Turning onto runway',10.5,[6,6],{dy:-90}),C('t5','Taxiing to runway',8,[6,6]),
C('t6','Lining up',10.5,[6,6],{dy:90}),C('t7','Lining up',3,[6,0]),
C('hold','Cleared for takeoff',4,[0,0]),
C('roll','Takeoff roll',28,[0,78]),
C('rot','Rotate',4,[78,82],{p:[0,12],vy:[0,14]}),
C('climb','Climbing out',268,[82,150],{p:[12,16],vy:[14,26],dy:40,r:[0,8]})]},
landing:{s:{x:0,z:0,yaw:0,alt:3000},rw:['flare',250,'exit',700],tx:['exit',null],c:[
// descent part = 300 s (backend descent), ground part = 600 s (backend taxi_in)
C('desc','Descent',214,[150,80],{a:[3000,280],p:[-3,0]}),
C('app','Final approach',80,[80,67],{a:[280,14],p:[0,3]}),
C('flare','Flare',6,[67,64],{a:[14,0],ae:1,p:[3,6]}),
C('td','Touchdown',4,[64,60],{p:[6,0]}),
C('brake','Braking',16,[60,20]),
C('exit','Exiting runway',6,[20,14],{dy:90}),
C('g1','Taxiing to gate',10,[14,9]),C('g2','Taxiing to gate',100,[9,9]),C('g3','Taxiing to gate',6,[9,6]),
C('h1','Holding short',4,[6,0]),C('h2','Holding short',25,[0,0]),C('h3','Taxiing to gate',4,[0,6]),
C('r1','Taxiing to gate',10.5,[6,6],{dy:-90}),
C('r2','Taxiing to gate',20,[6,9]),C('r3','Taxiing to gate',40,[9,9]),C('r4','Taxiing to gate',6,[9,6]),
C('r5','Taxiing to gate',10.5,[6,6],{dy:90}),
C('s1','Taxiing to gate',6,[6,9]),C('fill','Taxiing to gate',308,[9,9]),C('s2','Taxiing to gate',4,[9,6]),
C('g4','Arriving at gate',12,[6,0]),C('park','Parked at gate',8,[0,0])]}};

// Bake the whole run into 30 Hz samples so scrubbing is exact.
function bake(P){let{x,z,yaw,alt}=P.s,pv=0,pp=0,pr=0,py=yaw,t=0;const o=[],sg=[],dt=1/30;
 for(const c of P.c){const n=Math.round(c.d*30),y0=yaw,s=c.rev?-1:1;sg.push({id:c.id,n:c.n,t0:t,t1:t+c.d,i0:o.length});
  for(let i=0;i<n;i++){const u=i/n,v=c.k=='b'?c.v[1]*Math.sin(Math.PI*u):lp(c.v[0],c.v[1],u);
   yaw=y0+(c.dy||0)*D*(c.ys?sm(u):u);x+=-Math.sin(yaw)*v*s*dt;z+=-Math.cos(yaw)*v*s*dt;
   if(c.a)alt=lp(c.a[0],c.a[1],c.ae?1-(1-u)*(1-u):u);else if(c.vy)alt=Math.max(0,alt+lp(c.vy[0],c.vy[1],u)*dt);
   const acc=(v-pv)/dt;pv=v;let tp=c.p?lp(c.p[0],c.p[1],u):0;if(alt<.3)tp+=Math.min(acc,0)*.8;
   const om=(yaw-py)/dt;py=yaw;const tr=(c.r?lp(c.r[0],c.r[1],u):0)-om*v*1.2;
   pp+=(tp-pp)*.08;pr+=(tr-pr)*.08;o.push({x,z,yaw,alt,pitch:pp,roll:pr,v});}
  t+=c.d;}
 o.push({...o[o.length-1]});
 if(P.s.alt>0){const e=o[o.length-1],ex=e.x,ez=e.z;o.forEach(s=>{s.x-=ex;s.z-=ez})}
 return{S:o,sg,T:t};}

function tex(s,w,h,bg,fg,fs){const k=.4,c=document.createElement('canvas');c.width=w*k;c.height=h*k;fs*=k;w*=k;h*=k;const x=c.getContext('2d');
 if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=fg;x.font='bold '+fs+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,w/2,h/2+fs*.05);const T=new THREE.CanvasTexture(c);T.magFilter=T.minFilter=THREE.NearestFilter;T.generateMipmaps=false;return T}
function ribbon(pts,w,c,y){const v=[],ix=[];pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
 v.push(p[0]-tz*w/2,y,p[1]+tx*w/2,p[0]+tz*w/2,y,p[1]-tx*w/2);if(i)ix.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 return new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide}))}

// Swept, tapered wing (also used for the tailplane): root at x=0, tip at x=span
function wingGeo(span,chord,sweep,taper,dih,th){const g=new THREE.BoxGeometry(span,th,chord);g.translate(span/2,0,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/span;p.setZ(i,p.getZ(i)*(1-taper*u)+sweep*u);p.setY(i,p.getY(i)*(1-.5*u)+dih*u)}g.computeVertexNormals();return g}
function finGeo(h,chord,sweep,taper,th){const g=new THREE.BoxGeometry(th,h,chord);g.translate(0,h/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)/h;p.setZ(i,p.getZ(i)*(1-taper*u)+sweep*u)}g.computeVertexNormals();return g}
function plane(tail){const g=new THREE.Group(),m=(geo,c,x,y,z,rx,ry,rz,sx)=>{const o=new THREE.Mesh(geo,mat(c));o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);if(sx)o.scale.x=sx;g.add(o);return o},W=0xf4f6f8,G=0xdfe3e8,K=0x30343c;
 const prof=[[0,-18],[.8,-17.7],[1.45,-16.4],[1.85,-14.2],[1.97,-11],[1.97,10],[1.85,13],[1.45,16.5],[.9,19.5],[.4,21.6],[0,22]].map(([r,y])=>new THREE.Vector2(r,y));
 m(new THREE.LatheGeometry(prof,8),W,0,0,0,Math.PI/2);
 m(new THREE.BoxGeometry(3.94,.3,23.5),tail,0,.2,-2);m(new THREE.BoxGeometry(3.4,.35,23),0x2a3342,0,.8,-2);m(new THREE.BoxGeometry(2.6,.5,1.6),0x1d2430,0,.85,-15.6,.45);
 for(const s of[-1,1]){const sx=s<0?-1:0;
  m(wingGeo(17,6,4.2,.65,1.1,.38),G,s*1.7,-1.2,0,0,0,0,sx);m(finGeo(1.5,1.7,.9,.5,.14),tail,s*18.6,-.1,4.4);
  m(new THREE.CylinderGeometry(1.2,.95,3.8,8),0xaab0b8,s*5.8,-2.3,-1.9,Math.PI/2);m(new THREE.CylinderGeometry(.9,.9,.12,8),0x1a1d22,s*5.8,-2.3,-3.84,Math.PI/2);m(new THREE.BoxGeometry(.5,1.2,2.4),G,s*5.8,-1.4,-1);
  m(wingGeo(6.4,3.2,2.2,.6,.5,.22),G,s*.9,.9,18.2,0,0,0,sx);
  m(new THREE.BoxGeometry(.35,2.5,.35),K,s*2.7,-2.9,2.5);m(new THREE.CylinderGeometry(.6,.6,.55,8),0x15181c,s*2.7,-3.95,2.5,0,0,Math.PI/2)}
 m(finGeo(6.4,5.4,3.4,.45,.38),tail,0,1.3,15.6);
 m(new THREE.BoxGeometry(.3,2.4,.3),K,0,-2.9,-12);m(new THREE.CylinderGeometry(.55,.55,.5,8),0x15181c,0,-3.95,-12,0,0,Math.PI/2);return g}

function build(P,S,sg){sd=7;const G=new THREE.Group(),seg=id=>sg.find(s=>s.id===id),pt=id=>S[seg(id).i0];
 const bx=(w,h,d,c,x,y,z,p)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);(p||G).add(m);return m};
 const cyl=(r1,r2,h,c,x,y,z,n=8,p)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),mat(c));m.position.set(x,y,z);(p||G).add(m);return m};
 const inst=(geo,m,arr,p)=>{const im=new THREE.InstancedMesh(geo,m,arr.length),d=new THREE.Object3D();arr.forEach((a,i)=>{d.position.set(a[0],a[1],a[2]);d.scale.setScalar(a[3]||1);d.updateMatrix();im.setMatrixAt(i,d.matrix)});(p||G).add(im);return im};
 // runway frame
 const[ra,pa,rb,pb]=P.rw,A=pt(ra),B=pt(rb),f=[-Math.sin(A.yaw),-Math.cos(A.yaw)],Lr=Math.hypot(B.x-A.x,B.z-A.z)+pa+pb,R0=[A.x-f[0]*pa,A.z-f[1]*pa];
 // taxi path
 const i0=seg(P.tx[0]).i0,i1=P.tx[1]?seg(P.tx[1]).i0:S.length-1,tp=[];for(let i=i0;i<=i1;i+=5)tp.push([S[i].x,S[i].z]);
 // terrain
 const ps=[[0,0],[-80,0],[-80,300],[-80,-300],[100,200],[-60,500]];for(let i=0;i<S.length;i+=45)ps.push([S[i].x,S[i].z]);for(let d=0;d<Lr;d+=150)ps.push([R0[0]+f[0]*d,R0[1]+f[1]*d]);
 const dist=(x,z)=>{let m=1e12;for(const p of ps){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m)m=d}return Math.sqrt(m)};
 const hf=(x,z)=>{const w=sm(cl((dist(x,z)-500)/1500,0,1)),n=Math.sin(x*.0013+1)*Math.cos(z*.001)+.5*Math.sin(x*.0029-z*.0021)+.3*Math.sin(z*.0043+x*.0011);return Math.max(0,n+.4)*90*w};
 {const g=new THREE.PlaneGeometry(16000,16000,80,80);g.rotateX(-Math.PI/2);const pa2=g.attributes.position;for(let i=0;i<pa2.count;i++)pa2.setY(i,hf(pa2.getX(i),pa2.getZ(i))-.15);
  const ng=g.toNonIndexed();ng.computeVertexNormals();const q=ng.attributes.position,col=new Float32Array(q.count*3),cc=new THREE.Color(),rock=new THREE.Color(0x8a8a7a);
  for(let i=0;i<q.count;i+=3){const cx=(q.getX(i)+q.getX(i+1)+q.getX(i+2))/3,cy2=(q.getY(i)+q.getY(i+1)+q.getY(i+2))/3,cz=(q.getZ(i)+q.getZ(i+1)+q.getZ(i+2))/3,k=rnd();
   cc.setHSL(.25+.04*k,.4,.26+.1*((Math.floor(cx/450)+Math.floor(cz/450))&1)+.05*k);if(cy2>45)cc.lerp(rock,cl((cy2-45)/50,0,.8));
   for(let j=0;j<3;j++){col[(i+j)*3]=cc.r;col[(i+j)*3+1]=cc.g;col[(i+j)*3+2]=cc.b}}
  ng.setAttribute('color',new THREE.BufferAttribute(col,3));G.add(new THREE.Mesh(ng,new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0,shininess:0})))}
 // apron, taxiway, gate lead-in line
 bx(190,.2,720,0x5d6066,30,.02,90);G.add(ribbon(tp,22,0x4a4d53,.22));G.add(ribbon(tp,.4,0xe8c32a,.3));G.add(ribbon([[0,0],[110,0]],.4,0xe8c32a,.3));
 const edge=[];for(let i=0;i<tp.length;i+=10){const a=tp[Math.max(0,i-1)],b=tp[Math.min(tp.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;for(const s of[-1,1])edge.push([tp[i][0]-tz*12*s,.5,tp[i][1]+tx*12*s])}
 inst(new THREE.BoxGeometry(.5,.5,.5),blueM,edge);
 // runway
 {const rg=new THREE.Group();rg.position.set(R0[0],0,R0[1]);rg.rotation.y=A.yaw;G.add(rg);
  bx(45,.3,Lr,0x3a3d42,0,.05,-Lr/2,rg);for(const s of[-1,1])bx(.6,.05,Lr,0xffffff,s*21.5,.24,-Lr/2,rg);
  for(let z=100;z<Lr-100;z+=60)bx(.9,.05,30,0xffffff,0,.24,-z,rg);
  for(let k=-8;k<=8;k++)if(k)bx(1.5,.05,30,0xffffff,k*2.6,.24,-12,rg);
  for(const s of[-1,1]){bx(3,.05,40,0xffffff,s*9,.24,-330,rg);bx(2,.05,25,0xffffff,s*9,.24,-480,rg)}
  const nm=new THREE.Mesh(new THREE.PlaneGeometry(14,22),new THREE.MeshBasicMaterial({map:tex('27',140,220,null,'#fff',150),transparent:true}));nm.rotation.x=-Math.PI/2;nm.position.set(0,.27,-70);rg.add(nm);
  const el=[],ap=[];for(let z=0;z<Lr;z+=60)for(const s of[-1,1])el.push([s*24,.3,-z]);for(let z=30;z<600;z+=30)ap.push([0,.5+z*.004,z]);
  inst(new THREE.BoxGeometry(.7,.5,.7),lampM,el,rg);inst(new THREE.BoxGeometry(1.4,.4,1.4),ambM,ap,rg)}
 // taxi signs (left of travel so the window sees them)
 [['A',.04],['A3',.12],['B',.2],['B2',.3],['C',.4],['C4',.5],['D',.6],['D2',.7],['E',.8],['E1',.9],['B2',.97]].forEach(([t,fr],k)=>{const i=Math.floor(fr*(tp.length-1)),a=tp[Math.max(0,i-1)],b=tp[Math.min(tp.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;
  const sx=tp[i][0]+tz*20,sz=tp[i][1]-tx*20;bx(.3,2.6,.3,0x555555,sx,1.3,sz);
  const s=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.8),new THREE.MeshBasicMaterial({map:k%2?tex(t,180,90,'#111','#f2c919',70):tex(t,180,90,'#f2c919','#111',70),side:THREE.DoubleSide}));s.position.set(sx,3,sz);s.lookAt(tp[i][0],3,tp[i][1]);G.add(s)});
 // terminal, bridges, gate signs
 bx(62,14,590,0xcfd2d6,-79,7,35);bx(70,.8,598,0x8a8f96,-76,14.4,35);const gl=new THREE.Mesh(new THREE.BoxGeometry(.4,5,570),glass);gl.position.set(-47.8,8,35);G.add(gl);
 bx(60,24,300,0x9a9ea5,-165,12,-100);
 
 const gates=[-110,-55,0,55,110,165,220,275],tails=[0xd8403a,0x2a6fd6,0xf2b705,0x2f9e6a,0x7a45c8];
 gates.forEach((gz,k)=>{const dx=-36,dz=-18,ang=Math.atan2(18,36);const br=bx(40.2,3,3.4,0xb9bec5,-29,4.6,gz+13);br.rotation.y=ang;cyl(3.4,3.4,3.4,0xaeb3ba,-47,4.6,gz+22,10);bx(.8,4.2,.8,0x555a60,-14,2.1,gz+5);
  const gs=new THREE.Mesh(new THREE.PlaneGeometry(5,2),new THREE.MeshBasicMaterial({map:tex('A'+(k+1),160,64,'#16213a','#fff',46)}));gs.rotation.y=Math.PI/2;gs.position.set(-47.3,11.5,gz+22);G.add(gs);
  if(gz){const pl=plane(tails[k%5]);pl.position.set(0,4.6,gz);pl.rotation.y=Math.PI/2;G.add(pl);
   bx(2,1.8,5,0xf2b705,26,1.3,gz+4);bx(2.2,1.2,2,0x333333,26,1.3,gz+8);bx(2.2,1.2,3,0xdde0e4,-26,1.4,gz-10)}});
 // tower, hangars
 cyl(3.2,5,44,0xd9dbdf,-95,22,-300,6);bx(20,7,20,0xb9bdc3,-95,3.5,-300);bx(14,4,14,0xa9aeb5,-95,9,-300);
 cyl(7,3.4,3,0xaeb3ba,-95,45.5,-300,8);cyl(11.4,11.4,.5,0x8d939b,-95,47.2,-300,8);
 const cab=new THREE.Mesh(new THREE.CylinderGeometry(11.2,8.6,5.6,8),glass);cab.position.set(-95,50.1,-300);G.add(cab);
 cyl(11.8,11.8,1,0x6b7079,-95,53.3,-300,8);cyl(6.5,9,2.2,0xaeb3ba,-95,54.9,-300,8);cyl(.3,.3,10,0x888888,-95,61,-300,4);
 for(let k=0;k<8;k++){const a=k*Math.PI/4;bx(.4,5.6,.4,0x5a5f67,-95+Math.sin(a)*9.9,50.1,-300+Math.cos(a)*9.9)}
 bx(5,.3,1,0xb0b4ba,-95,57,-300);const bc=new THREE.Mesh(new THREE.SphereGeometry(.7,6,4),new THREE.MeshBasicMaterial({color:0xff3030}));bc.position.set(-95,66.4,-300);G.add(bc);
 
 for(let i=0;i<2;i++){const hx=-70-i*0,hz=500+i*75;bx(60,14,50,0xb7bcc4,hx,7,hz);const rf=new THREE.Mesh(new THREE.CylinderGeometry(27,27,50,10,1,false,0,Math.PI),mat(0x8d939c));rf.rotation.set(Math.PI/2,0,Math.PI/2);rf.position.set(hx,14,hz);rf.scale.set(1.1,1,.55);G.add(rf)}
 // service road + moving vehicles
 bx(7,.1,360,0x44474c,100,.16,230);
 const mv=[],veh=(c,x)=>{const g=new THREE.Group(),b=(w,h,d,col,px,py,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(col));m.position.set(px,py,pz);g.add(m)};
  b(2.2,1.5,5.4,c,0,1.1,0);b(2.2,1.2,1.8,0xe8eef5,0,1.5,-3);b(2.3,.5,5.6,0x222222,0,.45,0);g.position.x=x;G.add(g);return g};
 const train=(x)=>{const g=new THREE.Group(),b=(w,h,d,col,pz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(col));m.position.set(0,h/2+.4,pz);g.add(m)};b(1.4,1.3,2.2,0xf2b705,-4);for(let i=0;i<3;i++){b(2,.3,2.8,0x555555,i*3.6);b(1.7,1.1,2.4,0xc9ccd1,i*3.6)}g.position.x=x;G.add(g);return g};
 [[-33,0,1,5],[-33,170,-1,5],[-33,340,1,6]].forEach(([x,z0,dr,sp])=>{const g=train(x);if(dr<0)g.rotation.y=Math.PI;mv.push({g,z0,dr,sp,lo:-200,rg:520})});
 [[0xd8403a,100,90,1,9],[0x2a6fd6,100,200,-1,7],[0xf2b705,103,330,1,8]].forEach(([c,x,z0,dr,sp])=>{const g=veh(c,x);if(dr<0)g.rotation.y=Math.PI;mv.push({g,z0,dr,sp,lo:60,rg:340})});
 // trees and city
 const free=(x,z)=>dist(x,z)>170&&!(x>-140&&x<130&&z>-260&&z<620);const t1=[],t2=[];
 for(let n=0;n<900&&t1.length<500;n++){const x=(rnd()-.5)*9000,z=(rnd()-.5)*9000;if(!free(x,z))continue;const y=hf(x,z),s=.8+rnd()*1.1;t1.push([x,y+4.5*s,z,s]);t2.push([x,y+9*s,z,s])}
 // airside sheds, tanks and light poles along the long taxi route
 for(let i=40;i<tp.length-40;i+=26){const a=tp[i-1],b=tp[i+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const o=180+rnd()*200,px=tp[i][0]+tz*o,pz=tp[i][1]-tx*o;if(Math.hypot(px,pz)<350||dist(px,pz)<150)continue;
  if(rnd()<.6){const h=7+rnd()*8;bx(25+rnd()*50,h,25+rnd()*40,[0xb8bdc4,0xa7adb5,0xc9ccd1][i%3],px,h/2,pz)}else{const r=6+rnd()*6;cyl(r,r,12+rnd()*8,0xd8dbe0,px,8,pz,8)}}
 {const pl=[],hd=[];for(let i=30;i<tp.length-1;i+=30){const a=tp[i-1],b=tp[i+1];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const px=tp[i][0]+tz*30,pz=tp[i][1]-tx*30;pl.push([px,6,pz]);hd.push([px,12.2,pz])}
  inst(new THREE.BoxGeometry(.5,12,.5),mat(0x666a70),pl);inst(new THREE.BoxGeometry(1.8,.5,1.8),ambM,hd)}
 const cone=(r,h)=>new THREE.ConeGeometry(r,h,5);inst(cone(4.2,9),mat(0x2f6b3a),t1);inst(cone(3,7),mat(0x3b7d44),t2);
 {const N=150,im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshPhongMaterial({color:0xffffff,flatShading:true,specular:0,shininess:0}),N),d=new THREE.Object3D(),c=new THREE.Color();
  for(let i=0;i<N;i++){const x=-3600+rnd()*1300,z=-2500+rnd()*3300,w=30+rnd()*40,h=20+Math.pow(rnd(),2.2)*120;d.position.set(x,hf(x,z)+h/2,z);d.scale.set(w,h,30+rnd()*40);d.updateMatrix();im.setMatrixAt(i,d.matrix);c.setHSL(.58,.1+rnd()*.1,.5+rnd()*.25);im.setColorAt(i,c)}G.add(im)}
 return{G,mv,glass}}

// PS2 look: snap vertices to the low-res pixel grid, then posterize with an ordered dither
const U={value:new THREE.Vector2(320,180)};
function ps2(m){if(m.userData.p)return;m.userData.p=1;m.onBeforeCompile=s=>{s.uniforms.uR=U;
 s.vertexShader='uniform vec2 uR;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n if(gl_Position.w>.5)gl_Position.xy=floor(gl_Position.xy/gl_Position.w*uR+.5)/uR*gl_Position.w;');
 s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n float bd=mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)/4.-.4; gl_FragColor.rgb=floor(gl_FragColor.rgb*40.+bd*.5+.5)/40.;')}}
[glass,lampM,ambM,blueM].forEach(ps2);

/** Altitude (m) -> how visible the airport ground is. Gone by 1500 m, hidden behind the cloud layer. */
export const groundAlpha = (alt: number): number => 1 - sm(cl((alt - 1100) / 400, 0, 1));
/** Altitude (m) -> how thick the cloud layer pass is (solid between about 1350 m and 1650 m). */
export const cloudAlpha = (alt: number): number => Math.min(sm(cl((alt - 900) / 450, 0, 1)), 1 - sm(cl((alt - 1650) / 550, 0, 1)));

/** Length of each scene in seconds: takeoff = taxi_out (600) + climb (300); landing = descent (300) + taxi_in (600). */
export const SCENE_SECONDS = 900;
export type SceneKind = "takeoff" | "landing";

export interface GroundScene {
  kind: SceneKind | null;
  load(kind: SceneKind): void;
  /** haze and light colours are 0-255 RGB triples, bright is 0..1 */
  setLook(haze: number[], lit: number[], bright: number): void;
  resize(cssW: number, cssH: number, pixelSize: number): void;
  /** Draw the scene at t seconds into the scene timeline. Returns altitude in metres. */
  render(t: number): number;
  dispose(): void;
}

export function createGroundScene(canvas: HTMLCanvasElement): GroundScene {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  R.setClearColor(0, 0);
  R.setPixelRatio(1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, 1, 70000);
  const ac = new THREE.Object3D();
  ac.rotation.order = "YXZ";
  cam.rotation.order = "YXZ";
  cam.rotation.set(-0.04, 1.38, 0); // window looks out the left side, nearly level so the horizon sits at mid-screen
  cam.position.set(-1.6, 0, -6);
  ac.add(cam);
  scene.add(ac);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x556655, 0.75);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(0.6, 0.7, 0.4);
  scene.add(hemi, sun);
  scene.fog = new THREE.Fog(0xb4d8f5, 500, 4200);
  // endless flat ground that follows the aircraft, so the world never runs out during the long climb
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100000, 100000).rotateX(-Math.PI / 2), mat(0x4f7d3c));
  ps2(floor.material);
  scene.add(floor);

  let W = null, S = null, T = 0, kind = null;

  function disposeWorld() {
    if (!W) return;
    W.G.traverse((o) => o.geometry && o.geometry.dispose());
    scene.remove(W.G);
    W = null;
  }

  function load(k) {
    disposeWorld();
    const b = bake(PRE[k]);
    S = b.S; T = b.T;
    W = build(PRE[k], S, b.sg);
    W.G.traverse((o) => o.material && ps2(o.material));
    scene.add(W.G);
    kind = k;
  }

  function pose(tt) {
    const f = cl(tt, 0, T) * 30, i = Math.min(Math.floor(f), S.length - 2), u = f - i, a = S[i], b = S[i + 1], o = {};
    for (const k in a) o[k] = a[k] + (b[k] - a[k]) * u;
    return o;
  }

  return {
    get kind() { return kind; },
    load,
    setLook(haze, lit, bright) {
      scene.fog.color.setRGB(haze[0] / 255, haze[1] / 255, haze[2] / 255);
      const c = new THREE.Color(lit[0] / 255, lit[1] / 255, lit[2] / 255);
      hemi.color.copy(c);
      sun.color.copy(c);
      hemi.intensity = 0.25 + 0.55 * bright;
      sun.intensity = 0.12 + 0.9 * bright;
      glass.color.setHex(bright < 0.3 ? 0xffd98a : 0x7aa7c7);
    },
    resize(w, h, px) {
      const rw = Math.max(1, Math.ceil(w / px)), rh = Math.max(1, Math.ceil(h / px));
      R.setSize(rw, rh, false);
      U.value.set(rw, rh);
      cam.aspect = w / h;
      cam.fov = w / h < 1 ? 75 : 60;
      cam.updateProjectionMatrix();
    },
    render(t) {
      if (!W) return 0;
      const q = pose(t);
      const sh = q.alt < 0.5 && q.v > 1 ? Math.min(q.v / 10, 1) * (q.v > 30 ? 2 : 1) : 0;
      ac.position.set(q.x, 3.4 + q.alt + Math.sin(t * 29) * 0.01 * sh, q.z);
      const cj = cloudAlpha(q.alt); // turbulence while inside the cloud layer
      ac.rotation.set(q.pitch * D + Math.sin(t * 13) * 0.0012 * sh + Math.sin(t * 7.3) * 0.006 * cj, q.yaw, q.roll * D + Math.sin(t * 37) * 0.0018 * sh + (Math.sin(t * 5.1) * 0.012 + Math.sin(t * 17) * 0.004) * cj);
      floor.position.set(q.x, -3, q.z);
      for (const m of W.mv) m.g.position.z = m.lo + (((m.z0 + m.dr * m.sp * t) % m.rg) + m.rg) % m.rg;
      R.render(scene, cam);
      return q.alt;
    },
    dispose() {
      disposeWorld();
      floor.geometry.dispose();
      R.dispose();
    },
  };
}