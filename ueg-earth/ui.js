'use strict'
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d')
const cities=[['北京',116.4,39.9],['喀什',76,39.47],['乌鲁木齐',87.6,43.8],['拉萨',91.1,29.65],['哈尔滨',126.6,45.75],['杭州',120.15,30.25],['西安',108.94,34.34],['成都',104,30.67],['深圳',114,22.55],['昆明',102.7,25.04],['兰州',103.8,36.06],['武汉',114.3,30.59],['上海',121.47,31.23]]
let nodes=[],counts={},zoom=1,pan=[0,0],selected,w,h,k
const project=([x,y])=>[(x-104)*Math.cos(y*rad)*111.2,(36-y)*111.2]
function paint(){
  const scale=Math.min(devicePixelRatio||1,2)
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  canvas.width=w*scale;canvas.height=h*scale
  ctx.scale(scale,scale)
  k=zoom*Math.min(w/6300,h/4330)
  ctx.translate(w/2+pan[0],h/2+pan[1])
  ctx.scale(k,k)
  function path(points,color,fill){
    ctx.beginPath()
    for(const p of points)ctx.lineTo(...project(p))
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=color;ctx.lineWidth=.8/k;ctx.stroke()
  }
  for(let x=50;x<165;x+=5)path([[x,5],[x,70]],'#17333c')
  for(let y=10;y<70;y+=5)path([[45,y],[170,y]],'#17333c')
  for(const {pts} of polygons)path(pts,$('borders').checked?'#42747a':'#15333b','#15333b')
  ctx.setLineDash([6/k,6/k]);path([[45,30],[165,30]],'#f0ab66');ctx.setLineDash([])
  const size=Math.min(6,Math.max(1,k*+$('step').value*.235))
  const time=Date.now()/1000
  for(const n of nodes){
    const [x,y]=project([n.x,n.y])
    n.sx=x*k+w/2+pan[0];n.sy=y*k+h/2+pan[1]
    if($('foot').checked){
      ctx.beginPath();ctx.arc(x,y,50,0,7);ctx.strokeStyle='#ffc58188';ctx.stroke()
    }
    const firing=$('pulse').checked&&(time+n.x*9+n.y*3)%60<10
    ctx.fillStyle=firing?'white':n.large?'#61ffd0':'#83bce6'
    const r=size/k*(n.large?1.3:.83)
    ctx.beginPath()
    if(n.large){ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath()}
    else ctx.arc(x,y,r,0,7)
    ctx.fill()
    if(firing||n===selected){ctx.beginPath();ctx.arc(x,y,r+5/k,0,7);ctx.strokeStyle=n===selected?'#ffb955':'#fff7';ctx.lineWidth=1.5/k;ctx.stroke()}
  }
  if($('cities').checked){
    ctx.font='bold '+(w<520?10:12)/k+'px sans-serif'
    ctx.lineWidth=4/k;ctx.lineJoin='round'
    for(const [s,a,b] of cities){
      if((s==='上海'||s==='兰州')&&zoom<2)continue
      const [x,y]=project([a,b])
      ctx.fillStyle='#fff3d9';ctx.strokeStyle='#061216'
      ctx.strokeText(s,x,y);ctx.fillText(s,x,y)
    }
  }
}
function show(n){
 selected=n
 if(!n){$('info').textContent='点击光点查看候选位置';return}
 const next=Math.min(...nodes.filter(j=>j!==n).map(j=>distance(n.v,j.v)))
 $('info').innerHTML=n.id+'　'+n.area+' · '+(n.large?'大型':'小型')+'　最近邻 '+next.toFixed(1)+' km<br>'+n.y.toFixed(3)+'°N　'+n.x.toFixed(3)+'°E'
}
function update(){
 const d=+$('step').value,p=+$('ratio').value
 ;({nodes,counts}=simulate(d,+$('phase').value,p))
 const big=nodes.filter(n=>n.large).length,diff=nodes.length-target
 $('total').innerHTML=nodes.length+'<em> / 2300</em>'
 $('big').textContent=big;$('little').textContent=nodes.length-big
 $('gap').textContent=(diff>0?'+':'')+diff
 $('gap').className=diff<0?'gold':'a'
 $('km').textContent=d+' km';$('percent').textContent=p+'%'
 $('note').textContent=d<=100?'重叠风险 · 书中支撑面直径超过 100 km。当前间距不能满足独立支撑面假设。':'仅作下限对照 · 超过 100 km 的实际支撑直径未知，不能确认可独立建设。'
 document.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',+b.dataset.d===d))
 show(null);paint()
}
for(let i=0;i<10;i++)$('phase').add(new Option('方案 '+(i+1),i))
for(const id of ['phase','step','ratio'])$(id).oninput=update
for(const id of ['borders','cities','foot','pulse'])$(id).onchange=paint
document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{$('step').value=b.dataset.d;$('foot').checked=+b.dataset.d===56;update()})
$('home').onclick=()=>{zoom=1;pan=[0,0];paint()}
$('reset').onclick=()=>{
 $('phase').value=0;$('step').value=101;$('ratio').value=30
 $('borders').checked=$('cities').checked=true;$('foot').checked=$('pulse').checked=false
 $('home').onclick();update()
}
function magnify(f,x=0,y=0){
 const v=Math.max(1,Math.min(12,zoom*f))
 pan=v===1?[0,0]:[x-(x-pan[0])*v/zoom,y-(y-pan[1])*v/zoom];zoom=v;paint()
}
$('in').onclick=()=>magnify(1.5);$('out').onclick=()=>magnify(1/1.5)
canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.18:1/1.18,e.offsetX-w/2,e.offsetY-h/2)}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,...pan]}
canvas.onpointermove=e=>{
 if(!drag)return
 pan=[drag[2]+e.offsetX-drag[0],drag[3]+e.offsetY-drag[1]];paint()
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(drag&&Math.hypot(drag[0]-e.offsetX,drag[1]-e.offsetY)<5){
   let nearest=18,hit
   for(const n of nodes){const r=Math.hypot(n.sx-e.offsetX,n.sy-e.offsetY);if(r<nearest){nearest=r;hit=n}}
   show(hit);paint()
 }
 drag=null
}
function modal(title,body){$('title').textContent=title;$('body').innerHTML=body;$('modal').showModal()}
$('rank').onclick=()=>modal('候选点分布 · '+nodes.length,'<p>按底图省级区域统计，仅列有候选点的区域。与居民安置归属无关。</p><div id="areas">'+Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([name,num])=>'<div class="row">'+name+'<output>'+num+'</output></div>').join('')+'</div>')
$('help').onclick=()=>modal('设定依据与模拟边界','<p>《流浪地球》电影制作手记，印刷页 276–279。推进发动机位于北纬 30° 以上，全球大型与小型数量比为 3∶7，中国拥有 2300 座地下城。支撑面直径超过 100 km。</p><p>本模型假设一城对应一台发动机，仅检查现代简化陆地轮廓内的中心点。以球面距离排纬线，按纬度调整经度步长，奇偶行交错。十组偏移可重复计算，结果不代表最大容量。型号仅作比例标注，不改变间距。</p><p>预设 101、80、56 km 是试算参数。参考圈为投影平面上的近似下限。喷射示意按 10 秒开、50 秒停，错峰相位为虚构。SIM 编号随参数变化。</p><p>印刷页 263–265 的 450 米淹没描述尚未用于筛选。无真实地形、地质、人口或推力校验。地图非标准地图，不用于导航或工程。</p>')
$('save').onclick=()=>{
 const data={type:'FeatureCollection',model:'ueg-geo-v0.1',spacingKm:+$('step').value,phase:+$('phase').value,largePercent:+$('ratio').value,features:nodes.map(({id,x,y,area,large})=>({type:'Feature',geometry:{type:'Point',coordinates:[x,y]},properties:{id,area,large}}))}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/geo+json'}));a.download='UEG-CN-'+data.spacingKm+'km-'+data.phase+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
window.addEventListener('resize',paint)
setInterval(()=>{if($('pulse').checked&&!document.hidden)paint()},1000)
update()
