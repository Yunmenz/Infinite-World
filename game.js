import textures1 from './textures1.js'
import textures2 from './textures2.js'
import textures3 from './textures3.js'
import textures4 from './textures4.js'
import textures5 from './textures5.js'
import textures6 from './textures6.js'
import textures7 from './textures7.js'
const textures={...textures1, ...textures2, ...textures3, ...textures4, ...textures5, ...textures6, ...textures7}
import {showAtlas} from './atlas.js'
import * as T from './three.js'
const $=s=>document.querySelector(s),c=$('canvas'),panel=$('article'),keys=new Set(),V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=pi*2,{sin,cos,abs,hypot}=Math,clamp=T.MathUtils.clamp
const R=new T.WebGLRenderer({canvas:c,antialias:true}),S=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.085,750)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
const light=new T.DirectionalLight(0xffebba,2.25)
light.position.set(9,18,6);light.castShadow=true;light.shadow.mapSize.set(2048,2048)
Object.assign(light.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:55});light.shadow.normalBias=.033;light.shadow.bias=-.00035
const ambient=new T.HemisphereLight(); S.add(light,ambient)
function group(parent,x=0,y=0,z=0){let a=new T.Group();parent.add(a);a.position.set(x,y,z);return a}
const woods=group(S),ice=group(S),player=group(S),base=group(player), loader=new T.TextureLoader()
function tex(n){let t=loader.load(textures[n]);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const [bark,grass,stone,dirt]=['bark','grass','stone','dirt'].map(tex)
let seed=9328;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const mats=new Map()
function mat(col,map,unlit=false){let k=col+':'+(map?.id??'')+unlit;if(!mats.has(k))mats.set(k,new (unlit?T.MeshBasicMaterial:T.MeshLambertMaterial)({color:col,map:map||null,side:T.DoubleSide}));return mats.get(k)}
const rock=new T.DodecahedronGeometry(1,1),ball=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry(),up=V(0,1,0)
function mesh(p,geo,m,x,y,z,w=1,h=1,d=1){let a=new T.Mesh(geo,m.isMaterial?m:mat(m));p.add(a);a.position.set(x,y,z);a.scale.set(w,h,d);a.receiveShadow=a.castShadow=!a.material.isMeshBasicMaterial;return a}
function blob(p,m,x,y,z,w,h,d,smooth=false){return mesh(p,smooth?ball:rock,m,x,y,z,w,h,d)}
function box(p,m,x,y,z,w,h,d){return mesh(p,cube,m,x,y,z,w,h,d)}
let cylinders={}
function cyl(p,m,x,y,z,top,bot,h,n=10){let k=[top,bot,n];return mesh(p,cylinders[k]??=new T.CylinderGeometry(top,bot,1,n),m,x,y,z,1,h,1)}
function limb(p,m,a,b,r,q,n=8){let v=V(...a),u=V(...b).sub(v),o=cyl(p,m,...v.addScaledVector(u,.5).toArray(),q,r,u.length(),n);o.quaternion.setFromUnitVectors(up,u.normalize());return o}
function hoop(p,m,x,y,z,r,t){let o=mesh(p,new T.TorusGeometry(r,t,6,64),m,x,y,z);o.rotation.x=pi/2;return o}
function glowTex(){let e=document.createElement('canvas');e.width=e.height=128;let ctx=e.getContext('2d'),gr=ctx.createRadialGradient(64,64,0,64,64,64);[1,.44,.13,0].forEach((a,i)=>gr.addColorStop([0,.19,.53,1][i],'rgba(255,255,255,'+a+')'));ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(e)}
let haze=glowTex()
function glow(p,col,x,y,z,size){let o=new T.Sprite(new T.SpriteMaterial({map:haze,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.add(o);o.position.set(x,y,z);o.scale.setScalar(size);return o}
function batch(p){
 p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert(),sets=new Map(),trash=[]
 p.traverse(o=>{if(!o.isMesh||o.material.transparent||o.material.vertexColors||o.userData.keep)return
 let key=(o.material.map?.id||0)+'-'+o.material.type,rec=sets.get(key)
 if(!rec){rec={pos:[],norm:[],uv:[],col:[],idx:[],m:o.material.clone()};sets.set(key,rec)}
 let g=o.geometry,attr=g.attributes,offset=rec.pos.length/3,mt=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),nt=new T.Matrix3().getNormalMatrix(mt),v=V()
 for(let i=0;i<attr.position.count;i++){v.fromBufferAttribute(attr.position,i).applyMatrix4(mt);rec.pos.push(v.x,v.y,v.z);v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(nt);rec.norm.push(v.x,v.y,v.z);rec.uv.push(attr.uv.getX(i),attr.uv.getY(i));rec.col.push(...o.material.color.toArray())}
 for(let i=0;i<(g.index?.count??attr.position.count);i++)rec.idx.push(offset+(g.index?g.index.getX(i):i));trash.push(o)})
 for(let o of trash)o.removeFromParent()
 for(let {pos,norm,uv,col,idx,m} of sets.values()){let geo=new T.BufferGeometry();for(let [k,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',col,3]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n));geo.setIndex(idx);m.color.set(0xffffff);m.vertexColors=true;mesh(p,geo,m,0,0,0)}
}
const gold=0xd4ad68,brass=0x946529,cream=0xffecac,red=0xbb3033,leather=0x442537,armor=0x383c49
const arms=[],legs=[],knees=[],elbows=[],cloak=group(base,0,1.64,.16),head=group(base,0,1.73,0),body=group(base)
const ink=0x120e2d,steel=0x646975,edge=0xb7babb,indigo=0x242631,azure=mat(0x5cffff,null,true)
function surface(p,m,nu,nv,fn){
 let pos=[],uv=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){let a=j*(nu+1)+i,b=a+nu+1;pos.push(...fn(i/nu,j/nv));uv.push(i/nu,1-j/nv);if(i<nu&&j<nv)idx.push(a,a+1,b,b,a+1,b+1)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m,0,0,0)}
// Each section controls height, width, depth and the sweep of the profile.
function form(p,m,rows,warp,n=28){
 return surface(p,m,n,rows.length-1,(u,v)=>{let [y,w,d,dx=0,dz=0]=rows[Math.round(v*(rows.length-1))],a=tau*u;return warp?warp(sin(a)*w+dx,y,cos(a)*d+dz,a,v):[sin(a)*w+dx,y,cos(a)*d+dz]})}
function cord(p,m,pts,r){let cv=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return mesh(p,new T.TubeGeometry(cv,pts.length*3,r,7),m,0,0,0)}
function jewel(p,x,y,z,r,col=azure){let a=group(p,x,y,z);for(let [k,c] of [[1.4,brass],[1.21,cream],[1,col]])mesh(a,new T.OctahedronGeometry(),c,0,0,0,r*k,r*1.58*k,r*(2.2-k));return a}
function band(p,m,y,w,d,h,dx=0,dz=0){return form(p,m,[[y-h/2,w*.967,d*.965,dx,dz],[y-h*.28,w,d,dx,dz],[y+h*.28,w,d,dx,dz],[y+h/2,w*.97,d*.97,dx,dz]])}
form(body,indigo,[[.83,.21,.15],[.91,.265,.19],[1.09,.208,.163],[1.26,.273,.186],[1.47,.376,.221],[1.56,.361,.185],[1.67,.165,.144],[1.79,.118,.121]])
for(let i=0;i<4;i++){
 let y=1.115+i*.104,w=.246+i*.039,d=.195+i*.014,warp=(x,y,z,a)=>[x,y-.079*Math.pow(abs(cos(a)),4),z]
 form(body,i==3?steel:armor,[[y,w,d],[y+.02,w+.01,d+.013],[y+.106,w+.018,d+.019],[y+.155,w-.021,d-.008]],warp)
 form(body,i==3?gold:brass,[[y,w+.002,d+.003],[y+.017,w+.013,d+.016],[y+.026,w+.012,d+.016]],warp)}
band(body,leather,1.014,.272,.21,.143);for(let y of [.953,1.073])band(body,gold,y,.275,.213,.019)
jewel(body,0,1.015,-.223,.061);jewel(body,0,1.47,-.271,.054)
for(let j=0;j<3;j++){let y=1.589+j*.052;band(body,j==0?gold:indigo,y,.31-j*.035,.264-j*.025,.088)}
// Sculpted cowl with a recessed face, a raised gold seam and a central ridge
form(head,indigo,[[-.099,.202,.186,0,.04],[.006,.218,.211,0,.022],[.146,.217,.229,0,.019],[.259,.192,.207,0,.043],[.327,.135,.162,0,.064],[.369,.075,.088,0,.079],[.388,.001,.004,0,.094]],(x,y,z,a,v)=>[x*(1+.032*cos(8*a)),y,z+.013*cos(7*a)*(1-v)],44)
blob(head,ink,0,.103,-.153,.174,.204,.133,true)
cord(head,brass,[[0,-.052,.253],[0,.156,.259],[0,.318,.225],[0,.39,.092],[0,.343,-.082],[0,.266,-.207]],.014)
for(let s of [-1,1]){
 let rim=[[s*.217,-.005,-.121],[s*.173,.145,-.184],[s*.102,.241,-.217],[0,.289,-.241]]
 cord(head,gold,rim,.018);cord(head,indigo,rim.map(([x,y,z])=>[x*1.14,y+.025,z+.023]),.034)
 cord(head,azure,[[s*.025,.126,-.29],[s*.081,.143,-.273],[s*.131,.162,-.242]],.012)
 cord(head,steel,[[0,.099,-.301],[s*.082,.089,-.281],[s*.165,.124,-.208]],.018)
 for(let j=0;j<3;j++)cord(head,j==0?steel:armor,[[s*.151,.046-j*.039,-.202],[s*.092,.064-j*.042,-.264],[0,.095-j*.053,-.301]],.016)
}
for(let s of [-1,1]){
 cord(head,armor,[[s*.11,-.043,.205],[s*.118,.157,.219],[s*.096,.287,.201],[0,.383,.099]],.015)
 cord(head,brass,[[s*.025,.049,.25],[s*.119,.126,.22],[s*.196,.134,.141]],.008)
}
jewel(head,0,.121,.256,.027)
jewel(head,0,.257,-.239,.027)
for(let s of [-1,1]){
 let leg=group(base,s*.157,.934,0),knee=group(leg,0,-.431,0);leg.rotation.z=s*.095;leg.rotation.y=-s*.146;legs.push(leg);knees.push(knee)
 form(leg,leather,[[-.49,.094,.098],[-.4,.115,.126],[-.3,.144,.147],[-.116,.158,.162],[0,.137,.135],[.039,.077,.08]])
 for(let j=0;j<3;j++){let y=-.283+j*.108;band(leg,j==2?brass:armor,y,.157,.161,.093).rotation.z=s*.165}
 form(knee,armor,[[-.46,.116,.16,0,-.034],[-.37,.111,.126],[-.29,.107,.107],[-.19,.137,.135,0,.023],[-.09,.152,.15,0,.025],[.026,.132,.145],[.074,.08,.097]])
 for(let y of [-.32,-.26,-.075])band(knee,y==-.26?brass:gold,y,y<-.1?.125:.159,y<-.1?.127:.166,.035)
 blob(knee,steel,0,-.025,-.104,.139,.162,.096,true);jewel(knee,0,-.03,-.197,.043)
 for(let j=0;j<2;j++)form(knee,j?leather:ink,[[-.5+j*.039,.124,.197,0,-.066],[-.458+j*.04,.136,.222,0,-.075],[-.439+j*.088,.135,.211,0,-.072],[-.42+j*.121,.1,.123,0,-.016]])
 blob(knee,brass,0,-.414,-.219,.128,.069,.092,true)
 let arm=group(base,s*.387,1.507,0);arms.push(arm);arm.rotation.z=s*.217
 let fore=group(arm,0,-.364,0);elbows.push(fore)
 form(arm,leather,[[-.41,.081,.09],[-.342,.101,.107],[-.201,.127,.136],[-.09,.132,.137],[.079,.092,.113]])
 for(let j=0;j<3;j++)band(arm,j==1?brass:armor,-.304+j*.055,.129,.139,.048)
 form(fore,brass,[[-.345,.083,.086],[-.306,.103,.104],[-.16,.157,.155],[-.055,.145,.148],[.03,.095,.109]])
 for(let j=0;j<3;j++){let y=-.316+.094*j,w=.115+.024*j
 form(fore,j==1?steel:gold,[[y,w-.021,w-.02],[y+.02,w,w],[y+.083,w+.004,w+.004],[y+.11,w-.01,w-.011]],(x,y,z,a)=>[x,y-.042*cos(a*2),z])}
 jewel(fore,0,-.162,.16,.036)
 blob(fore,leather,0,-.39,0,.085,.118,.112,true)
 for(let i=0;i<4;i++)blob(fore,0x694132,s*.032,-.453,-.072+i*.046,.059,.075-.006*i,.03,true)
 blob(fore,leather,-s*.052,-.405,-.069,.047,.074,.058,true)
 let clr=s<0?0xffbe20:0x20ffaf
 let ring=hoop(fore,mat(clr,null,true),s*.028,-.49,.079,.067,.013);ring.rotation.x=1.29
 glow(fore,clr,s*.028,-.49,.079,.42)
 // Flared overlapping spaulders and raised wing motifs
 let shoulder=group(body,s*.405,1.492,0);shoulder.rotation.z=-s*.254
 for(let j=0;j<3;j++){
 let w=.279-j*.026,h=j*.101-.068,d=w*1.205
 let warp=(x,y,z,a)=>[x,y+.044*cos(a*2)-.05*abs(cos(a))**8,z]
 form(shoulder,j==2?steel:armor,[[h,w*.94,d*.95],[h+.03,w,d],[h+.072,w*.98,d*.976],[h+.139,w*.7,d*.79],[h+.186,w*.37,d*.41],[h+.198,.004,.006]],warp)
 form(shoulder,j==1?edge:gold,[[h-.012,w*.961,d*.96],[h+.012,w*1.024,d*1.019],[h+.04,w*1.017,d*1.018]],warp)
 form(shoulder,ink,[[h+.041,w*1.017,d*1.018],[h+.055,w*1.012,d*1.008]],warp)
 }
 for(let q of [-1,1]){
 jewel(shoulder,0,.091,q*.304,.051)
 for(let j=0;j<2;j++){let a=j*.07;cord(shoulder,j?cream:gold,[[s*.036,.103+a,q*(.307-.035*j)],[s*.138,.178+a,q*(.19-.035*j)],[s*.218,.214+a,q*.055]],.014)}
 }
 for(let j=0;j<2;j++){let a=.16*j;form(shoulder,j?steel:edge,[[.164,.108,.126,s*.084,a],[.273,.077,.084,s*.136,a+.017],[.355,.038,.054,s*.188,a+.043],[.48-j*.067,.002,.002,s*.226,a+.081]],undefined,12)}
 let pouch=group(body,s*.279,.95,.079);pouch.rotation.z=s*.128
 blob(pouch,leather,0,-.041,0,.122,.141,.113,true);band(pouch,brass,0,.126,.116,.036);blob(pouch,gold,0,-.017,.115,.026,.026,.014,true)
}
const fabric=tex('cape'),capeMesh=surface(cloak,mat(0xffffff,fabric),44,42,(u,v)=>{
 let a=u*2-1;return [a*(.256+.154*v+.066*sin(v*pi)),-.028-1.192*v+.17*a*a*v+.025*cos(a*8)*v,.111+.338*v-.182*a*a+(.028+.03*v)*cos(13*a)+.044*sin(v*pi)]})
const fabricRest=capeMesh.geometry.attributes.position.array.slice()
function ripple(t,run){
 let attr=capeMesh.geometry.attributes.position
 for(let i=0;i<attr.count;i++){let v=Math.floor(i/45)/42;attr.setZ(i,fabricRest[i*3+2]+v*v*(run?.09:.037)*sin(t*(run?8:3)-v*5+fabricRest[i*3]*5))}
 attr.needsUpdate=true;capeMesh.geometry.computeVertexNormals()}
for(let p of [body,head,...knees,...elbows])batch(p)
for(let p of [...legs,...arms]){let child=p.children[0];child.removeFromParent();batch(p);p.add(child)}
base.traverse(o=>{if(!o.isMesh||o.material.isMeshBasicMaterial)return
 o.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 float rimGlow=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=rimGlow*vec3(.11,.28,.55)+diffuseColor.rgb*.27;
 outgoingLight+=vec3(.29,.32,.45)*pow(max(0.,dot(normal,normalize(vec3(-.48,.66,.57)))),18.);
 #include <opaque_fragment>`)}})
const shadow=mesh(player,new T.PlaneGeometry(1.7,1.4),new T.MeshBasicMaterial({map:haze,color:0x191029,transparent:true,opacity:.83,depthWrite:false}),0,.018,0);shadow.rotation.x=-pi/2
const blocks=[[],[]],pools=[[0,0,3.1],[-8,-4,2.2],[8,-5,2.1],[-8,9,2],[9,10,2.4]]
// The watershed. Navigation, camera and the triangulated ground share this field.
const smoothRise=(a,b,v)=>{let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
const bridgeY=6.4
// The rendered triangles are also the surface for feet, camera and pointer picking.
const relief=[],groundPick=[]
function bindField(id,g,w,h,x0,z0,n,k=n){
 let p=g.attributes.position
 relief[id]=(a,b)=>{
 let u=clamp((a-x0)*n/w,0,n-.0001),v=clamp((b-z0)*k/h,0,k-.0001)
 let i=Math.floor(u),j=Math.floor(v),m=j*(n+1)+i
 u-=i;v-=j
 let B=p.getY(m+1),C=p.getY(m+n+1)
 return u+v<=1?p.getY(m)*(1-u-v)+B*u+C*v:p.getY(m+n+2)*(u+v-1)+B*(1-v)+C*(1-u)}
}
function crestField(a,b,zone){
 let k=zone===1?1.24:1
 let X=a/k,Z=(b+(zone===1?45:zone===0?0:22))/k,r=hypot(X,Z)
 let f=zone===1?Math.max(abs(X)-26,abs(Z)-52):zone===0?r-51:r-46
 if(f<=0)return 0
 let fold=crumple(X*.023+zone*14,Z*.023)
 let ridge=1-abs(noise2(X*.033+fold*.35,Z*.031))
 let shape=clamp(.57+.29*fold+.35*ridge-.21*abs(crumple(X*.072,Z*.078)),.17,1.31)
 let mass=smoothRise(0,zone===1?78:73,f)*(1-smoothRise(120,156,r))
 return mass*shape*[66,115,50,62][zone]
}
function frostY(a,b){
 let h=b>=-9?0:b<=-11?-6:(b+9)*3
 let blend=smoothRise(6,29,abs(a))
 h+=blend*(clamp((-9-b)*3,0,6)-6*smoothRise(-9,13,-b))
 let mass=h+crestField(a,b,1)+smoothRise(4,27,abs(a))*.42*crumple(a*.21,b*.21)
 let summit=1-smoothRise(7,34,hypot(a-98,b-3))
 let path=(1-smoothRise(3.4,18,abs(b-3+.95*sin(a*.24))))*smoothRise(26,46,a)*(1-smoothRise(98,120,a))
 let ramp=68*smoothRise(29,98,a)+.23*noise2(.16*a,.31*b)
 mass=mass*(1-path)+ramp*path
 return mass*(1-summit)+(68+.21*noise2(a*.4,b*.41))*summit}
function snowWalk(a,b){
 let g=relief[1](a,b)
 return b< -9&&b> -35&&abs(a)<64?Math.max(g,-4.25):g}
function hinterland(a,b){return abs(a)>24.54||b>13||b< -107||b< -9.8&&b> -33.63&&abs(a)>4.7||b< -86.55&&hypot(a,b+96)>9.48}
function alpine(a,b){return !upper&&!roofWalk&&stair===null&&hinterland(a,b)}
function heightTint(g,type){
 let n=g.attributes.normal,p=g.attributes.position,c=g.attributes.color
 for(let j=0;j<p.count;j++){
 let a=p.getX(j),b=p.getZ(j),h=p.getY(j)
 if(h<5)continue
 let f=smoothRise(6,23,h),ice=type===1
 let tone=new T.Color(ice?0x364255:type===2?0x714432:0x4c5041)
 let rockiness=1-abs(n.getY(j))
 let q=noise2(a*.18+b*.05,h*.45)
 tone.lerp(new T.Color(ice?0xdbecf5:type===2?0xeab478:0x9c9a77),smoothRise(.08,.56,.52-rockiness+.18*q+h*.0018))
 tone.multiplyScalar(.67+.17*noise2(a*.45,b*.51)+.12*cos(h*2.32+b*.33)+.15*q)
 c.setXYZ(j,c.getX(j)*(1-f)+f*tone.r,c.getY(j)*(1-f)+f*tone.g,c.getZ(j)*(1-f)+f*tone.b)}
}

function valleyFloor(a,b){
 if(relief[0])return relief[0](a,b)
 let r=hypot(a,b),w=abs(a),outer=smoothRise(13,28,r)
 let side=smoothRise(10,17,w)*smoothRise(4,17,-b)
 let north=smoothRise(25,43,-b)
 let rolls=outer*(1.76+.94*sin(.23*a+.11*b)+.73*cos(.32*b)+.26*sin(.51*a-.36*b)+.11*cos(.83*a+.58*b))
 let hill=smoothRise(19,42,r)*(4+2*sin(a*.14+b*.16))+rolls
 let shelf=bridgeY*Math.max(side,north)+hill*(1-side)*(1-north)
 return crestField(a,b,0)+shelf+smoothRise(26,47,w)*hill+smoothRise(46,61,r)*(9+2.6*sin(a*.53)+2*cos(b*.6))
}
function onSpan(a,b){return abs(a)<18.5&&abs(b+19)<2.06}
let onBridge=false,meadow
function woodFloor(a,b){return onBridge&&onSpan(a,b)?bridgeY:valleyFloor(a,b)}

function land(p,w){
 let span=w?412:332,div=w?328:284,mid=w?-45:0;let geo=new T.PlaneGeometry(span,span,div,div);geo.rotateX(-pi/2);geo.translate(0,0,mid)
 let at=geo.attributes.position,col=[]
 for(let i=0;i<151*151;i++)rand()
 for(let i=0;i<at.count;i++){let x=at.getX(i),z=at.getZ(i)
 at.setY(i,w?frostY(x,z):valleyFloor(x,z));
geo.attributes.uv.setXY(i,x/5,z/5)
 let b=w?.91+.087*crumple(x*.43,z*.43)-.11*Math.exp(-x*x*.46):.86+.14*sin(x*1.36+z)*cos(z*.67);col.push(b,b,b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals()
 bindField(w,geo,span,span,-span/2,mid-span/2,div);heightTint(geo,w)
 let m=new T.MeshLambertMaterial({map:w?null:grass,color:w?0xdceaff:0xffffff,vertexColors:true})

 if(w)m.onBeforeCompile=shader=>{
 shader.uniforms.grit={value:stone}

 shader.vertexShader='varying vec3 snowXYZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 snowXYZ=position;`)
 shader.fragmentShader='uniform sampler2D grit;varying vec3 snowXYZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=snowXYZ.xz;
 float powder=fract(52.982*fract(dot(floor(p*51.),vec2(.06711,.005837))));
 float ripple=.52*sin(p.x*3.+sin(p.y*1.2))+.48*sin(8.*p.x+sin(p.y*5.));
 float trail=(1.-smoothstep(.07,.30,abs(abs(p.x+.19*sin(p.y))-.44)))*(1.-smoothstep(8.,19.,abs(p.y)));
 diffuseColor.rgb*=.94+.048*ripple+.067*powder-.079*trail;
 diffuseColor.rgb+=smoothstep(.985,.999,powder)*.18;
 vec2 uvCliff=vec2(p.x*.164+p.y*.18,snowXYZ.y*.17+.055*p.y);
 float seam=texture2D(grit,uvCliff*.42).r;
 float weather=texture2D(grit,uvCliff*3.).g;
 float cracks=texture2D(grit,p*.57).r;
 diffuseColor.rgb*=mix(1.,.54+seam*.68+weather*.36+cracks*.24,smoothstep(1.,17.,snowXYZ.y));`)}
 if(!w)m.onBeforeCompile=s=>{s.uniforms.soil={value:dirt};s.fragmentShader='uniform sampler2D soil;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 q=vMapUv*5.;float f=abs(q.x+.4*sin(q.y*.85)+smoothstep(7.,21.,-q.y)*2.43*sin(q.y*.29))+.22*sin(q.y*4.+q.x*5.);float path=min(f,abs(length(q)-3.34)*1.8);path=min(path,abs(abs(q.x)-20.+sin(q.y*.45))+.13*sin(q.x*8.));diffuseColor*=mix(texture2D(soil,vMapUv)*vec4(1.,1.16,1.2,1.),texture2D(map,vMapUv)*vec4(.81,.94,.91,1.),smoothstep(.58,1.68,path));
 float dapples=sin(q.x*2.9+sin(q.y*4.))+cos(q.y*3.7+q.x*2.)+.53*sin(q.x*8.-q.y*6.);
 diffuseColor.rgb*=mix(vec3(.36,.5,.61),vec3(1.21,1.14,.85),smoothstep(-1.2,.5,dapples));`)}
 let floor=mesh(p,geo,m,0,-.01,0);floor.castShadow=false;groundPick[w]=floor;if(!w)meadow=floor
}
land(woods,0);land(ice,1)
// A sky contains only atmospheric scattering and clouds. Every silhouette below it is geometry.
function makeWeather(){
 let R=512,bytes=new Uint8Array(R*R*4)
 for(let j=0;j<R;j++)for(let i=0;i<R;i++){
 let x=i/R,y=j/R,px=cos(x*tau),py=sin(x*tau),qx=cos(y*tau),qy=sin(y*tau)
 let k=(j*R+i)*4
 for(let l=0;l<3;l++){
 let f=l===0?2:l===1?6:17
 let n=noise2((px+qy*.7)*f+4,(qx+py*.76)*f)+.55*noise2((py+qx)*f*2,(qy-px)*f*2)+.26*noise2((px-qx)*f*4,(qy+py)*f*4)
 bytes[k+l]=clamp(128+n*75,0,255)}
 bytes[k+3]=255}
 let t=new T.DataTexture(bytes,R,R);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
const vapor=makeWeather(),skyClock={value:0},realmLight={value:0}
// The two channels cache adjacent slices of a periodic 3D value field.
function sliceField16(){
 const n=256,bytes=new Uint8Array(n*n*4)
 let s=737
 for(let i=0;i<n*n;i++){s=s*16807%2147483647;bytes[i*4]=s%256;bytes[i*4+3]=255}
 for(let i=0;i<n*n;i++)bytes[4*i+1]=bytes[4*((i+37+17*n)%65536)]
 let t=new T.DataTexture(bytes,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}
const slices16=sliceField16()
const airShader=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{vapor:{value:slices16},time:skyClock,mode:realmLight},
 vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:`varying vec3 D;uniform sampler2D vapor;uniform float time,mode;
 float n(vec3 p){
 vec3 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);
 vec2 pair=texture2D(vapor,(p.xy+vec2(37.,17.)*p.z+f.xy+.5)/256.).rg;
 return mix(pair.r,pair.g,f.z);}
 float mass(vec3 p){return .57*n(p)+.275*n(p.yzx*2.16+2.5)+.155*n(p.zxy*4.51);}
 void main(){
 vec3 d=normalize(D);float h=max(.0,d.y);
 float cold=1.-step(.45,abs(mode-1.)),day=step(3.5,mode),gold=step(1.6,mode);
 vec3 sun=normalize(vec3(.37,.228,-1.));
 float l=length(d-sun);
 vec3 top=mix(vec3(.04,.159,.285),vec3(.015,.309,.644),day);
 vec3 haze=mix(vec3(.72,.78,.73),vec3(.99,.834,.571),gold);
 haze=mix(haze,vec3(.23,.335,.48),cold);top=mix(top,vec3(.009,.028,.075),cold);
 vec3 color=mix(haze,top,1.-exp(-h*4.6));
 vec3 glow=vec3(1.,.699,.321)*(1.-.94*cold);
 color+=glow*(.89*exp(-l*4.)+.36*exp(-l*14.)+.024/(.005+l*l)+3.*(1.-smoothstep(.018,.021,l)));
 color+=cold*vec3(.25,.33,.38)*exp(-l*5.);
 if(h>.015){
 vec3 start=cameraPosition+vec3(time*.68,0.,.49*time);
 float nearD=(169.-start.y)/h,stepD=min(9.5/h,32.);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float transmit=1.;vec3 total=vec3(0.);
 for(int i=0;i<18;i++){
 vec3 w=start+d*(nearD+(float(i)+jitter)*stepD);
 float height=(w.y-169.)/166.;
 vec3 p=w*.0096;
 float cover=mass(p)+cold*.064-day*.088;
 float shape=cover-.476-.44*pow(abs(height*2.-.86),2.);
 if(shape<-.073)continue;
 shape+=.121*(n(p*8.77)-.5)+.05*(n(p*18.)-.5);
 if(shape<=0.)continue;
 float opacity=1.-exp(-shape*stepD*.32);
 float lit=clamp(.43+3.6*(cover-mass(p+sun*.32))+height*.52-shape*1.45,0.,1.);
 vec3 shade=mix(vec3(.154,.189,.23),vec3(.506,.53,.535),day);
 vec3 cloud=mix(shade,vec3(1.1,1.02,.907),lit)+glow*exp(-l*3.)*(.25+lit*1.92);
 cloud=mix(cloud,cloud*vec3(.116,.18,.31),cold);
 total+=transmit*opacity*cloud;transmit*=1.-opacity;if(transmit<.02)break;}
 color=mix(color,color*transmit+total,smoothstep(.015,.19,h));}
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`})
const airDome=mesh(S,new T.SphereGeometry(570,54,40),airShader,0,0,0)
airDome.castShadow=airDome.receiveShadow=false;airDome.renderOrder=999

const leaves=['evergreen','sunlit','fern','daisy'].map(n=>{let m=new T.MeshBasicMaterial({map:tex(n),alphaTest:.39,side:T.DoubleSide});m.map.wrapS=m.map.wrapT=T.ClampToEdgeWrapping;return m})
const sheet=new T.PlaneGeometry()
function crown(p,k,x,y,z,w,h,a){
 let o=mesh(p,sheet,leaves[k],x,y,z,w,h,1);o.rotation.order='YXZ';o.rotation.y=a;o.rotation.x=(rand()-.5)*(k<2?1.1:.34);o.rotation.z=(rand()-.5)*.24;return o}
let timber=mat(0x856acc,bark),slate=mat(0xcfbafa,stone),moss=mat(0x84b96c,grass),snow=0xddeeff
let heartwood=mat(0xcfbaa3,bark),riverStone=mat(0xf1ffdb,stone)
function oak(x,z,s){
 let p=group(woods,x,valleyFloor(x,z)-.035,z);p.scale.setScalar(s);p.rotation.y=rand()*tau
 blocks[0].push([x,z,s*.87])
 let b=rand()-.5
 form(p,heartwood,[[-.19,1.56,1.44],[.22,1.09,1.11],[.83,.86,.87,b*.5],[1.81,.656,.714,b,.086],[2.92,.591,.556,b*1.43,.1],[3.65,.57,.54,b,.27],[4.32,.768,.67,b*.55,.41],[4.97,1.14,.91,0,.52],[5.37,.6,.59,0,.55]],(x,y,z,a,v)=>[x*(1+.089*sin(a*7+v*5)),y,z*(1+.1*sin(a*7+v*5))],20)
 for(let j=0;j<6;j++){let a=j*tau/6,u=sin(a),v=cos(a)
 let root=group(p);root.rotation.y=a
 form(root,heartwood,[[-.13,.39,.853,0,1.9],[.19,.48,.71,.08,1.22],[.56,.367,.51,.02,.892],[1.2,.242,.245,-.115,.716],[1.79,.161,.227,-.156,.554],[2.29,.055,.145,-.122,.32]],undefined,10)
 let z1=4.3+rand()*.92
 cord(p,heartwood,[[b,3.63,.21],[u*1.43,z1,v*1.43],[u*2.93,z1+.36,v*2.93],[u*3.05,z1+1.22,v*3.05]],.173)
 limb(p,heartwood,[b,3.32,.21],[u*1.66,z1+.12,v*1.66],.45,.185)
 for(let k=0;k<3;k++)crown(p,j%4==0?1:0,u*2.84,z1+.896+k*.26,v*2.84,5.22,2.35,a+k*1.05)
 if(j%2==1)blob(p,moss,u*1.32,.124,v*1.32,.66,.47,.71)
 }
 for(let k=0;k<4;k++)crown(p,0,0,6.57,0,7,3,k*.82)
}
for(let a of [[-5.55,2,.99],[5.81,2,1.02],[-7.9,-9,1.15],[8.6,-10,1.18],[-5,11,1.25],[5,12,1.3],[-11,1,1.42],[12,0,1.35]])oak(...a)
for(let j=0;j<27;j++){let a=j*2.4,r=15+rand()*13;if(cos(a)<-.67||abs(sin(a)*r)>15&&abs(sin(a)*r)<23)continue;oak(sin(a)*r,cos(a)*r,.69+rand()*1.13)}
for(let j=0;j<42;j++){let a=j*2.4,r=11+rand()*9,h=.53+rand()**2*4.87,u=sin(a)*r,v=cos(a)*r;if(abs(u)<4.4||v< -10||abs(u)>14)continue
 blocks[0].push([u,v,1.12]);form(woods,riverStone,[[-.32,1.69,1.34,u,v],[.22*h,1.32,1.17,u+.25,v],[.67*h,.76,.82,u+.33,v],[h,.013,.018,u+.91,v-.2]],undefined,7)}
let glyph=mat(0xffebaf,null,true),swirl=group(S),waters=[]
for(let [x,z,r] of pools){
 let p=group(woods,x,0,z);blocks[0].push([x,z,r-.14])
 let water=new T.ShaderMaterial({uniforms:{time:{value:0},live:{value:x===0?1:x===-8&&z===-4?2:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float time,live;void main(){float a=atan(v.y,v.x),r=length(v),w=.038*sin(6.*a+time*1.4+9.*r)+.025*cos(9.*a-18.*r-time);float l=sin((r+w)*47.-time*3.);float veil=sin(v.x*27.+sin(18.*v.y+time)+time)*cos(v.y*35.+sin(21.*v.x-time));
 vec3 col=mix(vec3(.003,.024,.047),vec3(.018,.47,.39),.34+.24*cos(r*8.-time)+l*.14+.09*veil);
 col+=vec3(.36,.86,.81)*(pow(max(l,0.),15.)*.39+smoothstep(.84,1.,r)*.66+pow(1.-r,5.));
 col+=vec3(1.,.74,.29)*pow(abs(veil),13.)*.62;if(live>1.5)col=col.gbr*vec3(1.18,.59,.26);gl_FragColor=vec4(col*(.32+.68*live),1.);
 #include <colorspace_fragment>
 }`});waters.push(water)
 let disc=mesh(p,new T.CircleGeometry(r,64),water,0,.105,0);disc.rotation.x=-pi/2;disc.userData.keep=true;disc.castShadow=false
 for(let j=0;j<32;j++){let a=j*tau/32,u=sin(a),v=cos(a)
 let o=blob(p,riverStone,u*r,.06,v*r,r*.136,.21+rand()*.22,.39);o.rotation.y=a
 if(j%4==0&&j!==0){let m=group(p,u*(r+.1),0,v*(r+.1));m.rotation.y=a;let h=x?.65:1.2
 cyl(m,riverStone,0,h*.5,0,.288,.439,h,6);blob(m,riverStone,0,h,0,.33,.245,.33)
 for(let d of [-1,1]){box(m,glyph,0,h*.73,d*.341,.19,.19,.032).rotation.z=pi/4;box(m,glyph,0,h*.5,d*.37,.043,.25,.038)}
 }else if(rand()<.43)blob(p,moss,u*(r+.26),.22,v*(r+.26),.37,.2,.37)}
}
for(let r of [.73,1.88,2.42,2.49])hoop(swirl,glyph,0,.13,0,r,.016)
for(let j=0;j<24;j++){let a=tau*j/24,m=group(swirl,sin(a)*2.16,.14,cos(a)*2.16);m.rotation.y=a;box(m,glyph,0,0,0,.04,.02,.266).rotation.y=.35;box(m,glyph,.059,0,.05,.04,.02,.16).rotation.y=-.65;if(j%3==0)limb(m,glyph,[0,0,-.37],[0,0,-1.89],.092,0,4)}
for(let j=0;j<12;j++){
 let a=j*tau/12;box(woods,mat(0xffda89,null,true),-8+1.63*sin(a),.134,-4+1.63*cos(a),.109,.03,.109).rotation.y=a+pi/4}
glow(woods,0xffae4d,-8,.32,-4,3.55)
batch(swirl);glow(woods,0x7affd4,0,.36,0,4.1)
let magic=new T.PointLight(0x3affee,19,6);magic.position.set(0,.65,0);woods.add(magic)

for(let i=0;i<1050;i++){
 let x=rand()*32-16,z=rand()*31-15
 if(abs(x)<1.18+.36*sin(z)||pools.some(([u,v,r])=>hypot(x-u,z-v)<r+.34))continue
 let h=.26+rand()**2*.84,a=rand()*tau
 if(abs(x)<2.2)h*=.63
 for(let j=0;j<3;j++)crown(woods,2,x,valleyFloor(x,z)+h*.43,z,h*1.32,h,a+j*pi/3)
 if(rand()<.167){crown(woods,3,x,valleyFloor(x,z)+h*.578,z,h*.929,h*1.31,a);crown(woods,3,x,valleyFloor(x,z)+h*.578,z,h*.929,h*1.31,a+pi*.5)}
}
for(let i=0;i<122;i++){let x=rand()*24-12,z=rand()*24-12;if(abs(x)<1.5||pools.some(([u,v,r])=>hypot(x-u,z-v)<r+.38))continue
 let h=.26+rand()*.88
 for(let j=0;j<7;j++){let a=j*2.39,w=.9+rand()*.36
 surface(woods,j%3?0x335b3a:0x96a852,4,7,(u,v)=>{let width=(u-.5)*sin(pi*v)*h*.285,r=v*v*h*w*.766,dy=h*w*(v-.36*v**3)-abs(u-.5)*.09*h;return [x+cos(a)*width+sin(a)*r,dy+valleyFloor(x,z),z+cos(a)*r-sin(a)*width]})}}
// World-space relief: continuous, reproducible erosion at several wavelengths.
function noise2(a,b){
 const u=Math.floor(a),v=Math.floor(b),s=a-u,t=b-v,i=s*s*(3-2*s),j=t*t*(3-2*t)
 function n(x,y){let z=Math.imul(x,1597334677)^Math.imul(y,3812015801);z=Math.imul(z^(z>>>16),2246822519);return ((z^(z>>>13))>>>0)/2147483648-1}
 return (1-j)*((1-i)*n(u,v)+i*n(u+1,v))+j*((1-i)*n(u,v+1)+i*n(u+1,v+1))
}
function crumple(a,b){return noise2(a,b)+.47*noise2(a*2.2+7,b*2.2)+.21*noise2(a*5.1,b*5.1-9)+.094*noise2(a*11,b*11)}

const winterBreeze={value:0}
const cedarSites=[]
// Alpha masks are generated once, with finer branching than a mesh can economically represent.
function frondTexture(fir){
 let e=document.createElement('canvas');e.width=512;e.height=512
 let ctx=e.getContext('2d'),backup=seed
 if(ctx.beginPath){
 function line(a,b,x,y,w,tint){
 ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.lineWidth=w;ctx.strokeStyle=tint;ctx.stroke()}
 ctx.lineCap='round'
 for(let i=0;i<80;i++){
 let t=i/80,b=498-460*t,a=256+6*sin(9*t)
 let d=(fir?216:226)*sin(pi*(.02+t*.96))**.58*(.68+rand()*.34)
 for(let sign of [-1,1]){
 let slope=fir?.63:.39
 let u=a+sign*d,v=b-slope*d
 let color=(fir?['#9ec6bc','#d3e5cb','#87b9a7','#effbdf']:['#a9c476','#b3d280','#cfde98','#eff6ba'])[i%4]
 if(fir){
 line(a,b,u,v,4,color)
 for(let j=0;j<23;j++){
 let f=j/24,x=a+sign*f*d,y=b-d*slope*f,k=(.3+.7*rand())*(1-f*.68)
 line(x,y,x+sign*k*42,y+k*9,2+rand()*2,color)
 line(x,y,x+sign*k*10,y-k*42,2+rand()*2,color)}}
 else{
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a,b+5)
 ctx.quadraticCurveTo(a+sign*d*.57,b-8,u,v)
 ctx.quadraticCurveTo(a+sign*d*.47,b-43,a,b-6);ctx.fill()}
 }}
 line(256,512,256,5,6,'#bbbb87')}
 seed=backup
 let tex=new T.CanvasTexture(e);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
 return tex
}
const fanMap=frondTexture(false),twigMap=frondTexture(true)
function sprays(variant){
 let pos=[],uv=[],idx=[],rgb=[]
 for(let j=0;j<93;j++){
 let t=j/93,a=j*2.4+variant,u=sin(a),v=cos(a),L=(2.56*(1-t)**.61+.21)*(.81+rand()*.28)
 let h=2.68+8.3*t,d=.74*(1-t)**.56
 for(let k=0;k<3;k++){
 let off=pos.length/3,b=k*.77+.2*sin(j*4.8),c=new T.Color([0x366056,0x2e5449,0x4d705f,0x77977c][j%4])
 for(let i=0;i<=6;i++)for(let sign of [-1,1]){
 let f=i/6,w=sign*(.16+L*.147)
 pos.push(u*f*L+v*w*cos(b),h-d*sin(f*1.98)+.32*f*f+w*sin(b),v*f*L-u*w*cos(b))
 uv.push(.5+sign*.5,f);rgb.push(c.r*(.48+f),c.g*(.48+f),c.b*(.48+f))
 if(i&&sign>0){let m=off+i*2;idx.push(m-2,m-1,m,m-1,m+1,m)}
 } }}
 let g=new T.BufferGeometry()
 for(let [k,v,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
 g.setIndex(idx);g.computeVertexNormals();return g
}

function cedarModel(detail,variant){
 let pos=[],rgb=[],idx=[]
 const add=(p,c,l)=>{pos.push(...p);rgb.push(c.r*l,c.g*l,c.b*l);return pos.length/3-1}
 const quad=(a,b,c,d)=>idx.push(a,b,d,b,c,d)
 const pigment=[0x0c242b,0x153f41,0x22564f,0x31655b,0x477f70,0x699083].map(c=>new T.Color(c))
 const snowTop=new T.Color(0xffffff),snowBase=new T.Color(0xc2d6ed),wood=new T.Color(0x493831)
 function twig(A,B,r,d){
 let e=B.clone().sub(A).normalize(),v=V(1,.15,0).cross(e).normalize(),w=e.clone().cross(v),off=pos.length/3
 for(let j=0;j<2;j++)for(let k=0;k<5;k++){
 let theta=k*tau/5,h=j?d:r
 add((j?B:A).clone().addScaledVector(v,h*sin(theta)).addScaledVector(w,h*cos(theta)).toArray(),wood,.81+.17*cos(theta*2))
 if(j){let a=off+k,b=off+(k+1)%5;quad(a,b,b+5,a+5)}}}
 for(let j=0;j<7;j++)twig(V(0,j*1.59,0),V(0,(j+1)*1.59,0),.31-.042*j,.27-.042*j)
 let count=detail?112:56
 for(let j=0;j<count;j++){
 let f=j/count,angle=j*2.39996+rand()*.45+variant
 let u=sin(angle),v=cos(angle),h=2.7+8.35*f+rand()*.24,L=(2.48*(1-f)**.64+.15)*(.71+.39*rand())
 let droop=(.42+rand()*.48)*(1-f)**.54
 let thick=.16+rand()*.19,loaded=rand()>.12
 const pt=(t,w=0,y=0)=>[u*L*t+v*w,h-droop*sin(t*1.77)+t*t*.43+y,v*L*t-u*w]
 if(detail){twig(V(...pt(0)),V(...pt(.47)),.091*(1-f)+.016,.046);twig(V(...pt(.47)),V(...pt(.93)),.049,.013)}
 let N=detail?10:4,off=pos.length/3
 for(let k=0;k<=N;k++){
 let t=k/N,r=thick*(.36+L*.19)*(.06+sin(t*pi)**.63)*(.86+.29*rand()),col=pigment[(j+k)%4],b=.48+t*.62
 for(let l=-1;l<=1;l++)add(pt(t,l*r,-abs(l)*r*.62),col,b)
 if(k)for(let l=0;l<2;l++){let a=off+(k-1)*3+l;quad(a,a+1,a+4,a+3)}
 }
 if(loaded){
 let off=pos.length/3,st=detail?5:3
 for(let i=0;i<=N;i++){
 let t=i/N,r=thick*(.57+L*.32)*(.023+sin(t*pi)**.54)*(.75+.35*rand())
 for(let k=0;k<st;k++){
 let a=k*pi/(st-1),edge=k===0||k===st-1
 add(pt(.018+t*.94,r*cos(a),.044+r*(.67*sin(a)-.24)),edge?snowBase:snowTop,.65+.37*t)
 if(i&&k){let a=off+i*st+k;quad(a-st-1,a-st,a,a-1)}}}}
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals()
 return g
}
function plantCedars(){
 const saved=seed
 let m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{s.uniforms.firWind=winterBreeze;s.vertexShader='uniform float firWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float w=firWind*1.5+instanceMatrix[3].x*.54+position.y*.63;
 transformed.y+=.024*sin(w)*length(position.xz);
 transformed.x+=.048*cos(w*.6)*position.y*.1;`)}
 for(let i=0;i<5;i++){
 let list=cedarSites.filter(e=>e[4]===i)
 let shape=cedarModel(i<2,i),spray=i<2?sprays(i):null
 for(let bucket=0;bucket<6;bucket++){
 let local=list.filter(([a,y,b])=>(a<0?0:3)+(b<-97?0:b<-25?1:2)===bucket)
 if(!local.length)continue
 let p=new T.InstancedMesh(shape,m,local.length),d=new T.Object3D()
 local.forEach(([a,y,b,s],j)=>{d.position.set(a,y,b);d.rotation.y=rand()*tau;d.scale.set(s,s*(.92+rand()*.29),s);d.updateMatrix();p.setMatrixAt(j,d.matrix)})
 p.castShadow=i<2;p.receiveShadow=true;p.userData.keep=true;ice.add(p)
 if(spray){
 let needles=new T.MeshLambertMaterial({map:twigMap,vertexColors:true,side:T.DoubleSide,alphaTest:.48})
 needles.onBeforeCompile=m.onBeforeCompile
 let b=new T.InstancedMesh(spray,needles,local.length)
 b.instanceMatrix=p.instanceMatrix;b.receiveShadow=true;b.userData.keep=true;ice.add(b)}}}
 seed=saved
}
for(let i=0;i<100;i++){let a=i*2.4,r=7+rand()*27,x=sin(a)*r,z=cos(a)*r;if(z< -9||abs(x)<5.5)continue
 let s=.74+rand()*1.34
 cedarSites.push([x,-.16,z,s*.84,r<23?i%2:2+i%3]);blocks[1].push([x,z,s*.32])
 if(r<24){
 let stem=group(ice,x,-.07,z)
 form(stem,mat(0x776659,bark),[[0,.63,.52],[.31,.42,.35],[1.3,.29,.28],[3.56,.225,.23],[6,.12,.12]],(x,y,z,a)=>[x*(1+.09*sin(7*a)),y,z*(1+.14*sin(9*a))],22)
 stem.scale.setScalar(s*.84)
 for(let j=0;j<6;j++){let t=j*2.4;limb(stem,heartwood,[0,.75,0],[sin(t)*1.19,.02,cos(t)*1.19],.21,.04);blob(stem,snow,sin(t)*.74,.065,cos(t)*.74,.64,.26,.49)}}}
for(let i=0;i<32;i++)rand()

const snowSeed=seed
for(let j=0;j<300;j++){
 let a=rand()*52-26,b=rand()*34-8.76
 if(abs(a)<1.5||hypot(a-1.45,b)<1.2)continue
 let r=.23+rand()**2*.86
 if(j%3===0){
 let p=group(ice,a,-.15,b)
 let w=r*(abs(a)>6?1.45:.76)
 form(p,slate,[[0,w,w*.73],[w*.42,w*.81,w*.74],[w*.63,w*.56,w*.43,.09],[w*.74,.02,.01]],(x,y,z,t)=>[x,y+w*.058*cos(t*4),z],11)
 blob(p,snow,.05,w*.65,0,w*.81,.19*w,w*.61)
 }else{
 let h=.115+rand()*.32
 for(let k=0;k<6;k++){
 let m=k*2.4+rand(),u=cos(m)*r*.47,v=sin(m)*r*.48
 limb(ice,heartwood,[a,0,b],[a+u,h,b+v],.022,.004,4)
 limb(ice,snow,[a+u*.38,h*.5,b+v*.38],[a+u*1.04,h+.036,b+v*1.04],.027,.007,4)
 if(j%5===0)mesh(ice,ball,0xa02324,a+u*.82,h*.83,b+v*.82,.049,.049,.049)}}}
seed=snowSeed
const castle=group(ice,0,3,0),masonry=mat(0xffffff,tex('masonry')),tile=mat(0xffffff,tex('tile')),rug=mat(0xffffff,tex('rug')),shingles=mat(0xffffff,tex('shingles'))
const trim=0x80738a,pale=0xe8d7bc,walnut=0x532e2e,roof=0x292a4e,lit=mat(0xffd27c,null,true),glass=mat(0x85bce8,null,true)
const solids=[]
function solid(x,z,w,d,low=-1,high=30){solids.push([x-w/2,x+w/2,z-d/2,z+d/2,low,high])}
function block(p,m,x,y,z,w,h,d){
 if(!m.map)return box(p,m,x,y,z,w,h,d)
 let geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/4,uv.getY(i)*(i>=8&&i<16?d:h)/4)
 return mesh(p,geo,m,x,y,z)}
function wall(x,z,w,d,h=12,y=0){
 block(castle,masonry,x,y+h/2,z,w,h,d);solid(x,z,w,d,y,h+y)
 for(let a of [.18,h-.23])block(castle,trim,x,y+a,z,w+.16,.36,d+.16)}
function lamp(p,x,y,z){
 cyl(p,brass,x,y-.38,z,.29,.14,.22);cyl(p,lit,x,y,z,.228,.18,.64,6)
 cyl(p,roof,x,y+.46,z,.04,.36,.33,6)
 glow(p,0xffb03f,x,y,z,2.05)}
function arch(x,z,r,h,side=false,baseY=0){
 let p=group(castle,x,baseY,z);if(side)p.rotation.y=pi/2
 for(let s of [-1,1]){
 block(p,pale,s*(r+.14),h/2,0,.42,h,.99)
 for(let a of [.25,h-.17])box(p,trim,s*(r+.14),a,0,.64,.39,1.24)}
 for(let k of [-1,1])surface(p,masonry,30,1,(u,v)=>{
 let angle=pi*(u-.5);return [r*sin(angle),h+v*r+(1-v)*r*cos(angle),k*.397]})
 for(let i=0;i<18;i++){let a=(i+.5)*pi/18
 box(p,i===8||i===9?gold:pale,(r+.14)*cos(a),h+(r+.14)*sin(a),0,.49,(r+.16)*.181,1.08).rotation.z=a}}
function banner(p,x,y,z,w=2,h=3.4){
 box(p,brass,x,y+.11,z,w+.52,.13,.14)
 let geo=new T.PlaneGeometry(w,h);mesh(p,geo,mat(0xfff4de,fabric),x,y-h*.5,z)}
function windowBay(p,x,y,z,w,h,inside=false){
 let q=group(p,x,y,z)
 box(q,trim,0,0,0,w+.35,h+.3,.17)
 box(q,inside?glass:lit,0,0,.12,w,h,.09)
 for(let a of [-.5,0,.5])box(q,roof,w*a,0,.202,.091,h+.04,.111)
 for(let j of [-.27,.25])box(q,roof,0,h*j,.2,w,.105,.1)
 for(let s of [-1,1])limb(q,pale,[s*w*.57,h*.5,.13],[0,h*.5+w*.62,.13],.105,.105)
 box(q,pale,0,-h*.5,.12,w+.53,.19,.33)}
function column(x,z,h){
 solid(x,z,1,1,0,h)
 cyl(castle,pale,x,h/2,z,.414,.55,h,12)
 for(let a of [.28,h-.29]){cyl(castle,trim,x,a,z,.78,.78,.5,10);cyl(castle,gold,x,a+.25,z,.72,.75,.089,10)}}
function spire(p,x,y,z,r,h,flag){
 cyl(p,roof,x,y,z,r*1.09,r*1.17,.74,12)
 cyl(p,shingles,x,y+h*.5,z,.074,r*1.19,h,12)
 for(let a of [.05,.34,.69])cyl(p,trim,x,y+a*h,z,r*(1-a)*1.21,r*(1-a)*1.24,.17,12)
 cyl(p,gold,x,y+h+.73,z,.044,.105,1.96)
 blob(p,gold,x,y+h,z,.245,.26,.245,true)
 if(flag)surface(p,red,8,1,(u,v)=>[x+u*r*.95,y+h+1.65-v*1.1-.33*u,z+.23*sin(u*7)])}
function tower(x,z,h,r){
 let p=group(castle,x,0,z)
 cyl(p,masonry,0,(h+12)*.5,0,r*.97,r,h-12,16)
 for(let k=0;k<10;k++){let q=group(p);q.rotation.y=k*tau/10
 for(let a=14;a<h-1;a+=4)windowBay(q,0,a,r*.99,.78,1.77)}
 for(let a of [12.3,h-.46])cyl(p,trim,0,a,0,r*1.107,r*1.06,.66,16)
 spire(p,0,h,0,r,r*2.12,true)}
// Bridge, snow banks and open gatehouse
block(ice,mat(0x497997),0,-4.4,-22,130,.3,26)
for(let i=0;i<24;i++){
 let z=-10.5-i,y=(i+1)/8
 block(ice,tile,0,y-.428,z,8,.856,1.012)
 for(let s of [-1,1]){block(ice,masonry,s*3.96,y+.18,z,.55,1.82,1.019);box(ice,snow,s*3.96,y+1.12,z,.66,.137,1.018)
 if(i%6===2){block(ice,masonry,s*3.96,y-2.24,z,1.04,7.87,1.04);lamp(ice,s*3.96,y+2.17,z)}}}
for(let i=0;i<4;i++)for(let s of [-1,1])cord(ice,trim,[[3*s,-4,-10-6*i],[3*s,-1+i*.69,-12-6*i],[3*s,-1+i*.69,-14-6*i],[3*s,-4,-16-6*i]],.65)
block(castle,masonry,0,-4.23,-60,48.6,8.16,52.75)
block(castle,tile,0,-.135,-60,48,.27,52)
block(castle,snow,0,-.016,-45,24,.06,21)
for(let s of [-1,1]){
 wall(s*24,-60,.8,52,12)
 wall(s*7.7,-56,8.6,.82,15)
 for(let [a,b] of [[34,45],[49,61],[65,80],[84,86]])wall(s*12,-(a+b)/2,.74,b-a,12)
 for(let a of [47,63]){
 wall(s*12,-a,.74,4,6.5,5.5);arch(s*12,-a,2,3.45,true)}
 wall(s*12,-82,.74,4,6);wall(s*12,-82,.74,4,1.01,10.99);arch(s*12,-82,2,3,true,6)
 for(let z of [-39,-81]){
 tower(s*18,z,z===-39?17:21,5.03)
 for(let k of [s]){let x=s*18+k*5.25;block(castle,trim,x,6,z,.72,12,9.8);spire(castle,x,12,z,.83,4,false)}}
 for(let j=0;j<3;j++){
 let x=s*(14.4+3.6*j)
 for(let a of (j===1?[2.87]:[2.87,8.48]))windowBay(castle,x,a,-33.51,1.52,2.51)}
 for(let x of [4.38,10.8]){
 block(castle,masonry,s*x,6,-33.78,1.44,12.1,1.86)
 spire(castle,s*x,12,-33.78,1.11,4.2,false)}
 for(let z of [-33.12,-55.24]){
 banner(castle,s*7,9.8,z,2.21,4.43)
 lamp(castle,s*4.42,3.24,z+.65)}
 for(let z of [-40,-52]){
 column(s*9,z,5.28);lamp(castle,s*9,5.84,z)
 cyl(castle,trim,s*6,.32,z,1.49,1.66,.64)
 solid(s*6,z,3,3,0,.9)
 cyl(castle,snow,s*6,.674,z,1.42,1.56,.139)
 for(let k=0;k<3;k++)cyl(castle,0x165040,s*6,1.5+k*.65,z,0,1.1-k*.23,2,10)}
 for(let z of [-59,-67,-75,-83]){
 column(s*8.9,z,14.85)
 lamp(castle,s*8.28,3.18,z)
 banner(castle,s*8.9,10.86,z+.57,1.61,3.56)}
}

wall(0,-34,7,.84,4.35,7.65);arch(0,-34,3.5,4.19)
wall(0,-56,6.8,.8,7,8);arch(0,-56,3.4,4.6)
for(let x=-23;x<=23;x+=2)box(castle,trim,x,12.48,-34,1.13,1.12,1.08)
for(let z of [-34,-56]){
 let y=z===-34?9.8:11.56
 hoop(castle,gold,0,y,z+.57,1.28,.093).rotation.x=pi/2
 for(let j=0;j<8;j++)limb(castle,lit,[0,y,z+.58],[sin(j*pi/4)*1.14,y+cos(j*pi/4)*1.14,z+.58],.17,0,4)}
// Great hall, gables, tracery and brass chandeliers
for(let s of [-1,1]){
 block(castle,shingles,s*6,18.76,-71,14.86,.56,31.8).rotation.z=-s*.561
 block(castle,masonry,s*12,13.5,-71,.84,3,30)
 for(let z of [-56,-86])surface(castle,masonry,1,1,(a,b)=>[s*12*a*(1-b),15+b*7.54,z])
 for(let z of [-57,-85]){cyl(castle,masonry,s*10.9,16.25,z,1.55,1.55,4.1);spire(castle,s*10.9,18.28,z,1.65,6.5,true)}
 for(let j=1;j<6;j++)windowBay(castle,s*(1.12+j*1.86),10.61,-85.49,1.06,5.36,true)
}
box(castle,trim,0,22.59,-71,.57,.64,32)
for(let z of [-59,-67,-75,-83]){
 box(castle,walnut,0,14.83,z,24,.55,.55)
 for(let s of [-1,1])limb(castle,walnut,[s*8.89,10,z],[s*4.66,14.86,z],.32,.32)
 cyl(castle,brass,0,11.74,z,.05,.05,6.2)
 hoop(castle,gold,0,8.78,z,2.31,.108)
 for(let j=0;j<10;j++){
 let u=sin(j*tau/10)*2.31,v=z+cos(j*tau/10)*2.31
 cyl(castle,lit,u,9.072,v,.085,.14,.57)
 limb(castle,brass,[0,10.72,z],[u,8.78,v],.034,.034)}}
function runner(z,d,w,y=.03,x=0){
 block(castle,rug,x,y,z,w,.038,d)
 for(let s of [-1,1])box(castle,gold,x+s*(w/2-.12),y+.024,z,.054,.016,d)}
runner(-62.42,13.26,5)
for(let s of [-1,1]){
 for(let z of [-59.5,-66.85,-74.35]){
 block(castle,walnut,s*5.78,.88,z,2.3,.3,5.24)
 solid(s*5.78,z,2.48,5.28,0,1)
 for(let q of [-1,1]){
 box(castle,walnut,s*5.78,.414,z+q*2,.98,.82,.41)
 cyl(castle,gold,s*5.78,1.29,z+q*1.45,.074,.23,.58)
 cyl(castle,lit,s*5.78,1.77,z+q*1.45,.091,.096,.43)
 for(let j=0;j<4;j++)cyl(castle,pale,s*5.78+q*.71,1.068,z+j-1.5,.327,.236,.06)}}}
// The grand stair is the sole connection between the two walkable levels.
for(let i=0;i<30;i++){
 let h=(i+1)*.2,z=-69-(i+.5)/3
 block(castle,tile,0,h/2,z,6.1,h,1/3+.002)
 block(castle,rug,0,h+.013,z,3.87,.033,.338)
 for(let s of [-1,1]){box(castle,gold,s*1.82,h+.04,z,.053,.012,.339)
 if(i%2===0)cyl(castle,brass,s*2.98,h+.41,z,.077,.117,.92)}}
for(let s of [-1,1]){
 limb(castle,walnut,[s*2.98,1,-69],[s*2.98,7,-79],.119,.119)
 solid(s*3,-74,.18,10,0,7)
 block(castle,tile,s*18,5.82,-60,12,.36,52)
 block(castle,shingles,s*18,12.05,-60,12.4,.29,52)
 for(let x of [s*5.5,s*9.3]){
 box(castle,walnut,x,6.97,-79,4.28,.144,.177)
 for(let i=-3;i<=3;i++)cyl(castle,brass,x+i*.58,6.5,-79,.057,.088,.94)}
 solid(s*7.48,-79,8.88,.18,0,7)
 for(let z of [-44,-76]){
 for(let dx of [-4.1,4.1])wall(s*18+dx,z,3.8,.6,12)
 arch(s*18,z,2.2,3.07);arch(s*18,z,2.2,3.07,false,6)
 wall(s*18,z,4.4,.6,.91,5.09);wall(s*18,z,4.4,.6,.92,11.08)}
 for(let j=0;j<10;j++){
 let z=-36.5-j*5.2
 for(let y of [2.56,8.61]){
 let q=group(castle,s*23.53,y,z);q.rotation.y=-s*pi/2;windowBay(q,0,0,0,1.78,3,true)}
 if(j%2===0){lamp(castle,s*13.01,8.61,z);lamp(castle,s*22.97,2.6,z)}}
 for(let z of [-39,-81]){
 for(let y of [0,6]){cyl(castle,indigo,s*18,y+.05,z,3.22,3.22,.05,32);hoop(castle,gold,s*18,y+.096,z,2.82,.037)
 if(z!==-39||!y)windowBay(castle,s*18,y+2.77,z===-39?-34.54:-85.5,2.03,3.27,true)}
 }
 runner(-60,31,3.25,6.04,s*18)}
block(castle,tile,0,5.81,-82.5,24,.38,7)
runner(-82,4.2,23.92,6.04)
for(let i=0;i<6;i++){
 let z=-46.8-i*5.16
 for(let s of [-1,1]){
 let x=-18+s*4.43
 if(s===1&&[0,3].includes(i))continue
 block(castle,walnut,x,2.28,z,.47,4.56,4.68);solid(x,z,1.4,4.75,0,4.76)
 for(let j=0;j<6;j++){
 box(castle,brass,x-s*.24,j*.725+.21,z,.86,.108,4.61)
 for(let k=0;k<15;k++){let h=.39+.193*rand();box(castle,[indigo,red,0x327063,brass,0x754050][Math.floor(rand()*5)],x-s*.42,.267+j*.725+h/2,z-2.06+k*.294,.43,h,.26)}}}
 if(i%2===0){let t=group(castle,18,0,z-1.66);cyl(t,walnut,0,.49,0,.35,.61,.98);cyl(t,brass,0,1,0,1.84,1.78,.18,24);solid(18,z-1.66,3.7,3.7,0,1.12)
 lamp(t,0,1.67,0);for(let j=0;j<8;j++)cyl(t,pale,1.37*sin(j*pi/4),1.13,1.37*cos(j*pi/4),.28,.23,.08)}}
for(let s of [-1,1]){
 let u=s*18
 wall(s*9.85,-34,12.7,.85,12)
 wall(s*21.9,-34,4.2,.85,12)
 wall(u,-34,3.6,.85,6);wall(u,-34,3.6,.85,1.29,10.71)
 arch(u,-34,1.8,2.91,false,6)
 block(castle,tile,u,5.78,-31.65,8,.44,4.86)
 box(castle,trim,u,5.52,-31.65,8.25,.18,5.04)
 box(castle,pale,u,7.06,-29.39,8.14,.22,.29)
 for(let i=-7;i<=7;i++)cyl(castle,trim,u+i*.55,6.5,-29.39,.095,.131,1.05,8)
 for(let d of [-1,1]){
 let a=u+d*3.88
 for(let i=0;i<8;i++)cyl(castle,trim,a,6.5,-29.6-i*.55,.095,.131,1.05,8)
 box(castle,pale,a,7.06,-31.67,.29,.22,4.64)
 limb(castle,trim,[a,1.8,-33.8],[a,5.52,-29.45],.42,.24,8)
 lamp(castle,a,7.58,-29.4)}
 // Celestial globes and reading desks in the tower rooms
 for(let level of [0,6]){
 let p=group(castle,u+s*2.35,level,-81.4)
 solid(u+s*2.35,-81.4,2.14,2.14,level,level+3.6)
 cyl(p,walnut,0,.55,0,.41,.64,1.1);cyl(p,gold,0,1.14,0,.75,.69,.16)
 blob(p,indigo,0,2.23,0,.75,.75,.75,true)
 for(let i=0;i<4;i++){let o=hoop(p,gold,0,2.23,0,.87+i*.07,.032);o.rotation.z=i*.8;o.rotation.x=i*.64}
 for(let j=0;j<21;j++){let a=j*2.4,b=Math.acos(1-2*j/21);blob(p,lit,.76*sin(a)*sin(b),2.23+.76*cos(b),.76*cos(a)*sin(b),.032,.032,.032,true)}
 let desk=group(castle,u-3*s,level,-39)
 solid(u-3*s,-39,1.42,3.72,level,level+1.3)
 box(desk,walnut,0,1,0,1.45,.18,3.72)
 for(let d of [-1,1])box(desk,walnut,0,.48,1.49*d,1.24,.96,.19)
 lamp(desk,0,1.76,-1)
 for(let i=0;i<4;i++)box(desk,i%2?brass:indigo,0,1.16+i*.135,.79,.84,.128,.65).rotation.y=.17*i}
}
// The crown of the lantern sits on the shaft. The short ladder-rest carries no lamp.
let post=group(ice,1.45,0,0)
blocks[1].push([1.45,0,.28])
const wrought=new T.MeshStandardMaterial({color:0x20272a,roughness:.59,metalness:.36})
const frostIron=new T.MeshStandardMaterial({color:0x495457,roughness:.48,metalness:.46})
const brassRim=new T.MeshStandardMaterial({color:0x907549,roughness:.53,metalness:.55})
for(let m of [wrought,frostIron,brassRim])m.side=T.DoubleSide
const ironPost=group(post)
function turned(seq,m){
 let g=new T.LatheGeometry(seq.map(([h,r])=>new T.Vector2(r,h)),36)
 mesh(ironPost,g,m,0,0,0)}
turned([[-.08,.32],[.08,.32],[.14,.27],[.22,.25],[.43,.191],[.69,.156],[.89,.151],[.96,.119],[1.02,.111],[1.35,.079],[3.34,.047],[3.4,.089],[3.51,.061],[3.61,.116],[3.66,.194]],wrought)
for(let [y,r,h] of [[.12,.3,.05],[.86,.172,.055],[.94,.153,.044],[1.31,.093,.04],[2.55,.083,.06],[3.39,.088,.037],[3.57,.137,.045],[3.64,.218,.055]]){
 cyl(ironPost,frostIron,0,y,0,r,r*1.04,h,24);hoop(ironPost,brassRim,0,y+.48*h,0,r,.007)}
for(let j=0;j<12;j++){
 let q=group(ironPost);q.rotation.y=tau*j/12
 cord(q,frostIron,[[0,.89,.147],[0,.49,.18],[0,.24,.24],[0,.04,.37]],.023)
 blob(q,snow,0,.008,.335,.098,.103,.235,true)}
limb(ironPost,wrought,[0,2.56,0],[.432,2.56,0],.034,.025,16)
blob(ironPost,frostIron,.438,2.56,0,.049,.051,.051,true)
limb(ironPost,snow,[.02,2.58,0],[.427,2.58,0],.021,.013,12)
const glassPane=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 P;void main(){
float f=1.-smoothstep(.03,.43,abs(P.y+.025));
vec3 c=mix(vec3(.99,.42,.075),vec3(1.,.94,.63),pow(f,.53));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`})
let lanternGlass=cyl(ironPost,glassPane,0,3.99,0,.323,.192,.638,6)
lanternGlass.userData.keep=true;lanternGlass.castShadow=false
for(let i=0;i<6;i++){
 let q=group(ironPost);q.rotation.y=i*pi/3
 limb(q,wrought,[0,3.65,.202],[0,4.32,.34],.019,.024,10)
 cord(q,wrought,[[0,3.46,.061],[0,3.5,.178],[0,3.6,.239],[0,3.63,.165],[0,3.59,.144]],.014)
 cord(q,brassRim,[[0,4.316,.357],[0,4.414,.224],[0,4.505,.105]],.012)}
for(let [y,a,b,h,m] of [[3.68,.213,.244,.047,wrought],[4.31,.381,.35,.064,wrought],[4.41,.121,.39,.168,wrought],[4.441,.089,.34,.144,snow],[4.55,.07,.123,.095,wrought],[4.62,.035,.101,.074,snow]])cyl(ironPost,m,0,y,0,a,b,h,6)
blob(ironPost,wrought,0,4.677,0,.048,.081,.048,true)
ironPost.traverse(o=>{if(o.isMesh)o.userData.keep=true})
glow(post,0xffb350,0,3.97,0,2.05)
glow(post,0xffc771,0,3.95,0,4.15).material.opacity=.24
let warm=new T.PointLight(0xffb257,37,9);warm.position.set(1.45,3.88,.04);ice.add(warm)

let scroll=group(S,.42,.26,.52)
box(scroll,0xffdb90,0,0,0,.63,.045,.41)
for(let s of [-1,1])cyl(scroll,gold,.295*s,0,0,.063,.063,.51).rotation.x=pi/2
blob(scroll,red,0,.031,0,.095,.031,.095);glow(scroll,0xffcb4b,0,.12,0,1.45)
// The axis of the observatory lies on the great hall's centreline.
const axis=-96,turns=8,steps=40,topStep=turns*steps,rise=.2,deck=9+topStep*rise
const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r]
const drum=group(ice,0,0,axis)

const foothills=group(ice,0,0,axis)

for(let i=0;i<450;i++){
 let a=i*2.4,r=18+rand()*99,u=r*sin(a),v=r*cos(a)
 if(v>0&&abs(u)<31)continue
 let h=3+rand()*9
 if(i%3!==0&&r<107)cedarSites.push([u,relief[1](u,v+axis)-.2,v+axis,h*.094,2+i%3])}
plantCedars()
// Entrance through the north wall of the gallery.
for(let s of [-1,1]){
 wall(s*13,-86,22,.85,15)
 block(ice,masonry,s*2.13,9.32,-87.34,.35,1.14,3.6)
 lamp(ice,s*2.55,11.55,-85.32)}
wall(0,-86,4,.85,6);wall(0,-86,4,.85,3.65,11.35)
arch(0,-86,2,3.35,false,6)
block(ice,tile,0,8.72,-87.59,4.4,.56,3.32)
cyl(drum,masonry,0,.5,0,7.96,9.09,16.7,48)
cyl(drum,tile,0,8.91,0,7.82,7.82,.18,48)
cyl(drum,trim,0,40.7,0,1.45,1.69,63.38,32)
// Each bay has stone below the sill and above the arch, but no glass or wall across the view.
function curved(m,lo,hi,r,bottom,top,n=10){
 let o=surface(drum,m,n,1,(u,v)=>{
 let a=lo+(hi-lo)*u,y=v?top(u):bottom(u);return polar(a,r,y)})
 let uv=o.geometry.attributes.uv
 for(let j=0;j<uv.count;j++){let u=uv.getX(j);uv.setXY(j,(lo+(hi-lo)*u)*r/4,o.geometry.attributes.position.getY(j)/4)}
 return o}
function strip(m,a,b,r,y,h){curved(m,a,b,r,()=>y,()=>y+h,10)}
const inner=7.36,outer=7.98
for(let i=0;i<32;i++){
 let a=i*pi/2,lo=a-pi/4,hi=a+pi/4,door=i===0,half=door?.285:.349
 let sill=9+i*2+(door?0:.61),spring=sill+(door?3.1:2.72),cap=u=>spring+2.18*sin(u*pi)
 if(i>=30){for(let r of [inner,outer])strip(masonry,lo,hi,r,7+2*i,deck-7-2*i);continue}
 for(let r of [inner,outer]){
 let start=Math.max(9,7+i*2),end=Math.min(deck,15+i*2)
 for(let [l,h] of [[lo,a-half],[a+half,hi]])strip(masonry,l,h,r,start,end-start)
 if(!door)strip(masonry,a-half,a+half,r,start,sill-start)
 curved(masonry,a-half,a+half,r,cap,()=>end,16)

 }
 for(let s of [-1,1]){
 let p=group(drum);p.rotation.y=a+s*half
 box(p,pale,0,(sill+spring)*.5,7.67,.33,spring-sill+.13,1.04)
 box(p,brass,0,spring,7.67,.52,.24,1.12)}
 surface(drum,pale,16,1,(u,v)=>polar(a-half+2*half*u,7.15+v*1.05,cap(u)))
 for(let r of [7.25,8.07]){
 let pts=Array.from({length:13},(_,j)=>polar(a-half+half*j/6,r,cap(j/12)))
 cord(drum,pale,pts,.185)}
 if(!door){
 surface(drum,pale,10,1,(u,v)=>polar(a-half+half*2*u,7.06+v*1.19,sill))
 cord(drum,brass,Array.from({length:7},(_,j)=>polar(a-half+j*half/3,7.14,sill+.29)),.049)
 for(let k=-2;k<=2;k++)cyl(drum,brass,...polar(a+k*half/2,7.14,sill+.15),.04,.06,.31,6)}
 let q=group(drum);q.rotation.y=a+.73
 lamp(q,0,12.68+2*i,6.95)
}
for(let j=0;j<4;j++){
 let a=j*pi/2
 let q=group(drum);q.rotation.y=a+pi/4
 cyl(q,pale,0,39,8.03,.43,.67,68,10)
 spire(q,0,73,8.03,.9,3.5,true)}
for(let j=0;j<4;j++){
 let w=group(drum);w.rotation.y=(j+.5)*pi/2
 for(let k=0;k<8;k++){let y=11+k*8
 cyl(w,trim,0,y,8.05,.72,.68,.48,10)
 cyl(w,gold,0,y+.29,8.05,.71,.71,.092,10)}
 banner(w,0,deck-2.25,8.69,1.91,8.44)
}
for(let y of [8.7,deck-.28]){
 hoop(drum,trim,0,y,0,7.98,.41)
 hoop(drum,gold,0,y+.27,0,8.06,.103)}
for(let j=0;j<turns;j++){
 hoop(drum,brass,0,9+j*8+3,0,1.57,.16)
 hoop(drum,pale,0,9+j*8+.5,0,1.59,.23)}
// Wedge treads, stone risers and a continuous inner balustrade.
function wedge(m,i,low,high,y){
 return surface(drum,m,2,1,(u,v)=>polar((i+u)*tau/steps,low+v*(high-low),y))}
for(let i=0;i<topStep;i++){
 let a=i*tau/steps,b=(i+1)*tau/steps,h=9+(i+1)*rise
 wedge(tile,i,1.52,7.38,h);wedge(trim,i,1.52,7.38,h-.38)
 surface(drum,pale,1,1,(u,v)=>polar(a,1.52+5.86*u,h-.38+v*.38))
 surface(drum,trim,1,1,(u,v)=>polar(b,1.52+5.86*u,h-.38+v*.38))
 wedge(rug,i,3.7,5.86,h+.016)
 for(let r of [3.74,5.77])wedge(gold,i,r,r+.052,h+.022)
 cyl(drum,brass,...polar(a,3,h+.46),.039,.067,1.06,7)
 limb(drum,walnut,polar(a,3,h+1),polar(b,3,h+1.2),.099,.099)
 if(i%10===0){cyl(drum,gold,...polar(a,3,h+.55),.125,.15,1.15,8)
 blob(drum,lit,...polar(a,3,h+1.23),.17,.2,.17,true)}
}
// Lookout roof. The last quarter-turn remains open to the stairwell.
cyl(drum,tile,0,deck-.17,0,3.02,3.02,.34,44)
for(let j=0;j<steps;j++){
 let a=tau*j/steps,b=tau*(j+1)/steps
 if(j<25){wedge(tile,j,2.99,8,deck);wedge(trim,j,2.99,8,deck-.26)}
 let p=group(drum);p.rotation.y=a
 box(p,trim,0,deck+.336,7.66,1.28,.71,.64)
 if(j%2===0){box(p,pale,0,deck+.87,7.66,.78,.58,.65);box(p,snow,0,deck+1.2,7.66,.87,.12,.75)}
 if(j>=25)limb(drum,brass,polar(a,3,deck+.96),polar(b,3,deck+.96),.071,.071)}
for(let i=0;i<6;i++)cyl(drum,brass,-(3+i*.8)*.707,deck+.49,-(3+i*.8)*.707,.072,.09,.98)
limb(drum,walnut,[-2.12,deck+1,-2.12],[-5.4,deck+1,-5.4],.085,.085)
hoop(drum,gold,0,deck+.045,0,2.48,.042)
for(let i=0;i<8;i++)limb(drum,brass,[0,deck+.055,0],polar(i*pi/4,2.33,deck+.055),.146,0,4)

const stateBeforeVale=seed;
for(let j=0;j<130;j++){
 let b=rand()*37-30,a=-.4*sin(b*.85)-smoothRise(7,21,-b)*2.43*sin(b*.29)+(rand()-.5)*2.68
 if(hypot(a,b)<3.84)continue
 let w=.14+rand()**2*.51
 let o=blob(woods,riverStone,a,valleyFloor(a,b)-.085,b,w,.089+rand()*.064,w*.68)
 o.rotation.y=rand()*pi
}
seed=stateBeforeVale;
// The meridian viaduct
const ashlar=mat(0x998a72,masonry.map), limestone=mat(0xf6ddad,stone), ancient=mat(0x665c4b,stone),patina=mat(0x335a50,stone),inlay=mat(0xc39a48),bright=mat(0xffde85,null,true)
function ridgeColumn(root,a,y,b,r,h,broken=false){
 let q=group(root,a,y,b)
 cyl(q,ashlar,0,h*.49,0,r*.71,r*.9,h,12)
 for(let [v,w,d,m] of [[0,1.42,.55,ancient],[.075,1.22,.26,limestone],[.13,.96,.115,inlay],[.8,.83,.105,inlay],[.9,1.07,.33,limestone],[.97,1.33,.29,ashlar]]){
 if(broken&&v>.7)continue
 cyl(q,m,0,h*v,0,w*r,w*r*1.07,d*r,12)}
 for(let j=0;j<8;j++){let t=j*pi/4;limb(q,ancient,[.85*r*sin(t),.14*h,.85*r*cos(t)],[.737*r*sin(t),h*.81,.737*r*cos(t)],r*.055,r*.05,5)}
}
function archway(root,a,y,b,r,rise,depth){
 let q=group(root,a,y,b)
 for(let j=0;j<23;j++){
 let A=j*pi/23+.002,B=(j+1)*pi/23-.002
 let width=j===11?.81:.55
 let sh=new T.Shape();sh.moveTo(r*cos(A),rise*sin(A))
 for(let [t,d] of [[A,0],[B,0],[B,width],[A,width]])sh.lineTo((r+d)*cos(t),(rise+d)*sin(t))
 let o=mesh(q,new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false}),j===11?limestone:j%3?ashlar:ancient,0,0,-depth/2)
 let uv=o.geometry.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*.46,uv.getY(k)*.46)
 }
}
const road=group(woods,0,0,-19)
for(let a of [-16.5,-5.5,5.5,16.5]){
 box(road,ashlar,a,2.26,0,1.36,7,3.78)
 for(let s of [-1,1]){
 ridgeColumn(road,a,0,s*1.97,.61,5.97)
 if(abs(a)<10)blocks[0].push([a,-19+s*1.78,.64])
 }
 if(abs(a)<10)blocks[0].push([a,-19,.94])
}
for(let a of [-11,0,11]){
 archway(road,a,1.04,0,4.98,4.15,3.76)
 for(let j=-9;j<=9;j++){
 let h=1.2+4.33*Math.sqrt(1-(j/10.4)**2)
 box(road,ancient,a+j*.53,(6.16+h)/2,0,.55,6.16-h,3.49)}
}
for(let i=0;i<36;i++){
 let a=i-17.5
 box(road,limestone,a,6.16,0,.995,.48,4.15)
 for(let s of [-1,1]){
 box(road,ancient,a,5.88,s*1.99,1,.15,.28)
 box(road,inlay,a,6.09,s*2.075,1,.054,.036)
 if(i%5===0){
 cyl(road,ashlar,a,6.82,s*1.91,.17,.26,.84,8)
 cyl(road,limestone,a,7.25,s*1.91,.29,.29,.12,8)
 cyl(road,inlay,a,7.48,s*1.91,.015,.18,.41,6)}
 if(i%7<4){box(road,ashlar,a,6.56,s*1.94,.98,.32,.33);box(road,limestone,a,6.75,s*1.94,1,.12,.42)}
 for(let j=0;j<3;j++){
 let len=.21+rand()**3*2.38
 crown(road,2,a+rand()-.5,6.15-len*.41,s*2.14,.65,len,0).rotation.z=pi
 }
 }}
for(let s of [-1,1]){
 for(let j=0;j<3;j++){
 let a=s*(6.5+j*1.45),h=[5.1,8.4,4.7][j]
 ridgeColumn(road,a,6.4,-1.7,.43,h)
 cyl(road,patina,a,6.4+h+1.45,-1.7,.018,.59,3.12,8)
 cyl(road,inlay,a,6.4+h+3.14,-1.7,0,.09,.89)
 }
 for(let j=0;j<6;j++){
 let a=s*(7+j*1.82)
 ridgeColumn(woods,a,0,-32,.51,4.6+rand()*7,true)}
}
// Hundreds of individual faceted crags, ruins and pines form a broken rim.
function spirePine(a,b,y,h,root=woods){
 let q=group(root,a,y,b);q.rotation.y=rand()*tau
 cyl(q,heartwood,0,h*.36,0,.085,h*.033,h*.84,7)
 for(let i=0;i<5;i++){
 let H=h*(.45+.127*i),r=h*(.185-.023*i)
 let toneLeaf=mat([0x234439,0x304c36,0x415f40,0x597352,0x839054][i],grass)
 let o=form(q,toneLeaf,[[H-.15*h,r,r],[H-.07*h,r*.69,r*.69],[H+.15*h,.02,.02]],(u,y,v,a,k)=>{
 let f=1+.17*sin(7*a+i)+.13*cos(5*a+b)
 return [u*f,y+(1-k)*(.041*h*sin(a*7+.6)+.022*h*cos(a*4)),v*f]},16)
 o.rotation.z=.035*sin(i*3+a)
 if(h<13)for(let k=0;k<2;k++)crown(q,i===4?1:0,0,H-h*.11,0,2.7*r,r*1.33,k*1.57+i)
 }}
for(let j=0;j<215;j++){
 let a=rand()*tau,r=28+rand()*31,u=r*sin(a),v=r*cos(a)
 if(abs(u)<8&&v<0||abs(v+19)<4||abs(abs(u)-20)<2.3)continue
 let h=4+rand()**2*11
 spirePine(u,v,valleyFloor(u,v)-.54,h)
 if(r<63)blocks[0].push([u,v,h*.029])
}
for(let j=0;j<173;j++){rand();rand();rand()}
for(let j=0;j<15;j++){
 let a=-38+j*5.5,h=7+17*Math.exp(-((j-8)**2)*.13)+rand()*10
 let dest=-58-rand()*4,q=group(woods,a,valleyFloor(a,dest)-1,dest);if(abs(a)<4)continue;blocks[0].push([a,dest,2.54])
 cyl(q,ashlar,0,h*.5,0,2,3.1,h,9)
 cyl(q,limestone,0,h,0,2.6,2.21,1.1,9)
 cyl(q,patina,0,h+5,0,.03,2.69,10,9)
 cyl(q,inlay,0,h+10,0,0,.2,4,6)
 for(let k=0;k<4;k++)box(q,ancient,(k-1.5)*.66,h-3,1.98,.34,3,.4)
}
for(let j=0;j<3900;j++){
 let a=rand()*tau,r=15+rand()*32,u=r*sin(a),v=r*cos(a),h=.25+rand()**2*1.06
 if(abs(v+19)<2.6&&abs(u)<23||abs(u)<2||abs(abs(u)-20)<1.6&&v<6)continue
 for(let k=0;k<2;k++)crown(woods,j%11?2:3,u,valleyFloor(u,v)+.32*h,v,1.5*h,h,a+k*1.57)
}
// A half-buried processional court along each ridge
for(let s of [-1,1]){
 for(let j=0;j<8;j++){
 let a=s*23,b=3-j*4.6,y=valleyFloor(a,b)
 let h=j===2||j===6?2.38:6.4
 ridgeColumn(woods,a,y-.55,b,.64,h)
 blocks[0].push([a,b,.69])
 if(j===4||j===3){
 let q=group(woods,a,5.4+y,b-2.3);q.rotation.y=pi*.5
 archway(q,0,0,0,2.19,2.81,.72)}
 if(j===4||j===0){
 let p=group(woods,a,y+5,b)
 limb(p,inlay,[0,.2,0],[-s*2.35,.2,0],.045,.045)
 for(let k=0;k<9;k++){
 let l=2.1+.68*sin(pi*k/8)
 box(p,k===0||k===8?inlay:0x6f3026,-s*(.72+.166*k),.19-l*.5,0,.17,l,.06)}
 }}
 // Layered broken cliffs and old buttresses beside the snow bridge
 for(let j=0;j<72;j++)rand()
 for(let j=0;j<6;j++){
 let b=-12-j*4.5,a=s*15
 ridgeColumn(ice,a,-6,b,1.22,11)
 if(j<5){let q=group(ice,a,4.4,b-2.25);q.rotation.y=pi*.5;archway(q,0,0,0,2.12,3.66,1.37)}
 }
}

batch(ice);batch(woods)
const instrument=group(woods,0,10.62,-21.55)
const gears=[]
for(let j=0;j<4;j++){
 let q=group(instrument),r=3.3-j*.28
 let outer=hoop(q,j?inlay:bright,0,0,0,r,j?.053:.026);outer.rotation.x=0
 if(j===0)for(let k=0;k<48;k++){
 let a=k*tau/48
 limb(q,bright,[sin(a)*r,cos(a)*r,0],[sin(a)*(r+(k%4?.18:.46)),cos(a)*(r+(k%4?.18:.46)),0],.035,.009,5)}
 batch(q);gears.push(q)}
blob(instrument,bright,0,0,0,.46,.46,.46,true)
glow(instrument,0xffb637,0,0,.08,6)
for(let s of [-1,1]){
 cord(woods,ancient,[[0,13.98,-21.55],[s*3,13.37,-21.3],[s*7.96,14.8,-20.7]],.048)
}
const windUniform={value:0}
for(let m of woods.children.filter(o=>o.isMesh&&leaves.some(l=>l.map===o.material.map)).map(o=>o.material)){
 m.color.set(0xb6c4a3)
 m.onBeforeCompile=s=>{
 s.uniforms.gust=windUniform
 s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float phase=position.x*.74+position.z*.56+gust*1.63;
 transformed.x+=(sin(phase)*.082+.046*sin(phase*2.3+gust))*uv.y;
 transformed.y+=.054*cos(phase*1.58)*uv.y;
 transformed.z+=.039*sin(phase*.77)*uv.y;`)}
}
const cascade=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{now:windUniform},
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float now;varying vec2 q;void main(){
 float p=q.x+.013*sin(14.*q.y+now*3.+q.x*8.);
 float line=sin(p*83.)*.21+sin(p*197.)*.16;
 float foam=smoothstep(.5,1.,q.y)+.34*sin(q.y*36.+p*17.-now*9.+line*6.);
 gl_FragColor=vec4(mix(vec3(.38,.71,.7),vec3(.92,1.,.92),.5+foam*.37+line),(.54+line+foam*.2)*smoothstep(0.,.14,min(q.x,1.-q.x)));}`})
for(let s of [-1,1]){
 let q=group(woods,s*12.4,0,-32)
 for(let j=0;j<9;j++){
 let a=j*1.08-4,h=11+rand()*5
 form(q,ancient,[[0,2.8,2],[h*.74,2,1.32],[h,1.5,1.3]],undefined,8).position.x=a}
 surface(q,cascade,18,24,(u,v)=>[(u-.5)*(3.8+v),13.95*(1-v*v),1.54+v*2.54+.11*sin(24*u)]).castShadow=false
 for(let j=0;j<4;j++)glow(q,0xbfeeee,j-1.5,1.95,4.21,4)
 blocks[0].push([s*12.4,-32,4.7])
}
const flock=[]
for(let i=0;i<12;i++){
 let q=group(woods),wings=[]
 for(let s of [-1,1]){
 let wing=surface(q,mat(0x1d3031,null,true),6,2,(u,v)=>[s*u*.72,.11*sin(u*pi),u**3*.3+(v-.46)*(.32-.3*u)])
 wings.push(wing)}
 blob(q,ancient,0,0,0,.064,.064,.23);flock.push([q,wings])}
function forestTime(t){
 windUniform.value=t
 gears.forEach((q,j)=>{q.rotation.y=j?sin(t*.38+j)*1.24:0;q.rotation.z=t*.115*(j%2?-1:1);q.rotation.x=j?.32*j:0})
 instrument.position.y=10.62+.17*sin(t*1.28)
 flock.forEach(([q,w],i)=>{
 let a=t*.23+i*.43,i2=i%4
 q.position.set(16*sin(a)+i2,10+i2*1.8+1.66*cos(2*a),-23+11*cos(a))
 q.rotation.y=a-pi*.5;q.rotation.z=.32*sin(a)
 w[0].rotation.z=-(w[1].rotation.z=.57*sin(t*6.5+i)*Math.max(0,sin(a*3)))
 })
}
// Streamed seeds and curling copper leaves, drawn in one instanced pass.
const drift=new T.InstancedMesh(new T.OctahedronGeometry(1),mat(0xf4b543),148)
drift.frustumCulled=false
woods.add(drift)
const draft=new T.Object3D()
function breeze(t){
 for(let i=0;i<drift.count;i++){
 let a=t*.87+i*53,h=1-((t*.076+i*.719)%1)
 draft.position.set(((i*19.38+t*.78)%39)-19.5+sin(a),h*10,-25+(i*17.33)%38+cos(a*.57))
 draft.rotation.set(a,2*a,a*.65)
 draft.scale.set(.028,.008,.073)
 draft.updateMatrix();drift.setMatrixAt(i,draft.matrix)}
 drift.instanceMatrix.needsUpdate=true}

seed=stateBeforeVale
const sunbeams=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:'varying vec2 atlas;void main(){atlas=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 atlas;void main(){
 float strength=pow(max(0.,1.-abs(2.*atlas.x-1.)),2.)*sin(atlas.y*3.14159);
 gl_FragColor=vec4(1.,.89,.48,.115*strength);}`})
for(let [x,z,width] of [[-4,-6,1.8],[-2.8,-6,.6],[.5,-3,2.7],[1.45,-3,.51],[3.8,2,1.4],[-5.1,5,1.1]]){
 let ray=surface(woods,sunbeams,1,1,(u,v)=>[x+v*4.8+(u-.5)*width*(1.3-v),v*10,z-v*4])
 ray.receiveShadow=ray.castShadow=false
}
// The eastern passage. All heights used by the traveller come from the same terrain functions as the meshes.
const lands=[null,group(S),group(S),group(S)], [_,sand,sea,eden]=lands
const farNames=['雪松林','卡乐门沙漠','东海群岛','阿斯兰的永恒国度']
for(let p of lands.slice(1))p.visible=false
const passageTime={value:0},objects=[[],[],[],[]],isles=[[0,17,48],[-66,-85,47],[66,-148,57],[-24,-231,42],[138,-39,39],[-142,-198,41]]
const ukPin=$("#ukPin")
let region=0,sailing=false,blessed=false,journey=false
try{blessed=localStorage.getItem('wood.east.crossed')==='yes'}catch{}
const sq=a=>a*a, hill=(a,b,u,v,r)=>Math.exp(-(sq(a-u)+sq(b-v))/sq(r))
function sandY(a,b){
 if(relief[2])return relief[2](a,b)
 return crestField(a,b,2)+.42*sin(.2*b)+.24*sin(.41*a+.18*b)+(.32+Math.min(1,abs(a)/18))*(1.25*cos(.126*a+.234*b)+.76*sin(.244*a-.13*b))-3.4*hill(a,b,-10,-23,6)}
const isleNames=['潮门岛','守灯岬','白石王庭','北风断崖','双牙港','雾隐环礁','西海山脊','东海山脊']
const havens=[[0,8],[-66,-52],[66,-135],[-24,-219],[138,-27],[-142,-184],[-263,-124],[262,-70]]
function shore(a,b){
 if(abs(a)>191&&relief[5])return relief[a<0?5:6](a,b)
 let y=-5
 for(let i=0;i<isles.length;i++){
 let [u,v,r]=isles[i],X=(a-u)/r,Z=(b-v)/r
 if(abs(X)>1.42||abs(Z)>1.42)continue
 let angle=Math.atan2(Z,X),d=hypot(X,Z)
 let coast=.93+.095*sin(3*angle+i)+.069*cos(5*angle+i*2)+.042*sin(9*angle-i)+.071*crumple(a*.093,b*.093)
 let edge=coast-d
 if(edge<-.26)continue
 let jag=crumple(a*.086,b*.086)
 let ridge=hill(X,Z,-.41,.16,.32)+.67*hill(X,Z,.45,.05,.27)
 if(i===1)ridge=.94*hill(X,Z,.02,-.13,.53)+.48*hill(X,Z,-.39,-.39,.31)
 if(i===2)ridge=.75*hill(X,Z,0,-.21,.71)+.73*hill(X,Z,.35,-.38,.23)
 if(i===3)ridge=hill(X,Z,-.33,-.15,.4)+.67*hill(X,Z,.28,.48,.28)
 if(i===4)ridge=hill(X,Z,-.45,-.2,.32)+hill(X,Z,.42,-.13,.29)
 if(i===5)ridge=.69*smoothRise(.2,.56,d)
 let core=smoothRise(0,.46,edge),rock=smoothRise(.06,.46,edge)
 let h=Math.min(2.26,edge*8.2)+.13*jag+core*(1.4+jag*.69)+rock*ridge*([13,15,16,23,20,12][i]+jag*3)
 if(i===5)h-=4.42*(1-smoothRise(.12,.42,d))
 if(i===0)h-=1.03*hill(X,Z,0,-.21,.38)
 y=Math.max(y,h)}
 return y
}

function bend16(b){return 4.65*sin(.156*b+.4)+1.63*sin(b*.215)+.132*b+1.8}
function pasture(a,b){
 if(relief[3])return relief[3](a,b)
 let w=abs(a-bend16(b)),bank=smoothRise(3.8,13,w),r=crumple(.103*a,.087*b)
 let spur=23*(1-smoothRise(1,24,8-b))*(1-smoothRise(14,60,abs(a)))+1.2*hill(a,b,-10,3,7)
 let wall=smoothRise(10,74,abs(a)+5*sin(b*.13)+r*3)
 let main=23*hill(a,b,-52,-80,25)+20*hill(a,b,61,-87,27)+36*hill(a,b,-63,-123,24)
 let far=smoothRise(106,175,-b)*(47+19*sin(a*.073)+14*cos(.123*a-.04*b))
 let ridge=wall*(18+7*cos(.09*b)+10*crumple(a*.043,b*.048))+main+far+35*smoothRise(62,124,b)
 let detail=.8-abs(crumple(a*.182+b*.052,b*.057))
 let floor=bank*(3.5+2.2*sin(.14*a+b*.086)+1.6*r)+smoothRise(3.2,5.7,w)*1.6
 let y=-.84+floor+ridge*(1+.088*detail)+spur+.19*r
 let approach=(1-smoothRise(7,22,abs(a)))*smoothRise(-28,-8,b)*(1-smoothRise(16,37,b))
 let ledge=23-.069*Math.max(0,6-b)-19.6*smoothRise(1,16,6-b)+.11*r
 let result=y*(1-approach)+ledge*approach
 let channel=(1-smoothRise(3.55,7.2,w))*(1-smoothRise(-29,-12,b))*smoothRise(-155,-108,b)
 let valley=smoothRise(-133,-95,b)*(1-smoothRise(-31,-19,b))*(1-smoothRise(11,33,abs(a-.122*b)))
 result=result*(1-valley)+valley*(.5+.43*r+smoothRise(4,16,w)*(2.2+1.52*r))
 return result*(1-channel)-.52*channel+1.13*(1-smoothRise(2.15,4.9,hypot(a,b+42)))
}
function alpineTint16(g){
 let {position:p,color:c,normal:n}=g.attributes
 for(let j=0;j<p.count;j++){
 let a=p.getX(j),b=p.getZ(j),h=p.getY(j),q=crumple(a*.076,b*.089)
 let cliff=1-smoothRise(.46,.82,n.getY(j)+.11*q-.003*Math.max(0,h-32))
 let color=new T.Color(0x526833).lerp(new T.Color(0xc1bd57),clamp(.55+.49*q+.14*sin(b*.29+a*.32),0,1))
 color.lerp(new T.Color(0x756960),cliff).multiplyScalar((.85+.16*crumple(.68*a+.18*h,.6*b)+.15*sin(h*3.1+b*.37)*cliff)*(.55+.45*smoothRise(-1,6,h)))
 c.setXYZ(j,...color.toArray())}}

const levels=[null,sandY,shore,pasture]
function terrain(id,span,mid,div){
 let geo=new T.PlaneGeometry(span,span,div,div);geo.rotateX(-pi/2);geo.translate(0,0,mid)
 let pos=geo.attributes.position,uv=geo.attributes.uv,colors=[]
 for(let j=0;j<pos.count;j++){
 let a=pos.getX(j),b=pos.getZ(j),y=levels[id](a,b)
 pos.setY(j,y);uv.setXY(j,a/6,b/6)
 let col=new T.Color(id===1?0xe89547:id===2?0xffdb8f:0x9ac33f)
 if(id===1){col.lerp(new T.Color(0xffda87),.5+.3*sin(.29*a+.45*b)+.1*cos(6*a+3*b)).multiplyScalar(.93+.058*sin(5*b+sin(a*2)))}
 if(id===2)col.lerp(new T.Color(0x6cbb50),T.MathUtils.smoothstep(y,.66,1.36))
 if(id===3)col.lerp(new T.Color(0xf9d67c),1-T.MathUtils.smoothstep(abs(a+.72*sin(b*.28)),1,2.5))
 colors.push(...col.toArray())}
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 let m=new T.MeshLambertMaterial({vertexColors:true,map:id===1?dirt:grass})
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=.76+.56*texture2D(map,vMapUv).g;')}
 if(id===3)alpineTint16(geo);else heightTint(geo,2);bindField(id===1?2:3,geo,span,span,-span/2,mid-span/2,div)
 let surfaceMesh=mesh(lands[id],geo,m,0,0,0);surfaceMesh.castShadow=false;groundPick[id+1]=surfaceMesh
}
terrain(1,324,-22,256);terrain(3,324,-22,384)
const coastMeshes=[]
function wildCoast(id){
 let [cx,cz,r]=isles[id]
 let m=new T.MeshLambertMaterial({map:grass,vertexColors:true})
 let g=new T.PlaneGeometry(2.78*r,2.78*r,138,138)
 g.rotateX(-pi/2);g.translate(cx,0,cz)
 let p=g.attributes.position,C=[]
 for(let i=0;i<p.count;i++){
 let a=p.getX(i),b=p.getZ(i);p.setY(i,shore(a,b));g.attributes.uv.setXY(i,a/5,b/5)}
 g.computeVertexNormals()
 let n=g.attributes.normal
 for(let i=0;i<p.count;i++){
 let a=p.getX(i),b=p.getZ(i),h=p.getY(i),v=crumple(a*.26,b*.26),slope=1-abs(n.getY(i))
 let sand=new T.Color(0xaa9471).lerp(new T.Color(0xffe7b2),smoothRise(-.2,.62,h+.14*v))
 let moor=new T.Color(0x324a30).lerp(new T.Color(0x9ca358),.52+v*.33)
 let cliff=new T.Color(0x4d4640).lerp(new T.Color(0x999077),.41+.37*v)
 let c=sand.lerp(moor,smoothRise(1.35,2.4,h+v*.58)).lerp(cliff,smoothRise(.078,.32,slope+.048*v))
 C.push(...c.toArray())}
 g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 m.onBeforeCompile=s=>{
 s.uniforms.granite={value:stone};s.uniforms.sandstone={value:dirt}
 s.fragmentShader='uniform sampler2D granite;uniform sampler2D sandstone;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec3 turf=texture2D(map,vMapUv*1.15).rgb;
 vec3 cliff=texture2D(granite,vMapUv*.61).rgb;
 vec3 sand=texture2D(sandstone,vMapUv*1.62).rgb;
 float chlorophyll=smoothstep(-.01,.04,vColor.g-vColor.r);
 float beach=smoothstep(.17,.62,vColor.r-vColor.b);
 float detail=mix(mix(cliff.r,sand.g,beach),turf.g,chlorophyll);
 float grain=texture2D(granite,vMapUv*7.).g;
 float erosion=texture2D(sandstone,vMapUv*.55).r;
 vec3 color=mix(vec3(.75+erosion*.62),vec3(.46,.57,.39)+turf*1.15,chlorophyll);
 color=mix(color,.37+1.54*cliff,1.-max(chlorophyll,beach));
 diffuseColor.rgb*=color*(.44+detail*1.04+.36*grain);`)}
 let q=mesh(sea,g,m,0,0,0);q.castShadow=false;coastMeshes.push(q)
}
isles.forEach((_,i)=>wildCoast(i))

function ob(id,u,v,r,h){objects[id].push([u,v,r,levels[id](u,v)+h])}
function palm(id,u,v,h){
 let p=group(lands[id],u,levels[id](u,v)-.15,v);p.rotation.y=rand()*tau
 ob(id,u,v,.46,h)
 for(let i=0;i<9;i++){let j=i/9,k=(i+1)/9
 limb(p,i%2?mat(0x937761,bark):mat(0x816854,bark),[j*j*1.1,j*h,0],[k*k*1.1,k*h,0],.36-.14*j,.3-.15*j,9)}
 for(let j=0;j<13;j++){let a=j*2.4,len=h*(.44+.28*rand()),upward=rand()*.68
 let blade=mat([0x438358,0x83a352,0x90b972,0x366845][j%4],fanMap);blade.alphaTest=.42
 let palmLeaf=surface(p,blade,4,13,(s,t)=>{
 let w=(s-.5)*len*.52*(1-.31*t)
 return [1.1+sin(a)*t*len+cos(a)*w,h+len*(.38*sin(pi*t)+t*(upward-.5))-.68*abs(w),cos(a)*t*len-sin(a)*w]});for(let i=0;i<palmLeaf.geometry.attributes.uv.count;i++){let uv=palmLeaf.geometry.attributes.uv;uv.setY(i,1-uv.getY(i))}}
 for(let j=0;j<4;j++)blob(p,0x834529,1+sin(j)*.25,h-.29,cos(j)*.25,.22,.31,.22)}
function gate(id,u,v,r){
 let h=levels[id](u,v),p=group(lands[id],u,h,v)
 for(let s of [-1,1]){
 ob(id,u+s*r,v,.65,7)
 cyl(p,pale,s*r,1.96,0,.45,.61,5.38,10)
 for(let y of [.22,.55,4.22,4.65])cyl(p,gold,s*r,y,0,.76,.76,.19,10)
 lamp(p,s*r,2.22,.69)}
 for(let j=0;j<24;j++){let a=(j+.5)*pi/24
 box(p,j%3?0xffdda0:brass,r*cos(a),4.66+r*sin(a),0,.86,r*.142,1.14).rotation.z=a}
 jewel(p,0,4.66+r,.61,.44);glow(p,0xffda65,0,r+4.66,1,3)}
gate(1,0,-56,3.9)
for(let [a,b] of [[-15,-24],[-6,-19],[-8,-28],[-13,-27],[5,-45],[8,-49],[-7,-51],[-9,-54],[7,2],[-9,-4]])palm(1,a,b,4+rand()*4)
let oasis=cyl(sand,0x169fa8,-10,sandY(-10,-23)+1.24,-23,4.6,4.6,.08,52)
for(let s of [-1,1]){
 for(let j=0;j<12;j++){
 let a=s*(16+rand()*27),b=-j*6+5,h=sandY(a,b),size=2+rand()*4
 blob(sand,0xae502c,a,h,b,size,size*(.7+rand()),size)
 ob(1,a,b,size*.73,size)}
 for(let i=0;i<5;i++){
 let a=s*(7+i*.28),b=-5-9*i,p=group(sand,a,sandY(a,b),b)
 cyl(p,0xd9864b,0,1,0,.41,.78,3.4,6);cyl(p,gold,0,2.69,0,.63,.55,.25);cyl(p,0x187e81,0,3.24,0,0,.52,1.04,6)
 ob(1,a,b,.58,3.3)}
 for(let j=0;j<8;j++){
 let a=s*(10+j*4),b=-63-rand()*6,y=sandY(a,b),h=4+rand()*9,r=1.6+rand()*1.9
 cyl(sand,0xeab46e,a,y+h/2,b,r,r*1.13,h,12)
 blob(sand,j%2?0x167687:gold,a,y+h,b,r*1.1,r*1.15,r*1.1,true)
 cyl(sand,brass,a,y+h+r,b,.03,.13,2.9)
 for(let k=0;k<4;k++)box(sand,lit,a,y+h-1.26-k*2,b+r,.45,1,.13)}}
for(let i=0;i<4;i++){
 let a=6+i*3,b=-24-i%2*5,y=sandY(a,b),p=group(sand,a,y,b)
 cyl(p,i%2?0x9d2840:0x138080,0,2,0,.09,2.5,1.8,8)
 for(let j=0;j<8;j++)cyl(p,walnut,2.23*sin(pi*j/4),.4,2.23*cos(pi*j/4),.067,.1,1.55)}
// Refracted colour bands, glints and streaks of foam move independently of the crest.
// Shade the actual depth field so the frothy band follows each bay.
const bathymetry=new Uint8Array(768*768)
for(let j=0;j<768;j++)for(let i=0;i<768;i++){
 let a=i/767*406-203,b=j/767*406-316
 bathymetry[j*768+i]=Math.round(clamp(.5+shore(a,b)*.125,0,1)*255)}
const seabed=new T.DataTexture(bathymetry,768,768,T.RedFormat)
seabed.minFilter=seabed.magFilter=T.LinearFilter;seabed.needsUpdate=true
const oceanMaterial=new T.ShaderMaterial({uniforms:{t:passageTime,seabed:{value:seabed}},side:T.DoubleSide,
 vertexShader:`varying vec3 q;uniform float t;void main(){q=position;q.y+=.07*sin(q.x*1.6+t*2.)+.067*cos(q.z*1.3+t);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
 fragmentShader:`varying vec3 q;uniform sampler2D seabed;uniform float t;void main(){
 float n=sin(q.x*.41+t*.41+sin(q.z*.54)) +cos(q.z*1.64+t*.85+sin(q.x*.74+t*.38));
 float sparkle=pow(max(0.,cos(q.z*6.1+sin(q.x*3.2+t)+n*2.+t*2.)),15.);
 vec3 c=mix(vec3(.003,.044,.082),vec3(.012,.29,.32),.45+.097*n+.14*sin(q.z*.14+q.x*.105));c+=vec3(.56,.77,.83)*sparkle*.24;
 c=mix(c,vec3(.42,.97,1.),smoothstep(286.,368.,-q.z)*.47);
 vec2 uv=(q.xz+vec2(203.,316.))/406.;
 float depth=8.*(.5-texture2D(seabed,uv).r);
 if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){
 float curl=depth+.16*n+.09*sin(q.x*3.2+t*2.);
 float foam=(1.-smoothstep(.04,.22,abs(curl-.37-.16*sin(t*1.4))))*.84;
 foam+=.32*max(0.,cos(curl*11.-t*2.1))*max(0.,1.-depth*.63);
 c=mix(c,vec3(.09,.56,.51),.85-smoothstep(.0,3.95,depth)*.85);
 c=mix(c,vec3(.81,.94,.88),clamp(foam,0.,1.));}
 float bay=smoothstep(172.,221.,-q.z);
 vec3 view=normalize(q-cameraPosition);
 float shine=pow(max(0.,1.-abs(view.x-.31+.13*n)),12.);
 float flicker=pow(max(0.,cos(q.z*9.+sin(q.x*4.2+t)+n*3.21)),8.);
 c=mix(c,vec3(.063,.197,.181)+vec3(.063,.066,.059)*n+.12*flicker,bay*.88);
 c+=vec3(.99,.77,.41)*shine*(.21+1.37*flicker)*bay;
 c=mix(c,vec3(.58,.71,.692),smoothstep(46.,315.,length(cameraPosition-q))*.78);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
let salt=new T.PlaneGeometry(1000,954,242,242);salt.rotateX(-pi/2);salt.translate(0,0,-149)
let surf=mesh(sea,salt,oceanMaterial,0,0,0);surf.userData.keep=true;surf.castShadow=false
// A travelling overhang, a plunging lip and a steep concave face share a single mesh.
const breaker=new T.ShaderMaterial({uniforms:{t:passageTime,vapor:{value:vapor}},side:T.DoubleSide,
 vertexShader:`uniform float t;varying vec3 wp;varying vec2 st;
 void main(){
 vec3 p=position;st=uv;float v=1.-uv.y;
 float amp=smoothstep(.0,.78,v);
 p.y+=amp*(1.9*sin(.13*p.x+t*.85)+1.08*sin(.53*p.x+t*1.35)+.41*cos(p.x*2.1+t*3.));
 p.z+=smoothstep(.0,.35,v)*(2.8*sin(p.x*.118+t*.68+v*7.)+.65*cos(p.x*.49+v*16.-t*1.32)+.25*sin(v*65.+p.x*1.17+t));
 wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`uniform sampler2D vapor;uniform float t;varying vec3 wp;varying vec2 st;
 void main(){
 float v=1.-st.y;float x=wp.x;float h=max(.0,wp.y/119.);
 vec2 q=vec2(x*.008,v*1.33);
 vec3 drift=texture2D(vapor,q*.55+vec2(.0,-t*.011)).rgb;
 vec2 bend=vec2(.053*(drift.r-.5)+.015*sin(x*.059+v*8.),.07*(drift.g-.5));
 vec2 flow=q+vec2(.064*sin(v*3.14159+x*.023),0.)+bend+vec2(.0,-t*.043);
 vec3 sweep=texture2D(vapor,flow).rgb;
 vec3 veil=texture2D(vapor,flow*vec2(10.2,.39)+sweep.rg*.021).rgb;
 vec3 lace=texture2D(vapor,flow*3.75+.13*sweep.gb).rgb;
 vec3 froth=texture2D(vapor,flow*9.4+lace.rg*.052).rgb;
 float strand=veil.g*.31+veil.r*.38+sweep.g*.22+froth.g*.09;
 float ripple=.43*sweep.r+.33*lace.g+.24*froth.b;
 vec3 normal=normalize(cross(dFdx(wp),dFdy(wp)));
 float sunlit=clamp(dot(normal,normalize(vec3(.5,.87,.58))),0.,1.);
 float broad=.55+.25*sin(x*.039-v*3.)+.2*drift.r;
 float through=smoothstep(.01,.87,v+.37*(sweep.r-.5))*broad;
 vec3 c=mix(vec3(.009,.052,.073),vec3(.024,.223,.242),clamp(.31+strand*.7+sunlit*.46,0.,1.));
 c*=.56+.52*ripple+.38*strand;
 c=mix(c,vec3(.33,.711,.595),through*.72);
 c+=vec3(.6,.47,.22)*pow(max(0.,through),3.)*(.36+veil.r);
 float crest=smoothstep(.64,.92,v+.22*(ripple-.47));
 float plume=smoothstep(.49,.59,drift.b*.58+sweep.g*.42);
 float spill=smoothstep(.16,.88,v+(strand-.44)*.55)*plume;
 float white=smoothstep(.608,.78,strand*.42+ripple*.58+.36*crest+.22*spill);
 float filaments=1.-smoothstep(.008,.056,abs(lace.r+.24*(froth.r-.5)-.52));
 float wash=(1.-smoothstep(.0,.217,h))*smoothstep(.23,.72,ripple+.5*(1.-smoothstep(.0,.105,h)));
 float lather=clamp(.69*crest+white*.75+spill*.41+wash+filaments*(.09+.36*plume+.22*wash),0.,1.);
 vec3 whitewater=mix(vec3(.43,.625,.61),vec3(1.,.967,.81),clamp(.25+sunlit*.34+.58*ripple,0.,1.));
 c=mix(c,whitewater,lather);
 float d=length(cameraPosition-wp);
 c=mix(c,vec3(.64,.72,.67),.54*smoothstep(106.,485.,d));
 c+=vec3(1.,.76,.43)*exp(-abs(x-28.)*.047)*(.08+.35*lather);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
function roller(a,v){
 let peak=72+49*Math.exp(-(((a+16)/72)**2))-23*smoothRise(16,138,a)+6*cos(.043*a)+2.2*noise2(a*.22,1)+35*smoothRise(171,300,a)
 let curl=.46+.53*Math.exp(-(((a+17)/62)**2))+.12*sin(.052*a)
 let y=-2+peak*(v<.79?Math.pow(sin(v/.79*pi/2),1.75):1-.29*curl*((v-.79)/.21)**1.63)
 let b=-362-35*sin(Math.min(v,.79)*pi/.79)+curl*43*smoothRise(.48,.95,v)+sin(a*.063)*3.1*v-25*smoothRise(10,160,a)*sin(v*2)
 return [a,y,b]}
let wallSea=surface(sea,breaker,810,108,(u,v)=>roller((u-.5)*806,v))
wallSea.userData.keep=true;wallSea.castShadow=wallSea.receiveShadow=false;wallSea.frustumCulled=false
const foam=group(sea),sprayGeo=new T.BufferGeometry(),sprayPos=[],sprayInfo=[]
const heldSeaSeed=seed
for(let j=0;j<12200;j++){
 let a=(rand()-.5)*750,v=.695+rand()*.305,base=j%4===0
 let [u,h,b]=roller(a,v)
 sprayPos.push(u,base?0:h,base?-360+rand()*14:b)
 sprayInfo.push(rand(),rand(),base?1:0)}
sprayGeo.setAttribute('position',new T.Float32BufferAttribute(sprayPos,3))
sprayGeo.setAttribute('seeds',new T.Float32BufferAttribute(sprayInfo,3))
const spray=new T.Points(sprayGeo,new T.ShaderMaterial({uniforms:{t:passageTime},transparent:true,depthWrite:false,
vertexShader:`attribute vec3 seeds;uniform float t;varying float alpha;
void main(){float u=fract(seeds.x+t*(.11+.12*seeds.y));vec3 p=position;
p.y+=mix(23.*u-28.*u*u,10.*u,seeds.z)*(seeds.y+.45);p.x+=u*(8.+6.*seeds.y);p.z+=u*11.;
vec4 view=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*view;
gl_PointSize=clamp((1700.+seeds.y*6900.)/max(1.,-view.z),1.,140.);
alpha=(.21+.35*seeds.y)*sin(3.14159*u)*(1.-smoothstep(240.,530.,-view.z));}`,
fragmentShader:`varying float alpha;void main(){vec2 p=gl_PointCoord-.5;float a=max(0.,1.-4.*dot(p,p));gl_FragColor=vec4(.968,.971,.92,alpha*a*a*a*.325);}`}))
foam.add(spray);foam.removeFromParent();seed=heldSeaSeed

// Wind-bent headlands, pebble fields and coastal woodland.
const driftRock=mat(0x998573,stone),blackRock=mat(0x665e55,stone)
function seaCrag(root,u,y,v,r,h,k){
 let q=group(root,u,y,v);q.rotation.y=k
 form(q,k%2<1?blackRock:driftRock,[[-.32*h,r,r*.82],[.14*h,r*.95,r*.79],[.43*h,r*.83,r*.71,.12*r],[.78*h,r*.59,r*.6,r*.19],[.96*h,r*.43,r*.47,r*.29],[h,.02,.02,.32*r]],
 (a,b,c,t,w)=>[a*(1+.13*sin(5*t+k)),b+.09*h*sin(3*t+k)*sin(pi*w),c*(1+.14*cos(t*4+w))],10)
}
for(let id=0;id<6;id++){
 let [a,b,r]=isles[id]
 for(let j=0;j<52;j++){
 let t=j*2.4,d=r*(.29+.55*rand()),u=a+sin(t)*d,v=b+cos(t)*d,y=shore(u,v)
 if(y<1.2||abs(u)<4.4||abs(u-a)<4||j%3===2)continue
 if(j%3===1)palm(2,u,v,5.3+rand()*6.4)
 else{
 let q=group(sea,u,y-.5,v),h=5+rand()*6
 limb(q,heartwood,[0,-.33,0],[.91,h*.64,0],.43,.22)
 for(let k=0;k<5;k++){
 let x=sin(k*2.4)*h*.24,z=cos(k*2.4)*h*.24
 limb(q,heartwood,[.46,h*.44,0],[x,h*.73,z],.17,.081)
 for(let l=0;l<3;l++)crown(q,k%4?0:1,x,h*.77,z,h*.72,h*.42,l*pi/3+k)}
 ob(2,u,v,.46,h)}}
 for(let j=0;j<990;j++){
 let t=j*2.4,d=r*Math.sqrt(rand())*.95,u=a+sin(t)*d,v=b+cos(t)*d,y=shore(u,v)
 if(y<1.38||abs(u-a)<1.94||abs(u)<1.54)continue
 let h=.29+rand()**2*1.15
 for(let k=0;k<2;k++)crown(sea,j%9?2:3,u,y+.31*h,v,1.43*h,h,t+k*1.57)}
 for(let j=0;j<97;j++){
 let t=j*.41,d=r*(.81+rand()*.32),u=a+sin(t)*d,v=b+cos(t)*d,y=shore(u,v)
 if(abs(u)<4||abs(u-a)<3.8||y< -1.8)continue
 let w=.16+rand()**3*1.23
 seaCrag(sea,u,y-.07,v,w,w*.66,j)
 if(w>.68)ob(2,u,v,w*.8,w*.68)}
 for(let j=0;j<7;j++){
 let t=1.18+id*.3+rand()*.62,d=r*(.56+.29*rand()),u=a+sin(t)*d,v=b+cos(t)*d
 if(abs(u)<7||abs(u-a)<6)continue
 let w=2.1+rand()*3,h=4+rand()*9
 seaCrag(sea,u,shore(u,v)-1,v,w,h,j)
 ob(2,u,v,w*.82,h)}
}
// A salt-stained lighthouse with lantern glazing, balcony, buttresses and copper spire.
// Clustered strands use one local patch per island and fade out beyond the shore.
function seaGrass(a,b,r){
 const geom=new T.BufferGeometry(),pos=[],C=[],idx=[]
 let m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 for(let j=0;j<12;j++){
 let t=j*2.4,u=.34*sin(t),v=.34*cos(t),l=.145+.29*rand(),w=.012+rand()*.013,i=pos.length/3
 pos.push(u-w,-.13,v-w,u+w,-.13,v+w,u*1.31+w,l*.71,v,u*1.31-w,l*.71,v,u*1.75,l,v*1.44)
 C.push(.055,.085,.017,.055,.085,.017,.24,.31,.071,.26,.33,.077,.61,.54,.17)
 idx.push(i,i+1,i+2,i,i+2,i+3,i+3,i+2,i+4)}
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geom.setIndex(idx);geom.computeVertexNormals()
 let obj=new T.InstancedMesh(geom,m,2700),p=new T.Object3D(),n=0
 for(let j=0;j<5300&&n<2700;j++){
 let t=j*2.4,d=r*Math.sqrt(rand())*.88,u=a+d*sin(t),v=b+d*cos(t),y=shore(u,v)
 if(y<1.62||abs(u-a)<1.43||abs(u)<1.27||noise2(u*.37,v*.37)<-.26)continue
 p.position.set(u,y-.022,v);p.rotation.y=rand()*tau;p.scale.setScalar(.62+rand());p.updateMatrix()
 obj.setMatrixAt(n++,p.matrix)}
 obj.count=n;obj.userData.keep=true;obj.receiveShadow=true
 m.onBeforeCompile=s=>{s.uniforms.breeze={value:passageTime};s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=max(0.,position.y)*.24*sin(breeze*2.3+instanceMatrix[3].x*1.26+instanceMatrix[3].z*.52);`)}
 sea.add(obj)
}
const grassSeed=seed
for(let island of isles)seaGrass(...island)
seed=grassSeed

let beacon=group(sea,-66,shore(-66,-85),-85)
cyl(beacon,ashlar,0,9,0,2.89,4.37,23,24)
for(let y of [1,2,8,14,19.72,20.31]){
 let w=4.35-y*.063
 cyl(beacon,limestone,0,y,0,w+.16,w+.34,.39,24)}
for(let j=0;j<12;j++){
 let q=group(beacon);q.rotation.y=j*pi/6
 box(q,ancient,0,2.6,4.13,.74,9,1.21).rotation.x=-.14
 for(let h of [5,11,17]){let r=4.19-h*.063
 box(q,patina,0,h,r,.72,1.94,.19);box(q,lit,0,h,r+.094,.35,1.52,.08)}
 cyl(q,ancient,0,21.04,4.1,.052,.074,1.4)
 cyl(q,brass,0,22.54,2.48,.083,.123,4.08)}
cyl(beacon,limestone,0,20.46,0,4.39,3.45,.64,24)
hoop(beacon,brass,0,21.69,0,4.11,.082)
cyl(beacon,lit,0,22.64,0,2.37,2.37,3.74,24)
cyl(beacon,patina,0,26.18,0,.39,3.26,3.67,24)
cyl(beacon,inlay,0,29.07,0,.012,.33,3.8)
glow(beacon,0xffce70,0,22.64,2.64,16)
ob(2,-66,-85,4.85,28)
for(let id of [2,3,4,5]){
 let [a,b,r]=isles[id]
 for(let i=0;i<9;i++){
 let t=(i-4)*.38,u=a+sin(t)*r*.37,v=b-cos(t)*r*.37,y=shore(u,v)
 let h=4+rand()*8
 ridgeColumn(sea,u,y-.8,v,.87,h,i%4===0)
 ob(2,u,v,1,h)}
}
for(let i=0;i<3;i++){
 let u=66+(i-1)*9.2,b=-152
 archway(sea,u,shore(u,b)+3.44,b,4.36,6.1,1.76)
 for(let s of [-1,1]){
 let a=u+s*4.63;ridgeColumn(sea,a,shore(u,b)-5,b,1,9.3);ob(2,a,b,1.12,9.3)}}
function outerSea(a,b){
 let X=abs(a)
 if(X<192||b< -310||b>90)return -5
 return -5+smoothRise(192,270,X)*(1-smoothRise(263,310,X))*smoothRise(-310,-245,b)*(1-smoothRise(37,90,b))*(54+27*crumple(a*.034,b*.026)+9*noise2(a*.12,b*.086))}
const eastShelves=[]
for(let s of [-1,1]){
 let x0=s<0?-311:191
 let g=new T.PlaneGeometry(120,404,80,238);g.rotateX(-pi/2);g.translate(x0+60,0,-110)
 let p=g.attributes.position,C=[]
 for(let j=0;j<p.count;j++){
 let a=p.getX(j),b=p.getZ(j),h=outerSea(a,b)
 p.setY(j,h);g.attributes.uv.setXY(j,a/6,b/6)
 C.push(...new T.Color(h<2?0xcfbb91:0x788361).toArray())}
 g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();heightTint(g,0)
 let id=s<0?5:6;bindField(id,g,120,404,x0,-312,80,238)
 let m=mesh(sea,g,new T.MeshLambertMaterial({map:stone,vertexColors:true}),0,0,0)
 m.castShadow=false;coastMeshes.push(m)
}


// Individually cupped petals, split pads and visible golden hearts.
function flotilla(){
 let positions=[],petals=[],idx=[],color=[]
 function pt(a,b,c,col){positions.push(a,b,c);color.push(...new T.Color(col).toArray())}
 for(let j=0;j<19;j++){
 let a=j*2.4,r=j<10?.24:.17,h=j<10?.1:.18,n=positions.length/3
 for(let i=0;i<=4;i++)for(let k=-1;k<=1;k++){
 let t=i/4,d=r*t+.013,w=k*(.003+.054*sin(t*pi))
 pt(sin(a)*d+cos(a)*w,.026+t*t*h+abs(w)*.53,cos(a)*d-sin(a)*w,i<1?0xf4c157:0xfff9e5)
 if(i&&k>-1){let l=n+i*3+k+1;idx.push(l-4,l-1,l,l-4,l,l-3)}}}
 let petalsGeo=new T.BufferGeometry()
 petalsGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));petalsGeo.setAttribute('color',new T.Float32BufferAttribute(color,3));petalsGeo.setIndex(idx);petalsGeo.computeVertexNormals()
 let pads=new T.InstancedMesh(new T.CircleGeometry(.39,19,.15,5.99),mat(0xffffff),2700)
 let bloom=new T.InstancedMesh(petalsGeo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0xa09b85}),900)
 let cores=new T.InstancedMesh(new T.SphereGeometry(.055,7,5),mat(0xffc436),900)
 let d=new T.Object3D(),n=0
 for(let i=0;i<2700;i++){
 let a=(rand()>.5?1:-1)*(1.9+rand()**1.5*42),b=-274-rand()*84
 if(i%3===0){a=58+(i%2?1:-1)*(1.9+rand()**1.5*21);b=-208-rand()*69}
 if(abs(a)<3)a+=.46*sin(b*.51)
 let s=.89+rand()*1.29
 d.position.set(a,.132+rand()*.035,b);d.scale.set(s,s*.84,s);d.rotation.set(-pi*.5,.035,rand()*tau);d.updateMatrix()
 pads.setMatrixAt(i,d.matrix);pads.setColorAt(i,new T.Color([0x587444,0x3f6552,0x899451,0x536c34][i%4]))
 if(i%3===0){d.rotation.set(0,rand()*tau,.04);d.updateMatrix();bloom.setMatrixAt(n,d.matrix);d.position.y+=.065;d.updateMatrix();cores.setMatrixAt(n++,d.matrix)}}
 for(let o of [pads,bloom,cores]){o.userData.keep=true;sea.add(o)}
}
flotilla()

const boat=group(S);boat.visible=false
surface(boat,walnut,28,7,(u,v)=>[sin(u*tau)*(.48+v*.62),-.54+.69*v+.38*sq(cos(u*tau)),cos(u*tau)*(1.75+v*.64)])
cyl(boat,0xa96937,0,-.11,0,1,1,.17,28).scale.z=2.26
for(let s of [-1,1]){
 cord(boat,gold,Array.from({length:15},(_,i)=>[s*1.1*sin(i*pi/14),.16+.38*sq(cos(i*pi/14)),cos(i*pi/14)*2.39]),.06)
 limb(boat,brass,[s*.61,.38,.5],[s*2.1,-.34,-.5],.052,.073)
 glow(boat,0xa7ffff,s*.81,-.17,1.87,2.36)}
batch(boat)
// A moored clinker-built coaster gives the lip a scale reference.
const cutter=group(sea,73,0,-308)
cutter.rotation.y=-.88
surface(cutter,heartwood,56,9,(u,v)=>[sin(tau*u)*(.62+1.44*v),-.79+2.27*v+.91*cos(tau*u)**6,cos(tau*u)*(5.61+1.13*v)])
for(let s of [-1,1]){
 for(let i=0;i<4;i++)cord(cutter,i===3?inlay:ancient,Array.from({length:23},(_,j)=>{
 let t=j*pi/22,v=.51+i*.163;return [s*sin(t)*(.65+1.44*v),-.79+2.27*v+.91*cos(t)**6,cos(t)*(5.61+1.13*v)]}),.054)
 cord(cutter,walnut,[[0,2.01,s*6.35],[0,2.79,s*6.94],[0,3.12,s*6.7],[0,2.94,s*6.52]],.15)
 limb(cutter,ancient,[0,11,0],[0,2.26,s*6.33],.031,.045)
 limb(cutter,walnut,[-3.38,8.96,0],[3.38,8.96,0],.113,.105)}
cyl(cutter,walnut,0,1.27,0,1.89,1.61,.21,32).scale.z=3.28
cyl(cutter,heartwood,0,6.27,0,.095,.2,10.45,12)
surface(cutter,mat(0xf8e6b1,dirt),28,28,(u,v)=>[(u-.5)*(6.4-.67*v),8.91-5.98*v+.61*sin(pi*u)*v+.24*u,1.65*sin(pi*v)*(.79+.21*sin(u*pi))+.07*sin(u*27)*v])
surface(cutter,0x922d1c,12,3,(u,v)=>[-2.87*u,11.41-.89*v*(1-u)+.18*sin(7*u),.23*sin(9*u)])
batch(cutter);cutter.removeFromParent()
// The sun court and the falls.
const river16=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:skyClock,flow:{value:vapor}},vertexShader:`
varying vec3 w;void main(){w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`,fragmentShader:`
uniform float time;uniform sampler2D flow;varying vec3 w;
void main(){
 vec3 eye=normalize(cameraPosition-w);
 vec2 q=w.xz*vec2(.029,.125)+vec2(.01,-.055)*time;
 float f=texture2D(flow,q+.053*texture2D(flow,q*1.9).rg).g;
 vec3 water=mix(vec3(.054,.225,.197),vec3(1.38,1.54,1.28),clamp(1.-eye.y+f*.51-.37,0.,1.));
 water+=vec3(1.,.93,.78)*smoothstep(.63,.82,f);
 gl_FragColor=vec4(mix(water,vec3(.78,.792,.689),smoothstep(112.,239.,distance(cameraPosition,w))),1.);
 #include <colorspace_fragment>
}`})
let stream16=surface(eden,river16,8,470,(u,v)=>{let b=-180+v*228;return [bend16(b)+12*(u-.5),.12,b]})
stream16.castShadow=false;stream16.userData.keep=true
const seed16=seed,grove16=leaves[1].clone();grove16.color.set(0x899376)
function oak16(a,b,h){
 let p=group(eden,a,pasture(a,b),b);p.scale.setScalar(h);let tilt=rand()-.5
 limb(p,heartwood,[0,-.19,0],[tilt*.35,.66,0],.088,.029)
 let near=h>4.6;if(!near)p.scale.y*=.78
 for(let j=0;j<(near?8:3);j++){
 let f=2.4*j+a,u=.245*sin(f)+tilt*.35,v=.25*cos(f),k=.55+rand()*.32
 if(near)limb(p,heartwood,[tilt*.15,.32,0],[u,k,v],.043,.009)
 for(let i=0;i<(near?4:2);i++)crown(p,1,u,k-.07,v,.82,.71,f+i*1.47).material=grove16}
 if(near)ob(3,a,b,h*.063,h*.55)}
