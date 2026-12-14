'use strict'
function r1Sites(rows){
 return prepareSites(rows).map((n,i)=>({...n,id:'R1-'+String(i+1).padStart(4,'0'),kept:Boolean(rows[i][9])}))
}
function plan(pool,layout,opt){
 if(opt.mode==='legacy')return screenSites(pool,opt)
 const base=screenSites(layout,{...opt,move:false})
 if(opt.mode==='r1')return base
 // Greedy planning with an inventory of old slots. Rank terrain and fault margins
 // within each size class. Retain a percentage of passing conservative sites.
 const old=screenSites(pool,{...opt,move:true})
 const passing=old.filter(n=>!n.reasons.length)
 const slots=old.map(n=>({...n,kept:true,reasons:n.reasons.length?n.reasons:['重排缺口']}))
 const score=n=>Math.min(20,n.fault-n.r)/20-(n.high-n.low)/2500-(n.first*50<=opt.level ? 0.5 : 0)
 const protectedIds=new Set(passing.sort((a,b)=>score(b)-score(a)).slice(0,Math.ceil(passing.length*opt.lock/100)).map(n=>n.id))
 const fixed=slots.filter(n=>protectedIds.has(n.id))
 fixed.forEach(n=>n.reasons=[])
 const key=n=>n.x.toFixed(6)+','+n.y.toFixed(6)
 const originals=new Set(passing.map(key))
 const result=[...fixed]
 const candidates=[...base,...passing]
 for(let i=2300;i<pool.length;i+=2300)candidates.push(...screenSites(pool.slice(i,i+2300),{...opt,move:false}))
 const available=candidates.filter(n=>!n.reasons.length)
 const byQuality=(a,b)=>score(b)-score(a)
 const open=slots.filter(n=>!protectedIds.has(n.id))
 for(const type of [true,false]){
   const wait=open.filter(n=>n.large===type)
   const queue=available.filter(n=>n.large===type).sort(byQuality)
   for(const n of queue){
     if(!wait.length)break
     if(result.some(m=>Math.abs(m.y-n.y)<1&&distance(n.v,m.v)<n.r+m.r-1e-6))continue
     const slot=wait.pop()
     Object.assign(slot,n,{id:slot.id,kept:originals.has(key(n)),reasons:[],from:undefined})
     result.push(slot)
   }
 }
 return slots.map((n,i)=>({...n,id:'OPT-'+String(i+1).padStart(4,'0')}))
}
