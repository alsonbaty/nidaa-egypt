/* ---------- مكالمة الطوارئ (محاكاة): رنة جوه التطبيق، وصوت الموبايل بيقرا كلام مكتوب من قبل. مفيش رقم بيرن ---------- */
const SAY={'O+':'أو موجب','A+':'إيه موجب','B+':'بي موجب','AB+':'إيه بي موجب','O-':'أو سالب','A-':'إيه سالب','B-':'بي سالب','AB-':'إيه بي سالب'};
const CALL_WAIT=12e3,RING_MS=28e3;
const callText=c=>{const f=forecast(c.t);return`أهلاً ${S.me.name.split(' ')[0]}. دي مكالمة آلية من نداء مصر. فصيلة ${SAY[c.t]} مطلوبة دلوقتي في ${c.gov}${f.low?`، والمخزون المتوقع يكفي ${f.cover<1?'أقل من يوم':days(Math.floor(f.cover))} بس`:''}. تقدر تيجي تتبرع؟`};
const CALL_END={yes:'شكراً ليك. اختار ميعادك دلوقتي، وطبيب بنك الدم هو اللي بيقرر قبل التبرع.',no:'ولا يهمك، هنكلم حد تاني. شكراً إنك رديت.'};
const callScreen=()=>{const c=U.call,f=forecast(c.t),said=c.st=='ring'?'':c.st=='talk'?callText(c):CALL_END[c.st],s=Math.floor((Date.now()-c.at)/1000);
 return`<div class="callscr c-${c.st}" data-key="call" role="dialog" aria-modal="true" aria-label="مكالمة طوارئ"><span class="sim">محاكاة</span><div class="who"><span class="cring"><i></i><i></i><b>${drop('#fff','#cf1b36')}</b></span><h1>نداء مصر</h1><p>${c.st=='ring'?'مكالمة طوارئ آلية':`<bdi dir="ltr">${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}</bdi>`}</p></div>
 ${c.st=='ring'?`<div class="need"><b>${bt(c.t)}</b><span>مطلوبة في ${c.gov}<small>${f.low?'التوقع: المخزون يكفي '+(f.cover<1?'أقل من يوم':days(Math.floor(f.cover))):'خلال 3 ساعات'}</small></span></div>`:`<p class="cap" aria-live="polite">${esc(said)}</p>${c.dumb?`<button class="lk2" data-a="callvoice">موبايلك مفيهوش صوت عربي. نزّله من هنا</button>`:''}`}
 <div class="cb">${c.st=='ring'?`<button data-a="callhang" class="n">${ic('call')}<span>مش دلوقتي</span></button><button data-a="callpick" class="y">${ic('call')}<span>رد</span></button>`:c.st=='talk'?`<button data-a="callno" class="n wide">مش هقدر</button><button data-a="callyes" class="y wide">جاي</button>`:''}</div></div>`};
// الرنة نغمتين بيتعملوا هنا، من غير ملف صوت
let ringer=null;
function ringOn(){ringOff();try{const x=new AudioContext,g=x.createGain();g.connect(x.destination);g.gain.value=.22;
 const once=()=>{haptic();[0,.22,.44,1,1.22,1.44].forEach((d,i)=>{const o=x.createOscillator(),e=x.createGain(),t=x.currentTime+d+.03;o.type='triangle';o.frequency.value=[784,988,1175][i%3];o.connect(e);e.connect(g);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+.02);e.gain.exponentialRampToValueAtTime(.001,t+.34);o.start(t);o.stop(t+.36)})};
 once();ringer={x,i:setInterval(once,2600)}}catch{}}
function ringOff(){if(!ringer)return;clearInterval(ringer.i);ringer.x.close().catch(()=>{});ringer=null}
function hush(){ringOff();try{NidaaNative.hush()}catch{}try{speechSynthesis.cancel()}catch{}}
// صوت أندرويد نفسه. nidaaSaid بترجع true لما يخلص، وfalse لو مفيش صوت عربي
function speak(t){try{NidaaNative.say(t);return}catch{}
 try{const v=speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang));if(!v)throw 0;const u=new SpeechSynthesisUtterance(t);u.lang=v.lang;u.voice=v;u.onend=()=>nidaaSaid(true);speechSynthesis.speak(u)}catch{setTimeout(()=>nidaaSaid(false),0)}}