oak16(-8.6,-2,5.8);oak16(-14,-4,6.4);oak16(14,-6,5.6)
for(let i=0;i<3400;i++){
 let a=rand()*196-98,b=rand()*161-150,y=pasture(a,b)
 if(y<1.3||abs(a-.122*b)<11||y>29||hypot(a,b-6)<18||noise2(a*.14,b*.118)<.05||abs(y-pasture(a+1,b))>1.1)continue
 oak16(a,b,1.23+2.66*rand())}
for(let i=0;i<3200;i++){
 let a=(rand()-.5)*48,b=14-rand()*46,y=pasture(a,b)
 if(y<.8||hypot(a,b-8)<.9)continue
 let h=.13+rand()*.53
 crown(eden,i%4?3:2,a,y+h*.35,b,h*1.26,h,rand()*pi)}
for(let i=0;i<97;i++){
 let a=rand()*43-21,b=rand()*22-19,s=.14+rand()*.78
 if(abs(a)<3)continue
 blob(eden,riverStone,a,pasture(a,b)-.12,b,s,s*.57,s*.78).rotation.y=a}
for(let j=0;j<3;j++)cyl(eden,riverStone,0,pasture(0,-42)+j*.1,-42,2-j*.41,2.1-j*.41,.23,24)
for(let i=0;i<9;i++){let a=i*tau/9;limb(eden,gold,[sin(a),pasture(0,-42)+.32,-42+cos(a)],[sin(a),pasture(0,-42)+.55,-42+cos(a)],.055,.012)}
// Low banks of mist settle into the folds beneath the peaks.
for(let i=0;i<86;i++){
 let a=(rand()-.5)*165,b=-32-rand()*118
 let m=new T.SpriteMaterial({map:haze,color:0xfffbea,transparent:true,opacity:.21,depthWrite:false})
 let o=new T.Sprite(m);o.position.set(a,pasture(a,b)+2.2,b);o.scale.set(24+rand()*28,5+rand()*10,1);eden.add(o)}
