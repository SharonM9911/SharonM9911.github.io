'use strict'
let mode="r1",layout,sites,lines,raster,options,move=false,visible=[],baseKey=''
const base=document.createElement('canvas')
base.width=1400;base.height=900
function background(){
 const key=[options.level,$('terrain').checked,$('sea').checked].join('/')
 if(baseKey!==key){
   const c=base.getContext('2d'),im=c.createImageData(1400,900)
   for(let j=0;j<900;j++){
     const y=60-(j+.5)/20,cos=Math.cos(y*rad)
     for(let i=0;i<1400;i++){
       const x=104+((i+.5)/20-35)/cos
       if(x<70||x>=140)continue
       const val=raster.charCodeAt(Math.floor(j/2)*700+Math.floor((x-70)*10))
       const z=val>>4,f=val&15,o=(j*1400+i)*4
       let r=9,g=23,b=31
       if(f===0){r=4;g=15;b=27}
       else if($('sea').checked && f*50<=options.level){r=24;g=76;b=130}
       else if($('terrain').checked){r=13+z*4;g=39+z*4;b=44+z*4}
       im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255
     }
   }
   c.putImageData(im,0,0);baseKey=key
 }
 ctx.drawImage(base,-35*111.2,-24*111.2,70*111.2,45*111.2)
}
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
  background();ctx.globalAlpha=.38;for(let x=50;x<165;x+=5)path([[x,5],[x,70]],'#17333c')
  for(let y=10;y<70;y+=5)path([[45,y],[170,y]],'#17333c')
  ctx.globalAlpha=1;if($('borders').checked)for(const {pts} of polygons)path(pts,$('borders').checked?'#548085':'#15333b',null)
  ctx.setLineDash([6/k,6/k]);path([[45,30],[165,30]],'#f0ab66');ctx.setLineDash([])
  if($('faults').checked)for(const line of lines)path(line,'#ff915fbe')
  const size=Math.min(5,Math.max(1.15,k*10))
  const time=Date.now()/1000
  for(const n of visible){
    const [x,y]=project([n.x,n.y])
    n.sx=x*k+w/2+pan[0];n.sy=y*k+h/2+pan[1]
    if($('foot').checked){
      ctx.beginPath();ctx.arc(x,y,n.r,0,7);ctx.strokeStyle='#ffc58188';ctx.stroke()
    }
    const rejected=n.reasons.length>0;const firing=!rejected&&$('pulse').checked&&(time+n.x*9+n.y*3)%60<10
    ctx.fillStyle=firing?'white':isNew(n)?'#ccabff':'#61ffd0'
    const r=size/k*(n.large?1.3:.83)
    ctx.beginPath()
    if(rejected){
      const z=Math.max(r,1.4/k)
      ctx.moveTo(x-z,y-z);ctx.lineTo(x+z,y+z);ctx.moveTo(x+z,y-z);ctx.lineTo(x-z,y+z)
      ctx.lineWidth=1.15/k;ctx.strokeStyle='#ffc27d';ctx.stroke()
    }else if(n.large){ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath()}
    else ctx.arc(x,y,r,0,7)
    if(!rejected)ctx.fill()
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
function isNew(n){return n.kept===false||!!n.from}
function show(n){
 selected=n
 if(!n){$('info').textContent='点击点位查档 · 滚轮缩放 · 拖动平移';return}
 const status=n.reasons.join(' / ')||(isNew(n)?'新址':'沿用原址')
 $('info').innerHTML=n.id+'　'+n.area+' · '+(n.large?'大型':'小型')+'　<span>'+status+'</span><br>'+
  n.y.toFixed(3)+'°N　'+n.x.toFixed(3)+'°E　中心 '+n.z+' m<br>圈内 '+n.low+' ～ '+n.high+' m　高差 '+(n.high-n.low)+' m<br>距断层 '+n.fault.toFixed(1)+' km　支撑半径 '+n.r.toFixed(1)+' km<br>支撑面距断层余量 '+(n.fault-n.r).toFixed(3)+' km<br>圈内首次连通 '+(n.first===13?'高于 600 m':n.first===0?'现代海域':n.first*50+' m 档')+(n.from?'<br>原址 '+n.from[1].toFixed(2)+'°N　'+n.from[0].toFixed(2)+'°E':'')
}
function update(){
 if(!sites)return
 options={level:+$('water').value,levee:+$('dam').value,buffer:+$('margin').value,relief:+$('limit').value,move,mode,lock:+$('lock').value}
 nodes=plan(sites,layout,options)
 const filter=$('view').value
 const need=n=>n.first>0&&n.first*50<=options.level
 const matches={all:()=>true,new:isNew,old:n=>!isNew(n),dam:need,near:n=>n.fault-n.r<1,big:n=>n.large,small:n=>!n.large}
 nodes.forEach(n=>{n.kept=!isNew(n);n.needsLevee=need(n);n.clearanceKm=n.fault-n.r})
 visible=nodes.filter(n=>matches[filter](n)&&(!n.reasons.length||$('bad').checked))
 const ok=nodes.filter(n=>!n.reasons.length), big=ok.filter(n=>n.large).length,changed=ok.filter(isNew).length
 counts={}
 for(const n of ok)counts[n.area]=(counts[n.area]||0)+1
 $('total').innerHTML=ok.length+'<em> / 2300</em>'
 $('big').textContent=big;$('little').textContent=ok.length-big
 $('gap').textContent=target-ok.length;$('gap').className='gold'
 $('height').textContent=options.level+' m'
 $('damVal').textContent=options.levee?options.levee+' m':'关闭'
 $('marginVal').textContent=options.buffer+' km'
 $('count').textContent='显示 '+visible.length+' / 2300'
 $('move').hidden=mode!=='legacy'
 $('move').textContent=move?'撤销补位':'自动补位'
 $('locks').hidden=mode!=='opt'
 $('lockValue').textContent=options.lock+'%'
 $('summary').textContent='通过点中，沿用 '+(ok.length-changed)+' 座，新址 '+changed+' 座。'+(mode==='opt'?'优先保留退距大、高差小、无需防洪的位置。':mode==='r1'?'与 V0.2 默认补位结果对比，调参只重新筛查固定布局。':'锁定合格原址，只填补剩余空间。')
 $('modeName').textContent=$(mode).textContent
 for(const id of ['r1','legacy','opt'])$(id).className=id===mode?'on':''
 $('checks').textContent='通过点需防洪 '+ok.filter(need).length+'　断层余量不足 1 km '+ok.filter(n=>n.clearanceKm<1).length+'　｜　复核原因可重叠　'+['跨海','低地进水','断层','起伏','重排缺口'].map(s=>s+' '+nodes.filter(n=>n.reasons.includes(s)).length).join('　')
 document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('on',+b.dataset.level===options.level))
 show(visible.find(n=>n.id===selected?.id));paint()
}
function ready(){
 for(const id of ['r1','legacy','opt'])$(id).onclick=()=>{
   mode=id;move=id==='legacy';selected=null;$('view').value='all';zoom=1;pan=[0,0];update()
 }
 $('risk').onclick=()=>{
   const n=nodes.filter(n=>!n.reasons.length).sort((a,b)=>a.clearanceKm-b.clearanceKm)[0]
   if(!n){$('info').textContent='当前条件下没有通过点';return}
   $('view').value='all';$('foot').checked=true;zoom=6;pan=[0,0];update()
   pan=project([n.x,n.y]).map(v=>-v*k);show(nodes.find(m=>m.id===n.id));paint()
 }
 for(const id of ['water','dam','margin','limit','bad','view','lock'])$(id).oninput=update
 for(const id of ['terrain','sea','borders','cities','faults','foot','pulse'])$(id).onchange=paint
 $('move').onclick=()=>{move=!move;update()}
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{$('water').value=b.dataset.level;update()})
 $('reset').onclick=()=>{
  for(const e of document.querySelectorAll('input')){if(e.type==='checkbox')e.checked=e.defaultChecked;else e.value=e.defaultValue}
  $('view').value='all';mode='r1';$('limit').value=0;move=false;selected=null;zoom=1;pan=[0,0];update()
 }
