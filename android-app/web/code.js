/* ---------- كودي، والمسح، والسفراء، ودعوة الأصحاب ---------- */
// شخصيات مرسومة بالكود، لأي حد مش عاوز يحط صورته
const CH=[['#cf1b36','#ffd9de'],['#0b57a4','#d6e8fb'],['#1f8a4c','#d5f2e0'],['#c77700','#ffeccb'],['#6b3fa0','#e9def7'],['#0e7c86','#d2f1f3']];
const hat=['','<path d="M29 41q21-17 42 0l-3 5q-18-12-36 0z" fill="#fff"/><path d="M50 26l3 6h-6z" fill="#fff"/>','<path d="M27 47q23-9 46 0" stroke="#fff" stroke-width="5" fill="none"/>','<circle cx="41" cy="57" r="8" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="59" cy="57" r="8" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M49 56h2" stroke="#fff" stroke-width="2.6"/>','<path d="M36 37l-3-13 10 7 7-10 7 10 10-7-3 13z" fill="#ffd24a"/>','<path d="M25 60a25 25 0 0 1 50 0" stroke="#fff" stroke-width="4" fill="none"/><rect x="21" y="56" width="8" height="14" rx="4" fill="#fff"/><rect x="71" y="56" width="8" height="14" rx="4" fill="#fff"/>'];
const chr=i=>{const[a,b]=CH[i]||CH[0];return`<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${b}"/><path d="M50 10C60 28 80 42 80 62a30 30 0 0 1-60 0C20 42 40 28 50 10z" fill="${a}"/>${hat[i]||''}<circle cx="41" cy="58" r="3.6" fill="#fff"/><circle cx="59" cy="58" r="3.6" fill="#fff"/><path d="M41 70q9 8 18 0" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/></svg>`};
const avatar=()=>S.me.photo?`<img class="face" src="${S.me.photo}" alt="">`:`<span class="face">${chr(S.me.ch||0)}</span>`;
// تصحيح الخطأ H عشان الصورة بتغطي النص، وعرضها أقل من خُمس الكود
function qr(text,face=''){const c=qrcode(0,'H');c.addData(text,'Alphanumeric');c.make();const n=c.getModuleCount();let d='';
 const eye=(x,y)=>x<7&&y<7||x>n-8&&y<7||x<7&&y>n-8;
 // أعمدة متصلة بحواف مدورة: شكل ناعم، والقارئ بيشوفها كاملة
 const on=(x,y)=>y>=0&&y<n&&c.isDark(y,x)&&!eye(x,y);
 for(let x=0;x<n;x++)for(let y=0;y<n;y++)if(on(x,y)&&!on(x,y-1)){let k=1;while(on(x,y+k))k++;d+=`M${x} ${y+.4}a.4.4 0 0 1 .4-.4h.2a.4.4 0 0 1 .4.4v${(k-.8).toFixed(1)}a.4.4 0 0 1-.4.4h-.2a.4.4 0 0 1-.4-.4z`}
 const e=(x,y)=>`<rect x="${x+.5}" y="${y+.5}" width="6" height="6" rx="1.2" fill="none" stroke="#083f78" stroke-width="1"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx=".6" fill="#b3152d"/>`;
 return`<div class="qrw"><svg viewBox="-1 -1 ${n+2} ${n+2}" role="img" aria-label="كود QR"><path d="${d}" fill="#083f78"/>${e(0,0)}${e(n-7,0)}${e(0,n-7)}</svg>${face?`<span class="mid">${face}</span>`:''}</div>`}
const codeSheet=()=>sheet('code','كودي',`<div class="card qr2">${qr('NIDAA:D:'+S.uid,avatar())}<b>${esc(S.me.name)}</b><p class="sub">رقم عشوائي، من غير اسمك أو موبايلك أو فصيلتك</p></div>
 <div class="chs" role="group" aria-label="الشخصية"><label class="ch up ${S.me.photo?'on':''}">${S.me.photo?`<img src="${S.me.photo}" alt="">`:ic('camera')}<input type="file" accept="image/*" data-c="photo" aria-label="صورتي"></label>${CH.map((_,i)=>`<button class="ch ${!S.me.photo&&(S.me.ch||0)==i?'on':''}" data-a="char" data-v="${i}" aria-label="شخصية ${i+1}">${chr(i)}</button>`).join('')}</div>
 <button class="btn ok" data-a="scan">${ic('scan')}امسح كود الحملة</button>`);
