export function atmosphere(){
 const canvas=document.querySelector('#rain'),ctx=canvas.getContext('2d')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const drops=Array.from({length:140},()=>[Math.random(),Math.random(),.3+Math.random()])
 function resize(){
 canvas.width=canvas.clientWidth
 canvas.height=canvas.clientHeight
 }
 resize()
 addEventListener('resize',resize)
 let frame
 function paint(t){
 const {width:w,height:h}=canvas
 ctx.clearRect(0,0,w,h)
 ctx.strokeStyle='rgba(209,241,245,.19)'
 ctx.beginPath()
 for(const [u,v,s] of drops){
 const y=(v*h+t*s*.64)%(h+60)
 const x=(u*w+h*.32-y*.32)%w
 ctx.moveTo(x,y)
 ctx.lineTo(x-9*s,y+28*s)
 }
 ctx.stroke()
 frame=requestAnimationFrame(paint)
 }
 function update(){
 cancelAnimationFrame(frame)
 ctx.clearRect(0,0,canvas.width,canvas.height)
 if(!motion.matches&&canvas.getBoundingClientRect().bottom>0)frame=requestAnimationFrame(paint)
 }
 new IntersectionObserver(update).observe(canvas)
 motion.addEventListener('change',update)
 document.querySelector('.sound i').innerHTML=[6,13,22,10,18,27,14,8,15,6].map((h,i)=>`<b style="height:${h}px;animation-delay:-${i*.13}s"></b>`).join('')
 let audio,gain
 return {
 active:false,
 toggle(){
 if(!audio){
 audio=new AudioContext()
 const buffer=audio.createBuffer(1,4*audio.sampleRate,audio.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
 noise.buffer=buffer
 noise.loop=true
 filter.frequency.value=1500
 gain=audio.createGain()
 gain.gain.value=0
 noise.connect(filter).connect(gain).connect(audio.destination)
 noise.start()
 }
 audio.resume()
 this.active=!this.active
 this.mute(false)
 },
 mute(value){gain?.gain.setTargetAtTime(this.active&&!value ? .11 :0,audio.currentTime,.15)}
 }
}
