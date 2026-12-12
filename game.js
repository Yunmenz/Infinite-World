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
const R=new T.WebGLRenderer({canvas:c,antialias:true}),S=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.055,230)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
const light=new T.DirectionalLight(0xffebba,2.25)
light.position.set(9,18,6);light.castShadow=true;light.shadow.mapSize.set(2048,2048)
Object.assign(light.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:55});light.shadow.normalBias=.026;light.shadow.bias=-.00035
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
const gold=0xffbd52,brass=0xb46b2e,cream=0xffecac,red=0xbb3033,leather=0x442537,armor=0x353f70
const arms=[],legs=[],knees=[],elbows=[],cloak=group(base,0,1.64,.16),head=group(base,0,1.73,0),body=group(base)
const ink=0x120e2d,steel=0x677da7,edge=0xbddfff,indigo=0x242556,azure=mat(0x5cffff,null,true)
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
function land(p,w){
 let geo=new T.PlaneGeometry(125,125,150,150);geo.rotateX(-pi/2)
 let at=geo.attributes.position,col=[]
 for(let i=0;i<at.count;i++){let x=at.getX(i),z=at.getZ(i),r=hypot(x,z),v=clamp((r-12)/11,0,1)*(w?1:.24)
 at.setY(i,v*(2.3+1.55*sin(x*.34)+1.3*cos(z*.45)+rand()*.65))
 if(w){at.setY(i,z< -11?-6:z< -9?(z+9)*3:0)}if(!w&&r>16)at.setY(i,at.getY(i)-Math.pow((r-16)*.235,2));geo.attributes.uv.setXY(i,x/5,z/5)
 let b=.86+.14*sin(x*1.36+z)*cos(z*.67);col.push(b,b,b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals()
 let m=new T.MeshLambertMaterial({map:w?null:grass,color:w?0xd1e5ff:0xffffff,vertexColors:true})
 if(!w)m.onBeforeCompile=s=>{s.uniforms.soil={value:dirt};s.fragmentShader='uniform sampler2D soil;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 q=vMapUv*5.;float f=abs(q.x+.4*sin(q.y*.85))+.22*sin(q.y*4.+q.x*5.);float path=min(f,abs(length(q)-3.34)*1.8);diffuseColor*=mix(texture2D(soil,vMapUv)*vec4(1.,1.16,1.2,1.),texture2D(map,vMapUv)*vec4(.79,1.16,1.23,1.),smoothstep(.58,1.68,path));
 float dapples=sin(q.x*2.9+sin(q.y*4.))+cos(q.y*3.7+q.x*2.)+.53*sin(q.x*8.-q.y*6.);
 diffuseColor.rgb*=mix(vec3(.53,.74,.79),vec3(1.38,1.29,1.),smoothstep(-1.2,.5,dapples));`)}
 mesh(p,geo,m,0,-.01,0).castShadow=false
}
land(woods,0);land(ice,1)
const panorama=tex('sky');panorama.wrapS=T.MirroredRepeatWrapping;panorama.wrapT=T.ClampToEdgeWrapping;panorama.repeat.set(4,1);panorama.offset.x=1.36
const sky=mesh(S,new T.CylinderGeometry(65,65,42,128,1,true),new T.MeshBasicMaterial({map:panorama,side:T.BackSide,fog:false}),0,0,0)
const leaves=['evergreen','sunlit','fern','daisy'].map(n=>{let m=new T.MeshBasicMaterial({map:tex(n),alphaTest:.39,side:T.DoubleSide});m.map.wrapS=m.map.wrapT=T.ClampToEdgeWrapping;return m})
const sheet=new T.PlaneGeometry()
function crown(p,k,x,y,z,w,h,a){
 let o=mesh(p,sheet,leaves[k],x,y,z,w,h,1);o.rotation.order='YXZ';o.rotation.y=a;o.rotation.x=(rand()-.5)*(k<2?1.1:.34);o.rotation.z=(rand()-.5)*.24;return o}
let timber=mat(0x856acc,bark),slate=mat(0xcfbafa,stone),moss=mat(0x84b96c,grass),snow=0xddeeff
let heartwood=mat(0xcfbaa3,bark),riverStone=mat(0xf1ffdb,stone)
function oak(x,z,s){
 let p=group(woods,x,0,z);p.scale.setScalar(s);p.rotation.y=rand()*tau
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
for(let j=0;j<27;j++){let a=j*2.4,r=15+rand()*13;if(cos(a)<-.77)continue;oak(sin(a)*r,cos(a)*r,.69+rand()*1.13)}
for(let j=0;j<42;j++){let a=j*2.4,r=11+rand()*9,h=.53+rand()**2*4.87,u=sin(a)*r,v=cos(a)*r;if(abs(u)<4.4)continue
 form(woods,riverStone,[[-.32,1.69,1.34,u,v],[.22*h,1.32,1.17,u+.25,v],[.67*h,.76,.82,u+.33,v],[h,.013,.018,u+.91,v-.2]],undefined,7)}
let glyph=mat(0xa3ffff,null,true),swirl=group(S),waters=[]
for(let [x,z,r] of pools){
 let p=group(woods,x,0,z);blocks[0].push([x,z,r-.14])
 let water=new T.ShaderMaterial({uniforms:{time:{value:0},live:{value:x===0?1:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float time,live;void main(){float a=atan(v.y,v.x),r=length(v),w=.038*sin(6.*a+time*1.4+9.*r)+.025*cos(9.*a-18.*r-time);float l=sin((r+w)*47.-time*3.);vec3 col=mix(vec3(.006,.12,.23),vec3(.01,1.,.89),.42+.29*cos(r*8.-time)+l*.15);col+=vec3(.4,.75,1.)*(pow(max(l,0.),9.)*.58+smoothstep(.87,1.,r)+pow(1.-r,5.));gl_FragColor=vec4(col*(.32+.68*live),1.);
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
batch(swirl);glow(woods,0x3bd5ff,0,.36,0,4.5)
let magic=new T.PointLight(0x3affee,19,6);magic.position.set(0,.65,0);woods.add(magic)
for(let j=0;j<28;j++){let a=j*.22;for(let k=0;k<2;k++)crown(woods,j%3?0:1,sin(a)*15.6,.29+rand()*.47,cos(a)*15.6,4.7,1.6+rand(),a+k*1.26)}
for(let i=0;i<1050;i++){
 let x=rand()*32-16,z=rand()*31-15
 if(abs(x)<1.18+.36*sin(z)||pools.some(([u,v,r])=>hypot(x-u,z-v)<r+.34))continue
 let h=.26+rand()**2*.84,a=rand()*tau
 if(abs(x)<2.2)h*=.63
 for(let j=0;j<3;j++)crown(woods,2,x,h*.43,z,h*1.32,h,a+j*pi/3)
 if(rand()<.167){crown(woods,3,x,h*.578,z,h*.929,h*1.31,a);crown(woods,3,x,h*.578,z,h*.929,h*1.31,a+pi*.5)}
}
for(let i=0;i<122;i++){let x=rand()*24-12,z=rand()*24-12;if(abs(x)<1.5||pools.some(([u,v,r])=>hypot(x-u,z-v)<r+.38))continue
 let h=.26+rand()*.88
 for(let j=0;j<7;j++){let a=j*2.39,w=.9+rand()*.36
 surface(woods,j%3?0x499944:0xa3ce4b,4,7,(u,v)=>{let width=(u-.5)*sin(pi*v)*h*.285,r=v*v*h*w*.766,dy=h*w*(v-.36*v**3)-abs(u-.5)*.09*h;return [x+cos(a)*width+sin(a)*r,dy,z+cos(a)*r-sin(a)*width]})}}
for(let i=0;i<100;i++){let a=i*2.4,r=7+rand()*27,x=sin(a)*r,z=cos(a)*r;if(z< -9||abs(x)<5.5)continue
 let p=group(ice,x,0,z),s=.74+rand()*1.34;p.scale.setScalar(s);blocks[1].push([x,z,s*.69]);cyl(p,timber,0,2,z*0,.12,.34,4)
 for(let j=0;j<5;j++){let r=1.85-j*.28;cyl(p,0x15425b,0,2.05+j,z*0,0,r,2.8,9);cyl(p,snow,0,2.32+j,0,0,r*.986,2.66,9)}
}
for(let i=0;i<32;i++){let a=i*2.4,x=sin(a)*76,z=cos(a)*76-29,h=9+rand()*16;if(hypot(x,z+96)<27)continue;cyl(ice,0x6477a3,x,h/2-2,z,0,12,h,7);cyl(ice,snow,x,h*.799-2,z,0,5.1,h*.41,7)}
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
let post=group(ice,1.45,0,0),metal=0x26233a;blocks[1].push([1.45,0,.39])
cyl(post,slate,0,.23,0,.44,.58,.46);cyl(post,metal,0,2.07,0,.086,.177,3.52)
for(let y of [.54,.78,2.91,3.63,3.83])cyl(post,gold,0,y,0,.19,.19,.09)
limb(post,metal,[0,3.58,0],[-1.2,3.88,0],.08,.067);limb(post,brass,[0,2.94,0],[-.84,3.82,0],.05,.06)
cyl(post,metal,-1,3.73,0,.04,.39,.43,6);cyl(post,mat(0xffec96,null,true),-1,3.22,0,.29,.21,.65,6);cyl(post,brass,-1,2.86,0,.28,.13,.14)
for(let j=0;j<6;j++){let a=tau*j/6;limb(post,metal,[-1+.21*sin(a),2.88,.21*cos(a)],[-1+.3*sin(a),3.55,.3*cos(a)],.026,.026)}
glow(post,0xffae41,-1,3.21,0,2.65)
let warm=new T.PointLight(0xffa441,42,8);warm.position.set(.45,2.74,0);ice.add(warm)
let scroll=group(S,.42,.26,.52)
box(scroll,0xffdb90,0,0,0,.63,.045,.41)
for(let s of [-1,1])cyl(scroll,gold,.295*s,0,0,.063,.063,.51).rotation.x=pi/2
blob(scroll,red,0,.031,0,.095,.031,.095);glow(scroll,0xffcb4b,0,.12,0,1.45)
// The axis of the observatory lies on the great hall's centreline.
const axis=-96,turns=8,steps=40,topStep=turns*steps,rise=.2,deck=9+topStep*rise
const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r]
const drum=group(ice,0,0,axis)
const valley=tex('valley')
valley.wrapS=T.MirroredRepeatWrapping;valley.wrapT=T.ClampToEdgeWrapping;valley.repeat.set(2,1)
const horizon=mesh(S,new T.SphereGeometry(143,88,54),new T.MeshBasicMaterial({map:valley,side:T.BackSide,fog:false}),0,0,0)
horizon.rotation.y=.44
const foothills=group(ice,0,0,axis)
block(foothills,snow,0,-8,0,286,2,268)
for(let i=0;i<450;i++){
 let a=i*2.4,r=18+rand()*99,u=r*sin(a),v=r*cos(a)
 if(v>0&&abs(u)<31)continue
 let h=3+rand()*9
 cyl(foothills,0x25495c,u,-7+.5*h,v,0,.29*h,h,7)
 cyl(foothills,0xbcd2f4,u,-7+.71*h,v,0,.19*h,.62*h,7)}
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

batch(ice);batch(woods)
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
const skyMaps=[null,...['dunes','ocean','haven'].map(name=>{let m=tex(name);m.wrapS=T.MirroredRepeatWrapping;m.wrapT=T.ClampToEdgeWrapping;m.repeat.set(3,1);return m})]
const daylight=mesh(S,new T.CylinderGeometry(130,130,142,128,1,true),new T.MeshBasicMaterial({side:T.BackSide,map:skyMaps[1],fog:false}),0,0,0)
daylight.visible=false;for(let p of lands.slice(1))p.visible=false
const passageTime={value:0},objects=[[],[],[],[]],isles=[[0,5,12],[-16,-22,11],[16,-37,12],[-6,-59,9],[33,-10,8],[-34,-50,7]]
let region=0,sailing=false,blessed=false,journey=false
try{blessed=localStorage.getItem('wood.east.crossed')==='yes'}catch{}
const sq=a=>a*a, hill=(a,b,u,v,r)=>Math.exp(-(sq(a-u)+sq(b-v))/sq(r))
function sandY(a,b){
 return .42*sin(.2*b)+.24*sin(.41*a+.18*b)+(.32+Math.min(1,abs(a)/18))*(1.25*cos(.126*a+.234*b)+.76*sin(.244*a-.13*b))-3.4*hill(a,b,-10,-23,6)}
function shore(a,b){
 let h=-3
 for(let [u,v,r] of isles){
 let dist=hypot(a-u,b-v)/r
 if(dist<1.5)h=Math.max(h,1.72-2.4*dist*dist+.22*cos(a*.74+b*.39)+.13*sin(b*1.6))}
 return h}
function pasture(a,b){return .036*(8-b)+.42*sin(b*.23)+.36*sin(a*.31+b*.25)+1.47*sq(sin(.12*a))*sin(.16*b)+4*hill(a,b,0,-42,11)}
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
 mesh(lands[id],geo,m,0,0,0).castShadow=false
}
terrain(1,160,-24,176);terrain(2,156,-35,196);terrain(3,152,-21,165)
function ob(id,u,v,r,h){objects[id].push([u,v,r,levels[id](u,v)+h])}
function palm(id,u,v,h){
 let p=group(lands[id],u,levels[id](u,v)-.15,v);p.rotation.y=rand()*tau
 ob(id,u,v,.46,h)
 for(let i=0;i<9;i++){let j=i/9,k=(i+1)/9
 limb(p,i%2?0x8f492a:0xb46a32,[j*j*1.1,j*h,0],[k*k*1.1,k*h,0],.36-.14*j,.3-.15*j,9)}
 for(let j=0;j<13;j++){let a=j*2.4,len=h*(.44+.28*rand()),upward=rand()*.68
 surface(p,[0x267533,0x559f39,0x88b438,0x197d52][j%4],4,13,(s,t)=>{
 let w=(s-.5)*len*.33*sin(t*pi)**.67*(Math.round(t*13)%2?.74:1)
 return [1.1+sin(a)*t*len+cos(a)*w,h+len*(.52*sin(pi*t)+t*(upward-.58))-.39*abs(w),cos(a)*t*len-sin(a)*w]})}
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
const oceanMaterial=new T.ShaderMaterial({uniforms:{t:passageTime},side:T.DoubleSide,
 vertexShader:`varying vec3 q;uniform float t;void main(){q=position;q.y+=.07*sin(q.x*1.6+t*2.)+.067*cos(q.z*1.3+t);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
 fragmentShader:`varying vec3 q;uniform float t;void main(){
 float n=sin(q.x*.41+t*.41+sin(q.z*.54)) +cos(q.z*1.64+t*.85+sin(q.x*.74+t*.38));
 float sparkle=pow(max(0.,cos(q.z*6.1+sin(q.x*3.2+t)+n*2.+t*2.)),15.);
 vec3 c=mix(vec3(.007,.105,.37),vec3(.014,.71,.72),.46+.17*n+.25*sin(q.z*.14+q.x*.105));c+=vec3(.56,.77,.83)*sparkle*.48;
 c=mix(c,vec3(.42,.97,1.),smoothstep(64.,87.,-q.z)*.47);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
let salt=new T.PlaneGeometry(246,245,163,163);salt.rotateX(-pi/2);salt.translate(0,0,-41)
let surf=mesh(sea,salt,oceanMaterial,0,0,0);surf.userData.keep=true;surf.castShadow=false
const breaker=new T.ShaderMaterial({uniforms:{t:passageTime},side:T.DoubleSide,
 vertexShader:`varying vec2 st;uniform float t;void main(){st=uv;vec3 p=position;p.y+=st.y*(.74*sin(p.x*.52+t)+.27*cos(p.x*3.+t*2.));p.z+=.42*sin(p.x*.29+t+st.y*7.)+.19*sin(p.x*1.3-t);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 st;uniform float t;void main(){float x=st.x*180.;float y=st.y;
 float flow=y*14.-t*2.;float a=sin(x*1.45+sin(flow+x*.4)+sin(x*.6+t))+sin(x*4.3+flow*.45)+sin(flow*3.+sin(x*3.4)+sin(x*7.));
 vec3 c=mix(vec3(.005,.12,.36),vec3(.05,.91,.87),smoothstep(.03,.87,y)+.08*a);
 float f=smoothstep(.74,.98,y+.067*a)+1.-smoothstep(.01,.14,y+.023*a)+.38*smoothstep(1.54,2.94,a);
 c=mix(c,vec3(.88,1.,1.),clamp(f,0.,1.));c+=vec3(.98,.72,.29)*pow(max(0.,1.-abs(x-90.)/6.),3.)*(.86+.14*sin(flow));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
let wallSea=surface(sea,breaker,260,65,(u,v)=>[(u-.5)*180,-.5+21*sin(v*1.91)+1.32*v*sin(u*39),-91-8*sin(v*pi)+5*v**6])
wallSea.userData.keep=true;wallSea.castShadow=false
let foam=group(sea)
for(let i=0;i<290;i++){
 let a=rand()*138-69,k=.42+rand()*1.32
 blob(foam,mat(i%2?0xdbfffd:0xffffff,null,true),a,19.1+1.3*sin((a/180+.5)*39)+rand()*1.2,-86-rand()*2,k*1.6,k,k)
 blob(sea,mat(0xdeffff,null,true),a,.13,-92+rand()*1.3,k,.18+rand()*.55,k)}
batch(foam);foam.removeFromParent()
for(let [a,b,r] of isles){
 for(let i=0;i<6;i++){
 let angle=i*2.4,u=a+sin(angle)*r*.44,v=b+cos(angle)*r*.48
 if(abs(u)>2.6)palm(2,u,v,3.1+rand()*3.8)}
 for(let j=0;j<13;j++){
 let u=a+sin(j*2.4)*r*.63,v=b+cos(j*2.4)*r*.65
 if(abs(u)>2.52)crown(sea,j%3?2:3,u,shore(u,v)+.61,v,2.24,1.64,j*2.4)}
}
// Island landmarks, all on their respective sandbars.
for(let [a,b] of [[-16,-22],[16,-37],[-34,-50]]){
 let y=shore(a,b)
 if(a===-16){
 let p=group(sea,a,y,b)
 cyl(p,pale,0,3,0,1.18,2,7,12)
 for(let h of [1.4,3.55,5.7])cyl(p,red,0,h,0,1.99-h*.11,2.1-h*.11,.75,12)
 cyl(p,roof,0,6.61,0,1.78,1.64,.34)
 cyl(p,lit,0,7.52,0,1.05,1.05,1.55,10)
 for(let j=0;j<8;j++)cyl(p,brass,sin(j*pi/4)*1.11,7.52,cos(j*pi/4)*1.11,.057,.057,1.59)
 cyl(p,red,0,9,0,.1,1.65,1.56)
 glow(p,0xffde75,0,7.56,1,5)
 ob(2,a,b,1.88,10)
 }else{
 for(let i=0;i<6;i++){
 let u=a+sin(i*pi/3)*2.55,v=b+cos(i*pi/3)*2.55,h=i%2?3.41:2.2
 cyl(sea,pale,u,shore(u,v)+h*.5,v,.31,.44,h+.4)
 cyl(sea,gold,u,shore(u,v)+h+.11,v,.54,.54,.19);ob(2,u,v,.44,h)}
 }}
for(let j=0;j<24;j++){
 let a=j*2.4,r=50+rand()*17,x=sin(a)*r,z=-37+cos(a)*r
 if(abs(x)<42||z< -84)continue
 blob(sea,riverStone,x,-.8,z,4,4+rand()*9,5)}

for(let i=0;i<230;i++){
 let a=(rand()-.5)*27,b=-65-rand()*26
 if(abs(a)<1.44)continue
 cyl(sea,0x198778,a,.13,b,.36,.31,.057,9)
 for(let j=0;j<6;j++)limb(sea,0xfff9db,[a,.16,b],[a+.23*sin(j*pi/3),.37,b+.23*cos(j*pi/3)],.086,.024,5)
 blob(sea,gold,a,.33,b,.083,.081,.083)}
for(let i=0;i<14;i++){let b=-67-i*1.72;for(let s of [-1,1])glow(sea,0xffdf86,s*1.61,.36,b,1.44)}
const boat=group(S);boat.visible=false
surface(boat,walnut,28,7,(u,v)=>[sin(u*tau)*(.48+v*.62),-.54+.69*v+.38*sq(cos(u*tau)),cos(u*tau)*(1.75+v*.64)])
cyl(boat,0xa96937,0,-.11,0,1,1,.17,28).scale.z=2.26
for(let s of [-1,1]){
 cord(boat,gold,Array.from({length:15},(_,i)=>[s*1.1*sin(i*pi/14),.16+.38*sq(cos(i*pi/14)),cos(i*pi/14)*2.39]),.06)
 limb(boat,brass,[s*.61,.38,.5],[s*2.1,-.34,-.5],.052,.073)
 glow(boat,0xa7ffff,s*.81,-.17,1.87,2.36)}
batch(boat)
// The sun court and the falls.
let waterfall=new T.ShaderMaterial({uniforms:{t:passageTime},side:T.DoubleSide,transparent:true,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec2 v;uniform float t;void main(){
 float lines=sin(89.*v.x+sin(7.*v.y-3.*t))+sin(21.*v.x-15.*v.y+t*7.);
 gl_FragColor=vec4(mix(vec3(.29,.8,.94),vec3(1.),.5+.24*lines),.78+.12*lines);}`})
for(let s of [-1,1]){
 for(let j=0;j<12;j++){
 let a=(11+rand()*14)*s,b=9-6*j,h=6+rand()*5
 let y=pasture(a,b),p=group(eden,a,y,b)
 ob(3,a,b,.77,h)
 limb(p,heartwood,[0,-.3,0],[.82*s,h,0],.85,.28)
 for(let k=0;k<6;k++){
 let u=sin(k)*2.44,v=cos(k)*2.44
 limb(p,heartwood,[0,h*.48,0],[u,h*.93,v],.33,.11)
 crown(p,1,u,h,v,8,5,k*2.8);crown(p,0,u,h-1,v,6,3,k*2.8+1.37)}}
 for(let j=0;j<4;j++){
 let a=s*(17+rand()*12),b=-15-j*14,y=14+rand()*9
 cyl(eden,slate,a,y,b,5.32,.35,11,10);blob(eden,moss,a,y+5.36,b,6,1.7,6)
 let falls=surface(eden,waterfall,14,8,(u,v)=>[a-s*(4+3*v)+.12*sin(u*24+v*3),(y+6)*(1-v),b+(u-.5)*4+v*2])
 falls.castShadow=false
 for(let k=0;k<8;k++)blob(eden,0xdcf6ff,a-7*s,pasture(a-7*s,b+2)+.29,b+rand()*5,1.3,.82,1.54)}
 for(let j=0;j<5;j++){
 let a=s*6.4,b=-12-7*j,y=pasture(a,b)
 cyl(eden,0xffedc1,a,y+2.46,b,.34,.53,5.66,12)
 cyl(eden,gold,a,y+5.25,b,.71,.59,.29);lamp(eden,a,y+5.99,b);ob(3,a,b,.5,6)}}
for(let i=0;i<1100;i++){
 let a=rand()*49-24.5,b=rand()*72-58
 if(abs(a)<2)continue
 let h=.43+rand()*.77
 crown(eden,3,a,pasture(a,b)+h*.38,b,h*1.1,h,rand()*pi)}
gate(3,0,-42,5.26)
const emblem=group(eden,0,pasture(0,-42)+5.25,-42)
hoop(emblem,gold,0,0,0,3.15,.142).rotation.x=0
for(let i=0;i<36;i++){let a=i*tau/36,r=i%2?3.5:4.1
 limb(emblem,cream,[sin(a)*3.12,cos(a)*3.12,0],[sin(a)*r,cos(a)*r,0],.123,0,5)}
for(let i=0;i<18;i++){let a=i*tau/18
 limb(emblem,i%2?gold:brass,[sin(a),cos(a),.25],[sin(a+.16)*2.28,cos(a+.16)*2.62,0],.6,.036,6)}
blob(emblem,0xf9bf52,0,.19,.47,1.42,1.61,.64,true)
for(let s of [-1,1]){
 blob(emblem,gold,1.27*s,1.31,.32,.48,.49,.24,true)
 blob(emblem,0x60341b,.56*s,.33,1.056,.33,.105,.071,true).rotation.z=.32*s
 blob(emblem,cream,.34*s,-.52,1.09,.51,.45,.28,true)}
blob(emblem,brass,0,-.26,1.31,.36,.23,.14)
glow(emblem,0xffb936,0,0,-.46,12)
for(let p of [sand,sea,eden])batch(p)
sea.add(foam)
function eastFloor(a,b){
 if(region===2)return Math.max(shore(a,b),b< -65?.16:.265)
 if(region===1&&hypot(a+10,b+23)<4.55)return Math.max(oasis.position.y+.01,sandY(a,b))
 return levels[region](a,b)}
function eastHit(a,b,y){
 let top=eastFloor(a,b),blocked=abs(a)>(region===2?41:32)||b>14||b<(region===2?-97:-60)
 for(let [u,v,r,h] of objects[region])if(hypot(a-u,b-v)<r+.36){if(h>y+.15)blocked=true;else top=Math.max(top,h)}
 return {top,blocked,ceiling:Infinity,kind:'east'}}
function moveEast(dt,u,v){
 if(target){u=target[0]-x;v=target[1]-z}
 if(flight)return advanceFlight(dt,u,v,0,0)
 let len=hypot(u,v)
 if(len<.05){target=trail.shift()||null;if(!target)journey=false;return false}
 let k=Math.min(len,dt*(sailing?10.6:6.35))/len
 let a=x+u*k,b=z+v*k,feet=eastFloor(x,z),oldX=x,oldZ=z
 if(!eastHit(a,z,feet).blocked)x=a
 if(!eastHit(x,b,feet).blocked)z=b
 if(hypot(x-oldX,z-oldZ)<.001){target=null;journey=false;return false}
 let dir=Math.atan2(-u,-v),turn=dir-player.rotation.y
 if(journey&&!drag){if(region===2)pitch+=((z< -34&&z> -80?-.105:.115)-pitch)*dt*2;let angle=dir-yaw;yaw+=Math.atan2(sin(angle),cos(angle))*Math.min(1,dt*3)}
 player.rotation.y+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*12)
 clock+=dt*12;return true}
function visit(id,returning=false){
 if(busy||flight?.air)return
 panel.hidden=true;cancelRoute();keys.clear();busy=true;flash.style.opacity=1
 tone(392,523,659,784)
 setTimeout(()=>{
 flight=null;stair=null;eyeView=false;roofWalk=false;upper=false;world=1;region=id
 sailing=false;boat.visible=false
 x=id?0:-1;z=id===2&&returning?-77:id?8:6
 yaw=player.rotation.y=returning?pi:0;pitch=id===2?.124:id===3?.073:id?.135:-.172
 jump=0;environment()
 if(id){lands[id].visible=true;ice.visible=scroll.visible=false;daylight.material.map=skyMaps[id]
 S.background=new T.Color([0,0xffbd82,0x93d9f5,0xffe7ac][id])
 S.fog=new T.FogExp2([0,0xffbb7f,0x9adeee,0xffeac3][id],id===2?.006:.013)
 if(id===3){blessed=true;try{localStorage.setItem('wood.east.crossed','yes')}catch{}tone(523,659,784,1046);say('穿过巨浪，抵达永恒国度')}
 else say(id===1?'沿青色路标，穿过海门':returning?'已回到百合浅滩':'走向海面，自动登船')}
 setTimeout(()=>{busy=false;flash.style.opacity=0},230)},370)}
function travelMenu(){
 if(flight?.air||busy)return
 modal('纳尼亚远行','<div class="routes">'+farNames.map((n,i)=>'<button '+(i===3&&!blessed?'disabled':'')+'>'+(i===3&&!blessed?'永恒国度 · 未抵达':n)+'</button>').join('')+'</div><p>穿过卡乐门沙漠的海门，或直接前往东海群岛。驶向天际的巨浪，从百合浅滩步行穿过水幕。</p>')
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>visit(i))}
voyage.onclick=travelMenu
function eastRoute(end){
 const obstacles=objects[region]
 function clear(a,b){
 let dx=b[0]-a[0],dz=b[1]-a[1],h=dx*dx+dz*dz||1
 for(let [u,v,r] of obstacles){
 let t=clamp(((u-a[0])*dx+(v-a[1])*dz)/h,0,1)
 let radius=Math.min(r+.51,hypot(u-x,v-z)-.001)
 if(sq(a[0]+t*dx-u)+sq(a[1]+t*dz-v)<sq(radius))return false}
 return true}
 let first=[x,z],last=[0,end]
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
 let code=b[0]*256+b[1]
 if(seen.has(code)||abs(b[0])>40||b[1]>14||b[1]<-95||!clear(a,b))continue
 seen.add(code);choices.push([b,node])}
 q.push(...choices)}
 return [last]}

function eastAction(){
 if(busy||flight?.air)return
 if(journey){cancelRoute();return}
 if(region===3&&hypot(x,z+42)<5)return visit(2,true)
 const end=region===1?-57:region===2?-94:-42
 journey=true;trail=eastRoute(end);target=trail.shift()
}
function passage(t){
 let ocean=region===2
 passageTime.value=t
 sailing=ocean&&z> -65&&shore(x,z)<.12
 boat.visible=sailing
 if(sailing){boat.position.set(x,.265+.063*sin(t*2),z);boat.rotation.order='YXZ';boat.rotation.set(.035*sin(2*t),player.rotation.y,.045*sin(t*1.6))}
 foam.position.y=.35*sin(t*2);foam.position.z=.42*cos(t*1.7)
 daylight.visible=true;daylight.position.copy(cam.position);daylight.position.y+=region===3?7:1
 horizon.visible=false;sky.visible=false
 motes.visible=region!==2;motes.position.set(x,player.position.y,z)
 motes.material.color.set(0xffe592)
 ambient.color.set(0xfff4db);ambient.groundColor.set(region===2?0x8abacb:0xd3a672)
 ambient.intensity=1.96;light.intensity=2.32;light.color.set(region===1?0xffc478:0xffedba)
 let end=ocean?-94:region===1?-56:-42,atShrine=region===3&&hypot(x,z+42)<5
 let pos=V(0,eastFloor(0,end)+2.55,end).project(cam)
 pin.hidden=busy||pos.z>1||abs(pos.x)>.87||abs(pos.y)>.79||atShrine
 pin.style.left=(.5+pos.x*.5)*innerWidth+'px';pin.style.top=(.5-pos.y*.5)*innerHeight+'px'
 pin.firstChild.textContent=region===1?'东海之门':ocean?'世界尽头':'狮王圣坛'
 loc.textContent=ocean&&z< -65?'世界尽头 · 百合浅滩':farNames[region]
 goal.textContent=region===1?'穿过绿洲尽头的海门':ocean?z< -65?'走进金色浪幕':sailing?'乘船驶向巨浪':'沿海滩出发，入水登船':atShrine?'愿你永远记得来时的路':'沿花径走向狮王圣坛'
 act.textContent=journey?'停止前行':region===1?'前往海门':ocean?z< -65?'穿过巨浪':'驶向巨浪':atShrine?'返回东海':'走向圣坛'
 towerGo.hidden=towerBack.hidden=true
 if(!busy&&!flight?.air&&panel.hidden){
 if(region===1&&abs(x)<3.5&&z<=-56)visit(2)
 else if(ocean&&z<=-92.65)visit(3)
 else if(atShrine&&journey&&hypot(x,z+42)<.4){cancelRoute();say('狮王圣坛 · 旅途圆满');tone(523,784,1046)}
 }}

const particles=new T.BufferGeometry(),dust=new Float32Array(620*3),starts=Array.from(dust,()=>rand())
particles.setAttribute('position',new T.BufferAttribute(dust,3))
const motes=new T.Points(particles,new T.PointsMaterial({map:haze,transparent:true,depthWrite:false,size:.14,blending:T.AdditiveBlending}));motes.frustumCulled=false;S.add(motes)
let lantern=new T.PointLight(0xffc578,18,9);ice.add(lantern)
let x=-1.84,z=8,world=0,got=false,ring=2,target=null,jump=0,busy=false,prev=0,clock=0,timer,audio,enabled=false,yaw=0,pitch=.196,dist=5.66
try{got=localStorage.getItem('wood.narnia.found')==='yes'}catch{}
function near(){return world?hypot(x-.42,z-.52)<2:hypot(x,z)<4.55}
function side(){return !world&&pools.slice(1).some(([u,v,r])=>hypot(x-u,z-v)<r+1.25)}
function environment(){
 daylight.visible=false;boat.visible=false;for(let p of lands.slice(1))p.visible=false
 woods.visible=swirl.visible=!world;ice.visible=!!world;scroll.visible=!!world&&!got
 sky.visible=!world;S.background=new T.Color(world?0xffd3c3:0x85dbff);S.fog=new T.FogExp2(world?0xc7c6ee:0x99dfbb,world?.0089:.037)
 motes.material.color.set(world?0xffffff:0xffea86)
 light.color.set(world?0xffd4af:0xffe6ac);light.intensity=world?1.55:2.74
 light.position.set(9,18,world?6:-8)
 ambient.color.set(world?0xc1ceff:0xfff9e9);ambient.groundColor.set(world?0x8064ca:0x99aa85);ambient.intensity=world?1.63:1.95
 loc.textContent=world?'纳尼亚 · 雪松林':'世界之间的树林'
}
environment()
function say(s){note.textContent=s;note.hidden=false;clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,2400)}
function tone(...ns){if(!enabled)return;ns.forEach((n,i)=>{let a=audio.createOscillator(),b=audio.createGain(),t=audio.currentTime+i*.13;a.frequency.value=n;b.gain.setValueAtTime(.07,t);b.gain.exponentialRampToValueAtTime(.0001,t+1.4);a.connect(b).connect(audio.destination);a.start(t);a.stop(t+1.5)})}
sound.onclick=()=>{audio??=new AudioContext;audio.resume();enabled=!enabled;waves.setAttribute('d',enabled?'M17 8q4 4 0 8m3-11q7 7 0 14':'M17 9l6 6m0-6-6 6');tone(523,784);say(enabled?'音效已开启':'音效已关闭')}
function modal(title,html){keys.clear();cancelRoute();panel.hidden=false;$('h2').textContent=title;info.innerHTML=html}
help.onclick=()=>modal('旅行者指南','<p>用 WASD 或方向键移动，拖动屏幕旋转视角，滚轮缩放。点击地面或标记也可移动。空格跳跃，E 互动。WASD 或方向键配合空格可跳上桌子、越过矮栏或从塔顶跃下。落到城外后可点「返回路灯」。</p><p>两枚戒指由异界尘土制成。戴上绿戒（2），靠近中央水池后跳入。在水池边停下按空格或 E 可传送。按 1 或点击黄戒，从各地返回树林。按 J 打开远行，前往沙漠和群岛。</p><p>过桥即可进城，按 G 选择城内目的地。在大厅沿红毯上楼，直穿回廊进入星冠高塔。塔内 W 上行，S 下行，A / D 调整内外侧位置，拖动环视，F 切换第一人称。</p><p>在路灯下按 E 拾取地图，之后按 M 随时查看。点击地图可添加标记，选中标记可改名或删除。其他水池尚未开启。</p>')
function mapView(){
 if(!got)return say('地图藏在纳尼亚的路灯下')
 modal('纳尼亚世界地图','');showAtlas(info);let launch=document.createElement('button');launch.className='travelFromAtlas';launch.textContent='远行 · 选择地区';launch.onclick=travelMenu;info.querySelector('aside').append(launch)
}
mapBtn.onclick=mapView
$('#close').onclick=()=>panel.hidden=true
panel.onclick=e=>{if(e.target===panel)panel.hidden=true}
function select(r){if(busy)return;ring=r;green.setAttribute('aria-pressed',r==2);yellow.setAttribute('aria-pressed',r==1);tone(r==1?659:523,988);say(r==1?'黄戒 · 返回树林':'绿戒 · 进入异界')}
green.onclick=()=>select(2);yellow.onclick=()=>select(1)
function travel(){flight=null;cancelRoute();busy=true;target=null;keys.clear();note.hidden=true;pin.hidden=true;let u=x,v=z,start=performance.now();tone(392,523,784,1046)
 function step(now){let f=clamp((now-start)/970,0,1)
 if(!world){x=u*(1-f);z=v*(1-f);jump=sin(f*pi)*1.68-f**5*2;player.rotation.y=Math.atan2(u,v)}
 if(f>.53)flash.style.opacity=1
 if(f<1)return requestAnimationFrame(step)
 stair=null;roofWalk=false;upper=false;region=0;sailing=false;world=1-world;x=world?-1:-1.84;z=world?6:8;jump=0;yaw=player.rotation.y=0;pitch=world?-.172:.196;environment()
 setTimeout(()=>{flash.style.opacity=0;busy=false;select(world?1:2);note.hidden=true},180)}
 requestAnimationFrame(step)}
function walkToGoal(){cancelRoute();target=world?[.42,.52]:[0,0]}
// Feet are measured in scene coordinates. Keep the pathfinder's conservative
// clearance for ordinary walking and use height-aware contacts during jumps.
let flight=null
const gravity=19,launch=8.52,footRadius=.31
function startJump(){
 if(flight?.air||busy)return
 let feet=flight?.y??(world?height(x,z,upper):0)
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
 surfaceAt(0,'woods')
 if(hypot(a,b)>12)blocked=true
 for(let [u,v,d] of blocks[0]){
 let sep=hypot(a-u,b-v)
 if(d>1.8){if(sep<d-.18)blocked=true;else if(sep<d+.52)volume(-1,.34,'rim')}
 else if(sep<d+p)blocked=true}
 return {top,blocked,ceiling,kind}}
 if(w>55||b< -137||b>20)blocked=true
 surfaceAt(-7,'snow')
 if(w<62&&b> -62&&b<62){
 let baseHeight=b>=-9?0:b<=-11?-6:(b+9)*3
 surfaceAt(baseHeight,b> -9&&hypot(a,Math.max(0,b))<12?'floor':'snow')}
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
 if(!world){if(hit.kind==='woods')flight=null;return}
 if(hit.top<deck-2)roofWalk=false
 if(hit.kind==='upper'||hit.kind==='floor'){
 let level=hit.top>=8.99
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
 f.peak=Math.max(f.peak,y);f.support=hit.top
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
 if(side()&&!space)return say('这座水池尚未开启')
 if(!world&&near()&&(!space||!keys.size&&ring==2)){if(ring==2)return travel();return say('戴上绿戒，再跳入水池')}
 if(world&&!got&&near()&&!space){got=true;try{localStorage.setItem("wood.narnia.found","yes")}catch{}scroll.visible=false;tone(659,784,988);return mapView()}
 if(!space){if(world)return castleAction();return walkToGoal()}
 startJump()}
leapButton.onclick=()=>{if(!world&&near())startJump();else action(true)}
act.onclick=()=>region?eastAction():flight&&!highOutside()?action(true):world?castleAction():action()
yellow.onclick=()=>{select(1);if(world&&!busy&&!jump&&!flight?.air)travel()}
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
 plane.constant=-player.position.y;let v=ray.ray.intersectPlane(plane,V());if(!v)return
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
function towerButton(){if(flight)return;
 if(climbing||returning||entryRoute){cancelRoute();return}
 if(roofWalk)return requestDescent()
 if(stair!==null){viewBias=0;climbing=faceUp;return}
 goTower()
}
towerGo.onclick=towerButton
towerBack.onclick=()=>{if(stair!==null){cancelRoute();faceUp*=-1;viewBias=0;climbing=faceUp}}

function height(a,b,upstairs){
 if(region)return eastFloor(a,b)
 if(stair!==null)return 9+stair*rise+.095
 if(roofWalk)return deck
 if(upstairs&&abs(a)>12)return 9; if(b>-34)return clamp((-10-b)/8,0,3)
 if(abs(a)<=3.04&&b<=-69)return 3+clamp((-69-b)*.6,0,6)
 return upstairs?9:3
}
function obstruct(a,b,y,pad,head){
 for(let [l,r,n,s,lo,hi] of solids)if(a>=l-pad&&a<=r+pad&&b>=n-pad&&b<=s+pad&&y+head>lo&&y<hi-.01)return true
 return false
}
function nextFloor(a,b,level){
 if(b< -85.1&&(!level||abs(a)>1.39||b< -91.2))return -1; if(b>12||abs(a)>23.1)return -1
 if(b> -10&&hypot(a,Math.max(b,0))>12)return -1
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
function locationName(){
 if(flight?.air&&flight.peak-flight.y>3)return '空中'
 if(highOutside())return flight.kind==='roof'?'城堡屋顶':flight.kind==='ice'?'冰河':'城外雪原'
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
 let node=q[k],[a,b,f]=node,key=(b+100)*120+a+30+f*60
 if(seen.has(key))continue
 seen.add(key)
 let d=hypot(gx-a,gz-b)+(floor===f?0:100)
 if(d<cost){best=node;cost=d;if(d<.51)break}
 for(let [u,v] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
 let l=nextFloor(a+u,b+v,f)
 if(l<0||seen.has((b+v+100)*120+a+u+30+l*60))continue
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
 let d=hypot(u,v);if(d<.024){target=trail.shift()||null;if(!target)auto=false;return false}
 let k=Math.min(dt*(world?5.65:4.25),d)/d,a=x+u*k,b=z+v*k
 if(!world){
 let l=hypot(a,b);if(l>12){a*=12/l;b*=12/l}
 for(let [cx,cz,r] of blocks[0]){let h=hypot(a-cx,b-cz);if(h<r+.47){a=cx+(a-cx)*(r+.47)/h;b=cz+(b-cz)*(r+.47)/h}}}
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
 pitch+=((upper?.16:z< -66?.02:-.046)-pitch)*Math.min(1,dt*3)}
 player.rotation.y+=Math.atan2(sin(rot),cos(rot))*Math.min(1,dt*14)
 x=a;z=b;clock+=dt*(world?12:10);return true
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.82?66:54;cam.updateProjectionMatrix();R.setPixelRatio(Math.min(devicePixelRatio,1.55));R.setSize(innerWidth,innerHeight,false)}
window.onresize=resize;resize()
function draw(ms){
 let t=ms*.001,dt=clamp(t-prev,0,.05);prev=t
 let moving=move(dt),step=moving&&!sailing?sin(clock):0
 let ground=flight?.y??(world?height(x,z,upper):0)
 let airtime=flight?.air?Math.min(1,Math.max(.18,(flight.y-flight.support)*1.55)):jump
 let falling=flight?.air&&flight.peak-flight.y>3
 shadow.visible=!flight?.air

 player.position.set(x,ground,z)
 if(world){light.target.position.set(x,ground,z);light.position.set(x+9,ground+18,z+6)}
 else{light.target.position.set(0,0,0);light.position.set(9,18,-8)}
 light.target.updateMatrixWorld()
 let inside=world&&!falling&&!highOutside()&&!roofWalk&&ground<15&&(z< -56||z< -34&&abs(x)>12)
 if(world&&!region){let area='纳尼亚 · '+locationName();if(loc.textContent!==area)loc.textContent=area
 ambient.color.set(inside?0xffead1:0xc1ceff);ambient.groundColor.set(inside?0xb89782:0x8064ca);ambient.intensity=inside?2.23:1.63
 lantern.intensity=inside?25:0;lantern.position.set(x,ground+3.3,z-.8)
 motes.visible=!inside;motes.position.set(x,ground,z)}
 else{motes.visible=true;motes.position.set(0,0,0)}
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
 for(let [a,b,r] of (region?objects[region]:blocks[world])){if(!world&&r>1.9)continue;let l=(a-x)*sx+(b-z)*sz,off=abs((a-x)*sz-(b-z)*sx);if(l>0&&l<back+r&&off<r+.38)back=Math.min(back,Math.max(1.22,l-r-.42))}
 let focus=1.75+Math.max(0,jump)*.3
 focus+=ground
 let offset=cam.aspect>1.1?.83:.37
 if(stair!==null){
 offset=0;back=Math.min(4.28,back)
 for(let d=.06;d<back;d+=.07){
 let r=hypot(x+sx*d,z-axis+sz*d)
 if(r>7.02||r<2.66||d*Math.tan(pitch)<-1.33||d*Math.tan(pitch)>4.15){back=d-.055;break}}
 }else if(roofWalk){offset=0;back=Math.min(back,5.6);if(pitch<0)back=Math.min(back,1.41/-Math.tan(pitch))}
 else if(world&&!region&&z< -28&&ground<14&&!falling&&!highOutside()){
 offset=0
 for(let d=.12;d<back;d+=.11){
 let a=x+sx*d,b=z+sz*d,y=focus-3+d*Math.tan(pitch)
 if(b< -86&&b> -89&&abs(a)>1.86||obstruct(a,b,y,.23,.25)||abs(a)>11.7&&y>5.36&&y<6.22||abs(a)<12&&b< -78.85&&y>5.4&&y<6.22||abs(a)<3.3&&b< -69&&y<height(a,b,upper)-2.78){back=Math.max(.16,d-.18);break}}}
 if(world&&!region&&!roofWalk&&stair===null&&z< -85&&ground<deck&&hypot(x,z-axis)>8.3){
 if(falling){
 // Follow the fall from the side if the tower would occlude the avatar.
 let ra=Math.atan2(x,z-axis),rel=Math.atan2(sin(yaw-ra),cos(yaw-ra))
 let nearWall=clamp((15-hypot(x,z-axis))/6,0,1)
 let angle=ra+rel*(1-nearWall*.62)
 sx=sin(angle);sz=cos(angle);offset=0
 }
 for(let d=.12;d<back;d+=.09)if(hypot(x+sx*d,z+sz*d-axis)<8.65){back=Math.max(.1,d-.11);offset=0;break}}
 if(eyeView&&(stair!==null||roofWalk)){back=.02;offset=0}base.visible=back>1.04
 cam.position.set(x+sx*back+sz*offset,focus+back*Math.tan(cameraPitch),z+sz*back-sx*offset);cam.lookAt(x+sz*offset*.48,focus,z-sx*offset*.48);cam.updateMatrixWorld();horizon.visible=!!world;horizon.position.copy(cam.position);horizon.position.y-=ground*.51;sky.position.copy(cam.position);sky.position.y-=2
 if(region){
 passage(t)
 leapButton.disabled=busy||!!flight?.air
 $('#compass').firstChild.textContent=['N','NW','W','SW','S','SE','E','NE'][((Math.round(yaw*4/pi)%8)+8)%8]
 R.render(S,cam);requestAnimationFrame(draw);return}
 let marker=V(world?.42:0,world?1.05:1.26,world?.52:0).project(cam)
 pin.hidden=busy||!!(world&&(got||z< -9))||marker.z>1||abs(marker.x)>.91||abs(marker.y)>.86
 pin.style.left=(.5+.5*marker.x)*innerWidth+'px';pin.style.top=(.5-.5*marker.y)*innerHeight+'px'
 let set=(el,s)=>{if(el.textContent!=s)el.textContent=s}
 set(pin.firstChild,world?'拾取地图':'纳尼亚')
 set($('#compass').firstChild,['N','NW','W','SW','S','SE','E','NE'][((Math.round(yaw*4/pi)%8)+8)%8])
 set(goal,world?auto?'自动步行中 · 方向键接手':upper||z< -34?'G 城堡导览 · 1 返回树林':got?'沿石桥进入城堡':'路灯下可拾取地图':side()?'水池尚未开启':near()?ring==2?'跳入水池，前往纳尼亚':'戴上绿戒进入异界':'靠近发光的水池')
 set(act,side()?'查看水池':world?auto?'停止步行':!got&&near()?'拾取地图':!upper&&z> -35?'走进城堡':'城堡导览':near()?'跳入水池':'前往水池')
 towerGo.hidden=!world||!!flight||busy||roofWalk||stair!==null
 towerBack.hidden=stair===null||busy||!!flight
 set(towerGo,entryRoute?'停止步行':'登星冠高塔')
 set(towerBack,faceUp>0?'转身下楼':'转身上楼')
 if(stair!==null||roofWalk){
 set(goal,roofWalk?'拖动环视 · F 切换视角':'第 '+(Math.floor(stair/steps)+1)+' / 8 圈 · W 上 S 下 · F 视角')
 set(act,returning||climbing?'停下看景':roofWalk?'下高塔':faceUp>0?'自动上楼':'自动下楼')}
 leapButton.disabled=busy||!!flight?.air
 if(flight?.air){set(goal,falling?'下落中 · 方向键调整落点':'空中可调整方向');set(act,falling?'下落中':'跳跃中')}
 else if(highOutside()){set(goal,'自由探索 · 1 返回树林');set(act,'返回路灯')}
 else if(flight){set(goal,flight.kind==='table'?'桌面 · 可再次起跳':'空格继续跳跃');set(act,'跳跃')}
 R.render(S,cam);requestAnimationFrame(draw)}
requestAnimationFrame(draw)