// Tufts follow uneven ground and catch light on the upper blade.
{
 let P=[],C=[],I=[]
 for(let i=0;i<17500;i++){
 let a=rand()*33-16,b=rand()*21-8,y=pasture(a,b)
 if(hypot(a,b-8)<1.12||noise2(a*.55,b*.55)+rand()<.09)continue
 let col=new T.Color(0x697232).lerp(new T.Color(0xc4ad4d),rand())
 for(let j=0;j<3;j++){
 let k=P.length/3,h=.082+rand()*.269,d=rand()*tau,l=.023*sin(d),m=.023*cos(d)
 P.push(a-l,y-.055,b-m,a+l,y-.055,b+m,a+h*.54*cos(d),y+h,b-h*.54*sin(d))
 C.push(...col.clone().multiplyScalar(.42).toArray(),...col.clone().multiplyScalar(.42).toArray(),...col.toArray());I.push(k,k+1,k+2)}}
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals()
 mesh(eden,g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0).castShadow=false}
seed=seed16
const king16=group(eden,3.29,pasture(3.29,6.65),6.65)
king16.rotation.y=.26;king16.scale.setScalar(1.19)
ob(3,3.29,6.65,.91,1.7)
const hide16=0xb47736,fur16=0xc08843
function sculpt16(p,col,x,y,z,w,h,d,rz=0){
 let o=mesh(p,new T.SphereGeometry(1,24,17),col,x,y,z,w,h,d);o.rotation.z=rz;return o}
