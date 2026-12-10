import * as T from 'three'
import { coastline } from './course.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const TAU = 2 * Math.PI
const V = (x, y, z) => new T.Vector3(x, y, z)
const clamp = T.MathUtils.clamp
function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
function addMesh(group, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}
const paint = color => new T.MeshStandardMaterial({ color, roughness: 0.83 })
function ellipsoid(group, material, x, y, z, sx, sy, sz) {
  const mesh = addMesh(group, new T.SphereGeometry(1, 20, 14), material, x, y, z)
  mesh.scale.set(sx, sy, sz)
  return mesh
}
function rod(group, material, a, b, r1, r2 = r1, sides = 12) {
  const delta = b.clone().sub(a)
  const mesh = addMesh(group, new T.CylinderGeometry(r2, r1, delta.length(), sides), material)
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  return mesh
}
function geometry(points, indices, colors, uvs) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (uvs) g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  return g
}
function polylineDistance(p, points) {
  let best = Infinity
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const t = clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz || 1), 0, 1)
    best = Math.min(best, Math.hypot(p.x-a.x-t*dx, p.z-a.z-t*dz))
  }
  return best
}

// A branching Monterey cypress silhouette, painted in layers from deep canopy to sunlit tips.
function cypressTexture(seed) {
  const r = random(seed)
  return canvasTexture(512, 512, ctx => {
    const foliage = []
    function branch(x, y, angle, length, width, depth) {
      const ex = x + Math.cos(angle) * length, ey = y + Math.sin(angle) * length
      ctx.lineWidth = width
      ctx.strokeStyle = depth > 3 ? '#4f4639' : '#64563e'
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + length*.08, y - length*.35, ex, ey); ctx.stroke()
      if (depth < 3) foliage.push([ex, ey, 13 + depth * 6 + r() * 14])
      if (!depth) return
      const spread = 0.42 + r() * .32
      branch(ex, ey, clamp(angle - spread, -3.25, -.32), length * (.63+r()*.14), width*.58, depth-1)
      branch(ex, ey, clamp(angle + spread, -2.8, -.15), length * (.64+r()*.15), width*.64, depth-1)
    }
    branch(257,509,-1.64+r()*.18,123,23,6)
    branch(254,445,-2.31,102,13,5)
    branch(255,425,-.89,95,15,5)
    for (const [x,y,rad] of foliage.sort((a,b)=>b[1]-a[1])) {
      for(let i=0;i<150;i++) {
        const a=r()*TAU, d=Math.sqrt(r()), px=x+Math.cos(a)*d*rad, py=y+Math.sin(a)*d*rad*.58
        const l=16+9*r()+(1-(py-y+rad*.6)/rad)*6
        ctx.fillStyle='hsl('+ (80+r()*27) +' 20% '+ l +'%)'
        ctx.beginPath(); ctx.ellipse(px,py,2+r()*5,1+r()*3.5,-.2,0,TAU); ctx.fill()
      }
    }
  })
}

