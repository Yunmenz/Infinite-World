import {default as scenery} from './textures3.js'
const key='wood.narnia.atlas.1'
let marks=[],active=null
try{marks=JSON.parse(localStorage.getItem(key)||'[]').filter(p=>typeof p.name==='string'&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)}catch{}
export function showAtlas(root){
 root.innerHTML=`<div class="atlas-layout">
 <div class="viewport"><div class="paper"><img draggable="false" src="${scenery.map}" alt="纳尼亚全图，北方荒野、纳尼亚、阿钦兰和南方卡乐门沙漠"><div class="pins"></div></div>
 <div class="zoom"><button aria-label="放大">＋</button><button aria-label="缩小">−</button><button>全图</button></div></div>
 <aside><div class="map-hint">点击地图标点，拖动平移</div>
 <div class="places"><button>东岸城堡</button><button>南部沙漠</button></div>
 <div class="entry" hidden><input maxlength="24" aria-label="标记名称" placeholder="输入标记名称"><button class="remove">删除</button></div>
 <div class="summary"></div><div class="list"></div>
 <div class="saved"></div></aside></div>`
 const el=q=>root.querySelector(q),frame=el('.viewport'),paper=el('.paper'),pins=el('.pins'),list=el('.list'),input=el('input'),status=el('.saved')
 let zoom=1,tx=0,ty=0,drag=null
 function constrain(n,limit){return Math.max(-limit,Math.min(n,limit))}
 function layout(){
 let w=frame.clientWidth,h=frame.clientHeight,s=Math.min(w/700,h/1030)*zoom
 tx=constrain(tx,Math.max(0,(s*700-w)/2));ty=constrain(ty,Math.max(0,(s*1030-h)/2))
 Object.assign(paper.style,{width:s*700+'px',height:s*1030+'px',left:(w-s*700)/2+tx+'px',top:(h-s*1030)/2+ty+'px'})}
 function scale(f,x=0,y=0){let old=zoom;zoom=Math.min(5,Math.max(1,zoom*f));tx=x+(tx-x)*zoom/old;ty=y+(ty-y)*zoom/old;layout()}
 function focus(x,y){zoom=2.45;let s=Math.min(frame.clientWidth/700,frame.clientHeight/1030)*zoom;tx=(.5-x)*700*s;ty=(.5-y)*1030*s;layout()}
 function store(){try{localStorage.setItem(key,JSON.stringify(marks));status.textContent='已保存在此浏览器'}catch{status.textContent='仅本次游戏可用'}}
 function draw(){
 pins.replaceChildren();list.replaceChildren();el('.entry').hidden=!active
 if(active)input.value=active.name
 el('.summary').textContent='我的标记 · '+marks.length
 marks.forEach((p,i)=>{
 let dot=document.createElement('button'),row=document.createElement('button')
 dot.className='marker';dot.textContent=i+1;dot.title=p.name;dot.style.left=p.x*100+'%';dot.style.top=p.y*100+'%'
 row.textContent=(i+1)+'　'+(p.name||'未命名')
 for(let b of [dot,row]){b.setAttribute('aria-pressed',String(active===p));b.onclick=()=>{active=p;if(b===row)focus(p.x,p.y);draw()}}
 pins.append(dot);list.append(row)})
 if(!marks.length)list.textContent='还没有标记'
 }
 input.oninput=()=>{if(!active)return;active.name=input.value;let i=marks.indexOf(active);list.children[i].textContent=(i+1)+'　'+(active.name||'未命名');pins.children[i].title=active.name;store()}
 input.onkeydown=e=>{e.stopPropagation();if(['Enter','Escape'].includes(e.key))input.blur()}
 el('.remove').onclick=()=>{marks=marks.filter(p=>p!==active);active=null;store();draw()}
 const [plus,minus,fit]=el('.zoom').children
 plus.onclick=()=>scale(1.45);minus.onclick=()=>scale(1/1.45);fit.onclick=()=>{zoom=1;tx=ty=0;layout()}
 const [coast,sands]=el('.places').children
 coast.onclick=()=>focus(306/700,413/1030);sands.onclick=()=>focus(208/700,682/1030)
 frame.onwheel=e=>{e.preventDefault();let r=frame.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0016),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)}
 frame.onpointerdown=e=>{if(e.target.closest('button')||e.button!==0)return;frame.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:tx,b:ty,id:e.pointerId}}
 frame.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){tx=drag.a+dx;ty=drag.b+dy;layout()}}
 frame.onpointercancel=()=>drag=null
 frame.onpointerup=e=>{let d=drag;drag=null;if(!d||d.moved||e.pointerId!==d.id)return
 let r=paper.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 if(x<0||x>1||y<0||y>1)return
 active={x,y,name:'新标记 '+(marks.length+1)};marks.push(active);store();draw();list.scrollTop=list.scrollHeight}
 if(typeof ResizeObserver!=='undefined'){let observer=new ResizeObserver(()=>{if(!frame.isConnected)observer.disconnect();else layout()});observer.observe(frame)}
 layout();draw()
}