const scanSheet=()=>sheet('scan','امسح الكود',`<div class="cam"><video id="cam" playsinline muted></video><i></i><p>${U.camErr||'وجّه الكاميرا على الكود'}</p></div><label class="btn soft ok">${ic('images')}اختار صورة الكود<input type="file" accept="image/*" data-c="qrimg" hidden></label>`,'full');
let cam$=null;
function camera(){if(U.scan&&!cam$){cam$={};navigator.mediaDevices?.getUserMedia({video:{facingMode:'environment'}}).then(s=>{if(!U.scan||!cam$)return s.getTracks().forEach(t=>t.stop());cam$.s=s;const v=$('cam');v.srcObject=s;v.play();look()}).catch(()=>{U.camErr='الكاميرا مش متاحة، اختار صورة الكود';draw()})||(U.camErr='الكاميرا مش متاحة، اختار صورة الكود')}
 else if(!U.scan&&cam$){cam$.s?.getTracks().forEach(t=>t.stop());cam$=null}}
function read(src,w,h){const k=Math.min(1,640/Math.max(w,h)),c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);return jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data}
function look(){if(!U.scan||!cam$?.s)return;const v=$('cam');if(v?.videoWidth){const t=read(v,v.videoWidth,v.videoHeight);if(t&&scanned(t))return}setTimeout(look,180)}
function qrImage(f){if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const t=read(i,i.width,i.height);URL.revokeObjectURL(u);if(!t){toast('مش شايفين كود في الصورة دي');draw()}else scanned(t)};i.onerror=()=>{URL.revokeObjectURL(u);toast('الصورة دي مش مدعومة');draw()};i.src=u}
let lastBad='';
async function openCom(id){U.scan=false;U.info=null;S.role='donor';S.dt='top';U.ctab='com';if(/^SIM-/i.test(id)){toast('ده كود تجربة من تطبيق المنظّمين');return act()}
 const f=()=>comms().find(c=>c.id.toUpperCase()==id.toUpperCase());if(!f())await loadCom();const c=f();if(c)U.com=c.id;else toast('مش قادرين نوصل للمجتمع ده دلوقتي. دوّر عليه بالاسم');act()}
/* ---------- أنا في حملة دلوقتي: الكود والاسم بس، والباقي بعدين ---------- */
const quickSheet=()=>{const q=U.q,L=onAir().filter(c=>c.rid);
 if(q.st==1)return sheet('q','أنا في حملة دلوقتي',`<button class="btn big ok" data-a="qscan">${ic('scan')}امسح كود الحملة</button>${L.length?sec('أو اختار حملتك',`<div class="card">${L.map(c=>`<button class="li" data-a="qpick" data-v="${c.id}">${ii(c.icon,'r')}<span class="g">${c.name}</span>${chev}</button>`).join('')}</div>`):`<p class="sub" style="text-align:center">${U.lst?'مفيش حملات شغالة دلوقتي. اطلب الكود من المنظّم.':'بندوّر على الحملات الشغالة'}</p>`}`);
 if(q.st==2)return sheet('q','اسمك إيه؟',`<div class="stepw" data-key="q2">${q.err?`<p class="err" role="alert">${q.err}</p>`:''}<div class="card"><div class="li">${ii('megaphone','r')}<span class="g">${q.name}<small>${q.v?'المنظّم سجّل حضورك':'هنسجل حضورك هنا'}</small></span></div><div class="li"><input class="in" id="q-n" data-q="n" value="${esc(q.n||'')}" placeholder="اسمك" aria-label="اسمك" maxlength="40" autocomplete="off"></div></div><button class="btn red" data-a="qgo" ${q.busy?'disabled':''}>${q.v?'احفظ زيارتي':'سجّل حضوري'}</button><p class="foot" style="text-align:center;padding:0">${q.v?'زيارتك متسجلة برقم عشوائي من غير اسمك.':'بالضغط توافق إن حضورك يتسجل على السيرفر برقم عشوائي.'} اسمك بيفضل على موبايلك.</p></div>`);
 return sheet('q','تمام يا '+esc(S.me.name.split(' ')[0]),`<div class="card qr2">${qr('NIDAA:D:'+S.uid,avatar())}<b>${ic('checkmark-circle').replace('class="i"','class="i okk"')} ${q.off?'متسجل على موبايلك':q.v?'زيارتك اتحفظت':'حضورك اتسجل'}</b><p class="sub">${q.off?'هيوصل للمنظّم أول ما النت يرجع. وريه الكود ده دلوقتي':'لو المنظّم طلب كودك، وريه ده'}</p></div>${q.old?'':`<div class="card"><div class="li">${ii('medkit')}<span class="g">فريق بنك الدم هيسألك ويكشف عليك<small>هما اللي بيقرروا لو التبرع مناسب ليك</small></span></div></div>`}<button class="btn" data-a="qend">تمام</button>`)};