self.nidaaSaid=ok=>{const c=U.call;if(!c)return;if(!ok)c.dumb=1;if(c.st=='yes'||c.st=='no'){if(ok)setTimeout(()=>callDone(c),700)}draw()};
function callRing(q,t,gov){hush();U.banner=null;U.call={st:'ring',q:q?.id,t,gov,at:Date.now()};if(q)q.rang=1;ringOn();act()}
function callDone(c){if(U.call!=c)return;hush();U.call=null;const q=c.q&&rq(c.q);
 if(c.st=='yes'){S.role='donor';S.dt='home';if(q?.open&&q.res.me)A.accept(q.id);else toast('دي كانت تجربة. مفيش ميعاد اتحجز')}act()}
const callAnswer=k=>{const c=U.call,q=c.q&&rq(c.q);hush();c.st=k;if(k=='no'&&q?.res.me?.s=='sent'){A.decline(q.id);if(q.test)q.open=false}speak(CALL_END[k]);setTimeout(()=>callDone(c),9000);if(c.dumb)setTimeout(()=>callDone(c),3500)};
const CALL={callpick(){hush();Object.assign(U.call,{st:'talk',at:Date.now()});speak(callText(U.call))},callyes(){callAnswer('yes')},callno(){callAnswer('no')},
 callhang(){const c=U.call;hush();U.call=null;if(c.q)channel.send('كلمناك ومقدرتش ترد. النداء لسه مفتوح لو تقدر تيجي.')},
 callvoice(){try{NidaaNative.voice()}catch{}},
 // التجربة بتاخد أقل فصيلة في التوقع من اللي المتبرع يقدر يديها
 calltry(){const m=S.me,can=TYPES.filter(t=>m.type=='?'||GIVES[t].includes(m.type)),t=can.sort((a,b)=>forecast(a).cover-forecast(b).cover)[0],f={type:t,units:Math.min(4,forecast(t).gap||2),urg:'3',gov:m.gov,scope:'region'};
  let q=myReq();if(q?.res.me.s!='sent'){q=null;const w=match(f);if(w.me){q={id:'q'+Date.now(),...f,open:true,ts:now(),res:{},test:1};S.reqs.push(q);contact(q,w.wave)}}
  callRing(q,q?.type||t,q?.gov||m.gov)}};
// حالة حرجة: محتاجينها في 3 ساعات، أو التوقع بيقول المخزون أقل من 3 أيام. بنكلمه بس لو وافق قبلها وما ردش على الإشعار
function callTick(){const c=U.call;if(c){if(c.st=='ring'&&Date.now()-c.at>RING_MS){CALL.callhang();act()}else if(c.st=='talk')draw();return}
 if(!S.callOk||!S.me.avail||document.hidden||$('view').inert)return;
 const q=S.reqs.find(q=>q.open&&q.crit&&!q.rang&&q.res.me?.s=='sent'&&Date.now()-q.at>CALL_WAIT);if(q)callRing(q,q.type,q.gov)}
const callCard=()=>sec('مكالمة الطوارئ',`<div class="card"><label class="li">${ii('call','r')}<span class="g">كلّمني في الحالات الحرجة<small>لو ما ردتش على الإشعار</small></span><input class="sw" type="checkbox" role="switch" data-c="callok" ${S.callOk?'checked':''}></label><button class="li act" data-a="calltry">${ii('play-forward')}<span class="g">جرّب المكالمة</span></button></div><p class="foot">محاكاة جوه التطبيق وهو مفتوح. مفيش رقم بيرن ومفيش تكلفة. الكلام مكتوب من قبل، وصوت موبايلك بيقراه.</p>`);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&U.call){if(U.call.st=='ring')CALL.callhang();else{hush();U.call=null}act()}});
