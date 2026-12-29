import '@fontsource-variable/readex-pro'
import '@fontsource-variable/figtree'
import './style.css'
import { atmosphere } from './rain.js'

const copy = {
 ar:{
 nav:['الرئيسية','عن نداء','كيف يعمل','الفيلم'],menu:'القائمة',close:'إغلاق',
 tag:'منصة للتبرع بالدم',title:'نداء واحد<br>قد ينقذ <em>حياة</em>',
 sub:'نربط من يحتاج إلى الدم بالمتبرعين القريبين منه، عشان يوصل النداء في الوقت اللي يفرق.',
 watch:'شاهد الفيلم',how:'كيف يعمل نداء؟',scroll:'مرّر لاكتشاف المزيد',sound:['شغّل صوت المطر','أوقف صوت المطر'],
 steps:[
 ['عن نداء','وراء كل نداء، إنسان.','في ممرّ المستشفى، أب ينتظر خبرًا عن ابنته. وعلى بُعد شوارع قليلة، شخص مستعد للتبرع. فكرة نداء تبدأ بسؤال واحد، إزاي نوصلهم ببعض؟'],
 ['إرسال النداء','من المستشفى يبدأ النداء.','تحدّد الأسرة المستشفى وفصيلة الدم المطلوبة، وتشارك طلب التبرع من مكان واحد.'],
 ['وصول النداء','على بُعد إشعار.','يصل الطلب إلى متبرعين قريبين، ومعه تفاصيل الاحتياج ومكان التبرع.'],
 ['تلبية النداء','خطوة نحو المستشفى.','يتواصل المتبرع مع صاحب الطلب ويتوجّه إلى المستشفى، حيث يتولى الفريق الطبي إجراءات التبرع.']],
 film:'فيلم نداء  ·  ٤٥ ثانية',story:'حكاية نداء',chapters:['الانتظار','الإشعار','التبرع','اللقاء'],full:'شاهد الفيلم كاملًا',share:'شارك نداء ↗',copied:'تم نسخ الرابط',top:'العودة للأعلى ↑'
 },
 en:{
 nav:['Home','About Nidaa','How it works','Film'],menu:'Menu',close:'Close',
 tag:'Blood donation platform',title:'One call<br>can save <em>a life</em>',
 sub:'Nidaa connects people who need blood with nearby donors when every minute counts.',
 watch:'Watch the film',how:'How it works',scroll:'Scroll to explore',sound:['Play rain sounds','Mute rain sounds'],
 steps:[
 ['About Nidaa','A person behind every call.','A father waits for news of his daughter in a hospital corridor. A few streets away, someone is ready to donate. Nidaa began with a question. How can we bring them together?'],
 ['Send a request','It starts at the hospital.','The family shares the hospital location and the blood type needed in a single request.'],
 ['Reach a donor','A notification away.','Nearby donors receive the request with details about what’s needed and where to go.'],
 ['Answer the call','On the way.','A donor gets in touch with the family and heads to the hospital, where the medical team handles the donation.']],
 film:'NIDAA SHORT FILM  ·  45 SECONDS',story:'The story of Nidaa',chapters:['The wait','The alert','The donation','The reunion'],full:'Watch the full film',share:'Share Nidaa ↗',copied:'Link copied',top:'Back to top ↑'
 }
}
const $ = s => document.querySelector(s)
const ids=['home','about','journey','story']
let lang=localStorage.getItem('nidaa-language')==='en'?'en':'ar'
const ambient=atmosphere()
function render(){
 const t=copy[lang]
 document.documentElement.lang=lang
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t[el.dataset.t])
 $('.lang span').textContent=lang==='ar'?'English':'العربية'
 $('.menu').ariaLabel=t.menu
 $('.close').ariaLabel=t.close
 $('nav').innerHTML=t.nav.map((name,i)=>`<a href="#${ids[i]}">${name}</a>`).join('')
 $('h1').innerHTML=t.title
 $('.sound span').textContent=t.sound[+ambient.active]
 $('.steps').innerHTML=t.steps.map(([tag,title,body],i)=>`<article ${i===1?'id="journey"':''}><div><div class="tag">${i?'0'+i+' / ':''}${tag}</div><h2>${title}</h2><p>${body}</p></div></article>`).join('')
 $('.frames').innerHTML=[7,17,33,39].map((time,i)=>`<button data-play="${[0,15,29,36][i]}"><img src="/${time}.webp" loading="lazy" alt=""><span>${t.chapters[i]}<small dir="ltr">▶ &nbsp; 00:${['00','15','29','36'][i]}</small></span></button>`).join('')
 highlight()
}
function highlight(){
 const index=ids.findLastIndex(id=>$('#'+id).getBoundingClientRect().top<innerHeight*.52)
 document.querySelectorAll('nav a').forEach((a,i)=>a.classList.toggle('active',i===index))
 $('header').classList.toggle('solid',scrollY>40)
}
render()
addEventListener('scroll',highlight,{passive:true})
function menu(open){
 $('header').classList.toggle('open',open)
 $('.menu').ariaExpanded=String(open)
}
$('.lang').onclick=()=>{
 lang=lang==='ar'?'en':'ar'
 localStorage.setItem('nidaa-language',lang)
 render()
}
$('.menu').onclick=()=>menu($('.menu').ariaExpanded!=='true')
const video=$('video'),dialog=$('dialog')
document.addEventListener('click',e=>{
 if(!e.target.closest('.menu'))menu(false)
 const play=e.target.closest('[data-play]')
 if(play){
 dialog.showModal()
 ambient.mute(true)
 video.currentTime=Number(play.dataset.play)
 video.play().catch(()=>{})
 }
 if(e.target===dialog||e.target.closest('.close'))dialog.close()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
dialog.onclose=()=>{video.pause();ambient.mute(false)}
$('.sound').onclick=()=>{
 ambient.toggle()
 $('.sound').ariaPressed=String(ambient.active)
 $('.sound span').textContent=copy[lang].sound[+ambient.active]
}
$('.share').onclick=async()=>{
 const url=location.href.split('#')[0]
 try{
 if(navigator.share)return await navigator.share({title:'NIDAA',url})
 await navigator.clipboard.writeText(url)
 $('.share').textContent=copy[lang].copied
 setTimeout(()=>$('.share').textContent=copy[lang].share,2000)
 }catch(e){if(e.name!=='AbortError')prompt(copy[lang].share,url)}
}
const observer=new IntersectionObserver(([e])=>{
 if(e.isIntersecting){
 observer.disconnect()
 import('./drop.js').then(m=>m.mount($('.visual'))).catch(()=>{})
 }
},{rootMargin:'500px'})
observer.observe($('#about'))