sculpt16(king16,hide16,.02,1.03,0,.99,.415,.35,.037)
sculpt16(king16,fur16,-.24,1.04,0,.62,.468,.399)
sculpt16(king16,0x97602d,-.64,1.32,0,.425,.641,.403,-.56)
for(let s of [-1,1]){
 for(let rear of [true,false]){
 let u=rear?.706:-.608,z=s*.204,k=s*(rear?.158:.104)
 sculpt16(king16,hide16,u,.964,z,.273,.446,.188,rear?-.38:.24)
 let rows=rear?[[.02,.078],[.167,.048],[.396,.121],[.484,.115],[.697,-.062],[.93,0],[1.16,.06]]:[[.024,-.028],[.18,.002],[.45,.035],[.64,.085],[.76,.061],[.98,0],[1.19,-.021]]
 form(king16,fur16,rows.map(([y,off],i)=>[y,[.088,.065,.091,.101,.146,.206,.11][i],[.087,.074,.075,.101,.13,.16,.087][i],u+off+k*(1-y),z]))
 let foot=u+k+(rear?.04:-.055)
 sculpt16(king16,fur16,foot,.085,z,.159,.094,.113)
 for(let j=-1;j<=1;j++)sculpt16(king16,0xd7a55d,foot-.093,.056,z+j*.056,.077,.059,.04)}}