async function quickList(){const r=await api('campaigns-live');if(r?.ok)takeLive(r.campaigns);U.lst=1;act()}
async function quickCode(id,v){U.scan=false;act();let c=byCode(id);if(!c){const r=await api('campaigns-live');if(r?.ok){takeLive(r.campaigns);c=byCode(id);
  // زيارة الكود الجديد متسجلة عند المنظّم من قبل كده، فمش مهم الحملة لسه شغالة
  if(!c&&!v){toast('الحملة دي مش شغالة دلوقتي');U.q={st:1};return act()}}}
 U.q={st:2,id:c?c.rid||c.id:id.toUpperCase(),name:c?c.name:'الحملة',v};act()}
const Q={quick(){U.q={st:1};U.lst=0;quickList()},qscan(){A.scan()},qpick(v){const c=S.live.find(c=>c.id==v);U.q={st:2,id:c.rid,name:c.name}},qend(){U.q=null},
 async qgo(){const q=U.q,n=clean(q.n);if(n.length<2){q.err='اكتب اسمك.';return}if(q.busy)return;q.busy=1;q.err='';const c=byCode(q.id),uid=q.v||rid(16);let off=false;
  if(!q.v){const r=await api('checkin',{campaign:c?.rid||q.id,donor:uid});if(r&&!r.ok){q.busy=0;q.err=esc(clean(r.error)||'السيرفر رفض التسجيل');return act()}off=!r}
  if(U.q!=q)return;const loc=c?.loc||null;leaveOpen();S.me={name:n,phone:'',type:'?',sex:'',gov:loc?nearGov(loc)[0]:'الدقهلية',loc,org:'',last:'',avail:true,consent:true,hist:[],quick:1};
  Object.assign(S,{ptl:[['سجلت في نداء',20]],rem:{},cop:[],amb:'',com:{},myc:[],net:null,sec:'',callOk:false,uid,inv:rid(8),auth:true,guest:false,role:'donor',dt:'home',msgs:[],read:0,pend:off?[{campaign:c?.rid||q.id,donor:uid}]:[]});U.mute=true;U.dest=null;S.form.gov=S.me.gov;
  if(c)arrived(c);else S.ptl.push(['حضرت حملة',50,q.id]);if(q.v)S.ptl[S.ptl.length-1][3]=1;U.banner=null;U.q={st:3,off,v:q.v,old:q.v&&!c};act()}};
