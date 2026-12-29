import * as T from 'three'

export function mount(host){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(38,1,.1,100)
 camera.position.z=7
 const profile=[]
 for(let i=0;i<=64;i++){
 const t=Math.PI*i/64
 profile.push(new T.Vector2(Math.sin(t)*(1+.53*Math.cos(t))*Math.min(1,(Math.PI-t)*1.6),-1.55*Math.cos(t)))
 }
 const jewel=new T.Mesh(new T.LatheGeometry(profile,96),
 new T.MeshPhysicalMaterial({color:0xb20925,roughness:.24,metalness:.28,clearcoat:1,clearcoatRoughness:.14}))
 scene.add(jewel,new T.HemisphereLight(0xffefe8,0x770018,1.1))
 for(const [x,y,z,power,color] of [[-3,5,4,4,0xffe5ce],[4,2,-2,7,0xffb869],[0,-4,1,2,0xff4657]]){
 const light=new T.DirectionalLight(color,power)
 light.position.set(x,y,z)
 scene.add(light)
 }
 const orbit=new T.Group()
 scene.add(orbit)
 const gold=new T.MeshBasicMaterial({color:0xeac585})
 for(let i=0;i<2;i++){
 const ring=new T.Mesh(new T.TorusGeometry(1.85+i*.2,.006,8,160),gold)
 ring.rotation.x=1.16+i*.55
 ring.rotation.y=i*.4
 const bead=new T.Mesh(new T.SphereGeometry(.052),gold)
 bead.position.x=(i?-1:1)*(1.85+i*.2)
 ring.add(bead)
 orbit.add(ring)
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let visible=false,target=0
 host.addEventListener('pointermove',e=>target=(e.clientX-host.getBoundingClientRect().left)/host.clientWidth-.5)
 host.addEventListener('pointerleave',()=>target=0)
 function draw(t){
 const p=motion.matches?0:-host.parentElement.getBoundingClientRect().top/innerHeight
 jewel.position.y=motion.matches?0:.08*Math.sin(t*.0018)
 jewel.rotation.z=motion.matches?0:.15*Math.sin(p*3)+target*.35
 orbit.rotation.z=p*1.4-.36
 orbit.rotation.y=motion.matches?0:t*.00035+target
 renderer.render(scene,camera)
 }
 function animate(){
 renderer.setAnimationLoop(visible&&!motion.matches?draw:null)
 draw(0)
 }
 motion.addEventListener('change',animate)
 new ResizeObserver(()=>{
 const {clientWidth:w,clientHeight:h}=renderer.domElement
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 camera.position.z=7/Math.min(camera.aspect,1)
 camera.updateProjectionMatrix()
 draw(0)
 }).observe(host)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;animate()}).observe(host)
 host.append(renderer.domElement)
 host.querySelector('img').hidden=true
}