const mane16=group(king16,-.788,1.565,0)
sculpt16(mane16,0x6d3a1d,.102,-.108,0,.502,.66,.482,-.42)
for(let i=0;i<1090;i++){
 let a=i*2.4,v=2*rand()-1,r=Math.sqrt(1-v*v),u=cos(a)*r,w=sin(a)*r
 if(u<-.52&&v>-.43)continue
 let col=[0x6e381a,0xa46527,0xb67931,0x83441b,0xd89c4c,0x562918][Math.floor(rand()*6)]
 let length=.21+rand()*.25,dx=.09+.462*u,dy=-.066+.56*v,dz=.433*w
 surface(mane16,col,6,6,(t,f)=>{
 let rad=.048*(1-f*f),k=sin(t*tau)*rad
 return [dx+cos(t*tau)*rad+f*(.168+.086*u)+.046*sin(f*pi),dy+k*w+length*f*(v*.68-.76)+.074*sin(f*pi),dz-k*v+w*(.077+.049*sin(4*f))+rad*cos(t*tau)*.41]})}
sculpt16(mane16,fur16,-.238,.024,0,.319,.298,.273)
sculpt16(mane16,hide16,-.46,-.029,0,.222,.131,.154,.48)
sculpt16(mane16,0xe9bf84,-.499,-.224,0,.181,.089,.157)
sculpt16(mane16,0x321e17,-.532,-.177,0,.168,.046,.157)
for(let s of [-1,1]){
 sculpt16(mane16,0xb67b3b,-.122,.236,s*.253,.096,.112,.066,.62)
 sculpt16(mane16,0x58351e,-.163,.244,s*.286,.066,.073,.038,.62)
 sculpt16(mane16,0x251609,-.466,.055,s*.18,.059,.029,.037,-.3)
 sculpt16(mane16,0xe1a143,-.489,.055,s*.197,.022,.018,.018)
 sculpt16(mane16,0x211710,-.498,.057,s*.205,.011,.016,.014)
 sculpt16(mane16,0xd09b55,-.436,.111,s*.177,.119,.036,.064,.27)
 sculpt16(mane16,0xe9bd77,-.584,-.13,s*.078,.145,.092,.106)
 for(let j=0;j<6;j++)limb(mane16,0xffebc7,[-.587,-.115-j*.01,s*.162],[-.69+.014*j,-.163-j*.022,s*.346],.0026,.0004,4)}
