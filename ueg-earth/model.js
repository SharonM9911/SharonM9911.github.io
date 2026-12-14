'use strict'
const rad=Math.PI/180, R=6371.0088, target=2300
const polygons=regions.map(([name,pts])=>{
  const x=pts.map(p=>p[0]), y=pts.map(p=>p[1])
  return {name,pts,l:Math.min(...x),r:Math.max(...x),b:Math.min(...y),t:Math.max(...y)}
})
function locate(x,y){
  for(const {l,r,b,t,pts,name} of polygons){
    if(x<l||x>r||y<b||y>t)continue
    let inside=false
    for(let j=1;j<pts.length;j++){
      const [a,b]=pts[j-1],[c,d]=pts[j]
      if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside
    }
    if(inside)return name
  }
}
function vector(x,y){
  return [Math.cos(y*rad)*Math.cos(x*rad),Math.cos(y*rad)*Math.sin(x*rad),Math.sin(y*rad)]
}
function distance(a,b){
  return 2*R*Math.asin(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2)
}
// Latitude rows separated by d. Invert the haversine formula along each row.
function simulate(d,phase=0,ratio=30){
  const nodes=[], counts={}
  for(let row=0; ; row++){
    const y=30+((5+phase)%10)/10*d/R/rad+row*d/R/rad
    if(y>54)break
    const dx=2*Math.asin(Math.sin(d/(2*R))/Math.cos(y*rad))/rad
    for(let x=73+((.5*(row%2)+phase*.37)%1)*dx;x<136;x+=dx){
      const area=locate(x,y)
      if(!area)continue
      const id=nodes.length+1
      nodes.push({id:'SIM-'+String(id).padStart(4,'0'),x,y,area,v:vector(x,y),large:Math.round(id*ratio/100)>Math.round((id-1)*ratio/100)})
      counts[area]=(counts[area]||0)+1
    }
  }
  return {nodes,counts}
}