$('home').onclick=()=>{zoom=1;pan=[0,0];paint()}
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
   for(const n of visible){const r=Math.hypot(n.sx-e.offsetX,n.sy-e.offsetY);if(r<nearest){nearest=r;hit=n}}
   show(hit);paint()
 }
 drag=null
}
function modal(title,body){$('title').textContent=title;$('body').innerHTML=body;$('modal').showModal()}
$('rank').onclick=()=>modal('保留点分布 · '+Object.values(counts).reduce((a,b)=>a+b,0),'<p>按底图省级区域统计，仅列有候选点的区域。与居民安置归属无关。</p><div id="areas">'+Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([name,num])=>'<div class="row">'+name+'<output>'+num+'</output></div>').join('')+'</div>')
$('help').onclick=()=>modal('地形筛查 · 方法与限制',
 '<p>R1 在约 5 km 候选网格上先排大型再排小型。原址对照为 V0.2 水位 450 m、堤高 600 m、无额外退距和高差限制的 2084 个通过点。R1 新址并不等同于净增加数量。上方统计和导出始终包含全区，筛选仅影响显示。</p>'+
 '<p>多目标试排先按滑块锁定部分保守补位通过点，再从三组候选中按型号选择不重叠点。评分为断层余量（最高计 20 km）除以 20，减去高差米数除以 2500，需要防洪再扣 0.5。仅做启发式对比，可能留下缺口。最近断层定位按通过点的支撑面边缘余量排序，低于 1 km 应谨慎解释。</p>'+
 '<p>来源为《流浪地球》制作手记印刷页 263–265、276–279。中国 2300 座地下城作为试算目标，460 / 1840 配比、两种直径及一城一机为项目假设。菱形表示大型，圆形表示小型。支撑圈仅作投影示意。</p>'+
 '<p>采用 ETOPO 60 角秒栅格，按支撑圈内像元中心判定。海水从太平洋出发，按上下左右连通至低于所选水位的像元。底图缩小至 6 角分供显示。地形高差取圈内最高减最低，单位为米。</p>'+
 '<p>现代海域始终排除。开启防洪后，以水位减圈内最低地面估算所需堤高。未考虑冰压、堤坝失效或地球形变。断层距离由 GEM 线段近似求得，图线为简化显示。未命中已知断层不代表安全。</p>'+
 '<p>保守补位保留全部通过的点，大型优先，在备选点中按低起伏优先补齐同型号，检查球面间距。复核点不占空间。编号用来追踪实验位置，不表示官方归属。喷射示意为 10 秒开、50 秒停的虚构错峰。导出包含所有点及复核原因。</p>')
$('save').onclick=()=>{
 const data={type:'FeatureCollection',model:'ueg-screen-v0.3',options,credit:'NOAA ETOPO 2022; GEM GAF-DB, Styron & Pagani 2020, derived, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/',features:nodes.map(({x,y,v,sx,sy,...properties})=>({type:'Feature',geometry:{type:'Point',coordinates:[x,y]},properties:{...properties,accepted:!properties.reasons.length}}))}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/geo+json'}));a.download='UEG-CN-'+mode+'-'+options.level+'m'+(move?'-relocated':'')+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
window.addEventListener('resize',paint)
setInterval(()=>{if($('pulse').checked&&!document.hidden)paint()},1000)
update()
}
async function init(){
 const bytes=Uint8Array.from(atob(terrain64),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=await new Response(stream).json()
 lines=data.lines;raster=atob(data.raster);sites=prepareSites(data.rows);layout=r1Sites(layoutR1)
 ready()
}
init().catch(e=>{$('checks').textContent='数据载入失败，请使用支持 gzip 解压的新版浏览器并刷新。';console.error(e)})