sculpt16(mane16,0x322016,-.691,-.064,0,.06,.053,.114,.44)
const tail16=group(king16,.842,1.16,0)
cord(tail16,hide16,[[0,0,0],[.195,-.209,0],[.4,-.67,.08],[.677,-.886,.12],[.989,-.823,.17]],.036)
sculpt16(tail16,0x6a351a,1.033,-.803,.169,.131,.054,.065,.51)
batch(tail16);batch(mane16);batch(king16)
seed=seed16

for(let p of [sand,sea,eden])batch(p)
sea.add(foam,cutter)
// A walkable estate. Negative Z leads from the gravel drive to the upper landing.
const estate=group(S),hinges=[],houseWalls=[],manorPick=[]
lands.push(estate);objects.push([]);estate.visible=false
let openedAt19=0,wardrobeOpen=false,doorSwing=0,fromManor=false
const estateSeed=seed
function hall19(a,b){return abs(a)<10&&b<=0&&b>=-20}
function park19(a,b){
 let edge=smoothRise(24,84,hypot(a,b))
 return edge*(10+7*crumple(a*.039,b*.04)+6*sin(.073*a+.046*b))+smoothRise(23,51,abs(a))*1.5*crumple(a*.14,b*.12)}
function floor19(a,b){
 if(!hall19(a,b))return park19(a,b)
 if(b<=-12)return 4.2
 return abs(a)<1.84&&b< -5?Math.ceil((-5-b)*3)*.2:0}
function solid19(a,b,w,d){houseWalls.push([a,b,w*.5,d*.5])}
function barrier19(a,b,r=.31){
 if(doorSwing<.8&&abs(a)<1.68&&b< -17.41&&b> -19.8)return true;return houseWalls.some(([u,v,w,d])=>abs(u-a)<w+r&&abs(v-b)<d+r)}
function hit19(a,b){
 let blocked=abs(a)>112||abs(b)>112||barrier19(a,b)
 return {top:floor19(a,b),blocked,ceiling:Infinity,kind:'east'}}
{
 const wood=0x46231b,oak=0x864326,carve=0xbc8349,trim=0xe2c699,iron=0x262329,plaster=0xe5d6b6,red=0x702c27,green=0x36514a
 const glass=mat(0xffdc89,null,true),fire=mat(0xffedac,null,true),brick=mat(0xb67b60,masonry.map),ash=mat(0x856b5b,shingles.map)
 let lawn=surface(estate,new T.MeshLambertMaterial({map:grass,color:0x93a654,side:T.DoubleSide}),152,152,(u,v)=>{let a=u*240-120,b=120-v*240;return [a,park19(a,b)-.06,b]})
 lawn.material.map=grass.clone();lawn.material.map.repeat.set(46,46);lawn.userData.keep=true;lawn.castShadow=false;groundPick[5]=lawn
 function slab(m,a,h,b,w,d){
 let o=box(estate,m,a,h-.075,b,w,.15,d);o.userData.keep=true;manorPick.push(o);return o}
 slab(mat(0xdec7aa,dirt),0,0,12,4.6,24)
 for(let i=0;i<240;i++){
 let a=rand()*157-78,b=rand()*145-76
 if(abs(a)<16&&b<25&&b> -28||abs(a)<6&&b>=0)continue
 let y=park19(a,b),p=group(estate,a,y,b),h=4+rand()*8
 limb(p,heartwood,[0,-.54,0],[.37,h*.81,0],h*.049,h*.018)
 for(let j=0;j<6;j++){
 let u=sin(j*2.4)*h*.21,v=cos(j*2.4)*h*.21
 limb(p,heartwood,[.12,h*.36,0],[u,h*.7,v],.16,.046)
 for(let k=0;k<2;k++)crown(p,1,u,h*(.66+.25*rand()),v,h*.82,h*.73,j+k*1.57).material=grove16}}
 for(let s of [-1,1]){
 for(let j=0;j<44;j++){
 let b=j*.54+.9
 blob(estate,mat(0x496332,grass),s*3.8,.55,b,.95,.74,.7)
 for(let k=0;k<5;k++)crown(estate,3,s*(2.45+rand()*.74),.26,b+rand()*.53,.83,.64,rand()*pi)}
 for(let b of [2,9,16]){
 let a=s*3.63
 cyl(estate,brick,a,1,b,.47,.52,2,4);box(estate,trim,a,2,b,.9,.14,.9)
 box(estate,iron,a,2.17,b,.47,.12,.47);box(estate,glass,a,2.53,b,.36,.61,.36)
 cyl(estate,iron,a,2.97,b,.028,.47,.34,4);glow(estate,0xffc278,a,2.52,b,1.46)}
 }
 function window19(p,a,y,b,w,h){
 box(p,wood,a,y,b,w+.33,h+.32,.15)
 box(p,glass,a,y,b+.091,w,h,.06)
 for(let i=-2;i<=2;i++)box(p,i%2?iron:wood,a+w*i/4,y,b+.146,i%2?.035:.079,h+.06,.087)
 for(let j=-2;j<=2;j++)box(p,wood,a,y+h*j/4,b+.15,w+.07,.054,.08)
 box(p,trim,a,y-h/2-.11,b+.09,w+.56,.19,.39)
 box(p,trim,a,y+h/2+.14,b+.09,w+.39,.16,.26)}
 function gable(a,w,front,back,h,lift){
 let d=front-back
 for(let s of [-1,1]){
 let o=box(estate,ash,a+s*w/4,h+lift/2,(front+back)/2,hypot(w/2,lift)+.52,.25,d+.95)
 o.rotation.z=-s*Math.atan2(lift,w/2)
 for(let b of [front+.56,back-.56])limb(estate,wood,[a,h+lift+.13,b],[a+s*(w*.5+.23),h-.13,b],.144,.144)}
 for(let b of [front,back]){
 for(let j=0;j<32;j++)box(estate,plaster,a,h+lift*(j+.5)/32,b,w*(1-j/32),lift/32+.01,.28)
 for(let j=-2;j<=2;j++)box(estate,wood,a+j*w/6,h+lift*(1-abs(j)/3)*.5,b+.18,.16,lift*(1-abs(j)/3),.14)
 box(estate,wood,a,h,b+.16,w,.27,.18)}
 box(estate,iron,a,h+lift,(front+back)/2,.29,.28,d+.98)}
 // Two projecting gables and a recessed oak entrance.
 gable(0,8,0,-20,8.7,2.85)
 for(let s of [-1,1]){
 let a=s*7
 gable(a,6.38,.48,-20,8.7,3.65)
 window19(estate,a,9.94,.73,1.12,1.27)
 box(estate,brick,9.95*s,4.35,-10,.42,8.7,20)
 solid19(9.95*s,-10,.42,20)
 box(estate,brick,s*5.8,4.35,.03,8.4,8.7,.55)
 solid19(s*5.8,0,8.4,.6)
 box(estate,brick,a,4.33,.38,6,8.66,.36)
 box(estate,brick,s*4.1,10.12,-4,1.18,5,1.58)
 for(let y of [11.9,12.52])box(estate,trim,s*4.1,y,-4,1.44,.19,1.83)
 for(let k of [-1,1])cyl(estate,0x884427,s*4.1,12.97,-4+.4*k,.235,.282,.94)
 for(let y of [1.99,6.47]){
 window19(estate,a,y,.61,3.35,2.51);window19(estate,s*2.86,y,.36,1.27,2.42)}
 for(let j=0;j<20;j++)box(estate,trim,9.73*s,.21+j*.433,.56,j%2?.66:.44,.403,.29)
 for(let y of [.3,4.27,8.46])box(estate,trim,s*5.82,y,.59,8.47,.24,.28)
 box(estate,wood,s*1.53,1.91,.26,.33,3.82,.55)
 box(estate,oak,s*1.55,1.85,-.84,.19,3.7,1.53)
 solid19(s*1.55,-.84,.18,1.55)
 box(estate,wood,s*1.98,1.96,1.56,.27,3.92,.27)
 solid19(s*1.98,1.56,.26,.26)
 for(let y of [.27,3.61])box(estate,trim,s*1.98,y,1.56,.52,.41,.52)
 }
 box(estate,brick,0,6.16,0,3.22,5.11,.5)
 window19(estate,0,6.57,.34,1.85,2.23)
 box(estate,wood,0,3.9,1.1,4.82,.37,2.94)
 box(estate,trim,0,4.11,1.1,4.97,.14,3.04)
 box(estate,glass,0,3.61,1.35,.46,.29,.46)
 box(estate,green,0,4.35,-20,20,8.7,.4);solid19(0,-20,20,.4)
 slab(oak,0,0,-6,20,12);slab(oak,0,4.2,-16,20,8)
 for(let j=0;j<67;j++){
 let a=j*.3-9.9
 for(let [y,b,d] of [[0,-6,12],[4.2,-16,8]])box(estate,j%3?0x79402a:0x68341f,a,y+.009,b,.294,.015,d)}
 for(let [y,b,d] of [[0,-2.5,5],[4.2,-15,6]])box(estate,rug,0,y+.034,b,2.47,.029,d)
 box(estate,green,0,2.1,-12.12,20,4.2,.25)
 box(estate,wood,0,4.1,-12,20,.27,.37)
 for(let j=0;j<21;j++){
 let y=(j+1)*.2,b=-5-(j+.5)/3
 slab(wood,0,y,b,3.67,.345)
 box(estate,oak,0,y-.13,b,3.64,.25,.31)
 box(estate,red,0,y+.017,b,2.33,.03,.34)
 box(estate,gold,0,y+.018,b+.164,2.41,.038,.045)
 for(let s of [-1,1])cyl(estate,wood,s*1.79,y+.5,b,.048,.07,1,8)}
 for(let s of [-1,1]){
 limb(estate,carve,[s*1.79,1.08,-5],[s*1.79,5.29,-12],.096,.096)
 solid19(s*1.84,-8.53,.17,6.96)
 solid19(s*5.95,-12,8.1,.18)
 for(let j=0;j<22;j++)cyl(estate,wood,s*(1.88+j*.37),4.74,-12,.046,.075,1.13)
 box(estate,carve,s*5.88,5.27,-12,8.23,.135,.145)
 for(let [y,b] of [[0,-5],[4.2,-12]]){
 box(estate,wood,1.8*s,y+.62,b,.28,1.25,.28)
 blob(estate,gold,1.8*s,y+1.31,b,.165,.165,.165,true)}
 let p=group(estate,s*9.7,0,-10);p.rotation.y=-s*pi/2
 box(p,green,0,4.32,0,19.63,8.62,.13)
 for(let h of [.12,1.41,4.16,5.62,8.48])box(p,wood,0,h,.124,20,.21,.24)
 for(let j=0;j<5;j++){
 let u=-8+j*4
 box(p,wood,u-1.89,4.31,.14,.3,8.62,.27)
 window19(p,u,6.85,.19,2.22,2.11)}
 for(let j=0;j<2;j++){
 let b=-3-j*5,p=group(estate,9.49*s,0,b);p.rotation.y=-s*pi/2
 box(p,wood,0,1.84,0,4.57,3.68,.45);solid19(9.23*s,b,1.03,4.58)
 for(let k=0;k<6;k++){
 box(p,carve,0,.14+k*.57,.24,4.61,.088,.48)
 for(let i=0;i<26;i++){let h=.29+rand()*.19
 box(p,[red,green,0x242832,carve,0x53432f][Math.floor(rand()*5)],i*.165-2.07,.19+k*.57+h/2,.345,.15,h,.26)}}}
 for(let a of [3.6,7.4]){
 let p=group(estate,s*a,0,-11.92)
 box(p,wood,0,2.1,0,3.7,4.14,.17)
 box(p,carve,0,2.21,.14,2.86,2.68,.14)
 box(p,green,0,2.21,.23,2.58,2.44,.12)
 hoop(p,gold,0,2.27,.33,.87,.047).rotation.x=0
 for(let j=0;j<8;j++)box(p,brass,0,2.27,.34,.086,1.46,.07).rotation.z=j*pi/8
 window19(estate,s*a,6.51,-19.77,2.2,2.8)}
 // Paired travel trunks below the windows.
 for(let j=0;j<2;j++){
 let a=s*(4.21+j*.54),b=-18.5+j*.07,y=4.59+j*.75
 box(estate,wood,a,y,b,1.8,.72,.97)
 for(let k of [-1,1])box(estate,brass,a+k*.61,y,b,.088,.75,1.01)
 box(estate,gold,a,y,b+.511,.22,.18,.058)
 solid19(a,b,1.8,1)}
 }
 for(let b of [-3,-10,-16]){
 let y=b===-16?8.07:7.27
 cyl(estate,iron,0,(y+9)/2,b,.043,.043,9-y)
 hoop(estate,brass,0,y,b,.94,.059)
 for(let j=0;j<8;j++){let a=j*pi/4,u=sin(a)*.94,v=b+cos(a)*.94
 limb(estate,brass,[0,y+.59,b],[u,y,v],.023,.023)
 cyl(estate,cream,u,y+.19,v,.051,.063,.36);blob(estate,fire,u,y+.45,v,.066,.154,.066,true)
 glow(estate,0xffc479,u,y+.45,v,.86)}}
 // Walnut wardrobe with two hinged, raised-panel doors.
 let cabinet=group(estate,0,4.2,-18.7)
 box(cabinet,wood,0,1.79,-.75,3.23,3.58,.22)
 for(let [y,w,h,m] of [[.11,3.55,.22,wood],[.24,3.45,.05,carve],[3.36,3.43,.13,carve],[3.51,3.66,.2,wood],[3.66,3.78,.12,carve]]){
 box(cabinet,m,0,y,0,w,h,1.78)}
 for(let s of [-1,1]){
 box(cabinet,wood,s*1.51,1.81,0,.36,3.32,1.61)
 solid19(s*1.53,-18.7,.42,1.75)
 for(let k=-1;k<=1;k++)cyl(cabinet,carve,s*1.52+k*.093,1.81,.839,.039,.039,3.01)
 for(let y of [.42,3.14])box(cabinet,brass,s*1.51,y,.84,.38,.135,.17)
 let p=group(estate,1.34*s,4.2,-17.82)
 hinges.push([p,s])
 box(p,oak,-s*.664,1.79,0,1.327,3.08,.147)
 for(let [y,h] of [[.86,1.03],[2.35,1.71]]){
 for(let j=0;j<4;j++)box(p,[wood,carve,wood,oak][j],-.665*s,y,.079+j*.024,1.13-j*.086,h-j*.086,.059)}
 for(let j=0;j<3;j++)box(p,brass,-s*.13,.55+j*1.23,.15,.27,.12,.047)
 let cx=-.665*s
 hoop(p,carve,cx,2.34,.203,.355,.03).rotation.x=0
 for(let j=0;j<4;j++)box(p,carve,cx,2.34,.193,.05,.6,.047).rotation.z=j*pi/4
 box(p,brass,-1.19*s,1.58,.15,.12,.48,.057)
 blob(p,gold,-1.19*s,1.66,.27,.103,.103,.12,true)
 batch(p)
 for(let j=0;j<3;j++){
 let a=s*(1.18-.116*j)
 form(cabinet,[0x302328,0x69463b,0x473732][j],[[.42,.23,.52,a],[1.89,.17,.37,a],[2.57,.21,.5,a],[2.86,.093,.28,a]])
 blob(cabinet,0x937458,a,2.67,0,.21,.19,.46,true)}
 }
 blob(cabinet,wood,0,3.64,0,1.43,.41,.75,true)
 hoop(cabinet,gold,0,3.72,.736,.203,.034).rotation.x=0
 box(cabinet,mat(0x95cfe8,null,true),0,1.78,-.589,2.71,3.12,.049)
 for(let j=0;j<4;j++)crown(cabinet,0,(j-1.5)*.59,1.25,-.49,1.63,2.46+j*.18,0)
 box(cabinet,mat(0xe6faff,null,true),0,.275,0,2.66,.05,1.57)
 glow(cabinet,0xc6f2ff,0,1.43,.19,2.46)
 batch(estate)
 for(let [a,y,b,intensity] of [[0,4.8,-4,59],[0,6,-11,42],[0,7.28,-15,40],[0,2.8,1,27]]){
 let o=new T.PointLight(0xffc075,intensity,12);estate.add(o);o.position.set(a,y,b)}
}
seed=estateSeed
const cold19=new T.PointLight(0xafddff,0,5)
estate.add(cold19);cold19.position.set(0,6,-17.26)
function britainPool(){return !world&&!onBridge&&hypot(x+8,z+4)<3.48}
function seek19(){
 if(busy||flight||world)return
 panel.hidden=true
 if(britainPool()){if(ring!==2)select(2);return travel(true)}
 forestRoute(false,-6,-2)}
function cabinet19(){return abs(x)<1.22&&z<=-15.22&&z> -19.6}
function cross19(){
 if(busy||flight)return
 visit(0,4)
}
function estateAction(){
 if(busy||flight)return
 if(journey){cancelRoute();return}
 if(cabinet19()){
 if(wardrobeOpen){journey=true;target=[0,-18.56];return}
 openedAt19=performance.now();wardrobeOpen=true;tone(196,294,440);say('衣柜深处飘来了雪花');return}
 cancelRoute();journey=true
 // Always approach the stair or front door from its centreline.
 if(!hall19(x,z)){
 if(z<1.1&&abs(x)>10)trail.push([Math.sign(x)*11.4,2.7])
 if(abs(x)>1.25||z>2.7)trail.push([0,Math.max(3,z)])
 trail.push([0,-2.76])}
 else if(z> -12&&abs(x)>1.37)trail.push([x,-3.1],[0,-3.1])
 else if(z<=-12)trail.push([x,-14],[0,-14])
 if(z> -12||!hall19(x,z))trail.push([0,-4.5],[0,-12.6])
 trail.push([0,-15.54]);target=trail.shift()}
function manorFrame(t){
 let inside=hall19(x,z),up=z<=-12&&inside
 let here=cabinet19(),opened=wardrobeOpen
 if(opened)doorSwing=Math.max(doorSwing,clamp((performance.now()-openedAt19)/920,0,1))
 for(let [p,s] of hinges)p.rotation.y=s*1.93*smoothRise(0,1,doorSwing)
 cold19.intensity=doorSwing*14
 motes.visible=up&&opened;motes.position.set(0,5,-18);motes.material.color.set(0xd8f7ff)
 ambient.color.set(inside?0xffe2bd:0xfff6e6);ambient.groundColor.set(inside?0xb27555:0x817759);ambient.intensity=inside?1.24:1.7
 light.color.set(0xffdc9b);light.intensity=inside?.41:2.56
 loc.textContent=up?'教授的老宅 · 衣柜房':inside?'教授的老宅 · 门厅':'英国 · 乡间庄园'
 goal.textContent=here?opened?'穿过大衣，走向雪光':'打开这扇雕花柜门':inside?'沿红毯上楼，寻找衣柜':'沿车道进入教授的老宅'
 act.textContent=journey?'停止步行':here?opened?'穿过衣柜':'打开衣柜':inside?'走向衣柜':'进入老宅'
 towerGo.hidden=towerBack.hidden=true
 let v=V(0,inside?6.72:3.6,inside?-17.54:1.16).project(cam)
 pin.hidden=busy||journey||v.z>1||abs(v.x)>.91||abs(v.y)>.8||here
 pin.style.left=(.5+.5*v.x)*innerWidth+'px';pin.style.top=(.5-.5*v.y)*innerHeight+'px'
 pin.firstChild.textContent=inside?'二楼衣柜':'教授的老宅'
 if(opened&&doorSwing>.85&&abs(x)<1.07&&z< -18.12&&!busy&&!flight)cross19()
}

function eastFloor(a,b){
 if(region===4)return floor19(a,b)
 if(region===2)return Math.max(shore(a,b),b< -280?.16:.265)
 if(region===1&&hypot(a+10,b+23)<4.55)return Math.max(oasis.position.y+.01,sandY(a,b))
 return region===3?Math.max(-.11,pasture(a,b)):levels[region](a,b)}
function eastHit(a,b,y){if(region===4)return hit19(a,b)
 let top=eastFloor(a,b),blocked=abs(a)>(region===2?311:155)||b>(region===2?98:133)||b<(region===2?-377:-177)
 for(let [u,v,r,h] of objects[region])if(hypot(a-u,b-v)<r+.36){if(h>y+.15)blocked=true;else top=Math.max(top,h)}
 return {top,blocked,ceiling:Infinity,kind:'east'}}
function moveEast(dt,u,v){
 if(region===4&&journey&&wardrobeOpen&&doorSwing<.86)return false
 if(target){u=target[0]-x;v=target[1]-z}
 if(flight)return advanceFlight(dt,u,v,0,0)
 let len=hypot(u,v)
 if(len<.05){
 target=trail.shift()||null
 if(!target){
 if(journey&&region===2&&port>=0){
 say('抵达 · '+isleNames[port]);tone(392,523,659)
 if(!drag){yaw=0;pitch=port===1?-.555:port===2?-.17:.085}}
 if(region===4&&journey&&!drag){yaw=0;pitch=.045}journey=false}return false}
 let k=Math.min(len,dt*(region===4?4.56:sailing?(journey?22:15):6.35))/len
 let a=x+u*k,b=z+v*k,feet=eastFloor(x,z),oldX=x,oldZ=z
 if(!eastHit(a,z,feet).blocked)x=a
 if(!eastHit(x,b,feet).blocked)z=b
 if(hypot(x-oldX,z-oldZ)<.001){target=null;journey=false;return false}
 let dir=Math.atan2(-u,-v),turn=dir-player.rotation.y
 if(journey&&!drag){
 if(region===4)pitch+=((z>0?-.09:z> -11?-.19:.055)-pitch)*dt*4;let dock=region===2&&port>=0&&hypot(x-havens[port][0],z-havens[port][1])<12
 if(region===2)pitch+=((dock?(port===1?-.555:port===2?-.17:.085):z< -199&&z> -343?-.19:.155)-pitch)*dt*2;let angle=(dock?0:dir)-yaw;yaw+=Math.atan2(sin(angle),cos(angle))*Math.min(1,dt*3)}
 player.rotation.y+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*12)
 clock+=dt*12;return true}
function visit(id,returning=false){
 if(busy||flight?.air)return
 panel.hidden=true;cancelRoute();keys.clear();busy=true;flash.style.opacity=1
 tone(392,523,659,784)
 setTimeout(()=>{
 flight=null;stair=null;eyeView=false;roofWalk=false;upper=false;world=1;region=id
 fromManor=id===0&&returning===4;sailing=false;boat.visible=false
 x=returning===2?58:id?0:-1;z=returning===2?-218:id===2&&returning?-334:id?8:6
 yaw=player.rotation.y=returning===true?pi:0;pitch=returning===2?-.154:id===2?.124:id===3?.115:id?.135:-.172
 if(id===4){wardrobeOpen=returning===3;doorSwing=wardrobeOpen?1:0;x=0;z=wardrobeOpen?-15.54:18;pitch=wardrobeOpen?.064:-.086}
 jump=0;environment()
 if(id){lands[id].visible=true;ice.visible=scroll.visible=false;
 S.background=new T.Color([0,0xffbd82,0x93d9f5,0xffe7ac][id])
 S.fog=new T.FogExp2([0,0xdcb789,0xbac9bf,0xe1e4cd][id],id===3?.0059:id===2?.0036:.008)
 if(fromManor)say("穿过衣柜 · 纳尼亚雪松林")
 if(id===4){S.fog=new T.FogExp2(0xcfc4a0,.011);say(returning===3?'从雪林回到了衣柜房':'英国乡间 · 教授的老宅')}
 else if(id===3){blessed=true;try{localStorage.setItem('wood.east.crossed','yes')}catch{}tone(523,659,784,1046);say('穿过巨浪，抵达永恒国度')}
 else say(returning===2?'百合浅滩 · 抬头仰望浪峰':id===1?'沿青色路标，穿过海门':returning?'已回到百合浅滩':'走向海面，自动登船')}
 setTimeout(()=>{busy=false;flash.style.opacity=0},230)},370)}
function ridgeTrip(){
 panel.hidden=true
 if(!world)return forestRoute(false,0,-63)
 if(region===4)return estateAction();if(region===2)return chart()
 if(!region)return navigate(98,3)
 cancelRoute();port=-1;journey=true
 trail=region===1?eastRoute(-74,18):eastRoute(-77,41);target=trail.shift()
}
function travelMenu(){
 if(flight?.air||busy)return
 let wild=region===4?'徒步 · 二楼衣柜':!world?'徒步 · 古城北门':region===1?'徒步 · 沙海古城':region===2?'东海航图':region===3?'徒步 · 东岭草甸':'徒步 · 霜冠山脊'
 modal('纳尼亚远行','<div class="routes">'+farNames.map((n,i)=>'<button '+(i===3&&!blessed?'disabled':'')+'>'+(i===3&&!blessed?'永恒国度 · 未抵达':n)+'</button>').join('')+'<button>百合浅滩 · 观浪</button><button>'+wild+'</button>'+(!world?'<button>英国乡间 · 琥珀池</button>':fromManor&&!region?'<button>穿回衣柜 · 英国</button>':'')+'</div><p>选择本地徒步路线，沿途可随时接手。在百合浅滩选择「驶向巨浪」可穿过浪幕。</p></p>')
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>i===6?(!world?seek19():visit(4,3)):i===5?ridgeTrip():i===4?visit(2,2):visit(i))}
voyage.onclick=travelMenu
// A global shoreline grid is shared by all the sailing routes, never rebuilt per frame.
let seaGrid,port=-1
function course(gx,gz){
 const W=625,D=477,coord=(a,b)=>Math.round(a)+312+(Math.round(b)+377)*W
 if(!seaGrid){
 seaGrid=new Uint8Array(W*D)
 for(let [a,b,r] of objects[2]){
 let w=Math.ceil(r+1.6)
 for(let u=Math.round(a)-w;u<=Math.round(a)+w;u++)
 for(let v=Math.round(b)-w;v<=Math.round(b)+w;v++)
 if(hypot(a-u,b-v)<r+1.12)seaGrid[coord(u,v)]=1
 }}
 let start=coord(x,z),end=coord(gx,gz)
 let prev=new Int32Array(W*D),queue=new Int32Array(W*D),len=1
 const point=k=>[k%W-312,Math.floor(k/W)-377]
 queue[0]=start;prev[start]=-1
 for(let i=0;i<len&&prev[end]===0;i++){
 let k=queue[i],u=k%W
 if(u<2||u>=W-2||k<W||k>=(D-1)*W)continue
 for(let step of [-W,W,1,-1,1-W,-1-W,W+1,W-1]){
 let h=k+step
 if(prev[h]||seaGrid[h]&&i>0)continue
 prev[h]=k;queue[len++]=h}}
 if(!prev[end])return []
 let points=[]
 for(let k=end;k!==start;k=prev[k]){
 if(!prev[k]||prev[k]===-1)break
 points.push(point(k))}
 points.reverse()
 function clear(a,b){
 let dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1
 for(let [u,v,r] of objects[2]){
 let t=clamp(((u-a[0])*dx+(v-a[1])*dz)/l,0,1)
 if(sq(a[0]+t*dx-u)+sq(a[1]+t*dz-v)<sq(Math.min(r+.68,hypot(u-a[0],v-a[1])-.001)))return false}
 return true}
 let path=[],from=[x,z]
 for(let i=0;i<points.length;){
 let k=points.length-1
 while(k>i&&!clear(from,points[k]))k--
 path.push(from=points[k]);i=k+1}
 return path
}
function sailTo(k){
 cancelRoute();panel.hidden=true;port=k
 trail=course(...(k<0?[0,-375]:havens[k]))
 if(!trail.length)return say('已抵达或航道受阻')
 journey=true;target=trail.shift()
}
function chart(){
 if(busy||flight)return
 modal('东海航图','<div class="routes">'+isleNames.map((n,i)=>'<button>'+n+' · '+Math.round(hypot(x-havens[i][0],z-havens[i][1]))+' 米</button>').join('')+'</div><p>选择海岛自动前往，进入深水后登船。点击海面或按方向键可接手。</p>')
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>sailTo(i))
}

