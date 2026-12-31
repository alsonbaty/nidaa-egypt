'use strict';
{
/* ---------- إعدادات السيرفر: مكان واحد. كود المنظم بيتكتب باليد ومش موجود هنا ---------- */
const API='https://shawky.arabautomators.com/webhook/',POLL=25e3,HOUR=36e5,DAY=864e5;
const KINDS=['جامعة','مستشفى','مؤسسة','أخرى'],KICON={'جامعة':'school','مستشفى':'medkit','مؤسسة':'business','أخرى':'people'};
const COL={live:'#248a3d',next:'#0b57a4',done:'#6e6e78'},SNAME={live:'شغالة',next:'جاية',done:'سابقة'};
const ID=/^NIDAA:([DC]):([0-9A-Z-]{6,40})$/,DONOR=/^[0-9A-HJKMNP-TV-Z]{16}$/;

/* ---------- الحالة ---------- */
const KEY='nidaa-org-1',fresh=()=>({v:1,mode:'',code:'',me:{name:'',org:'',kind:'جامعة',amb:false},camps:[],title:'',tab:'map',pos:null,amb:null});
let S=fresh(),pub=[],pubOk=null,F='live',busy=false,moved=false,selfOk=null;
const U={st:null,sheet:null,alert:null,banner:null,err:'',f:{},seg:'live'};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const ic=n=>`<svg class="i" viewBox="0 0 512 512" aria-hidden="true">${ICON[n]}</svg>`,ii=(n,c='',s='')=>`<span class="ico ${c}" style="${s}">${ic(n)}</span>`;
const drop=(f='#fff',h='#cf1b36')=>`<svg viewBox="0 0 22 28" width="22" height="28" aria-hidden="true"><path d="M11 0C14 6 21 12 21 18a10 10 0 0 1-20 0C1 12 8 6 11 0z" fill="${f}"/><path d="M5 18a6 6 0 0 0 5 6" stroke="${h}" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const fd=(t,o={weekday:'long',day:'numeric',month:'long'})=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',o).format(t),hm=t=>fd(t,{hour:'numeric',minute:'2-digit'});
const cnt=(n,one,two,few,many)=>n==1?one:n==2?two:n>=3&&n<=10?n+' '+few:n+' '+many;
const ppl=n=>n?cnt(n,'متبرع واحد','متبرعين اتنين','متبرعين','متبرع'):'لسه مفيش';
const km=(a,b)=>{const r=Math.PI/180,h=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const dist=c=>S.pos?`${(d=>d<1?'أقل من كيلو':d<10?d.toFixed(1)+' كم':Math.round(d)+' كم')(km(S.pos,[c.lat,c.lon]))} منك`:'';
const native=(f,...a)=>{try{return NidaaNative[f](...a)}catch{}};
// شكل ثابت لكل متبرع من الرقم العشوائي بتاعه، من غير اسم ولا صورة
const osm=c=>`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=17/${c.lat}/${c.lon}`;
const FACE='🦁🐼🦊🐯🐨🦉🐬🦅🐢🐘🦋🐝🐫🦄🐧🐳',faces=[...FACE],hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(),16777619)>>>0,2166136261);
const ava=a=>a.d?`<span class="ava" style="background:hsl(${hash(a.d)%360} 70% 88%)">${faces[(hash(a.d)>>>9)%faces.length]}</span>`:`<span class="ava" style="background:var(--fill)">${ic('person-add')}</span>`;

/* ---------- حملات تجريبية ثابتة، عشان الخريطة ما تبقاش فاضية. كلها متعلّم عليها "تجريبي" ---------- */
const t0=new Date().setHours(11,0,0,0);
const DEMO=[['حملة كلية الطب','جامعة تجريبية 1','جامعة',30.0309,31.2101,-6,64],['حملة ميدان المحطة','مجتمع متطوعين تجريبي','أخرى',31.0409,31.3785,-12,41],['يوم التبرع','مستشفى تجريبي','مستشفى',30.0726,31.2790,-20,38],['حملة الاستاد','نادي تجريبي','أخرى',31.1975,29.9187,-9,52],
 ['حملة كلية الهندسة','جامعة تجريبية 2','جامعة',30.0268,31.2118,3,0],['حملة الشركة','شركة تجريبية','مؤسسة',30.0131,31.4289,5,0],['حملة طلخا','مجتمع متطوعين تجريبي','أخرى',31.0539,31.3779,2,0]]
 .map(([name,by,type,lat,lon,d,n],i)=>({id:'EX-'+i,name,by,type,lat,lon,start:t0+d*DAY,end:t0+d*DAY+5*HOUR,s:d<0?'done':'next',n,demo:true}));
const mine=()=>S.camps.findLast(c=>c.s=='live');
function all(){const own=new Set(S.camps.map(c=>c.id)),m=S.camps.map(c=>({...c,by:S.me.org||S.me.name,own:true,n:c.arr.length}));
 return[...m,...pub.filter(c=>!own.has(c.id)).map(c=>({id:c.id,name:c.name,type:c.type,lat:c.lat,lon:c.lon,start:Date.parse(c.started_at),end:Date.parse(c.ends_at),s:'live',by:'',n:null,demo:/تجريبي/.test(c.name)})),...DEMO]}
const hours=c=>Math.max(0,Math.min(c.end,Date.now())-c.start)/HOUR;
const stats=()=>{const d=S.camps.filter(c=>c.s!='next'&&!!c.sim==(S.mode=='sim'));return{n:d.length,a:d.reduce((s,c)=>s+c.arr.length,0),h:d.reduce((s,c)=>s+hours(c),0)}};
const hrs=h=>h&&h<1?Math.max(1,Math.round(h*60))+' د':Math.round(h*10)/10+(h?' س':'');

const ALPHA='0123456789ABCDEFGHJKMNPQRSTVWXYZ',rid=(n,L)=>{let o='';while(o.length<n)for(const b of crypto.getRandomValues(new Uint8Array(64)))if(b<256-256%L.length&&o.length<n)o+=L[b%L.length];return o};
/* ---------- السيرفر ---------- */
// طلب السفير: كلام بس. الكارنيه والأرقام مالهمش مكان في الطلب
let ambBusy=false;async function ambSync(){const a=S.amb;if(!a||S.mode!='sim'||ambBusy||a.err||a.status=='rejected')return;ambBusy=true;try{
 if(!a.sent){const t=(x,n=80)=>String(x||'').slice(0,n),r=await api('nidaa-ambassador-apply',{id:a.id,secret:a.secret,nickname:t(S.me.name),university:t(a.uni),faculty:t(a.fac),community:t(a.com),role:'سفير',why:t(`نظمت حملة قبل كده؟ ${a.exp}. وقتي في الشهر: ${a.hrs}.`,300),consent:true});if(a!=S.amb||!r)return;if(r.ok){a.sent=true;a.status=r.status||'pending'}else a.err=String(r.error||'الطلب محتاج تعديل')}
 else{const r=await api('nidaa-ambassador-status',{id:a.id,secret:a.secret});if(a!=S.amb||!r?.ok)return;if(r.status=='none')a.sent=false;else a.status=r.status;if(r.status=='approved'&&r.code){goReal(String(r.code));toast('مبروك، بقيت سفير نداء')}}}finally{ambBusy=false;save();draw()}}
function goReal(code){const c=mine();if(c){c.s='done';c.end=Date.now()}S.mode='live';S.code=code;U.sheet=null;poll()}
async function api(path,body){const c=new AbortController(),t=setTimeout(()=>c.abort(),12e3);
 try{const r=await fetch(API+path,{signal:c.signal,cache:'no-store',...(body&&{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})});const j=await r.json();return j&&typeof j.ok=='boolean'?j:null}catch{return null}finally{clearTimeout(t)}}
let pollT=0,pollN=0;async function poll(){clearTimeout(pollT);pollT=setTimeout(poll,POLL);if(!S.mode||document.hidden)return;if(pollN++%3==0)ambSync();
 const j=await api('nidaa-campaigns-live');pubOk=!!j?.ok;
 if(pubOk)pub=(Array.isArray(j.campaigns)?j.campaigns:[]).filter(c=>c&&c.id&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&Date.parse(c.ends_at)>Date.now());
 const c=mine();if(c&&!c.sim){const r=await api('nidaa-checkins',{code:S.code,campaign:c.id});selfOk=!!r?.ok;
  if(selfOk&&Array.isArray(r.arrivals)){let k=0;for(const a of r.arrivals)if(DONOR.test(a?.donor)&&!c.arr.some(x=>x.d==a.donor)){c.arr.push({d:a.donor,at:Date.parse(a.at)||Date.now(),via:'self'});k++}if(k){save();toast(k==1?'متبرع سجّل وصوله':ppl(k)+' سجّلوا وصولهم')}}}
 draw()}

/* ---------- الشاشات ---------- */
const title=(h,p='')=>`<div class="lt"><div><h1>${h}</h1>${p?`<p>${p}</p>`:''}</div></div>`;
const seg=(a,items,cur)=>`<div class="seg" role="group" style="--n:${items.length};--i:${items.findIndex(([v])=>v==cur)}">${items.map(([v,t])=>`<button class="${v==cur?'on':''}" aria-pressed="${v==cur}" data-a="${a}" data-v="${v}">${t}</button>`).join('')}</div>`;
const tag=c=>c.demo?'<span class="tag mid">تجريبي</span>':c.sim?'<span class="tag mid">محاكاة</span>':c.own?'<span class="tag">حملتك</span>':'';
const row=c=>`<button class="li" data-key="${c.id}" data-a="open" data-v="${c.id}">${ii(KICON[c.type]||'people','',`background:${COL[c.s]}`)}<span class="g"><b>${esc(c.name)}</b><small>${[c.by&&esc(c.by),c.s=='live'?'لحد '+hm(c.end):fd(c.start,{day:'numeric',month:'long'}),c.s=='done'?ppl(c.n):dist(c)].filter(Boolean).join('، ')}</small></span>${tag(c)}</button>`;
function home(){const A=all(),n=s=>A.filter(c=>c.s==s).length,c=mine();
 return`<div class="dash glass">${['live','next','done'].map(s=>`<button class="${F==s?'on':''}" aria-pressed="${F==s}" data-a="filter" data-v="${s}" style="--c:${COL[s]}"><b>${n(s)}</b><i></i>${SNAME[s]}</button>`).join('')}</div>
 ${S.mode=='sim'||c?.sim?'<div class="sim">محاكاة، مش ظاهرة لحد</div>':pubOk===false?'<div class="sim">مفيش اتصال بالسيرفر</div>':''}
 ${c||F!='live'?'':`<div class="pinc">${drop('#cf1b36','#fff')}</div>`}
 <div class="dock"><button class="loc glass" data-a="locate" aria-label="مكاني">${ic('navigate')}</button>${c?`<div class="live glass" data-key="live"><div class="h"><div><span class="on2">شغالة لحد ${hm(c.end)}</span><h2>${esc(c.name)}</h2></div><button class="big3" data-a="tab" data-v="arr" aria-label="الحضور ${c.arr.length}"><b>${c.arr.length}</b><span>وصلوا</span></button></div>
 <button class="btn" data-a="scan">${ic('scan')}امسح متبرع</button><div class="row"><button class="btn soft" data-a="qr">${ic('qr-code')}الكود</button><button class="btn soft" data-a="post" data-v="${c.id}">${ic('share-social')}بوست</button><button class="btn soft sm" style="min-height:52px;color:var(--red)" data-a="ask" data-v="end">اقفل</button></div></div>`
 :`<div class="gow" data-key="go"><button class="nm glass" data-a="sheet" data-v="title">${esc(S.title)}</button><button class="go" data-a="go" ${busy?'disabled':''}>${busy?'لحظة':'إحنا هنا'}</button></div>`}</div>`}
const VIA={scan:'كود المتبرع',self:'مسح كود الحملة',manual:'من غير موبايل',sim:'محاكاة'};
function arrivals(){const c=mine()||S.camps.filter(c=>c.s=='done').at(-1);
 if(!c)return title('الحضور')+`<div class="card empty">${ic('scan')}<p>ابدأ حملة، وامسح كود كل متبرع بدل كشف الإمضاءات.</p><button class="btn" data-a="tab" data-v="map">للخريطة</button></div>`;
 const live=c.s=='live';
 return title('الحضور',esc(c.name))+`<div class="card pad"><div class="big2"><div><span class="sub">${live?'وصلوا لحد دلوقتي':'حضروا'}</span><b class="xl" style="color:var(--blue)">${c.arr.length}</b></div>${tag({...c,own:!live})}</div>${live?`<div class="row" style="margin-top:14px"><button class="btn" data-a="scan">${ic('scan')}امسح متبرع</button><button class="btn soft" data-a="manual">زوّد واحد</button></div>`:''}</div>
 ${live&&c.sim?`<button class="btn soft" data-a="fake">للتجربة: متبرع وصل</button>`:''}
 ${c.arr.length?`<div class="card">${c.arr.map((a,i)=>`<div class="li" data-key="a${i}">${ava(a)}<span class="g"><b>متبرع ${i+1}</b><small>${VIA[a.via]}</small></span><span class="val">${hm(a.at)}</span></div>`).reverse().join('')}</div><p class="foot">من غير أسماء ولا أرقام. القرار الطبي لبنك الدم.</p>`:''}`}
function camps(){const L=all().filter(c=>c.s==U.seg).sort((a,b)=>!!b.own-!!a.own||(U.seg=='done'?b.start-a.start:a.start-b.start));
 return title('الحملات')+seg('segc',['live','next','done'].map(s=>[s,SNAME[s]]),U.seg)+(L.length?`<div class="card">${L.map(row).join('')}</div>`:`<div class="card empty"><p>مفيش حملات هنا دلوقتي</p></div>`)+`<button class="btn" data-a="plan">${ic('calendar')}حضّر حملة جاية</button>`}
function me(){const s=stats(),m=S.me;
 return title('حسابي')+`<div class="pass"><div class="sp"><span class="lg">${drop()}نداء للمنظمين</span><small>${S.mode=='sim'?'محاكاة':'منظم معتمد'}</small></div><div class="sp" style="align-items:flex-end"><div><small>${m.amb?'سفير نداء':'منظم حملات'}</small><p class="n">${esc(m.name)}</p><small>${esc(m.org)}${S.amb?.com?`، ${esc(S.amb.com)}`:''}</small></div>${ic(m.amb?'ribbon':'flag')}</div></div>
 <div class="card pad" style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center">${[[s.n,'حملات'],[s.a,'متبرعين'],[hrs(s.h),'وقت التطوع']].map(([a,b])=>`<div><b style="font-size:28px">${a}</b><span class="sub">${b}</span></div>`).join('')}</div>
 <div class="card"><button class="li" data-a="cert">${ii('ribbon')}<b class="g">شهادة التطوع</b>${ic('chevron-back')}</button></div>
 ${S.mode=='sim'?`<div class="card">${S.amb?`<button class="li" data-a="sheet" data-v="sent">${ii('person-circle')}<span class="g">طلب السفير</span><span class="tag mid">${S.amb.err?'محتاج تعديل':!S.amb.sent?'لسه ما اتبعتش':S.amb.status=='rejected'?'ما اتقبلش':S.amb.card?'تحت المراجعة':'ناقص الكارنيه'}</span></button>`:''}<button class="li" data-a="flow" data-v="up">${ii('key')}<span class="g">معايا كود المنظم</span>${ic('chevron-back')}</button></div>`:''}
 <div class="card"><button class="li act r" data-a="ask" data-v="out">خروج</button></div>`}

/* ---------- الشيتات ---------- */
const sheet=(k,h,body,full='')=>`<div class="scrim" data-key="sc-${k}" data-a="close"></div><div class="sheet ${full}" data-key="sh-${k}" role="dialog" aria-modal="true" aria-label="${h}"><div class="grab"><div><button class="x" data-a="close" aria-label="إغلاق">${ic('add')}</button><span>${h}</span></div></div><div class="body">${body}</div></div>`;
const err=()=>U.err?`<p class="err" role="alert">${U.err}</p>`:'',input=(k,ph,cls='',x='')=>`<div class="card"><div class="li"><input class="in ${cls}" id="f-${k}" data-i="${k}" aria-label="${ph}" placeholder="${ph}" value="${esc(U.f[k])}" autocomplete="off" maxlength="60" ${x}></div></div>`;
const UNIS=['جامعة المنصورة','جامعة المنصورة الأهلية','جامعة المنصورة الجديدة','جامعة الدلتا','جامعة حورس','جامعة تانية'],FACS=['صيدلة','طب','طب أسنان','تمريض','علوم','هندسة','تجارة','كلية تانية'],isOther=v=>/تانية$/.test(v||'')&&(v==UNIS.at(-1)||v==FACS.at(-1));
const facName=f=>/^كلية/.test(f)?f:'كلية '+(f=='طب أسنان'?'طب الأسنان':/^ال/.test(f)?f:'ال'+f);
const choose=(k,L,n)=>`<div class="card types" style="grid-template-columns:repeat(${n},1fr)">${L.map(v=>`<button class="${U.f[k]==v?'on':''}" aria-pressed="${U.f[k]==v}" data-a="ans" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div>`,other=(k,ph)=>isOther(U.f[k])?input(k+'2',ph):'';
const next=t=>`${err()}<button class="btn" data-a="next" ${busy?'disabled':''}>${busy?'لحظة':t}</button>`;
// التسجيل خطوة خطوة: كل شاشة سؤال واحد
const STEPS={code:['كود المنظم',()=>input('code','اكتب الكود','code','autocapitalize="none" spellcheck="false"')],name:['اسمك',()=>input('name','اسمك')],
 org:['بتنظم مع مين؟',()=>`<div class="card types" style="grid-template-columns:1fr 1fr">${KINDS.map(k=>`<button class="${U.f.kind==k?'on':''}" aria-pressed="${U.f.kind==k}" data-a="kind" data-v="${k}">${k}</button>`).join('')}</div>`+input('org','اسم الجهة')],
 uni:['في جامعة إيه؟',()=>choose('uni',UNIS,1)+other('uni','اسم الجامعة')],fac:['كلية إيه؟',()=>choose('fac',FACS,2)+other('fac','اسم الكلية')],
 com:['الكوميونيتي بتاعتك؟',()=>input('com','اسم الأسرة أو الفريق')+'<button class="btn soft" data-a="nocom">لسه، هبدأ واحدة جديدة</button>'],
 exp:['نظمت حملة قبل كده؟',()=>choose('exp',['دي أول مرة','مرة أو مرتين','أكتر من كده'],1)],hrs:['وقتك في الشهر؟',()=>choose('hrs',['ساعتين','4 ساعات','8 ساعات أو أكتر'],1)],
 card:['كارنيه الجامعة',()=>U.cv?'<div id="cvh"></div><p class="cen"><b>غطّي الرقم القومي بصباعك</b></p><button class="btn soft" data-a="recard">صورة تانية</button>':`<label class="card empty pickc">${ic('card')}<b>اختار صورة الكارنيه</b><span class="sub">عشان نتأكد إنك من الجامعة</span><input type="file" accept="image/*" id="f-card" class="vh"></label><p class="foot cen">غطّي الرقم القومي قبل ما تصور، أو غطّيه هنا بعدها. الصورة بتفضل على موبايلك.</p>`],
 gain:['هتستفيد إيه؟',()=>`<div class="card">${[['ribbon','شهادة تطوع لسيرتك الذاتية'],['time','ساعاتك وحملاتك متسجلة'],['scan','كله رقمي، من غير ورق'],['share-social','بوستات جاهزة لحملتك']].map(([i,t])=>`<div class="li">${ii(i)}<span class="g">${t}</span></div>`).join('')}</div><p class="foot cen">ده تطوع من غير مقابل، والكشف والسحب لبنك الدم بس. الشهادة نموذج لحد ما جهة تعتمدها.</p><p class="foot cen">بالتقديم بتوافق نبعت اسمك وجامعتك وكليتك والكوميونيتي وإجاباتك للمراجعة. صورة الكارنيه مش بتتبعت.</p>`]};
const FLOW={code:['code','name','org'],amb:['name','uni','fac','com','exp','hrs','card','gain'],up:['code'],sim:['name','org']};
const LASTB={code:'يلا نبدأ',up:'ادخل',amb:'موافق، قدّم',sim:'يلا نبدأ'};
function stepSheet(){const f=FLOW[U.st.f],k=f[U.st.i];return sheet('st',STEPS[k][0],`<div class="prog">${f.map((_,i)=>`<i class="${i<=U.st.i?'on':''}"></i>`).join('')}</div><div class="stepw" data-key="st${k}">${STEPS[k][1]()}${k=='card'&&!U.cv?`${err()}<button class="btn soft" data-a="nocard">مش معايا دلوقتي</button>`:next(U.st.i==f.length-1?LASTB[U.st.f]:'كمّل')}</div>`)}
function qrSvg(text,c='#0b0b0f'){const q=qrcode(0,'H');q.addData(text,'Alphanumeric');q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="QR"><path d="${d}" fill="${c}"/></svg>`}
const SHEET={
 title:()=>sheet('title','اسم الحملة',input('title','اسم الحملة')+`${err()}<button class="btn" data-a="settitle">تمام</button>`),
 qr:()=>{const c=mine();return c?sheet('qr','كود الحملة',`<h2 class="cen" style="font-size:22px">${esc(c.name)}</h2><div class="qrbox">${qrSvg('NIDAA:C:'+c.id.toUpperCase())}<span class="c">${drop('#cf1b36','#fff')}</span></div><p class="cen"><b>المتبرع يمسحه أول ما يوصل</b></p><p class="foot cen">${c.sim?'محاكاة: الكود ده مش مربوط بسيرفر.':selfOk?'الوصول بيظهر عندك في الحضور.':'الوصول لسه مش بيوصلك من الكود ده. امسح كود المتبرع عشان يتسجل عندك.'}</p><button class="btn soft" data-a="sharec">${ic('share-social')}شارك مكان الحملة</button>`,'full'):''},
 plan:()=>sheet('plan','حملة جاية',input('ptitle','اسم الحملة')+`<div class="card types" style="grid-template-columns:repeat(3,1fr)">${[1,2,3,4,5,6].map(d=>`<button class="${U.f.day==d?'on':''}" aria-pressed="${U.f.day==d}" data-a="pday" data-v="${d}">${fd(Date.now()+d*DAY,{weekday:'long'})}<small style="display:block;font-weight:400">${fd(Date.now()+d*DAY,{day:'numeric',month:'short'})}</small></button>`).join('')}</div>${err()}<button class="btn" data-a="saveplan">احفظ</button><p class="foot cen">المكان: ${S.pos&&!moved?'مكانك دلوقتي':'وسط الخريطة'}. بتتحفظ على موبايلك بس.</p>`),
 camp:()=>{const c=all().find(c=>c.id==U.f.id);if(!c)return'';return sheet('camp',SNAME[c.s],`<div class="cen"><h2 style="font-size:24px;font-weight:700">${esc(c.name)}</h2><p class="sub">${[c.by&&esc(c.by),c.type].filter(Boolean).join('، ')}</p></div><div class="card">${[['الميعاد',c.s=='live'?`من ${hm(c.start)} لـ ${hm(c.end)}`:fd(c.start)],dist(c)&&['المسافة',dist(c)],c.n!=null&&c.s!='next'&&['الحضور',ppl(c.n)]].filter(Boolean).map(([a,b])=>`<div class="li"><span class="g">${a}</span><span class="val">${b}</span></div>`).join('')}</div>${c.demo?'<p class="foot cen">حملة تجريبية للعرض، مش حقيقية.</p>':''}<div class="row"><button class="btn soft" data-a="show" data-v="${c.id}">على الخريطة</button>${c.own&&c.s=='next'?`<button class="btn" data-a="start" data-v="${c.id}">ابدأها هنا</button>`:''}</div>${c.own&&c.s!='done'?`<button class="btn soft" data-a="post" data-v="${c.id}">${ic('share-social')}بوست للحملة</button>`:''}${c.own&&c.s=='next'?`<button class="btn soft" style="color:var(--red)" data-a="del" data-v="${c.id}">امسحها</button>`:''}`)},
 post:()=>{const c=all().find(c=>c.id==U.f.id);if(!c)return'';const q={t:'org',n:S.me.name,c:S.me.org+(c.sim?' (تجربة)':''),d:c.s=='live'?'النهارده لحد '+hm(c.end):fd(c.start),...(c.sim?{}:{u:osm(c)})};return sheet('post','بوست الحملة',`<iframe id="post" title="بوست الحملة" src="post.html#${esc(new URLSearchParams(q).toString().replace(/\+/g,'%20'))}"></iframe>`,'full post')},
 sent:()=>{const a=S.amb,no=a?.status=='rejected',ap=a?.status=='approved';return a?sheet('sent','طلبك',`<ol class="card jr">${[['checkmark',a.sent?'الطلب وصل':'الطلب مستني يتبعت',fd(a.at,{day:'numeric',month:'long'}),a.sent],['card',a.card?'الكارنيه جاهز':'ناقص الكارنيه',a.card?'على موبايلك بس':'',a.card],['people',no?'الطلب ما اتقبلش':'شخص من نداء يراجع',no?'':'هيشوف الكارنيه بنفسه أو في مكالمة',no||ap],['key','الحساب بيتفعل لوحده','',ap]].map(([n,t,s,ok])=>`<li class="${ok?'ok':''}"><i>${ic(n)}</i><div><p>${t}</p>${s?`<span class="sub">${s}</span>`:''}</div></li>`).join('')}</ol>${a.err?`<p class="err" role="alert">${esc(a.err)}</p><button class="btn" data-a="flow" data-v="amb">عدّل الطلب</button>`:a.sent?'':'<p class="foot cen">السيرفر لسه مش متاح للطلبات. هنجرب نبعته لوحدنا.</p>'}${a.card||ap?'':'<button class="btn" data-a="addcard">ضيف الكارنيه</button>'}<button class="btn ${a.card&&!a.err?'':'soft'}" data-a="close">جرّب التطبيق دلوقتي</button>${a.card?'<button class="btn soft" style="color:var(--red)" data-a="delcard">امسح صورة الكارنيه</button>':''}`):''},
 cert:()=>sheet('cert','شهادة التطوع',`<img class="cert" src="${U.cert}" alt="نموذج شهادة تطوع باسم ${esc(S.me.name)}"><button class="btn" data-a="sharecert">${ic('share-social')}شارك الصورة</button><p class="foot cen">نموذج من سجل التطبيق، ومفيش جهة اعتمدته لسه.</p>`)};
const ASK={end:['تقفل الحملة؟','هتختفي من الخريطة، والحضور يفضل عندك.','اقفل'],out:['خروج؟','هيمسح الكود والحملات والحضور من الموبايل ده، وطلب السفير من السيرفر.','خروج'],sim:['السيرفر مش بيرد','نكمّل محاكاة؟ الحملة مش هتظهر لحد غيرك.','كمّل محاكاة']};
const alertBox=()=>{const[h,p,b]=ASK[U.alert];return`<div class="scrim" data-key="sc-al" style="z-index:20" data-a="noask"></div><div class="alert" data-key="al" role="alertdialog" aria-modal="true" aria-label="${h}"><b>${h}</b><p>${p}</p><div class="row"><button class="btn soft" data-a="noask">إلغاء</button><button class="btn ${U.alert=='sim'?'':'red'}" data-a="yesask">${b}</button></div></div>`};
const welcome=()=>`<div class="wel" data-key="wel"><div class="rad"><i></i><i></i><i></i></div><span class="bigd">${drop()}</span><div class="wb"><h1>نداء للمنظمين</h1><p>زرار واحد، والكل يعرف إنك هنا</p><button class="btn wh" data-a="flow" data-v="code">دخول بكود المنظم</button><button class="btn cl" data-a="flow" data-v="amb">بقى سفير نداء</button><button class="txt" data-a="flow" data-v="sim">جرّب من غير كود</button></div></div>`;

/* ---------- الشهادة ---------- */
function makeCert(){const s=stats(),W=1200,H=850,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),f=(w,z)=>x.font=`${w} ${z}px Inter,"IBM Plex Sans Arabic",sans-serif`,t=(s,y,w,z,col='#0b0b0f')=>{f(w,z);x.fillStyle=col;let k=z;while(x.measureText(s).width>W-200&&k>20)f(w,--k);x.fillText(s,W/2,y)};
 x.direction='rtl';x.textAlign='center';x.fillStyle='#fff';x.fillRect(0,0,W,H);const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#1a73cf');g.addColorStop(1,'#0b57a4');x.fillStyle=g;x.fillRect(0,0,W,150);
 x.save();x.translate(W/2-26,24);x.scale(2.4,2.4);x.fillStyle='#fff';x.fill(new Path2D('M11 0C14 6 21 12 21 18a10 10 0 0 1-20 0C1 12 8 6 11 0z'));x.strokeStyle='#cf1b36';x.lineWidth=2;x.lineCap='round';x.stroke(new Path2D('M5 18a6 6 0 0 0 5 6'));x.restore();
 t('الشهادة دي نموذج تجريبي، مش معتمدة من أي جهة'+(S.mode=='sim'?'، وأرقامها محاكاة':''),128,500,20,'#e4eefa');
 t('سجل عمل تطوعي',230,700,52);t(S.me.name,325,700,66,'#0b57a4');t((S.me.amb?'سفير نداء متطوع':'منظم حملات تبرع بالدم')+(S.me.org?'، '+S.me.org:''),390,500,30,'#66666e');
 [[s.n,'حملات نظمها'],[s.a,'متبرعين استقبلهم'],[hrs(s.h),'وقت التطوع']].forEach(([a,b],i)=>{const X=W-230-i*370;x.fillStyle='#e4eefa';x.beginPath();x.roundRect(X-160,450,320,190,36);x.fill();x.fillStyle='#0b57a4';f(700,72);x.fillText(a,X,550);x.fillStyle='#3c3c43';f(500,27);x.fillText(b,X,605)});
 t('إدارة ميدانية، تسجيل حضور رقمي بالكود، تنسيق متطوعين',715,500,26,'#3c3c43');t('نداء مصر، '+fd(Date.now(),{day:'numeric',month:'long',year:'numeric'}),785,400,24,'#66666e');return c.toDataURL('image/jpeg',.93)}

/* ---------- الرسم: بيعدّل الموجود بدل ما يعيد بناءه ---------- */
const keyOf=n=>n.nodeType==1?n.tagName+(n.dataset.key||''):n.nodeName,slow=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches;
function morph(a,b){for(const x of[...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
 if(a.id=='cvh')return;if(a.tagName=='INPUT'){if(a.type=='file')return;if(a!=document.activeElement)a.value=b.getAttribute('value')||'';return}kids(a,b)}
function kids(a,b){const nx=n=>{do n=n.nextSibling;while(n?.classList?.contains('out'));return n};let x=[...a.childNodes].find(n=>!n.classList?.contains('out'))||null;
 for(const y of[...b.childNodes]){if(x&&keyOf(x)==keyOf(y)){if(y.nodeType==1)morph(x,y);else if(x.data!==y.data)x.data=y.data;x=nx(x)}else a.insertBefore(y,x)}
 while(x){const d=x;x=nx(x);gone(d)}}
function gone(n){if(slow()&&n.nodeType==1&&n.matches('.sheet,.scrim,.alert,.bn,.wel')){n.classList.add('out');n.style.pointerEvents='none';n.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));setTimeout(()=>n.remove(),n.matches('.wel')?430:n.matches('.sheet')?280:170)}else n.remove()}
const tpl=document.createElement('template'),put=(el,h)=>{if(el._h===h)return;el._h=h;tpl.innerHTML=h;kids(el,tpl.content)};
const TABS=[['map','الخريطة','map'],['arr','الحضور','people'],['camps','الحملات','calendar'],['me','حسابي','person-circle']],VIEW={arr:arrivals,camps,me};
let lastTab='';
function draw(){const inn=!!S.mode,open=!!(U.st||U.sheet||U.alert);
 put($('auth'),inn?'':welcome());put($('home'),inn?home():'');$('home').classList.toggle('hidden',S.tab!='map');
 put($('view'),inn&&S.tab!='map'?`<div class="scr" data-key="${S.tab}">${VIEW[S.tab]()}</div>`:'');if(lastTab!=S.tab){lastTab=S.tab;$('view').scrollTop=0}
 const nav=$('tabs');nav.style.setProperty('--n',4);nav.style.setProperty('--i',TABS.findIndex(([k])=>k==S.tab));nav.classList.toggle('hidden',!inn);
 put(nav,TABS.map(([k,t,n])=>`<button class="${k==S.tab?'on':''}" ${k==S.tab?'aria-current="page"':''} data-a="tab" data-v="${k}">${ic(k==S.tab?n:n+'-outline')}${t}</button>`).join(''));
 put($('layer'),(U.st?stepSheet():'')+(U.sheet?SHEET[U.sheet]():'')+(U.alert?alertBox():''));
 const h=$('cvh');if(h&&U.cv&&h.firstChild!=U.cv)h.replaceChildren(U.cv);
 // اللي ورا الشيت أو الكاميرا ما يبقاش قابل للضغط
 const cam=!$('scan').hidden;for(const i of['map','home','view','tabs'])$(i).inert=open||cam||!inn;$('auth').inert=open;$('layer').inert=cam;
 const b=U.banner;put($('banner'),b?`<button class="bn glass" data-key="${b.id}" data-a="nobanner"><span class="lg">${drop()}</span><span class="g"><b>نداء</b><p>${b.t}</p></span></button>`:'');pins();native('bars',!inn);native('awake',!!mine())}
let tt;function toast(t){U.banner={id:'b'+Date.now(),t};clearTimeout(tt);tt=setTimeout(()=>{U.banner=null;draw()},3400)}

/* ---------- الخريطة: بيانات OpenStreetMap من OpenFreeMap. من غير نت بتفضل الدبابيس على خلفية سادة ---------- */
let map,marks=new Map(),meMk,bad=0;
async function initMap(){if(map)return;const base={version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#eef1f4'}}]};let style=base;
 try{style=await(await fetch('style.json')).json()}catch{}
 try{const b=URL.createObjectURL(await(await fetch('vendor/rtl-text.js')).blob());maplibregl.setRTLTextPlugin(b,false).catch(()=>{})}catch{}
 try{map=new maplibregl.Map({container:'map',style,center:S.pos?[S.pos[1],S.pos[0]]:[31.2357,30.0444],zoom:S.pos?14:10,minZoom:4,maxZoom:18,maxBounds:[[22,19],[40,34]],attributionControl:false,dragRotate:false,pitchWithRotate:false,localIdeographFontFamily:false});
  map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.AttributionControl({compact:false}),'bottom-left');
  map.on('dragend',()=>{if(F=='live')moved=true});map.on('error',e=>{console.warn('map',e.error?.message);if(++bad==3&&!map.areTilesLoaded())toast('الشوارع محتاجة إنترنت')});pins()}catch(e){console.warn(e);map=null;toast('الخريطة مش شغالة على الموبايل ده')}}
function pins(){if(!map)return;const L=S.mode?all().filter(c=>c.s==F||c.own&&c.s=='live').reverse():[],ids=new Set(L.map(c=>c.id+c.s+c.lat+c.lon));
 for(const[k,m]of marks)if(!ids.has(k)){m.remove();marks.delete(k)}
 for(const c of L){const k=c.id+c.s+c.lat+c.lon;if(marks.has(k))continue;const w=document.createElement('div'),e=document.createElement('button');e.className='mk '+(c.s=='live'?'liv':c.s);e.style.setProperty('--c',COL[c.s]);e.innerHTML=ic(KICON[c.type]||'people');e.setAttribute('aria-label',c.name);e.dataset.a='open';e.dataset.v=c.id;w.append(e);marks.set(k,new maplibregl.Marker({element:w}).setLngLat([c.lon,c.lat]).addTo(map))}
 if(S.pos){if(!meMk){const e=document.createElement('div');e.className='mypos';meMk=new maplibregl.Marker({element:e})}meMk.setLngLat([S.pos[1],S.pos[0]]).addTo(map)}else if(meMk){meMk.remove();meMk=null}}
const fly=(lat,lon,z=15)=>map?.flyTo({center:[lon,lat],zoom:z,duration:slow()?1100:0});
function locate(quiet){return new Promise(res=>{if(!navigator.geolocation)return res(false);let done=false;const ok=p=>{if(done)return;done=true;const a=[+p.coords.latitude.toFixed(5),+p.coords.longitude.toFixed(5)];
  if(a[0]<21.5||a[0]>32||a[1]<24.5||a[1]>37.5){toast('موقعك بره مصر. حرّك الخريطة لمكان الحملة.');return res(false)}S.pos=a;moved=false;save();fly(...a);draw();res(true)};
  const no=e=>{if(done)return;if(e.code!=1&&!no.t){no.t=1;return navigator.geolocation.getCurrentPosition(ok,no,{timeout:15e3,maximumAge:6e5})}done=true;if(!quiet)toast('مقدرناش نحدد موقعك. حرّك الخريطة لمكان الحملة.');draw();res(false)};
  navigator.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:true,timeout:9e3,maximumAge:3e4})})}

/* ---------- الكاميرا ومسح الـ QR ---------- */
let cam=null,last={t:'',at:0};
function scanMsg(html,cls=''){$('scan').querySelector('.sr').innerHTML=html;const f=$('scan').querySelector('.fr');f.className='fr '+cls;clearTimeout(scanMsg.t);if(cls)scanMsg.t=setTimeout(()=>f.className='fr',900)}
async function openScan(){const c=mine();if(!c||cam)return;const el=$('scan');el.innerHTML=`<video playsinline muted autoplay></video><div class="fr"></div><button class="sx" data-a="stopscan" aria-label="إغلاق">${ic('close')}</button><p class="sh">كود المتبرع</p><div class="sr" role="status" aria-live="polite"></div>`;el.hidden=false;last={t:'',at:0};cam={};const my=cam;
 scanMsg(`<div>${ppl(c.arr.length)=='لسه مفيش'?'وجّه الكاميرا على كود المتبرع':'وصل '+ppl(c.arr.length)}</div>`);
 try{const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});if(cam!=my){st.getTracks().forEach(t=>t.stop());return}
  my.st=st;const v=el.querySelector('video');v.srcObject=st;await v.play().catch(()=>{});const cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true});
  my.iv=setInterval(()=>{if(v.readyState<2)return;const s=Math.min(v.videoWidth,v.videoHeight),n=Math.min(560,s);cv.width=cv.height=n;x.drawImage(v,(v.videoWidth-s)/2,(v.videoHeight-s)/2,s,s,0,0,n,n);const r=jsQR(x.getImageData(0,0,n,n).data,n,n,{inversionAttempts:'dontInvert'});if(r?.data)onCode(r.data)},130)
 }catch(e){console.warn('camera',e.name);if(cam==my)scanMsg(`<div><b>الكاميرا مقفولة</b><small class="sub">${e.name=='NotAllowedError'?'اسمح بالكاميرا من إعدادات التطبيق.':'مش لاقيين كاميرا شغالة.'}</small></div><button class="btn sm" data-a="manual">زوّد واحد</button>`)}}
function onCode(raw){const now=Date.now();if(raw==last.t&&now-last.at<2500){last.at=now;return}last={t:raw,at:now};const m=ID.exec(raw.trim().toUpperCase()),c=mine();if(!c)return stopScan();
 if(m?.[1]=='C')return scanMsg('<div><b>ده كود حملة</b><small class="sub">امسح كود المتبرع.</small></div>','no');
 if(!m||!DONOR.test(m[2]))return scanMsg('<div><b>ده مش كود نداء</b></div>','no');
 const i=c.arr.findIndex(a=>a.d==m[2]);if(i>=0)return scanMsg(`${ava(c.arr[i])}<div><b>متبرع ${i+1}</b><small class="sub">متسجل من ${hm(c.arr[i].at)}</small></div>`,'no');
 const a={d:m[2],at:now,via:'scan'};c.arr.push(a);save();native('haptic');scanMsg(`${ava(a)}<div><b>أهلاً، متبرع ${c.arr.length}</b><small class="sub">اتسجل ${hm(now)}</small></div>${ii('checkmark','gr')}`,'ok');draw()}
function stopScan(){clearInterval(cam?.iv);cam?.st?.getTracks().forEach(t=>t.stop());cam=null;$('scan').hidden=true;$('scan').innerHTML=''}

/* ---------- الأفعال ---------- */
const act=()=>{save();draw()};
function begin(o){const p=S.camps.find(c=>c.id==o.from);const c={id:o.id,name:o.name,type:S.me.kind,lat:o.lat,lon:o.lon,start:Date.now(),end:o.end,s:'live',sim:o.sim,arr:[]};if(p)S.camps.splice(S.camps.indexOf(p),1);for(const x of S.camps)if(x.s=='live')x.s='done';S.camps.push(c);F='live';fly(c.lat,c.lon,15);native('haptic');toast(o.sim?'محاكاة: حملتك شغالة':'حملتك ظهرت على خريطة نداء');poll()}
let pend=null;
async function goLive(from){if(busy||mine())return;F='live';const p=S.camps.find(c=>c.id==from);if(!moved&&!S.pos&&!p){busy=true;draw();const ok=await locate(true);busy=false;if(!ok){toast('حرّك الخريطة لمكان الحملة، ودوس تاني.');moved=true;return act()}}
 if(S.pos&&!moved)map?.jumpTo({center:[S.pos[1],S.pos[0]]});
 const ctr=map?.getCenter(),at=ctr?[ctr.lat,ctr.lng]:S.pos;if(!at)return toast('محتاجين مكان الحملة'),act();
 const o={name:p?.name||S.title,lat:+at[0].toFixed(3),lon:+at[1].toFixed(3),from};
 if(S.mode=='sim'){begin({...o,sim:true,id:'SIM-'+Date.now().toString(36).toUpperCase(),end:Date.now()+6*HOUR});return act()}
 busy=true;draw();const r=await api('nidaa-campaign-publish',{code:S.code,name:o.name,type:S.me.kind,lat:o.lat,lon:o.lon});busy=false;
 if(r?.ok&&r.id)begin({...o,sim:false,id:String(r.id),end:Date.parse(r.ends_at)||Date.now()+6*HOUR});else if(r)toast(esc(r.error||'السيرفر رفض الطلب'));else{pend=o;U.alert='sim'}act()}
const A={
 tab(v){S.tab=v;if(v=='map')setTimeout(()=>map?.resize())},filter(v){F=v;if(v=='live'&&!mine()){moved=false;if(S.pos)return fly(...S.pos);return}const L=all().filter(c=>c.s==v);if(map&&L.length){const b=new maplibregl.LngLatBounds();L.forEach(c=>b.extend([c.lon,c.lat]));if(S.pos)b.extend([S.pos[1],S.pos[0]]);map.fitBounds(b,{padding:{top:130,bottom:290,left:50,right:50},maxZoom:14,duration:slow()?900:0})}},
 segc(v){U.seg=v},locate(){locate()},go(){goLive()},
 flow(v){U.st={f:v,i:0};U.err='';U.sheet=null;U.cv=null;U.f={code:'',name:S.me.name,uni:'',fac:'',com:S.amb?.com||'',uni2:'',fac2:'',org:S.me.org,kind:S.me.kind}},kind(v){U.f.kind=v},ans(v,el){const k=el.dataset.k;U.f[k]=v;U.err='';if(!isOther(v))U.st.i++},nocom(){U.f.com='';U.st.i++;U.err=''},nocard(){U.cv=null;if(U.st.only){U.st=null;return}U.st.i++;U.err=''},recard(){U.cv=null;U.err=''},
 addcard(){U.sheet=null;U.cv=null;U.err='';U.f={};U.st={f:'amb',i:FLOW.amb.indexOf('card'),only:true}},delcard(){try{localStorage.removeItem(CARD)}catch{}S.amb.card=false;toast('الصورة اتمسحت')},
 async next(){const st=U.st,f=FLOW[st.f],k=f[st.i],v=U.f;U.err='';
  if(k=='code'){const code=v.code.trim();if(code.length<4){U.err='اكتب الكود اللي وصلك.';return}busy=true;draw();
   // السيرفر بيراجع الكود قبل رقم الحملة، فالطلب ده بيتأكد من الكود من غير ما ينشر أو يقفل حاجة
   const r=await api('nidaa-campaign-end',{code,id:'CHECK-ONLY'});busy=false;if(U.st!=st)return draw();
   if(!r){U.err='السيرفر مش بيرد. جرّب تاني، أو ادخل من غير كود.';return draw()}if(!r.ok&&/كود|مراجعة/.test(r.error)&&!/شغالة/.test(r.error)){U.err=esc(r.error)+'.';return draw()}v.code=code}
  if(k=='name'&&v.name.trim().length<2){U.err='اكتب اسمك.';return draw()}if(k=='org'&&v.org.trim().length<2){U.err='اكتب اسم الجهة.';return draw()}
  if(k=='uni'||k=='fac'){if(!v[k]||isOther(v[k])&&v[k+'2'].trim().length<2){U.err='اختار من القايمة، أو اكتب الاسم.';return draw()}}if((k=='exp'||k=='hrs')&&!v[k]){U.err='اختار إجابة.';return draw()}
  if(k=='com'&&v.com.trim().length<2){U.err='اكتب الاسم، أو ابدأ واحدة جديدة.';return draw()}
  if(k=='card'&&!U.cv.covered&&!U.cv.warned){U.cv.warned=true;U.err='غطّي الرقم القومي. لو مش ظاهر، دوس كمّل تاني.';return draw()}
  if(st.only){S.amb.card=keepCard();U.st=null;U.cv=null;U.sheet='sent';return act()}
  if(st.i<f.length-1){st.i++;return act()}
  if(st.f=='up'){U.st=null;goReal(v.code);U.f={};toast('أهلاً بيك، حملاتك هتظهر للكل');return act()}
  if(st.f=='amb'){const g=x=>isOther(v[x])?v[x+'2'].trim():v[x],fac=g('fac');v.kind='جامعة';v.org=facName(fac)+'، '+g('uni');S.amb={id:S.amb?.id||rid(16,ALPHA),secret:S.amb?.secret||rid(43,ALPHA+'abcdefghijklmnopqrstuvwxyz'),sent:false,status:'',err:'',at:Date.now(),uni:g('uni'),fac,com:v.com.trim(),exp:v.exp,hrs:v.hrs,card:keepCard()}}
  S.me={name:v.name.trim(),org:v.org.trim(),kind:v.kind,amb:st.f=='amb'};S.mode=st.f=='code'?'live':'sim';S.code=st.f=='code'?v.code:'';S.title='حملة '+(S.amb?facName(S.amb.fac):S.me.org);S.tab='map';U.st=null;U.f={};U.cv=null;if(S.amb)U.sheet='sent';act();pollN=0;await initMap();poll();locate(true)},
 close(){if(U.sheet){U.sheet=null;U.err=''}else if(!busy){U.st=null;U.cv=null}},sheet(v){U.f={title:S.title};U.err='';U.sheet=v},settitle(){const t=U.f.title.trim();if(t.length<3){U.err='اكتب اسم الحملة.';return}S.title=t;U.sheet=null},
 qr(){U.sheet='qr'},post(v){U.f={id:v};U.sheet='post'},open(v){U.f={id:v};U.sheet='camp'},show(v){const c=all().find(c=>c.id==v);U.sheet=null;S.tab='map';F=c.s;moved=false;setTimeout(()=>{map?.resize();fly(c.lat,c.lon,15)})},
 plan(){if(!map)return toast('محتاجين الخريطة عشان المكان');U.f={ptitle:S.title,day:3};U.err='';U.sheet='plan'},pday(v){U.f.day=+v},saveplan(){const t=U.f.ptitle.trim(),c=S.pos&&!moved?{lat:S.pos[0],lng:S.pos[1]}:map.getCenter();if(t.length<3){U.err='اكتب اسم الحملة.';return}const s=new Date(Date.now()+U.f.day*DAY).setHours(11,0,0,0);S.camps.unshift({id:'PLAN-'+Date.now(),name:t,type:S.me.kind,lat:+c.lat.toFixed(3),lon:+c.lng.toFixed(3),start:s,end:s+5*HOUR,s:'next',sim:S.mode=='sim',arr:[]});U.sheet=null;U.seg='next';toast('اتحفظت في الجاية')},
 start(v){if(mine())return toast('اقفل الحملة الشغالة الأول');U.sheet=null;S.tab='map';goLive(v)},del(v){S.camps=S.camps.filter(c=>c.id!=v);U.sheet=null},
 scan(){openScan()},stopscan(){stopScan()},manual(){const c=mine();if(!c)return;c.arr.push({d:null,at:Date.now(),via:'manual'});if(cam)scanMsg(`<div><b>متبرع ${c.arr.length}</b><small class="sub">اتسجل من غير كود</small></div>`,'ok');else toast(`متبرع ${c.arr.length} اتسجل`)},
 fake(){const c=mine(),r=crypto.getRandomValues(new Uint8Array(16));if(c?.sim){c.arr.push({d:[...r].map(b=>'0123456789ABCDEFGHJKMNPQRSTVWXYZ'[b&31]).join(''),at:Date.now(),via:'sim'})}},
 sharec(){const c=mine();if(!c)return;const t=`${c.sim?'(تجربة) ':''}${c.name}: حملة تبرع بالدم شغالة دلوقتي لحد ${hm(c.end)}.\nالمكان: ${osm(c)}\nالقرار النهائي لطبيب بنك الدم.`;share('',t)},
 cert(){U.cert=makeCert();U.sheet='cert'},sharecert(){share(U.cert.split(',')[1],'سجل تطوعي مع نداء مصر (نموذج تجريبي)')},
 ask(v){U.alert=v},noask(){U.alert=null;pend=null},nobanner(){U.banner=null},
 async yesask(){const v=U.alert;U.alert=null;if(v=='sim'){if(pend)begin({...pend,sim:true,id:'SIM-'+Date.now().toString(36).toUpperCase(),end:Date.now()+6*HOUR});pend=null}
  if(v=='out'){if(mine()&&!mine().sim){toast('اقفل الحملة الشغالة الأول');return act()}if(S.amb?.sent){busy=true;draw();const r=await api('nidaa-user-delete',{id:S.amb.id,secret:S.amb.secret});busy=false;if(!r?.ok){toast('السيرفر مش بيرد، وطلبك لسه عنده. جرّب تاني.');return act()}}S=fresh();try{localStorage.removeItem(CARD)}catch{}lastTab='';pub=[];pubOk=null;selfOk=null}
  if(v=='end'){const c=mine();if(c&&!c.sim){busy=true;draw();const r=await api('nidaa-campaign-end',{code:S.code,id:c.id});busy=false;if(!r){toast('السيرفر مش بيرد، والحملة لسه ظاهرة. جرّب تاني.');return act()}if(!r.ok&&!/شغالة/.test(r.error)){toast(esc(r.error));return act()}pub=pub.filter(p=>p.id!=c.id)}if(c){c.s='done';c.end=Date.now();U.sheet=null;moved=false;toast('الحملة اتقفلت. حضرها '+(c.arr.length?ppl(c.arr.length):'صفر'))}}
  act()}};
function share(b64,text){if(b64&&self.NidaaShare)NidaaShare.share('any',b64,text);else if(self.NidaaNative)native('shareText',text);else navigator.share?.({text}).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;native('haptic');A[b.dataset.a](b.dataset.v,b);act()});
document.addEventListener('keydown',e=>{if(e.key=='Escape')nidaaBack();if(e.key=='Enter'&&e.target.tagName=='INPUT'){e.target.blur();document.querySelector('.sheet:not(.out) .btn:not(.soft)')?.click()}});
document.addEventListener('input',e=>{const k=e.target.dataset.i;if(k)U.f[k]=e.target.value});
/* ---------- الكارنيه: بيتصغر ويتغطى على الموبايل، واللي بيتحفظ هو الصورة بعد التغطية بس ---------- */
const CARD='nidaa-org-card';
function keepCard(){if(!U.cv)return false;try{localStorage.setItem(CARD,U.cv.toDataURL('image/jpeg',.8));return true}catch{toast('المساحة مش كفاية لحفظ الصورة');return false}}
document.addEventListener('change',async e=>{if(e.target.id!='f-card')return;const f=e.target.files[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();im.src=url;
 try{await im.decode();const k=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,im.naturalWidth*k|0);c.height=Math.max(1,im.naturalHeight*k|0);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.setAttribute('role','img');c.setAttribute('aria-label','صورة الكارنيه، اسحب صباعك عشان تغطي');U.cv=c;U.err='';
  let p=null;const at=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]},line=(a,b)=>{const x=c.getContext('2d');x.strokeStyle='#0b0b0f';x.lineCap='round';x.lineWidth=Math.max(c.width,c.height)*.07;x.beginPath();x.moveTo(...a);x.lineTo(b[0]+.1,b[1]);x.stroke();c.covered=true};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);p=at(e);line(p,p)};c.onpointermove=e=>{if(p){const q=at(e);line(p,q);p=q}};c.onpointerup=c.onpointercancel=()=>{p=null;U.err='';draw()}
 }catch{U.err='الصورة دي مش بتفتح. جرّب صورة تانية.'}finally{URL.revokeObjectURL(url)}draw()});
let drag=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.grab');if(g&&!e.target.closest('.x'))drag={el:g.closest('.sheet'),y:e.clientY,d:0}});
document.addEventListener('pointermove',e=>{if(!drag)return;drag.d=Math.max(0,e.clientY-drag.y);drag.el.style.transition='none';drag.el.style.transform=`translateY(${drag.d}px)`});
const endDrag=()=>{if(!drag)return;const{el,d}=drag;drag=null;el.style.transition='transform .35s';if(d>90&&!busy){el.style.transform='translateY(110%)';el.style.animation='none';A.close();act()}else el.style.transform=''};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cam)stopScan()}else poll();draw()});
self.nidaaBack=()=>{if(cam)stopScan();else if(U.alert)U.alert=null;else if(U.sheet=='post'&&$('post')?.contentWindow.nidaaPostBack?.())return true;else if(U.sheet)U.sheet=null;else if(U.st){if(!busy){if(U.st.i&&!U.st.only)U.st.i--;else{U.st=null;U.cv=null}U.err=''}}else if(S.mode&&S.tab!='map')S.tab='map';else return false;act();return true};
setInterval(()=>{const c=mine();if(c&&Date.now()>c.end){c.s='done';if(cam)stopScan();toast('وقت الحملة خلص');act()}},5e3);
try{const o=JSON.parse(localStorage.getItem(KEY));if(o?.v==1)S=o}catch{}
draw();if(S.mode)initMap().then(()=>{const c=mine();if(c)fly(c.lat,c.lon);poll();if(!c&&!S.pos)locate(true)});
}