function loft(group,material,rings) {
  const pts=[],idx=[],n=24
  rings.forEach(([x,y,z,rx,rz],j)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      pts.push(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz)
      if(j){const k=j*n+i, next=j*n+(i+1)%n;idx.push(k-n,k,next-n,next-n,k,next)}
    }
  })
  return addMesh(group,geometry(pts,idx),material)
}
function createGolfer(group) {
  const body = new T.Group(), rig = new T.Group()
  group.add(body); body.add(rig)
  const navy=paint('#486059'), polo=paint('#ad593e'), skin=paint('#bf8969'), cap=paint('#e5d8bb'), shoe=paint('#403d36'), chrome=paint('#a8b7b6')
  for (const s of [-1,1]) {
    loft(rig,navy,[
      [-.98,.088,s*.26,.09,.079],[-.98,.16,s*.26,.095,.09],[-.92,.32,s*.25,.080,.09],
      [-.85,.51,s*.224,.106,.107],[-.86,.57,s*.218,.115,.109],[-.93,.73,s*.178,.13,.139],
      [-1.01,.94,s*.114,.168,.16],[-1.02,1.01,s*.112,.134,.148]])
    ellipsoid(rig,shoe,-.90,.083,s*.26,.182,.082,.106)
    ellipsoid(rig,cap,-.9,.045,s*.26,.183,.036,.106)
    for(let i=0;i<3;i++)rod(rig,cap,V(-.882+i*.019,.148-i*.004,s*.26-.052),V(-.88+i*.019,.148-i*.004,s*.26+.052),.007)
  }
  const trunk = new T.Group()
  trunk.position.set(-1.04,.99,0)
  rig.add(trunk)
  loft(trunk,polo,[
    [0,-.038,0,.173,.221],[.005,.047,0,.178,.223],[.023,.114,0,.188,.235],[.053,.24,0,.171,.238],
    [.084,.365,0,.177,.251],[.109,.452,0,.161,.259],[.115,.505,0,.144,.248],
    [.119,.528,0,.114,.199],[.129,.54,0,.092,.096]])
  loft(trunk,shoe,[[0,-.031,0,.177,.224],[.004,.015,0,.18,.226]])
  rod(trunk,skin,V(.13,.50,0),V(.21,.655,0),.086)
  const collar=paint('#e7c5a1')
  loft(trunk,collar,[[.13,.52,0,.111,.122],[.147,.558,0,.102,.111],[.151,.575,0,.091,.103]])
  ellipsoid(trunk,skin,.212,.688,0,.115,.146,.109).rotation.z=-.24
  ellipsoid(trunk,skin,.319,.674,0,.047,.036,.040)
  for(const s of [-1,1]){
    ellipsoid(trunk,skin,.201,.686,s*.104,.028,.043,.019)
    ellipsoid(trunk,shoe,.292,.71,s*.061,.012,.009,.012)
  }
  ellipsoid(trunk,cap,.202,.783,0,.136,.096,.133)
  ellipsoid(trunk,cap,.311,.765,0,.147,.019,.13).rotation.z=-.18
  ellipsoid(trunk,polo,.203,.875,0,.019,.009,.019)
  for(const s of [-1,1]) {
    const shoulder=V(.111,.447,s*.195), elbow=V(.217,.237,s*.182), wrist=V(.365,.055,s*.042)
    ellipsoid(trunk,polo,shoulder.x,shoulder.y,shoulder.z,.115,.114,.107)
    rod(trunk,polo,shoulder,elbow,.113,.081)
    rod(trunk,skin,elbow,wrist,.072,.047)
    ellipsoid(trunk,skin,elbow.x,elbow.y,elbow.z,.071,.072,.071)
    ellipsoid(trunk,s===1?cap:skin,wrist.x,wrist.y,wrist.z,.060,.071,.045)
  }
  rod(trunk,chrome,V(.35,.1,0),V(.99,-.94,.01),.012,.009)
  rod(trunk,shoe,V(.35,.10,0),V(.45,-.07,0),.022)
  ellipsoid(trunk,shoe,.99,-.947,.03,.081,.043,.079)
  return {body,trunk}
}
function teePlaque(world,hole,height) {
  const group=new T.Group(), timber=paint('#645340'),brass=paint('#a38b56')
  const angle=Math.atan2(hole.pin.x-hole.tee.x,hole.tee.z-hole.pin.z)
  const x=hole.tee.x-4.4*Math.cos(angle)+2.3*Math.sin(angle)
  const z=hole.tee.z-4.4*Math.sin(angle)-2.3*Math.cos(angle)
  group.position.set(x,height(x,z),z);group.rotation.y=-angle+.17
  world.add(group)
  for(const dx of [-.59,.59]) addMesh(group,new T.BoxGeometry(.095,.88,.10),timber,dx,.44,0)
  addMesh(group,new T.BoxGeometry(1.65,.73,.10),brass,0,1.035,0)
  const texture=canvasTexture(768,336,ctx=>{
    ctx.fillStyle='#183c32';ctx.fillRect(0,0,768,336)
    ctx.strokeStyle='#c9ae70';ctx.lineWidth=3;ctx.strokeRect(13,13,742,310)
    ctx.fillStyle='#ecd8ad';ctx.textAlign='center';ctx.font='600 26px Georgia'
    ctx.fillText('T I D E L I N E    L I N K S',384,76,670)
    ctx.fillRect(85,100,598,2)
    ctx.font='italic 72px Georgia';ctx.fillText(hole.name,384,196,660)
    ctx.font='bold 32px sans-serif'
    ctx.fillText('PAR '+hole.par+'    ·    '+Math.round(Math.hypot(hole.pin.x-hole.tee.x,hole.pin.z-hole.tee.z))+' YD',384,264)
  })
  texture.anisotropy=8
  addMesh(group,new T.PlaneGeometry(1.61,.69),new T.MeshStandardMaterial({map:texture,roughness:.85}),0,1.035,.053)
}
function lighthouse(group,x,y,z) {
  const white=paint('#efe5ce'), red=paint('#a64b3b'), iron=paint('#3a4a4c')
  const base=V(x,y,z)
  rod(group,white,base,V(x,y+19,z),3.1,1.9,28)
  rod(group,red,V(x,y+12,z),V(x,y+14.6,z),2.37,2.24,28)
  rod(group,iron,V(x,y+19,z),V(x,y+19.6,z),2.55,2.55,28)
  rod(group,white,V(x,y+19.6,z),V(x,y+22,z),1.43,1.43,12)
  for(let i=0;i<12;i++) {
    const xx=x+Math.cos(i*TAU/12)*1.48, zz=z+Math.sin(i*TAU/12)*1.48
    rod(group,iron,V(xx,y+19.6,zz),V(xx,y+22,zz),.105)
  }
  rod(group,red,V(x,y+22,z),V(x,y+24.5,z),2.05,.18,16)
  rod(group,iron,V(x,y+24,z),V(x,y+25.5,z),.1)
  for (const dz of [2,14]) {
    addMesh(group,new T.BoxGeometry(11,3.5,6),white,x-11,y+1.75,z+dz)
    const roof = addMesh(group,new T.CylinderGeometry(1,1,11.8,3),red,x-11,y+4.4,z+dz)
    roof.rotation.z=Math.PI/2; roof.scale.set(2.9,1,4)
    for(const wx of [-3,0,3]) addMesh(group,new T.BoxGeometry(1.15,1.3,.15),iron,x-11+wx,y+2,z+dz+3)
  }
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7))
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.04
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.045,3200)
  scene.background=new T.Color('#b7d4da')
  scene.fog=new T.FogExp2('#b7d0cc',.0013)
  let sky,disposed=false
  new HDRLoader().load('/golf/links-sky.hdr', texture=>{
    if (disposed) {texture.dispose();return}
    sky=texture; texture.mapping=T.EquirectangularReflectionMapping
    scene.background=texture; scene.backgroundIntensity=.69; scene.backgroundRotation.y=2.8
  })
  const ambient=new T.HemisphereLight('#e6f0fe','#697663',1.36)
  const sun=new T.DirectionalLight('#fff0d4',1.82); sun.position.set(-90,125,45)
  scene.add(ambient,sun)
  const grass=new T.TextureLoader().load('/golf/grass.jpg')
  grass.wrapS=grass.wrapT=T.RepeatWrapping; grass.anisotropy=8
  const treeMaterials = [47,81,116,207].map(seed=>new T.SpriteMaterial({map:cypressTexture(seed),alphaTest:.20,transparent:false}))
  const shade=canvasTexture(64,64,ctx=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba(22,30,18,.62)');g.addColorStop(.5,'rgba(22,30,18,.4)');g.addColorStop(1,'rgba(22,30,18,0)')
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  })
  const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  function softShadow(group,x,y,z,w,d) {
    const mesh=addMesh(group,new T.PlaneGeometry(w,d),shadowMat,x,y,z)
    mesh.rotation.x=-Math.PI/2
    return mesh
  }
  const golfer=createGolfer(scene)
  const ballMap=canvasTexture(256,128,ctx=>{
    ctx.fillStyle='#fffcf3';ctx.fillRect(0,0,256,128)
    for(let j=0;j<13;j++) for(let i=0;i<27;i++){
      const x=i*10+(j%2)*5,y=j*10, g=ctx.createRadialGradient(x-1,y-1,0,x,y,3.6)
      g.addColorStop(0,'#cccac0');g.addColorStop(.65,'#e4e4dc');g.addColorStop(1,'#fffff8')
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,3.6,0,TAU);ctx.fill()
    }
  })
  const ballMesh=addMesh(scene,new T.SphereGeometry(.082,28,18),new T.MeshStandardMaterial({map:ballMap,roughness:.55}))
  const ballShadow=softShadow(scene,0,.04,0,.45,.30), golferShadow=softShadow(scene,0,.04,0,2.15,.80)
  const aimDots = new T.Group(); scene.add(aimDots)
  const dotMat=new T.MeshBasicMaterial({color:'#fff1b2',transparent:true,opacity:.78,depthWrite:false})
  for(let i=0;i<7;i++) {
    const dot=addMesh(aimDots,new T.CircleGeometry(.045+i*.011,14),dotMat,0,0,-1.45-i*.85)
    dot.rotation.x=-Math.PI/2
  }
  let world=null, height=()=>0, flag, ocean, flyoverPath, previousTime, previousMode, strikeTime=0, snap=true
  const desired=V(0,0,0), look=V(0,0,0), focus=V(0,0,0)
  const coursePoint = V(0, 0, 0), courseDirection = V(0, 0, 0)
  function clearWorld() {
    if(!world)return
    const geometries=new Set(), materials=new Set()
    world.traverse(obj=>{
      if(obj.geometry)geometries.add(obj.geometry)
      if(obj.material && !treeMaterials.includes(obj.material) && obj.material!==shadowMat)materials.add(obj.material)
    })
    geometries.forEach(g=>g.dispose())
    materials.forEach(m=>{if(m.map && m.map!==grass)m.map.dispose();m.dispose()})
    scene.remove(world)
  }
  function setHole(hole) {
    clearWorld(); world=new T.Group();scene.add(world);snap=true
    previousMode=undefined
    const {tee,pin}=hole
    const path=[tee,...(hole.fairway||[]),pin]
    const cameraPath = path
      .map(({ x, z }) => V(x, 0, z))
      .filter((point, i, points) => !i || point.distanceToSquared(points[i - 1]) > 0)
    flyoverPath = new T.CatmullRomCurve3(cameraPath)
    const bounds=[...path,...(hole.water||[]),...(hole.bunkers||[]),...(hole.trees||[])]
    const xmin=Math.min(-222,...bounds.map(p=>p.x-225)), xmax=Math.max(222,...bounds.map(p=>p.x+165))
    const zmin=Math.min(...bounds.map(p=>p.z-(p.rz||0)))-175,zmax=Math.max(88,...bounds.map(p=>p.z+100))
    const r=random(331+Math.floor(Math.abs(pin.z)*11+Math.abs(pin.x)*7))
    const centerAt=z=>{
      let best=Infinity, result=tee.x
      for(let i=1;i<path.length;i++) {
        const a=path[i-1],b=path[i], t=clamp((z-a.z)/(b.z-a.z || 1),0,1)
        const d=Math.abs(z-a.z-(b.z-a.z)*t)
        if(d<best){best=d;result=a.x+(b.x-a.x)*t}
      }
      return result
    }
    const { shoreAt,landEnd } = coastline(hole)
    const landEdge=(x,z)=>Math.min(shoreAt(z)-x,z-landEnd(x))
    const contours=(x,z)=>{
      const edge=landEdge(x,z)
      if(edge<0)return -7.0+Math.max(-2,edge)*.35
      const clear=clamp((polylineDistance({x,z},path)-21)/29,0,1)
      const dune = x>centerAt(z) ? .34 : 1
      const teeBluff=7.8*Math.exp(-((Math.hypot(x-tee.x,z-tee.z)/43)**2))
      const fairwayRoll=1.3+1.1*Math.sin(z*.037+x*.025)+.75*Math.cos(z*.021-x*.049)
      return (teeBluff+fairwayRoll+dune*clear*(3.4+2.4*Math.sin(x*.061+z*.052)+1.4*Math.sin(z*.081-x*.037))) * clamp(edge/5,0,1)
    }
    const ponds=hole.water.map(p=>({...p,level:contours(p.x,p.z)-.3}))
    const teeLevel=contours(tee.x,tee.z),greenLevel=contours(pin.x,pin.z)
    height=(x,z)=>{
      let y=contours(x,z)
      for(const pond of ponds){
        const margin=(Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz)-1)*Math.min(pond.rx,pond.rz)
        y=T.MathUtils.lerp(pond.level-.08,y,T.MathUtils.smoothstep(margin,.15,3))
      }
      y=T.MathUtils.lerp(teeLevel,y,T.MathUtils.smoothstep(Math.hypot(x-tee.x,z-tee.z),6.5,12))
      return T.MathUtils.lerp(greenLevel,y,T.MathUtils.smoothstep(Math.hypot(x-pin.x,z-pin.z),15,21))
    }
    const texw=1536,texh=Math.min(3072,Math.max(1024,Math.round(texw*(zmax-zmin)/(xmax-xmin))))
    const map=canvasTexture(texw,texh,ctx=>{
      ctx.scale(texw/(xmax-xmin),texh/(zmax-zmin));ctx.translate(-xmin,-zmin)
      ctx.fillStyle='#76814d';ctx.fillRect(xmin,zmin,xmax-xmin,zmax-zmin)
      const ellipse=(x,z,rx,rz)=>{ctx.beginPath();ctx.ellipse(x,z,rx,rz,0,0,TAU)}
      // Join each waypoint with a mown corridor and rounded ends.
      const corridor = width=>{
        ctx.beginPath();ctx.moveTo(tee.x,tee.z)
        path.slice(1).forEach(p=>ctx.lineTo(p.x,p.z))
        ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.stroke()
      }
      ctx.strokeStyle='#74924d';corridor(44)
      ctx.strokeStyle='#4e8441';corridor(42)
      ctx.save()
      // Intermediate composite is a mask for alternating mower passes.
      const bands=document.createElement('canvas');bands.width=texw;bands.height=texh
      const bc=bands.getContext('2d');bc.setTransform(ctx.getTransform());bc.strokeStyle='#fff';bc.lineWidth=42;bc.lineCap='round';bc.lineJoin='round'
      bc.beginPath();bc.moveTo(tee.x,tee.z);path.slice(1).forEach(p=>bc.lineTo(p.x,p.z));bc.stroke()
      bc.globalCompositeOperation='source-in';bc.fillStyle='rgba(165,195,112,.16)'
      bc.beginPath();for(let z=zmin-100;z<zmax+100;z+=19){bc.moveTo(xmin,z);bc.lineTo(xmax,z+65);bc.lineTo(xmax,z+74.5);bc.lineTo(xmin,z+9.5);bc.closePath()}bc.fill()
      ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(bands,0,0);ctx.restore()
      ellipse(pin.x,pin.z,16,16);ctx.fillStyle='#65893f';ctx.fill()
      ellipse(pin.x,pin.z,15,15);ctx.fillStyle='#9eb95c';ctx.fill()
      ctx.fillStyle='#698f44';ctx.fillRect(tee.x-5,tee.z-2.2,10,6)
      ctx.fillStyle='#769950';ctx.fillRect(tee.x-4.7,tee.z-2,9.4,5.6)
      for(const b of hole.bunkers||[]) {
        ellipse(b.x,b.z,b.rx+.6,b.rz+.65);ctx.fillStyle='#686a41';ctx.fill()
        ellipse(b.x,b.z,b.rx,b.rz);ctx.fillStyle='#d8c393';ctx.fill()
        ellipse(b.x+.12,b.z+.29,b.rx*.95,b.rz*.92);ctx.fillStyle='#e6d5ab';ctx.fill()
      }
      for(const w of hole.water||[]) {
        ellipse(w.x,w.z,w.rx+.55,w.rz+.55);ctx.fillStyle='#5d7451';ctx.fill()
        ellipse(w.x,w.z,w.rx,w.rz);ctx.fillStyle='#638f93';ctx.fill()
      }
    })
    map.anisotropy=8
    const terrainMat=new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide})
    terrainMat.onBeforeCompile=shader=>{
      shader.uniforms.detail={value:grass}
      shader.vertexShader='varying vec3 terrainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainPoint=position;')
      shader.fragmentShader='uniform sampler2D detail;varying vec3 terrainPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float micro=dot(texture2D(detail,terrainPoint.xz*.23).rgb,vec3(.29,.59,.12));
        float broad=dot(texture2D(detail,terrainPoint.xz*.019).rgb,vec3(.29,.59,.12));
        float blades=fract(sin(dot(floor(terrainPoint.xz*360.),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=.32+micro*1.50+broad*.37+(blades-.5)*.12*exp(-.23*length(cameraPosition-terrainPoint));`)
    }
    const nx=124,nz=Math.ceil((zmax-zmin)/3),points=[],uvs=[],idx=[]
    for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
      const x=xmin+i/nx*(xmax-xmin),z=zmin+j/nz*(zmax-zmin)
      points.push(x,height(x,z),z);uvs.push(i/nx,1-j/nz)
      if(i<nx && j<nz){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
    }
    addMesh(world,geometry(points,idx,null,uvs),terrainMat)
    const waterMat=new T.ShaderMaterial({
      uniforms:{t:{value:0},deep:{value:new T.Color('#377f8a')},pale:{value:new T.Color('#a6c3c0')}},
      vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:`uniform float t;uniform vec3 deep,pale;varying vec3 p;
        void main(){vec2 a=p.xz;float d=length(cameraPosition-p);
        float wave=.5+.5*sin(a.y*1.7+a.x*.43+1.7*sin(a.x*.088)+t*.72);
        float ripple=exp(-fwidth(a.y*1.7+a.x*.43))*pow(wave,12.)*(.5+.5*sin(a.x*.3+a.y*.08+t*.36));
        vec3 col=mix(deep,pale,.18+.46*exp(-abs(a.y+220.)/156.)+.24*ripple);
        col+=vec3(.32,.31,.24)*ripple*exp(-d/650.);
        col=mix(col,vec3(.48,.62,.62),1.-exp(-d*.0011));gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`
    })
    ocean=waterMat
    const sea=addMesh(world,new T.PlaneGeometry(5400,5400),waterMat,0,-4.6,0);sea.rotation.x=-Math.PI/2
    for(const w of ponds){
      const pond=addMesh(world,new T.CircleGeometry(1,64),waterMat,w.x,w.level+.02,w.z)
      pond.rotation.x=-Math.PI/2;pond.scale.set(w.rx,w.rz,1)
    }
    // Pale surf lines and exposed cliffs follow the course footprint.
    const coast=[]
    for(let x=xmin;x<shoreAt(landEnd(x));x+=2)coast.push([x,landEnd(x)])
    for(let z=landEnd(shoreAt(pin.z));z<zmax;z+=2)coast.push([shoreAt(z),z])
    const cliffPts=[],cliffColor=[],cliffIdx=[]
    coast.forEach(([x,z],i)=>{
      const beyond= z<landEnd(x)+1 ? [0,-1]:[1,0]
      const offset=2+.8*Math.sin(i*.77)
      for(let j=0;j<4;j++){
        const dist=[-.9,.05,offset,offset+2.1][j]
        cliffPts.push(x+dist*beyond[0],[.09,-.65,-4.5,-4.48][j]+(j===1?.28*Math.sin(i):0),z+dist*beyond[1])
        const col=new T.Color(['#918658','#a3977c','#746e61','#cfddd1'][j]);col.multiplyScalar(.92+.12*r());cliffColor.push(col.r,col.g,col.b)
      }
      if(i)for(let j=0;j<3;j++){const a=i*4+j;cliffIdx.push(a-4,a,a-3,a,a+1,a-3)}
    })
    addMesh(world,geometry(cliffPts,cliffIdx,cliffColor),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
    // Layered headlands keep a readable horizon as the player turns.
    for(let layer=0;layer<3;layer++){
      const verts=[],colors=[],indices=[]
      for(let i=0;i<=180;i++){
        const a=i*TAU/180,dist=610+layer*220
        const peak=12+layer*10+(11+layer*4)*Math.sin(a*7+layer)+7*Math.sin(a*13.1+layer)+4*Math.sin(a*29+layer)
        for(let j=0;j<3;j++) {
          const radius=dist+j*19,y=[-6,peak*.54,peak][j]
          verts.push(tee.x+Math.sin(a)*radius,y,tee.z+Math.cos(a)*radius)
          const c=new T.Color(['#7f9783','#8ea59b','#9daead'][layer]);c.multiplyScalar(.85+j*.07+r()*.06);colors.push(c.r,c.g,c.b)
        }
        if(i){let k=i*3;indices.push(k-3,k,k-2,k,k+1,k-2,k-2,k+1,k-1,k+1,k+2,k-1)}
      }
      addMesh(world,geometry(verts,indices,colors),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    }
    const landX=pin.x+37,landZ=landEnd(landX)-42
    ellipsoid(world,paint('#7e8064'),landX,-7.4,landZ,52,13,30)
    ellipsoid(world,paint('#83935e'),landX,1.4,landZ,40,5.0,22)
    lighthouse(world,landX,5.6,landZ)
    function tree(x,z,size,which) {
      const y=height(x,z),sprite=new T.Sprite(treeMaterials[which])
      sprite.center.set(.5,0);sprite.scale.set(size*1.17,size,1);sprite.position.set(x,y-.12,z);world.add(sprite)
      softShadow(world,x+size*.18,y+.045,z,size*.95,size*.49)
    }
    ;(hole.trees||[]).forEach((p,i)=>tree(p.x,p.z,10+r()*5,i%4))
    for(let i=0;i<90;i++){
      const z=zmin+r()*(zmax-zmin),x=centerAt(z)-(34+r()*99)
      if(landEdge(x,z)>6 && polylineDistance({x,z},path)>26)tree(x,z,9+r()*11,i%4)
    }
    const blades=[],bladeColors=[],bladeIndices=[]
    for(let n=0;n<7800;n++){
      const z=pin.z-45+r()*(Math.abs(pin.z-tee.z)+76),x=centerAt(z)+(r()-.5)*140
      if(landEdge(x,z)<1 || polylineDistance({x,z},path)<21)continue
      const y=height(x,z)-.08
      for(let b=0;b<7;b++){
        const bx=x+(r()-.5)*.6,bz=z+(r()-.5)*.6,h=.27+r()*.54, idx=blades.length/3
        blades.push(bx-.04,y,bz,bx+.04,y,bz,bx+.11+r()*.13,y+h,bz+.06)
        const c=new T.Color().setHSL(.125+r()*.045,.23+r()*.18,.26+r()*.18,T.SRGBColorSpace)
        bladeColors.push(c.r*.65,c.g*.65,c.b*.65,c.r,c.g,c.b,c.r*1.3,c.g*1.3,c.b*1.3);bladeIndices.push(idx,idx+1,idx+2)
      }
    }
    addMesh(world,geometry(blades,bladeIndices,bladeColors),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    // Lacquered tee blocks and a striped flagstick frame each end of the hole.
    teePlaque(world,hole,height)
    const cream=paint('#fff4dd'), orange=paint('#c46838')
    for(const s of [-1,1]){
      const x=tee.x+s*3.45,z=tee.z+.12,y=height(x,z)
      rod(world,orange,V(x-.19,y+.15,z),V(x+.19,y+.15,z),.15,.15)
      rod(world,cream,V(x-.046,y+.15,z),V(x+.046,y+.15,z),.154,.154)
      softShadow(world,x+.03,y+.028,z,.6,.42)
    }
    const py=height(pin.x,pin.z)
    const cup=addMesh(world,new T.CircleGeometry(.28,32),new T.MeshBasicMaterial({color:'#243123'}),pin.x,py+.032,pin.z)
    cup.rotation.x=-Math.PI/2
    for(let i=0;i<6;i++)rod(world,i%2?cream:orange,V(pin.x,py+i*.52,pin.z),V(pin.x,py+(i+1)*.52,pin.z),.039)
    flag=addMesh(world,new T.PlaneGeometry(1.42,.82,12,4),new T.MeshStandardMaterial({color:'#ef633f',side:T.DoubleSide,roughness:.95}),pin.x,py+3.13,pin.z)
    flag.geometry.translate(.71,-.41,0)
  }
  function flyoverCamera(progress) {
    // Slow down over the green and frame the hazards from the side of the fairway.
    const along = Math.sin(progress * Math.PI / 2)
    const descent = T.MathUtils.smoothstep(along, 0.72, 1)
    flyoverPath.getPointAt(along, coursePoint)
    flyoverPath.getTangentAt(along, courseDirection)
    flyoverPath.getPointAt(Math.min(1, along + 35 / flyoverPath.getLength()), look)
    const side = 28 - 14 * descent
    const behind = 21 - 4 * descent
    const x = coursePoint.x - courseDirection.x * behind - courseDirection.z * side
    const z = coursePoint.z - courseDirection.z * behind + courseDirection.x * side
    desired.set(x, Math.max(height(x, z), height(coursePoint.x, coursePoint.z)) + 44 - 27 * descent, z)
    look.y = height(look.x, look.z) + 0.6
  }
  function render(ball, aim, time, { mode, wind, flyover }) {
    if(!world || !ball)return
    const width=canvas.clientWidth || 800,heightPx=canvas.clientHeight || 500
    if(canvas.width!==Math.floor(width*renderer.getPixelRatio()) || canvas.height!==Math.floor(heightPx*renderer.getPixelRatio()))renderer.setSize(width,heightPx,false)
    if(camera.aspect!==width/heightPx){camera.aspect=width/heightPx;camera.updateProjectionMatrix()}
    const dt=clamp(time-(previousTime??time),.001,.1)
    previousTime=time
    const dx=Math.sin(aim), dz=-Math.cos(aim), h=height(ball.x,ball.z)
    const flight=mode==='flight', y=Math.max(0,ball.y||0)
    ballMesh.position.set(ball.x,h+y+.089,ball.z)
    ballMesh.scale.setScalar(flight?Math.min(3,1+y*.085):1)
    ballShadow.position.set(ball.x+.035,h+.048,ball.z+.02)
    ballShadow.visible=y<8
    if(!flight) {
      golfer.body.position.set(ball.x,h,ball.z);golfer.body.rotation.y=-aim
      golferShadow.position.set(ball.x-Math.cos(aim)*.7,h+.045,ball.z-Math.sin(aim)*.7)
      golferShadow.rotation.z=aim-.25
      aimDots.position.set(ball.x,h+.05,ball.z);aimDots.rotation.y=-aim
    } else if(previousMode!=='flight')strikeTime=time
    const swing=flight?clamp((time-strikeTime)*3.7,0,1):0
    golfer.trunk.rotation.y=-swing*1.65
    golfer.trunk.rotation.z=swing*.36
    golfer.body.visible=!flight || time-strikeTime<.85
    golferShadow.visible=golfer.body.visible;aimDots.visible=mode==='aim'
    const dist=flight?8+Math.min(y*.31,9):6.5
    desired.set(ball.x-dx*dist, h+(flight?4.1+y*.82:2.25),ball.z-dz*dist)
    look.set(ball.x+dx*(flight?7:4),h+(flight?y*.73:.32),ball.z+dz*(flight?7:4))
    if (mode === 'flyover') flyoverCamera(flyover)
    if(snap || mode==='flyover' || previousMode==='flyover'){camera.position.copy(desired);focus.copy(look);snap=false}
    else{camera.position.lerp(desired,1-Math.exp(-dt*(flight?4:7)));focus.lerp(look,1-Math.exp(-dt*7))}
    camera.lookAt(focus)
    flag.rotation.y = Math.PI / 2 - wind.heading
    const verts=flag.geometry.attributes.position
    for (let i = 0; i < verts.count; i++) {
      const x = verts.getX(i)
      verts.setZ(i, x * (0.035 + wind.mph * 0.009) * Math.sin(x * 5 - time * (2 + wind.mph * 0.36) + verts.getY(i) * 0.6))
    }
    verts.needsUpdate=true;flag.geometry.computeVertexNormals()
    ocean.uniforms.t.value=time
    renderer.render(scene,camera)
    previousMode=mode
  }
  return {setHole,render,dispose(){
    disposed=true;clearWorld();sky?.dispose();grass.dispose()
    treeMaterials.forEach(m=>{m.map.dispose();m.dispose()});shade.dispose()
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});ballMap.dispose();renderer.dispose()
  }}
}