function eastRoute(end,gx=0){
 const obstacles=objects[region]
 function clear(a,b){
 let dx=b[0]-a[0],dz=b[1]-a[1],h=dx*dx+dz*dz||1
 for(let [u,v,r] of obstacles){
 let t=clamp(((u-a[0])*dx+(v-a[1])*dz)/h,0,1)
 let radius=Math.min(r+.51,hypot(u-x,v-z)-.001)
 if(sq(a[0]+t*dx-u)+sq(a[1]+t*dz-v)<sq(radius))return false}
 return true}
 let first=[x,z],last=[gx,end]
 if(clear(first,last))return [last]
 let q=[[first,null]],seen=new Set()
 for(let i=0;i<q.length;i++){
 let node=q[i],a=node[0]
 if(clear(a,last)){
 let path=[last]
 for(let n=node;n[1];n=n[1])path.push(n[0])
 return path.reverse()}
 let choices=[]
 for(let j=0;j<8;j++){
 let b=[Math.round(a[0])+Math.round(sin(j*pi/4)),Math.round(a[1])+Math.round(cos(j*pi/4))]
 let code=b[0]*512+b[1]
 if(seen.has(code)||abs(b[0])>155||b[1]>133||b[1]<-177||!clear(a,b))continue
 seen.add(code);choices.push([b,node])}
 q.push(...choices)}
 return [last]}

function eastAction(){if(region===4)return estateAction()
 if(busy||flight?.air)return
 if(journey){cancelRoute();return}
 if(region===3&&hypot(x,z+42)<5)return visit(2,true)
 if(region===2)return sailTo(-1)
 const end=region===1?-57:-42
 journey=true;trail=eastRoute(end);target=trail.shift()
}
function passage(t){if(region===4)return manorFrame(t)
 let ocean=region===2
 passageTime.value=t
 sailing=ocean&&z> -280&&shore(x,z)<.12
 boat.visible=sailing
 if(sailing){boat.position.set(x,.265+.063*sin(t*2),z);boat.rotation.order='YXZ';boat.rotation.set(.035*sin(2*t),player.rotation.y,.045*sin(t*1.6))}
 cutter.position.y=.13*sin(t*1.37);cutter.rotation.z=.028*cos(t);foam.position.y=.35*sin(t*2);foam.position.z=.42*cos(t*1.7)

 motes.visible=region!==2&&region!==3;motes.position.set(x,player.position.y,z)
 motes.material.color.set(0xffe592)
 ambient.color.set(0xfff4db);ambient.groundColor.set(region===2?0x718e93:0xd3a672)
 ambient.intensity=ocean?1.32:1.96;light.intensity=ocean?2.59:2.32;light.color.set(region===1?0xffc478:0xffedba)
 let end=ocean?-370:region===1?-56:-42,atShrine=region===3&&hypot(x,z+42)<5
 let pos=V(0,eastFloor(0,end)+2.55,end).project(cam)
 pin.hidden=busy||region===3&&z> -6||ocean&&z< -200||pos.z>1||abs(pos.x)>.87||abs(pos.y)>.79||atShrine
 pin.style.left=(.5+pos.x*.5)*innerWidth+'px';pin.style.top=(.5-pos.y*.5)*innerHeight+'px'
 pin.firstChild.textContent=region===1?'东海之门':ocean?'世界尽头':'狮王圣坛'
 loc.textContent=ocean&&z< -280?'世界尽头 · 百合浅滩':farNames[region]
 goal.textContent=region===1?'穿过绿洲尽头的海门':ocean?z< -280?'走进金色浪幕':sailing?'乘船驶向巨浪':'沿海滩出发，入水登船':atShrine?'愿你永远记得来时的路':'沿山坡下行，寻找河畔圣坛'
 act.textContent=journey?'停止前行':region===1?'前往海门':ocean?z< -280?'穿过巨浪':'驶向巨浪':atShrine?'返回东海':'走向圣坛'
 towerGo.hidden=!ocean;towerBack.hidden=true
 if(ocean){
 towerGo.textContent='东海航图'
 let i=isles.findIndex(([a,b,r])=>hypot(x-a,z-b)<r*1.05)
 if(!sailing&&i>=0)loc.textContent='东海 · '+isleNames[i]
 if(!sailing&&i>=0&&!journey)goal.textContent='东海航图 · 选择下一座岛'
 if(abs(x)>195&&shore(x,z)>1)loc.textContent='东海 · 外海山脊'
 if(journey&&port>=0)goal.textContent='前往'+isleNames[port]+' · '+Math.round(hypot(x-havens[port][0],z-havens[port][1]))+' 米'
 }
 if(!busy&&!flight?.air&&panel.hidden){
 if(region===1&&abs(x)<3.5&&z<=-56&&z> -59)visit(2)
 else if(ocean&&z<=-370)visit(3)
 else if(atShrine&&journey&&hypot(x,z+42)<.4){cancelRoute();say('狮王圣坛 · 旅途圆满');tone(523,784,1046)}
 }}

const particles=new T.BufferGeometry(),dust=new Float32Array(620*3),starts=Array.from(dust,()=>rand())
particles.setAttribute('position',new T.BufferAttribute(dust,3))
const motes=new T.Points(particles,new T.PointsMaterial({map:haze,transparent:true,depthWrite:false,size:.14,blending:T.AdditiveBlending}));motes.frustumCulled=false;S.add(motes)
let lantern=new T.PointLight(0xffc578,18,9);ice.add(lantern)
let x=-.95,z=8,world=0,got=false,ring=2,target=null,jump=0,busy=false,prev=0,clock=0,timer,audio,enabled=false,yaw=0,pitch=.123,dist=6.04
try{got=localStorage.getItem('wood.narnia.found')==='yes'}catch{}
function near(){return world?hypot(x-.42,z-.52)<2:hypot(x,z)<4.55}
function side(){return !world&&pools.slice(1).some(([u,v,r])=>hypot(x-u,z-v)<r+1.25)}
function environment(){
 boat.visible=false;for(let p of lands.slice(1))p.visible=false
 woods.visible=swirl.visible=!world;ice.visible=!!world;scroll.visible=!!world&&!got
 S.background=new T.Color(world?0xffd3c3:0xd2ede5);S.fog=new T.FogExp2(world?0x7e98ae:0xb0b9a4,world?.0068:.009)
 motes.material.color.set(world?0xffffff:0xffea86)
 light.color.set(world?0xabcdee:0xffdaa0);light.intensity=world?1.13:2.93
 light.position.set(9,18,world?6:-8)
 ambient.color.set(world?0xc1ceff:0xfff9e9);ambient.groundColor.set(world?0x8064ca:0x608080);ambient.intensity=world?1.63:1.42
 loc.textContent=world?'纳尼亚 · 雪松林':'世界之间的树林'
}
environment()
function say(s){note.textContent=s;note.hidden=false;clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,2400)}
function tone(...ns){if(!enabled)return;ns.forEach((n,i)=>{let a=audio.createOscillator(),b=audio.createGain(),t=audio.currentTime+i*.13;a.frequency.value=n;b.gain.setValueAtTime(.07,t);b.gain.exponentialRampToValueAtTime(.0001,t+1.4);a.connect(b).connect(audio.destination);a.start(t);a.stop(t+1.5)})}
sound.onclick=()=>{audio??=new AudioContext;audio.resume();enabled=!enabled;waves.setAttribute('d',enabled?'M17 8q4 4 0 8m3-11q7 7 0 14':'M17 9l6 6m0-6-6 6');tone(523,784);say(enabled?'音效已开启':'音效已关闭')}
function modal(title,html){keys.clear();cancelRoute();panel.hidden=false;$('h2').textContent=title;info.innerHTML=html}
help.onclick=()=>modal('旅行者指南','<p>用 WASD 或方向键移动，拖动屏幕旋转视角，滚轮缩放。点击地面或标记也可移动。空格跳跃，E 互动。WASD 或方向键配合空格可跳上桌子、越过矮栏或从塔顶跃下。落到城外后可点「返回路灯」。</p><p>两枚戒指由异界尘土制成。戴上绿戒（2），靠近中央水池后跳入。在水池边停下按空格或 E 可传送。按 1 或点击黄戒，从各地返回树林。按 J 打开远行，前往沙漠和群岛。</p><p>过桥即可进城，按 G 选择城内目的地。在大厅沿红毯上楼，直穿回廊进入星冠高塔。塔内 W 上行，S 下行，A / D 调整内外侧位置，拖动环视，F 切换第一人称。</p><p>在路灯下按 E 拾取地图，之后按 M 随时查看。点击地图可添加标记，选中标记可改名或删除。左后方琥珀池通往英国。进入老宅，沿红毯上楼，按 E 打开衣柜，走进雪光。在雪林入口可穿回衣柜。</p>')
function mapView(){
 if(!got)return say('地图藏在纳尼亚的路灯下')
 modal('纳尼亚世界地图','');showAtlas(info);let launch=document.createElement('button');launch.className='travelFromAtlas';launch.textContent='远行 · 选择地区';launch.onclick=travelMenu;info.querySelector('aside').append(launch)
}
mapBtn.onclick=mapView
$('#close').onclick=()=>panel.hidden=true
panel.onclick=e=>{if(e.target===panel)panel.hidden=true}
function select(r){if(busy)return;ring=r;green.setAttribute('aria-pressed',r==2);yellow.setAttribute('aria-pressed',r==1);tone(r==1?659:523,988);say(r==1?'黄戒 · 返回树林':'绿戒 · 进入异界')}
green.onclick=()=>select(2);yellow.onclick=()=>select(1)
function travel(toUK=false){onBridge=false;flight=null;cancelRoute();busy=true;target=null;keys.clear();note.hidden=true;pin.hidden=true;let u=x,v=z,start=performance.now();tone(392,523,784,1046)
 function step(now){let f=clamp((now-start)/970,0,1)
 if(!world){x=u*(1-f)-(toUK?8*f:0);z=v*(1-f)-(toUK?4*f:0);jump=sin(f*pi)*1.68-f**5*2;player.rotation.y=Math.atan2(u,v)}
 if(f>.53)flash.style.opacity=1
 if(f<1)return requestAnimationFrame(step)
 fromManor=false;if(toUK){jump=0;busy=false;select(1);visit(4);return}
 stair=null;roofWalk=false;upper=false;region=0;sailing=false;world=1-world;x=world?-1:-.95;z=world?6:8;jump=0;yaw=player.rotation.y=0;pitch=world?-.172:.123;environment()
 setTimeout(()=>{flash.style.opacity=0;busy=false;select(world?1:2);note.hidden=true},180)}
 requestAnimationFrame(step)}
function walkToGoal(){if(!world&&hypot(x,z)>10)return forestRoute(false);cancelRoute();target=world?[.42,.52]:[0,0]}
// Feet are measured in scene coordinates. Keep the pathfinder's conservative
// clearance for ordinary walking and use height-aware contacts during jumps.
let flight=null
const gravity=19,launch=8.52,footRadius=.31
function startJump(){
 if(flight?.air||busy)return
 let feet=flight?.y??(world?height(x,z,upper):woodFloor(x,z))
 const waypoint=target&&!auto?target:null
 cancelRoute();target=waypoint
 flight={y:feet,vy:launch,vx:0,vz:0,air:true,kind:flight?.kind||'',support:feet,peak:feet,climb:stair!==null}
 tone(330)
}
function highOutside(){return !!flight&&!flight.air&&['roof','snow','ice'].includes(flight.kind)}
function returnGate(){
 if(!highOutside())return
 flight=null;upper=false;roofWalk=false;stair=null;eyeView=false;cancelRoute();keys.clear()
 x=-1;z=6;yaw=player.rotation.y=0;pitch=-.12;shadow.visible=true;tone(523,784);say('已返回雪林路灯')
}
// A solid can be stood on, passed below, or can stop lateral movement.
// Apply the radius to the sides of obstacles, not the entire room.
function contacts(a,b,feet,allowance=.085){
 if(region)return eastHit(a,b,feet)
 let top=-Infinity,ceiling=Infinity,blocked=false,kind='',stepIndex=null
 function surfaceAt(h,name){
 if(h>top&&h<=feet+allowance){top=h;kind=name}}
 function volume(bottom,h,name){
 if(h<=feet+allowance)surfaceAt(h,name)
 else if(bottom>=feet+1.97)ceiling=Math.min(ceiling,bottom)
 else blocked=true}
 const w=abs(a),r=hypot(a,b-axis),p=footRadius
 if(!world){
 let h=valleyFloor(a,b)
 if(h>feet+allowance+.04)blocked=true
 surfaceAt(h,'woods')
 if(onSpan(a,b)){
 let soffit=4.92-2.95*(abs(a)/5.5)**2
 if(abs(a)<5.1)volume(Math.max(soffit,h+2.15),bridgeY,'span')
 else if(feet>=bridgeY-allowance)surfaceAt(bridgeY,'span')
 else if(abs(a)<14.6)blocked=true}
 if(feet>=bridgeY-.1&&onSpan(a,b))return {top,blocked,ceiling,kind}
 if(hypot(a,b)>155)blocked=true
 for(let [u,v,d] of blocks[0]){
 let sep=hypot(a-u,b-v)
 if(d>1.8&&d<3.1){if(sep<d-.18)blocked=true;else if(sep<d+.52)volume(-1,.34,'rim')}
 else if(sep<d+p)blocked=true}
 return {top,blocked,ceiling,kind}}
 if(w>195||b< -240||b>150)blocked=true
 if(hinterland(a,b)){
 let h=snowWalk(a,b)
 if(h>feet+allowance+.17)blocked=true
 surfaceAt(h,'floor')
 if(b> -12)for(let [u,v,d] of blocks[1])if(hypot(a-u,b-v)<d+p)blocked=true
 if(b<-9&&b>-35&&abs(w-15)<1.1&&abs((b+12)/4.5-Math.round((b+12)/4.5))<.225)blocked=true
 return {top,blocked,ceiling,kind}}
 surfaceAt(-7,'snow')
 if(w<62&&b> -62&&b<62){
 let baseHeight=b>=-9?0:b<=-11?-6:(b+9)*3
 surfaceAt(baseHeight,b> -9&&hypot(a,Math.max(0,b))<23?'floor':'snow')}
 if(b< -9&&b> -35)surfaceAt(-4.25,'ice')
 if(b> -12)for(let [u,v,d] of blocks[1])if(hypot(a-u,b-v)<d+p)volume(-7,u===1.45?4.1:9,'snow')
 if(b<=-9.98&&b>=-34.2&&w<4.56){
 let h=clamp((-10-b)/8,0,3)
 if(w<4.23)volume(h-.86,h,'floor')
 if(w>=3.61-p&&w<4.29+p)volume(h-.78,h+1.24,'rail')}
 if(b<=-29.1&&b> -34&&abs(w-18)<4.2){
 volume(8.42,9,'floor')
 if(b< -33.95||b> -29.84||abs(w-18)>3.4)volume(9,10.17,'rail')}
 if(b<=-33.78&&b>=-86.32&&w<24.32){
 volume(-5.31,3,'floor')
 if(w>=12&&w<24){
 volume(8.64,9,'upper')
 volume(14.9,15.21,'roof')
 for(let tz of [-39,-81]){
 let dr=hypot(w-18,b-tz)
 if(dr<6.2)volume(15,3+(tz===-39?17:21)+Math.max(0,6.2-dr)*1.7,'roof')}
 }else if(w<12){
 if(b< -79)volume(8.62,9,'upper')
 if(w<=3.07&&b<=-69&&b>=-79)volume(3,3+(-69-b)*.6,'floor')}
 }
 if(w<12.33&&b<=-55.15&&b>=-86.86){
 let h=25.86-.629*w
 volume(h-.67,h,'roof')
 if((b< -85.7||b> -56.32)&&feet>15&&feet<h-.08)blocked=true}
 if(b<=-85.91&&b>axis+6&&w<2.24){
 volume(8.44,9,'upper')
 if(w>1.69)volume(8.7,10,'rail')}
 if(b< -28&&b> -87.5){
 for(let [l,h,n,s,lo,hi] of solids){
 if(a<l-p||a>h+p||b<n-p||b>s+p)continue
 let mid=(l+h)/2,d=(n+s)/2,name='wall',y=hi+3
 if(hi===1&&lo===0){name='table';y=4.03}
 if(hi===1.12){if(hypot(a-mid,b-d)>1.84+p)continue;name='table';y=4.09}
 if(hi-lo===1.3||Math.abs(hi-lo-1.3)<.001){name='table';y=4.09+lo}
 if(hi===.9){name='ledge';y=3.744;if(hypot(a-mid,b-d)<.86)volume(3.65,6.9,'tree')}
 if(hi===7&&lo===0){
 name='rail';y=d===-74?4.12+clamp((-69-b)*.6,0,6):10.06}
 volume(3+lo,y,name)}
 }
 if(r<8.33&&b< -86.5){
 if(feet>deck-2||roofWalk){
 if(r>7.04)volume(deck-.75,deck+1.27,'rim')
 if(r<2.93||a>=0||b-axis<a)surfaceAt(deck,'deck')
 else{
 let angle=(Math.atan2(a,b-axis)+tau)%tau
 stepIndex=topStep-steps+angle*steps/tau
 surfaceAt(9+rise*stepIndex+.095,'spiral')}
 }else if(w<1.88&&b>axis+4.65&&feet<13)surfaceAt(9,'upper')
 else blocked=true}
 return {top,blocked,ceiling,kind,stepIndex}
}
function landAt(hit){
 if(region){flight=null;return}
 let f=flight
 if(f.air&&f.peak-hit.top>3.5)tone(196,294)
 f.y=hit.top;f.vy=0;f.air=false;f.kind=hit.kind;f.vx=f.vz=0
 if(hit.kind==='deck'&&onRoof(x,z)){roofWalk=true;flight=null;return}
 if(hit.kind==='spiral'){
 roofWalk=false;stair=hit.stepIndex;stairRadius=clamp(hypot(x,z-axis),3.65,6.34);faceUp=-1;viewBias=0;towerPlace();flight=null;return}
 if(!world){onBridge=hit.kind==='span';if(onBridge||hit.kind==='woods')flight=null;return}
 if(hit.top<deck-2)roofWalk=false
 if(hit.kind==='upper'||hit.kind==='floor'){
 let level=!hinterland(x,z)&&hit.top>=8.99
 // The walking controller uses slightly wider clearance. Reconcile this
 // small difference on landing so the player can immediately walk or navigate.
 if(nextFloor(x,z,level)<0){
 let found=false
 for(let radius=.04;radius<=.43&&!found;radius+=.04)for(let j=0;j<16;j++){
 let a=x+radius*sin(tau*j/16),b=z+radius*cos(tau*j/16)
 if(nextFloor(a,b,level)>=0&&abs(height(a,b,level)-hit.top)<.26&&!contacts(a,b,hit.top).blocked){
 x=a;z=b;found=true;break}}
 }
 if(nextFloor(x,z,level)>=0&&Math.abs(height(x,z,level)-hit.top)<.26){
 upper=level;flight=null;return}}
 upper=hit.top>=8.99&&hit.top<13
}
function advanceFlight(dt,u,v,dx,dz){
 let f=flight
 if(f.climb){
 let moved=climb(dt,dx,dz)
 f.vy-=gravity*dt;f.y+=(f.vy+gravity*dt*.5)*dt
 let h=height(x,z,upper)
 f.support=h
 if(f.y<=h||stair===null)flight=null
 return moved}
 let norm=hypot(u,v)
 if(norm<.05){u=v=0;target=null}
 else {u/=norm;v/=norm}
 let speed=world?5.65:4.25
 if(f.air){
 let blend=Math.min(1,dt*(norm>.05?22:9))
 f.vx+=(u*speed-f.vx)*blend;f.vz+=(v*speed-f.vz)*blend
 }else {f.vx=u*speed;f.vz=v*speed}
 let ox=x,oz=z
 let n=Math.max(1,Math.ceil(dt/.008)),s=dt/n
 for(let i=0;i<n&&flight;i++){
 let a=x+f.vx*s,b=z+f.vz*s
 let pad=f.air?.035:.21
 if(!contacts(a,z,f.y,pad).blocked)x=a
 if(!contacts(x,b,f.y,pad).blocked)z=b
 let hit=contacts(x,z,f.y,pad)
 if(roofWalk&&hypot(x,z-axis)>8.34){roofWalk=false;eyeView=false}
 if(f.peak-f.y>3)upper=false
 let vy=f.vy-gravity*s,y=f.y+(f.vy+vy)*.5*s
 if(y+1.99>hit.ceiling&&vy>0){vy=0;y=hit.ceiling-1.99}
 f.peak=Math.max(f.peak,y);f.support=Number.isFinite(hit.top)?hit.top:(!world?valleyFloor(x,z):hit.top)
 if(y<=hit.top+.0001&&vy<=0){
 if(f.air||Math.abs(hit.top-f.y)>.001||hit.kind!==f.kind||hit.kind==='floor'||hit.kind==='upper'||hit.kind==='deck')landAt(hit)
 else f.y=hit.top
 }else{f.air=true;f.y=y;f.vy=vy}
 }
 let moved=hypot(x-ox,z-oz)>.0001
 if(moved){let ang=Math.atan2(ox-x,oz-z)-player.rotation.y;player.rotation.y+=Math.atan2(sin(ang),cos(ang))*Math.min(1,dt*16);clock+=dt*11}
 return moved
}
function action(space=false){
 if(busy||jump||flight?.air||!panel.hidden)return
 if(region&&!space)return eastAction()
 if(britainPool()&&(!space||!keys.size)){if(ring===2)return travel(true);return say('戴上绿戒，再跳入琥珀池')}
 if(side()&&!space)return say('这座水池尚未开启')
 if(!world&&near()&&(!space||!keys.size&&ring==2)){if(ring==2)return travel();return say('戴上绿戒，再跳入水池')}
 if(world&&!region&&fromManor&&hypot(x+1,z-6)<1.6&&!space)return visit(4,3)
 if(world&&!region&&!got&&near()&&!space){got=true;try{localStorage.setItem("wood.narnia.found","yes")}catch{}scroll.visible=false;tone(659,784,988);return mapView()}
 if(!space){if(world)return castleAction();return walkToGoal()}
 startJump()}
leapButton.onclick=()=>{if(britainPool())action(true);else if(!world&&near())startJump();else action(true)}
act.onclick=()=>region?eastAction():flight&&!highOutside()?action(true):world?castleAction():action()
yellow.onclick=()=>{select(1);if(world&&!busy&&!jump&&!flight?.air)travel()}
ukPin.onclick=seek19
pin.onclick=()=>{if(region)return eastAction();if(!busy){if(near())action();else walkToGoal()}}
window.onkeydown=e=>{if(e.target?.tagName==='INPUT')return;let k=e.key.toLowerCase();if(k===' '||k.startsWith('arrow'))e.preventDefault();if(e.repeat||busy)return;if(!panel.hidden){if(['escape','m','e'].includes(k))panel.hidden=true;return}
if(flight?.air&&['g','e','1'].includes(k))return;if(k=='f'&&(stair!==null||roofWalk)){eyeView=!eyeView;return}if(k=='j')travelMenu();else if(k=='m')mapView();else if(k=='g'&&world)region?travelMenu():routes();else if(k=="1")yellow.click();else if(k=="2")select(2);else if(k==' '||k=='e')action(k==' ');else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);let fp=eyeView;cancelRoute();eyeView=fp}}
window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=()=>keys.clear()
let drag=null,ray=new T.Raycaster(),plane=new T.Plane(up,0)
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
c.onpointermove=e=>{if(!drag||busy)return;yaw=drag[2]-(e.clientX-drag[0])*.006;if(stair!==null)viewBias=yaw-stair*tau/steps+faceUp*2.08;pitch=clamp(drag[3]+(e.clientY-drag[1])*.005,-.76,1.06)}
c.onpointercancel=()=>drag=null
c.onpointerup=e=>{let d=drag;drag=null;if(!d||busy||hypot(e.clientX-d[0],e.clientY-d[1])>6)return
 if(stair!==null){towerButton();return}
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 plane.constant=-player.position.y;let v=ray.ray.intersectPlane(plane,V())
 if(region===4){
 let h=ray.intersectObjects(manorPick,false)[0]
 if(h)v=h.point
 if(inside19Click())return estateAction()
 function inside19Click(){return cabinet19()&&abs(e.clientX/innerWidth-.5)<.23&&e.clientY/innerHeight<.74}
 }else if(world&&region!==2&&stair===null&&!roofWalk&&!upper){
 let hit=ray.intersectObject(groundPick[region+1],false)[0]
 if(hit&&(region||alpine(hit.point.x,hit.point.z)||alpine(x,z)))v=hit.point}
 if(region===2){
 let hit=ray.intersectObjects(coastMeshes,false).find(o=>o.point.y>.08)
 let seaHit=ray.ray.intersectPlane(new T.Plane(up,0),V())
 v=hit&&(!seaHit||hit.distance<seaHit.distanceTo(cam.position))?hit.point:seaHit
 if(v){v.x=clamp(v.x,-310,310);v.z=clamp(v.z,-374,97)}}
 if(!world){
 let hit=ray.intersectObject(meadow,false)[0]
 if(hit)v=hit.point
 let deckPoint=ray.ray.intersectPlane(new T.Plane(up,-bridgeY),V())
 if(deckPoint&&onSpan(deckPoint.x,deckPoint.z)&&cam.position.y>bridgeY&&(!hit||deckPoint.distanceTo(cam.position)<hit.distance))v=deckPoint}
 if(!v)return
 if(!world&&hypot(v.x+8,v.z+4)<2.67)return seek19()
 if(!world&&hypot(v.x,v.z)<3.2||world&&!region&&!got&&hypot(v.x-.42,v.z-.52)<1){pin.onclick();return}cancelRoute();target=[v.x,v.z]}
