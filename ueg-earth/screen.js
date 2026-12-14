'use strict'
function prepareSites(rows){
 return rows.map(([x,y,type,z,low,high,fault,first,center],i)=>({
   id:(i<2300?'MIX-':'ALT-')+String(i<2300?i+1:i-2299).padStart(4,'0'),
   x,y,large:!!type,z,low,high,fault,first,center,r:type?50.5:505/33,
   v:vector(x,y),area:locate(x,y)||'边界区'
 }))
}
function screenSites(sites,opt){
 const {level,levee,buffer,relief,move}=opt
 function check(n){
   const reasons=[]
   if(n.first===0)reasons.push('跨海')
   else if(n.first*50<=level && (!levee||level-n.low>levee))reasons.push('低地进水')
   if(n.fault<=n.r+buffer)reasons.push('断层')
   if(relief && n.high-n.low>relief)reasons.push('起伏')
   return reasons
 }
 const original=sites.slice(0,2300).map(n=>({...n,reasons:check(n)}))
 const kept=original.filter(n=>!n.reasons.length)
 if(!move)return original
 const waiting=original.filter(n=>n.reasons.length)
 // Keep all passing units. Index 3D unit vectors by 102 km cubes.
 const cells=new Map()
 function key(a,b,c){return a*65536+b*256+c}
 function put(n,verify){
   const [a,b,c]=n.v.map(v=>Math.floor(v*R/102))
   if(verify)for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(let k=c-1;k<=c+1;k++){
     const cell=cells.get(key(i,j,k))
     if(cell&&cell.some(m=>distance(n.v,m.v)<n.r+m.r))return false
   }
   const id=key(a,b,c)
   if(!cells.has(id))cells.set(id,[])
   cells.get(id).push(n)
   return true
 }
 kept.forEach(n=>put(n,false))
 const choices=sites.slice(2300).filter(n=>!check(n).length).sort((a,b)=>b.large-a.large||(a.high-a.low)-(b.high-b.low))
 const replacements=new Map()
 for(const n of choices){
   const i=waiting.findIndex(m=>m.large===n.large)
   if(i<0||!put(n,true))continue
   const [old]=waiting.splice(i,1)
   replacements.set(old.id,{...n,id:old.id,from:[old.x,old.y],reasons:[]})
 }
 return original.map(n=>replacements.get(n.id)||n)
}
