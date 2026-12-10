const point = ([x,z]) => ({ x,z })
const trap = ([x,z,rx,rz]) => ({ x,z,rx,rz })
function hole(name, par, pin, path, bunkers, water, trees) {
  return { name, par, tee: point([0,0]), pin: point(pin), fairway: path.map(point),
    bunkers: bunkers.map(trap), water: water.map(trap), trees: trees.map(point) }
}
export const tideline = {
  name: 'Tideline Links',
  holes: [
    hole('Lighthouse Run',4,[12,-345],[[-12,-95],[-17,-190],[10,-273]],[[21,-181,11,17],[-12,-318,10,14],[33,-342,9,12]],[[60,-230,28,54]], [[-44,-80],[-58,-94],[45,-117],[-57,-245]]),
    hole('Salt Marsh',3,[-19,-151],[[0,-50],[-14,-111]],[[7,-147,10,13],[-32,-128,9,8]],[[9,-73,32,22]], [[-45,-65],[42,-125],[-64,-134]]),
    hole('The Long Reach',5,[48,-465],[[-22,-110],[-34,-209],[14,-320],[49,-398]],[[5,-201,12,20],[25,-398,10,18]],[[64,-281,32,45]], [[42,-76],[-64,-208],[-53,-225],[72,-371]]),
    hole('Gull Rock',4,[-50,-302],[[17,-73],[34,-158],[-15,-239]],[[13,-202,12,15],[-31,-294,11,13]], [[-47,-164,30,42]], [[-42,-80],[63,-163],[65,-183]]),
    hole('Harbour Mouth',3,[20,-187],[[1,-64],[11,-131]],[[1,-172,9,12],[38,-179,10,14]], [[46,-104,29,32]], [[-37,-83],[-46,-99],[67,-164]]),
    hole('Homeward Sound',5,[-12,-489],[[30,-106],[51,-202],[20,-306],[-15,-401]],[[15,-193,12,20],[8,-463,11,13]], [[-38,-306,30,51]], [[65,-92],[83,-181],[-59,-382],[-46,-419]])
  ]
}
export function blankHole(i) {
  return hole('Hole ' + i, 4,[0,-300],[[0,-100],[0,-200]],[],[],[])
}
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
export const bearing = (a,b) => Math.atan2(b.x-a.x,a.z-b.z)
export function validCourse(c) {
  const name = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 50
  const pos = p => p && Number.isFinite(p.x) && Math.abs(p.x)<=180 && Number.isFinite(p.z) && p.z>=-550 && p.z<=45
  const area = p => pos(p) && [p.rx,p.rz].every(v=>Number.isFinite(v)&&v>=1&&v<=80)
  const list = (v,check) => Array.isArray(v) && v.length<=32 && v.every(check)
  return c && name(c.name) && Array.isArray(c.holes) && c.holes.length>=1 && c.holes.length<=18 &&
    c.holes.every(h=>h && name(h.name) && Number.isInteger(h.par) && h.par>=3 && h.par<=5 && pos(h.pin) && pos(h.tee) &&
      distance(h.tee,h.pin)>=8 && list(h.fairway,pos) && list(h.trees,pos) && list(h.water,area) && list(h.bunkers,area) &&
      ![h.pin,h.tee].some(p=>h.water.some(a=>inside(p,a))))
}
export const inside = (p,a) => ((p.x-a.x)/a.rx)**2+((p.z-a.z)/a.rz)**2<1
function segmentDistance(p,a,b) {
  const dx=b.x-a.x,dz=b.z-a.z
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)
}
// A continuous coastal envelope follows every segment, including east-west bends
// and double-backs. Placed hazards and their full editor footprints stay inland.
export function coastline(h) {
  const path=[h.tee,...h.fairway,h.pin]
  const features=[...h.bunkers,...h.water,...h.trees]
  const north=Math.min(...path.map(p=>p.z),...features.map(p=>p.z-(p.rz||0)))
  return {
    shoreAt(z) {
      let x=-Infinity
      for(let i=0;i<path.length;i++){
        const a=path[i],b=path[i+1]
        x=Math.max(x,a.x-.65*Math.abs(z-a.z))
        if(b && (z-a.z)*(z-b.z)<=0 && b.z!==a.z)
          x=Math.max(x,a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z))
      }
      const coast=x+57+8*Math.sin(z*.038)+6*Math.sin(z*.085)
      return features.reduce((edge,p)=>Math.max(edge,p.x+(p.rx||1)+8-.65*Math.max(0,Math.abs(z-p.z)-(p.rz||1))),coast)
    },
    landEnd(x) {return north-38-8*Math.sin(x*.028)-9*Math.sin(x*.092)}
  }
}
export function lie(h,p) {
  const edge=coastline(h)
  if(p.x>edge.shoreAt(p.z) || p.z<edge.landEnd(p.x) || h.water.some(a=>inside(p,a))) return 'Water'
  if(distance(h.pin,p)<15) return 'Green'
  if(distance(h.tee,p)<6) return 'Tee'
  if(h.bunkers.some(a=>inside(p,a))) return 'Bunker'
  const path=[h.tee,...h.fairway,h.pin]
  return path.slice(1).some((b,i)=>segmentDistance(p,path[i],b)<21)?'Fairway':'Rough'
}