c.onwheel=e=>dist=clamp(dist+e.deltaY*.005,3.7,8.5)
let upper=false,trail=[],auto=false
// Ascent is parametrized by unwrapped angle. W/S follow the helix independently of camera yaw.
let eyeView=false;let stair=null,roofWalk=false,climbing=0,entryRoute=false,stairRadius=5.1,viewBias=0,faceUp=1,fromTower=null,returning=false
const stairZ=axis+5.1
function towerPlace(){
 let a=tau*stair/steps
 x=sin(a)*stairRadius;z=axis+cos(a)*stairRadius
 player.rotation.y=a-faceUp*pi/2
}
function startTower(){
 let guided=entryRoute;cancelRoute();stair=0;stairRadius=5.1;faceUp=1;viewBias=0;towerPlace()
 climbing=guided?1:0;pitch=.026
 say('螺旋石阶 · W 上行，S 下行，拖动环视')
}
function goTower(){
 if(stair!==null){climbing=1;faceUp=1;return}
 if(roofWalk)return
 navigate(0,-90,1)
 if(auto){trail.push([0,stairZ]);entryRoute=true}
}
function requestDescent(){
 cancelRoute()
 if(roofWalk){returning=abs(x)<.64&&z>=axis?2:1;return}
 climbing=-1;faceUp=-1;viewBias=0
}
function offTower(){eyeView=false;
 let next=fromTower
 stair=null;climbing=0;faceUp=1;x=0;z=-90.48;yaw=pi;pitch=.08;player.rotation.y=pi
 keys.clear();navigate(0,-82,1)
 if(next)navigate(...next)
}
function climb(dt,dx,dz){
 let dir=-dz||climbing,prior=stair,oldRadius=stairRadius
 if(dir)faceUp=dir
 stairRadius=clamp(stairRadius+dx*dt*2.6,3.66,6.34)
 stair=clamp(prior+dir*dt*(climbing?9.8:8.2),0,topStep)
 if(stair<2||stair>topStep-2)stairRadius=5.1+(stairRadius-5.1)*Math.min(stair,topStep-stair)/2
 towerPlace()
 if(stair===0&&dir<0){offTower();return true}
 if(stair===topStep){
 stair=null;roofWalk=true;climbing=0;x=.04;z=stairZ;pitch=.19
 say('星冠观景台 · 距雪地 73 米');tone(523,659,784,1046)
 return true}
 const a=stair*tau/steps
 if(!drag){
 let aim=a-faceUp*2.08+viewBias
 yaw+=Math.atan2(sin(aim-yaw),cos(aim-yaw))*Math.min(1,dt*8)
 }
 let moved=prior!==stair||oldRadius!==stairRadius
 if(moved)clock+=dt*11
 return moved
}
function onRoof(a,b){
 let v=b-axis,r=hypot(a,v)
 return r<6.84&&(r<2.38||a>=0||v<a-.37)
}
function summit(dt,u,v){
 if(returning){
 if(returning===1&&hypot(x,z-axis)<.31)returning=2; if(returning===1){u=-x;v=axis-z}
 else {u=.08-x;v=stairZ-z}
 if(hypot(x-.08,z-stairZ)<.23){
 roofWalk=false;returning=false;stair=topStep;faceUp=-1;climbing=-1;stairRadius=5.1;viewBias=0;pitch=.14;towerPlace();return true}}
 let d=hypot(u,v);if(d<.035){target=null;return false}
 let k=Math.min(4.5*dt,d)/d,a=x+u*k,b=z+v*k
 if(onRoof(a,b)){x=a;z=b}
 else if(onRoof(a,z))x=a
 else if(onRoof(x,b))z=b
 else{target=null;return false}
 player.rotation.y=Math.atan2(-u,-v);clock+=dt*10;return true
}
// One graph layer for the forest, one for the span directly above it.
function forestRoute(bridge,gx=0,gz=null){
 if(busy||flight)return
 cancelRoute()
 let goalZ=gz??(bridge?-19:4),cache=new Map()
 let index=new Map()
 for(let [a,b,r] of blocks[0]){let w=Math.ceil(r+.68)
 for(let u=Math.round(a)-w;u<=Math.round(a)+w;u++)for(let v=Math.round(b)-w;v<=Math.round(b)+w;v++)
 if(hypot(a-u,b-v)<r+.68)index.set(u*512+v,true)}
 function free(a,b){
 let key=a*512+b
 if(!cache.has(key))cache.set(key,!(onSpan(a,b)&&abs(a)>4&&abs(a)<16)&&hypot(a,b)<155&&!index.has(key))
 return cache.get(key)}
 let start=[Math.round(x),Math.round(z),onBridge,null],q=[start],seen=new Set()
 for(let j=0;j<q.length;j++){
 let node=q[j], [a,b,high]=node
 if(a===gx&&b===goalZ&&high===bridge){
 let path=[]
 while(node[3]){path.push(node.slice(0,2));node=node[3]}
 trail=path.reverse();target=trail.shift();auto=!!target;return}
 for(let [du,dv] of [[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]){
 let u=a+du,v=b+dv,top=onSpan(u,v)&&(high||abs(u)>=17)
 if(high&&!top&&abs(u)<17||!top&&!free(u,v))continue
 if(du&&dv&&!top&&(!free(a,v)||!free(u,b)))continue
 let key=u*512+v+(top?200000:0)
 if(seen.has(key))continue
 seen.add(key);q.push([u,v,top,q[j]])}}
 say('请向空地移动几步，再试一次')
}
function towerButton(){if(flight)return;if(!world)return auto?cancelRoute():forestRoute(!onBridge);
 if(climbing||returning||entryRoute){cancelRoute();return}
 if(roofWalk)return requestDescent()
 if(stair!==null){viewBias=0;climbing=faceUp;return}
 goTower()
}
towerGo.onclick=()=>region===2?chart():towerButton()
towerBack.onclick=()=>{if(!world)return seek19();if(fromManor&&!region&&stair===null)return visit(4,3);if(stair!==null){cancelRoute();faceUp*=-1;viewBias=0;climbing=faceUp}}

function height(a,b,upstairs){
 if(region)return eastFloor(a,b)
 if(stair!==null)return 9+stair*rise+.095
 if(roofWalk)return deck
 if(!upstairs&&hinterland(a,b))return snowWalk(a,b)
 if(upstairs&&abs(a)>12)return 9; if(b>-34)return clamp((-10-b)/8,0,3)
 if(abs(a)<=3.04&&b<=-69)return 3+clamp((-69-b)*.6,0,6)
 return upstairs?9:3
}
function obstruct(a,b,y,pad,head){
 for(let [l,r,n,s,lo,hi] of solids)if(a>=l-pad&&a<=r+pad&&b>=n-pad&&b<=s+pad&&y+head>lo&&y<hi-.01)return true
 return false
}
function nextFloor(a,b,level){
 if(!level&&hinterland(a,b)){
 if(abs(a)>195||b< -240||b>150)return -1
 if(b> -12)for(let [u,v,r] of blocks[1])if(hypot(a-u,b-v)<r+.47)return -1
 if(b<-9&&b>-35&&abs(abs(a)-15)<1.1&&abs((b+12)/4.5-Math.round((b+12)/4.5))<.225)return -1
 return 0}
 if(b< -85.1&&(!level||abs(a)>1.39||b< -91.2))return -1; if(b>23||abs(a)>24.55)return -1

 if(level&&abs(a)>12&&b> -34.93){
 if(b> -30||abs(abs(a)-18)>(b> -33.08?3.28:1.19))return -1
 }else if(b< -9.8&&b> -34.93&&abs(a)>3.07)return -1
 if(b<=-69&&abs(a)<3)level=b<=-79?1:0
 if(b< -79&&abs(a)<12&&!level)return -1
 if(level&&abs(a)<12&&b> -79)return -1
 if(b< -33&&obstruct(a,b,height(a,b,level)-3,.48,2.16))return -1
 if(b> -12)for(let [u,v,r] of blocks[1])if(hypot(a-u,b-v)<r+.47)return -1
 return +level
}
function groundLabel(a,b){return snowWalk(a,b)>32?'霜冠山脊':b< -88?'北境雪谷':b< -10?'冰河峡谷':'雪松林'}
function locationName(){
 if(flight?.air&&flight.peak-flight.y>3)return '空中'
 if(highOutside())return flight.kind==='roof'?'城堡屋顶':flight.kind==='ice'?'冰河':'城外雪原'
 if(alpine(x,z))return groundLabel(x,z)
 if(roofWalk)return '星冠观景台'
 if(stair!==null)return '星冠高塔 · '+Math.round(9+rise*stair)+' 米'
 if(z< -85)return '星冠高塔入口'
 if(upper&&z> -34)return x<0?'西塔观景台':'东塔观景台';if(z> -10)return '雪松林'
 if(z> -34)return '长桥'
 if(abs(x)<12)return z> -56?'城堡庭院':z> -69||abs(x)>3&&!upper?'星辉大厅':upper?'国王回廊':'中央阶梯'
 return (x<0?'西':'东')+(z> -44?'南塔':z< -76?'北塔':upper?'翼长廊':x<0?'翼藏书室':'翼宴会厅')+(upper?' · 二层':'')
}
function cancelRoute(){journey=false;eyeView=false;climbing=0;entryRoute=false;returning=false;fromTower=null;trail=[];target=null;auto=false}
function navigate(gx,gz,floor=0){
 if(roofWalk||stair!==null){requestDescent();fromTower=[gx,gz,floor];return}
 cancelRoute()
 // Each search node represents a walkable position and the storey underfoot.
 let q=[],seen=new Set(),best=null,cost=Infinity
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 let a=Math.round(x)+i,b=Math.round(z)+j,f=nextFloor(a,b,upper)
 if(f>=0&&hypot(x-a,z-b)<1.38&&nextFloor((a+x)/2,(b+z)/2,upper)>=0)q.push([a,b,f,null])}
 for(let k=0;k<q.length;k++){
 let node=q[k],[a,b,f]=node,key=(b+250)*1000+a+200+f*420
 if(seen.has(key))continue
 seen.add(key)
 let d=hypot(gx-a,gz-b)+(floor===f?0:100)
 if(d<cost){best=node;cost=d;if(d<.51)break}
 for(let [u,v] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
 if(!hinterland(x,z)&&!hinterland(gx,gz)&&hinterland(a+u,b+v))continue
 let l=nextFloor(a+u,b+v,f)
 if(l<0||seen.has((b+v+250)*1000+a+u+200+l*420))continue
 if(u&&v&&(nextFloor(a+u,b,f)<0||nextFloor(a,b+v,f)<0))continue
 q.push([a+u,b+v,l,node])}
 }
 if(!best||cost>2.3)return say('这里没有可通行的路线')
 for(let node=best;node;node=node[3])trail.push(node.slice(0,2))
 trail.reverse();target=trail.shift();auto=true
}
const destinations=[['城堡庭院',0,-48],['星辉大厅',0,-65],['西翼藏书室',-18,-56],['东翼宴会厅',15,-55],['二层回廊',0,-82,1],['西南塔观景台',-18,-31,1],['东南塔观景台',18,-31,1],['西北塔',-18,-81,1],['东北塔',18,-81,1],['返回路灯',0,1]]
function routes(){
 if(flight)return say('回到平地后可使用导览')
 modal('城堡导览','<div class="routes">'+destinations.map(([name])=>'<button>'+name+'</button>').join('')+'</div><p>选择目的地后自动步行。按方向键或 WASD 可随时接手。按 1 返回树林。</p>')
 let extra=document.createElement('button');extra.textContent='星冠高塔 · 登顶';extra.style.gridColumn='1/-1'
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{panel.hidden=true;navigate(...destinations[i].slice(1))})
 if(!roofWalk){extra.onclick=()=>{panel.hidden=true;goTower()};info.querySelector('.routes').prepend(extra)}}
function castleAction(){
 if(world&&!region&&!flight&&!auto&&alpine(x,z))return navigate(0,1)
 if(flight?.air)return
 if(highOutside())return returnGate()
 if(flight)return say('走下障碍物后可使用导览')
 if(stair!==null||roofWalk)return towerButton()
 if(auto){cancelRoute();return}
 if(!got&&near()){action();return}
 if(z> -35&&!upper)navigate(0,-64)
 else routes()
}
function move(dt){
 if(busy||!panel.hidden)return false
 let has=(a,b)=>+(keys.has(a)||keys.has(b)),dx=has('d','arrowright')-has('a','arrowleft'),dz=has('s','arrowdown')-has('w','arrowup')
 let u=cos(yaw)*dx+sin(yaw)*dz,v=cos(yaw)*dz-sin(yaw)*dx
 if(region)return moveEast(dt,u,v)
 if(flight){
 if(target){u=target[0]-x;v=target[1]-z}
 return advanceFlight(dt,u,v,dx,dz)}
 if(stair!==null)return climb(dt,dx,dz)
 if(target){u=target[0]-x;v=target[1]-z}
 if(roofWalk)return summit(dt,u,v)
 if(world&&upper&&z<=-90.72&&(v<0||entryRoute)){startTower();return true}
 let d=hypot(u,v);if(d<.024){target=trail.shift()||null;if(!target){
 if(auto&&world&&hypot(x-98,z-3)<1){yaw=1.09;pitch=.36;say('霜冠山脊 · 西望城堡')}
 auto=false}return false}
 let k=Math.min(dt*(world?5.65:4.25),d)/d,a=x+u*k,b=z+v*k
 if(!world){
 let l=hypot(a,b);if(l>155){a*=155/l;b*=155/l}
 if(onBridge&&!onSpan(a,b)){
 onBridge=false
 if(valleyFloor(a,b)<bridgeY-.22)flight={y:bridgeY,vy:0,vx:u*k/dt,vz:v*k/dt,air:true,kind:'span',support:0,peak:bridgeY}}
 if(!onBridge&&onSpan(a,b)&&valleyFloor(a,b)>bridgeY-.18)onBridge=true
 if(!onBridge&&onSpan(a,b)&&abs(a)>4.58&&abs(a)<15.7){
 if(!onSpan(x,b)||abs(x)<4.58||abs(x)>15.7)a=x
 else b=z}
 if(!onBridge)
 for(let [cx,cz,r] of blocks[0]){let h=hypot(a-cx,b-cz);if(h<r+.47&&h>0){a=cx+(a-cx)*(r+.47)/h;b=cz+(b-cz)*(r+.47)/h}}}
 else{
 let f=nextFloor(a,b,upper)
 if(f<0){if(nextFloor(a,z,upper)>=0)b=z;else if(nextFloor(x,b,upper)>=0)a=x;else{cancelRoute();return false}f=nextFloor(a,b,upper)}
 upper=!!f
 }
 if(hypot(a-x,b-z)<.001){cancelRoute();return false}
 let facing=Math.atan2(-u,-v),rot=facing-player.rotation.y
 if(auto&&!drag){
 let goal=trail[Math.min(3,trail.length-1)]||target
 let look=Math.atan2(x-goal[0],z-goal[1])-yaw
 yaw+=Math.atan2(sin(look),cos(look))*Math.min(1,dt*4)
 pitch+=((!world?.198:upper?.16:z< -66?.02:-.046)-pitch)*Math.min(1,dt*3)}
 player.rotation.y+=Math.atan2(sin(rot),cos(rot))*Math.min(1,dt*14)
 x=a;z=b;clock+=dt*(world?12:10);return true
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.82?66:54;cam.updateProjectionMatrix();R.setPixelRatio(Math.min(devicePixelRatio,innerWidth<920?1.25:1.55));R.setSize(innerWidth,innerHeight,false)}
window.onresize=resize;resize()
function draw(ms){
 skyClock.value=ms*.001;realmLight.value=world?region+1:0;winterBreeze.value=ms*.001;let t=ms*.001,dt=clamp(t-prev,0,.05);prev=t
 let moving=move(dt),step=moving&&!sailing?sin(clock):0
 let ground=flight?.y??(world?height(x,z,upper):woodFloor(x,z))
 let airtime=flight?.air?Math.min(1,Math.max(.18,(flight.y-flight.support)*1.55)):jump
 let falling=flight?.air&&flight.peak-flight.y>3
 shadow.visible=!flight?.air

 player.position.set(x,ground,z)
 if(world){light.target.position.set(x,ground,z);light.position.set(x+9,ground+18,z+6)}
 else{forestTime(t);breeze(t);light.target.position.set(x,ground,z);light.position.set(x+9,ground+18,z-8)}
 light.target.updateMatrixWorld()
 let inside=world&&!alpine(x,z)&&!falling&&!highOutside()&&!roofWalk&&ground<15&&(z< -56||z< -34&&abs(x)>12)
 if(world&&!region){let area='纳尼亚 · '+locationName();if(loc.textContent!==area)loc.textContent=area
 ambient.color.set(inside?0xffead1:0x97b6d5);ambient.groundColor.set(inside?0xb89782:0x465879);ambient.intensity=inside?2.23:1.35;warm.intensity=45+1.21*sin(t*4.23)+.94*sin(7*t)
 lantern.intensity=inside?25:0;lantern.position.set(x,ground+3.3,z-.8)
 motes.visible=!inside;motes.position.set(x,ground,z)}
 else{motes.visible=true;motes.position.set(x,ground,z)}
 base.position.y=jump+abs(step)*.083+.012*sin(t*2.6)
 ripple(t,moving||!!flight?.air)
 for(let i=0;i<2;i++){let phase=clock+i*pi,dir=i?-1:1
 let bend=moving?.83*Math.max(0,-cos(phase)):.095
 knees[i].rotation.x=-bend-.55*airtime
 legs[i].rotation.x=.555*dir*step+bend*.46+airtime*(i?.32:.97)
 elbows[i].rotation.x=.265+(moving?.46:0)+airtime*.44}
 body.rotation.y=-.106*step;head.rotation.y=-.052*step+.032*sin(t*1.45)
 arms[0].rotation.x=-.52*step;arms[1].rotation.x=.52*step
 cloak.rotation.x=-(moving?.28:.053)+.055*sin(t*4)-airtime*.16
 swirl.rotation.y=t*.22;scroll.position.y=.3+.085*sin(t*3);scroll.rotation.y=.34*t
 for(let m of waters)m.uniforms.time.value=t
 for(let i=0;i<dust.length;i+=3){dust[i]=starts[i]*29-14.5+.4*sin(i+t);dust[i+1]=((starts[i+1]+t*(world?-.105:.037))%1+1)%1*9;dust[i+2]=starts[i+2]*29-14.5}particles.attributes.position.needsUpdate=true
 let cameraPitch=falling&&!drag?Math.max(.48,pitch):pitch;let back=dist*cos(cameraPitch),sx=sin(yaw),sz=cos(yaw)
 for(let [a,b,r] of (region?objects[region]:blocks[world])){if(!world&&r>1.9||region===2&&abs(a-x)>r+11)continue;let l=(a-x)*sx+(b-z)*sz,off=abs((a-x)*sz-(b-z)*sx);if(l>0&&l<back+r&&off<r+.38)back=Math.min(back,Math.max(1.22,l-r-.42))}
 let focus=1.75+Math.max(0,jump)*.3
 focus+=ground
 if(world&&region!==2&&(region||alpine(x,z))){
 for(let d=.4;d<back;d+=.19){
 let a=x+sx*d,b=z+sz*d
 if((region?eastFloor(a,b):snowWalk(a,b))+.31>focus+d*Math.tan(cameraPitch)){back=Math.max(.44,d-.22);break}}}
 if(region===2){
 for(let d=.46;d<back;d+=.24)if(shore(x+sx*d,z+sz*d)+.46>focus+d*Math.tan(cameraPitch)){back=Math.max(.51,d-.27);break}}
 if(!world){
 for(let d=.5;d<back;d+=.2){
 let a=x+sx*d,b=z+sz*d,h=focus+d*Math.tan(cameraPitch)
 if(h<valleyFloor(a,b)+.38||onSpan(a,b)&&h>5.15&&h<6.75){back=Math.max(.38,d-.25);break}}}
 let offset=cam.aspect>1.1?.83:.37
 if(region===4){
 let interior=hall19(x,z)
 offset=interior?.22:0
 if(interior)back=Math.min(back,4.17)
 for(let d=.15;d<back;d+=.09){
 let a=x+sx*d,b=z+sz*d
 if(barrier19(a,b,.19)||interior&&b>.06&&abs(a)>1.13||interior&&b< -11.85&&focus+d*Math.tan(cameraPitch)<4.53){
 back=Math.max(.055,d-.18);offset=0;break}}
 }
 if(region===3){
 let wide=1-smoothRise(1,7,hypot(x,z-8))
 focus+=wide*.92
 offset+=wide*(cam.aspect>1.1?1.54:1.6)
 }
 if(region===3){
 light.position.set(x+14,ground+13,z-9)
 light.color.set(0xffe3ac);light.intensity=3.51;ambient.color.set(0xdbeeff);ambient.groundColor.set(0x927856);ambient.intensity=1.85
 tail16.rotation.y=.38*sin(1.21*t);mane16.rotation.z=.029*sin(t*1.4);mane16.rotation.y=.17+.15*sin(.61*t)
 }
 if(region===2&&z< -207&&z> -365){
 let strength=smoothRise(205,218,-z)*(1-smoothRise(327,365,-z))
 focus+=strength*.91
 back+=strength*3.43
 cameraPitch=Math.max(cameraPitch,-.234)
 }
 if(stair!==null){
 offset=0;back=Math.min(4.28,back)
 for(let d=.06;d<back;d+=.07){
 let r=hypot(x+sx*d,z-axis+sz*d)
 if(r>7.02||r<2.66||d*Math.tan(pitch)<-1.33||d*Math.tan(pitch)>4.15){back=d-.055;break}}
 }else if(roofWalk){offset=0;back=Math.min(back,5.6);if(pitch<0)back=Math.min(back,1.41/-Math.tan(pitch))}
 else if(world&&!region&&!alpine(x,z)&&z< -28&&ground<14&&!falling&&!highOutside()){
 offset=0
 for(let d=.12;d<back;d+=.11){
 let a=x+sx*d,b=z+sz*d,y=focus-3+d*Math.tan(pitch)
 if(b< -86&&b> -89&&abs(a)>1.86||obstruct(a,b,y,.23,.25)||abs(a)>11.7&&y>5.36&&y<6.22||abs(a)<12&&b< -78.85&&y>5.4&&y<6.22||abs(a)<3.3&&b< -69&&y<height(a,b,upper)-2.78){back=Math.max(.16,d-.18);break}}}
 if(world&&!region&&!alpine(x,z)&&!roofWalk&&stair===null&&z< -85&&ground<deck&&hypot(x,z-axis)>8.3){
 if(falling){
 // Follow the fall from the side if the tower would occlude the avatar.
 let ra=Math.atan2(x,z-axis),rel=Math.atan2(sin(yaw-ra),cos(yaw-ra))
 let nearWall=clamp((15-hypot(x,z-axis))/6,0,1)
 let angle=ra+rel*(1-nearWall*.62)
 sx=sin(angle);sz=cos(angle);offset=0
 }
 for(let d=.12;d<back;d+=.09)if(hypot(x+sx*d,z+sz*d-axis)<8.65){back=Math.max(.1,d-.11);offset=0;break}}
 if(eyeView&&(stair!==null||roofWalk)){back=.02;offset=0}base.visible=back>1.04
 cam.position.set(x+sx*back+sz*offset,focus+back*Math.tan(cameraPitch),z+sz*back-sx*offset);cam.lookAt(x+sz*offset*.48,focus,z-sx*offset*.48);cam.updateMatrixWorld();airDome.position.copy(cam.position)
 if(region){
 ukPin.hidden=true;passage(t)
 leapButton.disabled=busy||!!flight?.air
 $('#compass').firstChild.textContent=['N','NW','W','SW','S','SE','E','NE'][((Math.round(yaw*4/pi)%8)+8)%8]
 R.render(S,cam);requestAnimationFrame(draw);return}
 let uk=V(-8,1.4,-4).project(cam)
 ukPin.hidden=!!world||busy||uk.z>1||abs(uk.x)>.87||abs(uk.y)>.82||hypot(x+8,z+4)>32
 ukPin.style.left=(.5+.5*uk.x)*innerWidth+'px';ukPin.style.top=(.5-.5*uk.y)*innerHeight+'px'
 let marker=V(world?.42:0,world?1.05:1.26,world?.52:0).project(cam)
 pin.hidden=busy||hypot(x,z)>26||!!(world&&(got||z< -9))||marker.z>1||abs(marker.x)>.91||abs(marker.y)>.86
 pin.style.left=(.5+.5*marker.x)*innerWidth+'px';pin.style.top=(.5-.5*marker.y)*innerHeight+'px'
 let set=(el,s)=>{if(el.textContent!=s)el.textContent=s}
 set(pin.firstChild,world?'拾取地图':'纳尼亚')
 set($('#compass').firstChild,['N','NW','W','SW','S','SE','E','NE'][((Math.round(yaw*4/pi)%8)+8)%8])
 set(goal,world?auto?'自动步行中 · 方向键接手':upper||z< -34?'G 城堡导览 · 1 返回树林':got?'沿石桥进入城堡':'路灯下可拾取地图':side()?'水池尚未开启':near()?ring==2?'跳入水池，前往纳尼亚':'戴上绿戒进入异界':'靠近发光的水池')
 set(act,side()?'查看水池':world?auto?'停止步行':!got&&near()?'拾取地图':!upper&&z> -35?'走进城堡':'城堡导览':near()?'跳入水池':'前往水池')
 if(world&&alpine(x,z)&&!auto&&!flight){
 set(goal,'拖动环视 · 沿山脊探索');set(act,'返回路灯')}
 towerGo.hidden=!!flight||busy||roofWalk||stair!==null
 towerBack.hidden=stair===null||busy||!!flight
 if(!world){
 set(loc,z< -50&&abs(x)<45?'古城北门':ground>26?'云冠山巅':onBridge?'望星桥 · 子午星仪':onSpan(x,z)?'望星桥 · 下层拱廊':z< -26?'双瀑幽谷':ground>3?'远山林脊':'世界之间的树林')
 if(auto)set(goal,'循山径行走 · 点击地面接手')
 else if(onBridge)set(goal,'向北眺望双瀑 · 可跃下石桥')}
 set(towerGo,!world?auto?'停止步行':onBridge?'返回水池':'登望星桥':entryRoute?'停止步行':'登星冠高塔')
 set(towerBack,faceUp>0?'转身下楼':'转身上楼')
 if(stair!==null||roofWalk){
 set(goal,roofWalk?'拖动环视 · F 切换视角':'第 '+(Math.floor(stair/steps)+1)+' / 8 圈 · W 上 S 下 · F 视角')
 set(act,returning||climbing?'停下看景':roofWalk?'下高塔':faceUp>0?'自动上楼':'自动下楼')}
 leapButton.disabled=busy||!!flight?.air
 if(!world&&!busy&&!flight&&!auto){
 towerBack.hidden=false
 set(towerBack,britainPool()?'跳入琥珀池':'前往英国水池')
 if(britainPool()){set(goal,'琥珀池 · 英国乡间');set(act,'跳入琥珀池');towerBack.hidden=true}
 else if(!near()&&!side()&&!onBridge)set(goal,'中央 · 纳尼亚　左后方 · 英国')
 }
 if(world&&fromManor&&!busy&&!flight&&stair===null&&!roofWalk&&hypot(x+1,z-6)<4.7){
 towerBack.hidden=false;set(towerBack,'穿回衣柜')
 if(hypot(x+1,z-6)<1.6)set(goal,'向前走近路灯 · E 穿回衣柜')}
 if(flight?.air){set(goal,falling?'下落中 · 方向键调整落点':'空中可调整方向');set(act,falling?'下落中':'跳跃中')}
 else if(highOutside()){set(goal,'自由探索 · 1 返回树林');set(act,'返回路灯')}
 else if(flight){set(goal,flight.kind==='table'?'桌面 · 可再次起跳':'空格继续跳跃');set(act,'跳跃')}
 R.render(S,cam);requestAnimationFrame(draw)}
requestAnimationFrame(draw)