// وصول اتسجل من غير نت: بيتبعت أول ما السيرفر يرد
async function flush(){for(const x of[...S.pend||[]]){const r=await api('checkin',x);if(!r)return;S.pend=S.pend.filter(y=>y!=x);save()}}
function scanned(t){const v=/^NIDAA:V:([0-9A-HJKMNP-TV-Z]{16}):([\w-]{3,64})$/i.exec(t.trim()),k=/^NIDAA:C:([\w-]{3,64})$/i.exec(t.trim());
 // كود متبرع جديد: لو التطبيق لسه جديد ياخد نفس الرقم، ولو عنده حساب يتسجل بحسابه مرة واحدة
 if(!S.auth&&(v||k)){quickCode(v?v[2]:k[1],v?v[1].toUpperCase():'');return true}
 if(v){if(S.uid==v[1].toUpperCase()){U.scan=false;toast('وصولك متسجل من قبل كده');act();return true}t='NIDAA:C:'+v[2]}
 if(!S.auth){if(lastBad!=t){lastBad=t;toast('ده مش كود حملة');draw()}return false}
 const g=/^NIDAA:G:([\w-]{3,64})$/i.exec(t.trim());if(g){openCom(g[1]);return true}
 const m=/^NIDAA:C:([\w-]{3,64})$/i.exec(t.trim());if(!m){if(lastBad!=t){lastBad=t;toast(/^NIDAA:D:/i.test(t)?'ده كود متبرع. امسح كود الحملة':'ده مش كود حملة أو مجتمع في نداء');draw()}return false}
 U.scan=false;U.info=null;checkin(m[1]);return true}
const byCode=id=>onAir().find(c=>[c.rid,c.id].some(x=>x&&String(x).toUpperCase()==id.toUpperCase()));
async function checkin(id){act();let c=byCode(id);if(!c){await poll();c=byCode(id)}
 if(!c){toast('الحملة دي مش شغالة دلوقتي');return act()}
 if(['here','done'].includes(c.me)){toast('وصولك متسجل من قبل كده');return act()}
 arrived(c);S.dt='home';act();if(!c.rid)return;
 const r=await api('checkin',{campaign:c.rid,donor:S.uid});if(!r)(S.pend||=[]).push({campaign:c.rid,donor:S.uid});toast(r?.ok?'المنظّم شاف وصولك':r?String(r.error||'').replace(/[<>&]/g,'').slice(0,90):'متسجل على موبايلك، وهيتبعت لما النت يرجع','',c.name);act()}
// النقط على الحضور، اتبرع أو اتأجل، ومفيش نقط على التبرع نفسه
function arrived(c){c.me='here';c.seen=true;if(U.dest?.id==c.id)GO.unroute();if(!S.ptl.some(x=>x[2]==c.id)){S.ptl.push(['حضرت '+c.name,50,c.id]);toast('سجلنا حضورك، ورصيدك زاد 50','donor')}}
/* السفراء */
const PERK=[['megaphone','تقود حملات في جامعتك أو قريتك'],['ribbon','شهادة تطوع تكتبها في السي في (تجريبية)'],['people','مجتمع سفراء حواليك']];
const ambSheet=()=>sheet('amb','سفير نداء',`<div class="hero"><div class="top" style="margin:0"><div><p>تطوع</p><h2>${S.amb=='ok'?'إنت سفير نداء':'كن صوت نداء في مكانك'}</h2></div><span class="face big">${S.me.photo?`<img src="${S.me.photo}" alt="">`:chr(S.me.ch||0)}</span></div></div>
 <div class="card">${PERK.map(([n,t])=>`<div class="li">${ii(n)}<span class="g">${t}</span></div>`).join('')}<button class="li act" data-a="info" data-v="cv">${ii('copy')}<span class="g">إزاي تفيدك في الشغل والماستر</span></button></div>
 ${S.amb=='ok'?`<button class="btn" data-a="orgin">ابدأ حملة</button><button class="btn soft" data-a="apost">انشر إنك سفير</button>`:S.amb?`<button class="btn" disabled>بنراجع طلبك</button>`:`<button class="btn" data-a="apply">قدّم دلوقتي</button>`}<p class="foot" style="text-align:center;padding:0">اعتماد تجريبي. في الحقيقة بنك الدم بيراجع كل سفير.</p>`);
/* البوستات: صفحة مستقلة جوه التطبيق */
const postSheet=()=>sheet('post','بوست جاهز',`<iframe class="post" title="بوست جاهز" src="posts.html#${U.post}"></iframe>`,'full');
const OFFERS=[[50,'خصم 10% على تحليل صورة دم'],[100,'خصم 15% على باقة تحاليل'],[200,'كشف باطنة بنص السعر']];
