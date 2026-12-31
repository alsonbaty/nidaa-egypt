const {rankDonors,forecastDemand,acceptProbability}=NIDAA_MODEL,CENTERS=NIDAA_CENTERS;
if(!Array.prototype.findLast)Array.prototype.findLast=function(f){for(let i=this.length;i--;)if(f(this[i],i,this))return this[i]};
/* ---------- قواعد العمل ---------- */
const TYPES=['O+','A+','B+','AB+','O-','A-','B-','AB-'];
// توافق خلايا الدم الحمراء: المريض <- المتبرعين المناسبين
const GIVES={'O-':['O-'],'O+':['O+','O-'],'A-':['A-','O-'],'A+':['A+','A-','O+','O-'],'B-':['B-','O-'],'B+':['B+','B-','O+','O-'],'AB-':['AB-','A-','B-','O-'],'AB+':TYPES};
// أقل فترة بين تبرعين بالدم الكامل حسب WHO (2012): ‏12 أسبوع للرجال و16 للسيدات
const GAP={m:84,f:112};
const REGIONS=[['القاهرة','الجيزة','القليوبية'],['الإسكندرية','البحيرة','مطروح'],['الغربية','المنوفية','كفر الشيخ','الدقهلية','الشرقية','دمياط'],['بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء'],['الفيوم','بني سويف','المنيا'],['أسيوط','سوهاج','الوادي الجديد'],['قنا','الأقصر','أسوان','البحر الأحمر']];
const GOVS=REGIONS.flat(),REG=g=>REGIONS.findIndex(r=>r.includes(g));
const DAY=864e5;

/* ---------- بيانات تجريبية ثابتة ---------- */
const rnd=s=>{let t=s+0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const pickW=(r,ws)=>{let s=r*ws.reduce((a,b)=>a+b),i=0;while((s-=ws[i])>0)i++;return i};
const M=['أحمد','محمود','كريم','يوسف','عمر','مصطفى','إسلام','طارق','مينا','هاني'],F=['منى','سارة','نورهان','ياسمين','هبة','مريم','دينا','آية','رانيا','شيماء'],L='أبجدرسعفمنه';
// نسب فصائل 8,938 متبرع في الفيوم (Eid et al., 2022)، بترتيب TYPES. مش نسب مصر كلها
const SHARE=[24.87,36.17,22.5,8.35,2.65,2.99,1.96,.51];
const DONORS=Array.from({length:180},(_,i)=>{const r=k=>rnd(i*31+k*977),sex=r(1)<.62?'m':'f';
 return{id:'d'+i,name:(sex=='m'?M:F)[r(2)*10|0]+' '+L[r(3)*L.length|0]+'.',sex,type:TYPES[pickW(r(4),SHARE)],gov:r(5)<.42?REGIONS[0][pickW(r(6),[5,3,2])]:r(5)<.76?['الدقهلية','دمياط','الشرقية','الغربية'][pickW(r(6),[6,2,1,1])]:GOVS[3+(r(7)*(GOVS.length-3)|0)],ago:20+(r(8)*300|0),rate:.25+r(9)*.65,cont:r(10)*40|0,calls:1+(r(11)*8|0),prev:1+(r(12)*4|0)+(r(13)<.16?3+(r(14)*8|0):0),dx:r(15)-.5,dy:r(16)-.5}}).map(d=>({...d,accepts:Math.round(d.calls*d.rate*.6)}));
// حجم الطلب افتراضي (25 كيس في اليوم)، متوزع بنفس النسب
const MEAN=Object.fromEntries(TYPES.map((t,i)=>[t,SHARE[i]/4]));
const STOCK={'O+':12,'A+':76,'B+':46,'AB+':20,'O-':3,'A-':7,'B-':5,'AB-':2};
// رقم عشوائي مش مربوط باسم ولا موبايل
const rid=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>'0123456789ABCDEFGHJKMNPQRSTVWXYZ'[b%32]).join('');
const fresh=()=>({v:1,auth:false,off:0,ptl:[['أهلاً بيك في نداء',20]],rem:{},cop:[],amb:'',com:{},myc:[],sec:'',net:null,inv:rid(8),uid:rid(16),callOk:false,role:'donor',dt:'home',bt:'stock',sel:'O+',read:0,steps:[0,0,0,0,0],
 me:{name:'محمد عبد الحميد',photo:NIDAA_ME,phone:'01000000000',type:'O+',gov:'الدقهلية',loc:[31.0409,31.3785],sex:'m',last:iso(Date.now()-120*DAY),avail:true,consent:true,org:'u1',hist:[120,232]
   .map(d=>({d:iso(Date.now()-d*DAY),s:'reached'}))},
 stock:{...STOCK},ds:2,
 form:{type:'O+',units:4,urg:'24',gov:'الدقهلية',scope:'region'},reqs:[],camps:[],live:[],org:null,guest:false,ct:'',given:{},reg:null,sheet:null,
 msgs:[{t:'أهلاً محمد، تسجيلك في نداء تم. هنكلمك بس لما فصيلتك تكون مطلوبة قريب منك.',ts:Date.now()-120*DAY}]});
const iso=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- حالة التطبيق ---------- */
const KEY='nidaa-app-2';
let S=fresh();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const now=()=>Date.now()+S.off*DAY;
const daysSince=d=>Math.round((new Date(iso(now())+'T12:00')-new Date(d+'T12:00'))/DAY);
const left=()=>S.me.last?Math.max(0,(GAP[S.me.sex]||GAP.f)-daysSince(S.me.last)):0;
const nextDate=()=>now()+left()*DAY;

/* ---------- نصوص ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const bt=t=>t=='?'?'مش معروفة':'\u2066'+t+'\u2069';
const cnt=(n,one,two,few,many)=>n==1?one:n==2?two:n>=3&&n<=10?n+' '+few:n+' '+many;
const bags=n=>cnt(n,'كيس واحد','كيسين','أكياس','كيس'),days=n=>cnt(n,'يوم واحد','يومين','أيام','يوم'),ppl=n=>cnt(n,'متبرع واحد','متبرعين اتنين','متبرعين','متبرع');
const fd=(t,o={day:'numeric',month:'long'})=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',o).format(t);
const URG={'3':'خلال 3 ساعات','24':'خلال 24 ساعة','72':'خلال 3 أيام'};
// قوالب الرسايل: مكان واحد، عشان نفس النصوص تتسجل كقوالب واتساب بعدين
const T={
 call:q=>`نداء: محتاجين متبرع ${bt(q.type)} في ${q.gov} ${URG[q.urg]}. تقدر تتبرع؟`,
 booked:s=>`شكراً، حجزنا لك ${s}. هات بطاقتك، والقرار النهائي لطبيب بنك الدم.`,
 done:()=>`شكراً على تبرعك النهارده. هنفكرك لما ميعادك الجاي ييجي يوم ${fd(nextDate())}.`,
 reached:()=>'الكيس اللي اتبرعت بيه وصل لمريض النهارده. شكراً ليك.',
 remind:()=>'عدّت الفترة المطلوبة من آخر تبرع. تقدر تتبرع تاني من النهارده لو صحتك تسمح.',
 closed:()=>'النداء اتقفل، والعدد المطلوب اتوفر. شكراً لاستعدادك.'};
// قناة الإرسال: دلوقتي جوه الأبلكيشن بس. الربط بواتساب API يبقى تبديل الدالة دي.
const channel={send(text,o={}){S.msgs.push({t:text,ts:now(),...o})}};

/* ---------- المطابقة والتوقع ---------- */
const openIds=()=>new Set(S.reqs.filter(q=>q.open).flatMap(q=>Object.keys(q.res)).concat(S.camps.some(c=>c.me&&c.s!='done')?['me']:[]));
function match(f){
 const all=DONORS.map(d=>({...d,ago:S.given[d.id]?daysSince(S.given[d.id]):d.ago+S.off,cont:d.cont+S.off}));
 const m=S.me;if(m.consent&&m.avail)all.push({id:'me',name:m.name,sex:m.sex,type:m.type,gov:m.gov,ago:m.last?daysSince(m.last):9999,cont:99,calls:5,accepts:4,prev:m.last?Math.max(1,m.hist.length):0});
 const near=d=>f.scope=='gov'?d.gov==f.gov:REG(d.gov)==REG(f.gov);
 const a=all.filter(d=>GIVES[f.type].includes(d.type)),b=a.filter(near),c=b.filter(d=>d.ago>=GAP[d.sex]),busy=openIds(),e=c.filter(d=>d.cont>=7&&!busy.has(d.id));
 // الموديل المتدرب بيرتب اللي عدّوا القواعد باحتمال الموافقة، ويقترح نكلم كام واحد
 const today=iso(now()),ago=n=>new Date(Date.parse(today+'T00:00Z')-n*DAY).toISOString().slice(0,10),[lat,lon]=CENTERS[f.gov];
 const byId=new Map(e.map(d=>[d.id,d])),{ranked,suggested_contacts:sug}=rankDonors({today,maxKm:2000,request:{blood_group:f.type,units_needed:f.units,urgency_hours:+f.urg,lat,lon},
  donors:e.map(d=>({donor_id:d.id,consent:true,blood_group:d.type,sex:d.sex,lat:CENTERS[d.gov][0],lon:CENTERS[d.gov][1],last_donation_date:d.ago<9999?ago(d.ago):null,previous_donations:d.prev,last_contact_date:ago(d.cont),contacts_count:d.calls,accepts_count:d.accepts}))});
 const order=ranked.map(x=>Object.assign(byId.get(x.donor_id),{score:x.accept_probability,km:x.distance_km}));
 const wave=order.slice(0,Math.min(60,sug??order.length)),me=order.find(d=>d.id=='me');extra=me&&!wave.includes(me);if(extra)wave.push(me);
 return{n:[a.length,b.length,c.length,e.length],wave,sug,extra,me:!!me};
}
function whyNotMe(f){const m=S.me;
 if(!m.consent)return'مش مسجل';if(!m.avail)return'موقف استقبال النداءات';if(m.type=='?')return'فصيلته مش معروفة لسه';
 if(!GIVES[f.type].includes(m.type))return`فصيلته ${bt(m.type)} مش مناسبة لمريض ${bt(f.type)}`;
 if(f.scope=='gov'?m.gov!=f.gov:REG(m.gov)!=REG(f.gov))return'بعيد عن المنطقة دي';
 if(left())return`فاضل له ${days(left())} على ميعاد التبرع الجاي`;return'عنده نداء أو حملة بالفعل'}
const demand=(t,abs)=>{const wd=((abs%7)+7)%7;return MEAN[t]*[1.1,1.15,1.05,1.1,1,.75,.85][wd]*(.8+.4*rnd(abs*13+TYPES.indexOf(t)*7919))};
// التوقع: الموديل المتدرب بيتوقع إجمالي 7 أيام من سجل 91 يوم، وبنوزعه على الأيام بنمط آخر 4 أسابيع
function forecast(t){const d0=Math.floor(now()/DAY),stock=S.stock[t];
 const m=forecastDemand({history:Array.from({length:91},(_,i)=>demand(t,d0-91+i)),date:new Date((d0-1)*DAY).toISOString().slice(0,10),stock});
 const w=Array.from({length:7},(_,k)=>[1,2,3,4].reduce((a,x)=>a+demand(t,d0+k-7*x),0)),sum=w.reduce((a,b)=>a+b),need=m.expected_units;let s=stock;
 const out=w.map((x,k)=>({day:now()+k*DAY,left:Math.round(s=Math.max(0,s-need*x/sum))})),cover=stock/(need/7);
 return{out,need:Math.ceil(need),upper:Math.ceil(m.upper_90),gap:Math.max(0,Math.ceil(need-stock)),cover,low:cover<3,warn:cover<7}}

/* ---------- الحملات المنظمة ---------- */
// جهات تجريبية بالكامل: مفيش شراكات فعلية لسه. الأعضاء متولدين بنفس نسب الفصائل
const PARTNERS=[['u1','جامعة تجريبية 1','school','القاهرة',420],['u2','جامعة تجريبية 2','school','الجيزة',360],['c1','مجتمع متطوعين تجريبي','people','القاهرة',240],['b1','شركة تجريبية','business','القاهرة',180],['c2','نادي تجريبي','people','القليوبية',150]].map(([id,name,icon,gov,n],k)=>({id,name,icon,gov,
 list:Array.from({length:n},(_,i)=>{const r=j=>rnd(5000+k*4001+i*37+j*911),sex=r(1)<.6?'m':'f',calls=1+(r(6)*6|0);return{id:id+'-'+i,sex,type:TYPES[pickW(r(2),SHARE)],ago:20+(r(3)*300|0),cont:r(4)*40|0,calls,accepts:Math.round(calls*(.1+r(5)*.4)),prev:1+(r(7)*4|0)}})}));
const partner=id=>PARTNERS.find(p=>p.id==id),SHOWUP=.75; // نسبة الحضور افتراضية، زي الموديل
const planned=t=>S.camps.filter(c=>c.type==t&&c.s!='done').reduce((a,c)=>a+c.units,0);
// بدل حملة عشوائية: كل جهة ليها يوم، وبنعزم بس اللي فصيلته ناقصة وميعاده جه، وبالعدد اللي الموديل شايفه كفاية
function planCamps(t){let need=forecast(t).gap-planned(t);const gap=need,today=iso(now()),ago=n=>new Date(Date.parse(today+'T00:00Z')-n*DAY).toISOString().slice(0,10),out=[];
 const days=new Set(S.camps.filter(c=>c.s!='done').map(c=>c.day)),[lat,lon]=CENTERS['القاهرة'];
 for(const p of PARTNERS){if(need<=0)break;if(S.camps.some(c=>c.p==p.id&&c.s!='done'))continue;
  const due=p.list.map(d=>({...d,ago:S.given[d.id]?daysSince(S.given[d.id]):d.ago+S.off})).filter(d=>d.ago>=GAP[d.sex]),fit=due.filter(d=>d.type==t);if(!fit.length)continue;
  const donors=fit.map(d=>({donor_id:d.id,consent:true,blood_group:d.type,sex:d.sex,lat:CENTERS[p.gov][0],lon:CENTERS[p.gov][1],last_donation_date:ago(d.ago),previous_donations:d.prev,last_contact_date:ago(d.cont+S.off),contacts_count:d.calls,accepts_count:d.accepts}));
  const ask=n=>rankDonors({today,maxKm:2000,request:{blood_group:t,units_needed:n,urgency_hours:72,lat,lon},donors});
  const all=ask(1).ranked,sum=all.reduce((a,x)=>a+x.accept_probability*SHOWUP,0);if(sum<1)continue;
  let units=Math.min(need,Math.floor(sum)),r=ask(units);while(units>1&&r.suggested_contacts===null)r=ask(--units);
  const inv=r.ranked.slice(0,r.suggested_contacts??r.ranked.length);
  let day=now()+DAY;while(days.has(iso(day))||p.icon!='people'&&[5,6].includes(new Date(day).getDay()))day+=DAY;days.add(iso(day));
  need-=units;out.push({p:p.id,type:t,day:iso(day),units,members:p.list.length,due:due.length,fit:fit.length,inv:inv.map(x=>[x.donor_id,+x.accept_probability.toFixed(3)])})}
 return{gap,need:Math.max(0,need),out}}
const myCamp=()=>S.camps.findLast(c=>c.p==S.me.org&&c.s=='ok');

/* ---------- مساعدات ---------- */
const myReq=()=>S.reqs.findLast(q=>q.res.me&&(q.open||q.res.me.s=='yes'||q.res.me.s=='done')&&q.res.me.s!='no');
const CHECK=['سني 18 لـ 65','وزني 50 كيلو أو أكتر','مفيش برد أو سخونية أو التهاب','مفيش عملية أو وشم من 6 شهور','مش حامل ولا برضّع'];
// مواعيد تجريبية من 9 الصبح لـ 8 بالليل، ما عدا نداء الـ 3 ساعات بيبقى في أي وقت
function slotList(id){const u=S.reqs.find(q=>q.id==id).urg,t=now(),end=t+u*36e5,out=[];for(let k=1;t+k*36e5<=end;k++){const d=new Date(t+k*36e5),h=d.getHours();if(u=='3'||h>=9&&h<=20)out.push(fd(d,{weekday:'long',hour:'numeric'}))}const n=out.length;return n<4?out:[out[0],out[n>>1],out[n-1]]}


/* ---------- الناس حواليك ---------- */
const kmTo=(a,b)=>{const r=Math.PI/180,h=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(h))};
// حدود القاهرة والجيزة على الخريطة مبسطة، فمركز الرسم مختلف شوية عن مركز الموديل
const MC={...CENTERS,'القاهرة':[30.07,31.42],'الجيزة':[29.98,31.1]};
const myLoc=()=>S.me.loc||MC[S.me.gov];
// مكان تقريبي جوه المحافظة، مش عنوان
const locOf=d=>{const[a,b]=MC[d.gov];return[a+d.dy*.22,b+d.dx*.26]};
const around=()=>DONORS.filter(d=>REG(d.gov)==REG(S.me.gov)).map(d=>({...d,loc:locOf(d),n:d.prev})).sort((a,b)=>b.n-a.n||a.id.slice(1)-b.id.slice(1));

/* ---------- الحملة المباشرة ("إحنا هنا") ---------- */
// جهات تجريبية. في النسخة الحقيقية بنك الدم بيراجع الجهة ويديها كود قبل ما تقدر تنشر
const ORGS=[['o1','صيدلة، جامعة تجريبية 1','school'],['o2','طب، جامعة تجريبية 2','school'],['o3','مجتمع متطوعين تجريبي','people'],['o4','جمعية تجريبية','people']];
// حملات محاكاة عشان اللوحة ما تبقاش فاضية
const SEED=[{id:'s1',name:'نادي تجريبي',icon:'people',loc:[30.41,31.2],seed:1},{id:'s2',name:'جامعة تجريبية 3',icon:'school',loc:[31.04,31.37],seed:1},{id:'s3',name:'شركة تجريبية',icon:'business',loc:[31.2,29.93],seed:1}];
// اللي فات واللي جاي: محاكاة. [الحملة، مين نظمها، المكان، الأيام من النهارده، اتبرعوا]
const PLAN=[['كلية تجريبية','طلبة صيدلة',[30.0275,31.2085],-6,41],['نادي تجريبي 2','مجتمع متطوعين',[30.079,31.337],-19,28],['مدينة جامعية تجريبية','اتحاد طلبة',[31.0465,31.3545],-4,37],['مركز شباب تجريبي','سفراء نداء',[31.088,31.597],-12,16],['قرية تجريبية','جمعية تجريبية',[30.93,31.45],-25,22],['مكتبة تجريبية','طلبة طب',[31.209,29.913],-9,33],['مركز ثقافي تجريبي','مجتمع متطوعين',[30.788,31.001],-15,19],
 ['جامعة تجريبية 1','طلبة صيدلة',[30.0765,31.2845],2,0],['نادي تجريبي','سفراء نداء',[30.03,31.47],5,0],['جامعة تجريبية 3','طلبة طب',[31.0385,31.3605],3,0],['مركز شباب تجريبي 2','جمعية تجريبية',[30.717,31.257],6,0],['شركة تجريبية','موظفين متطوعين',[31.2,29.93],4,0],['كلية تجريبية 2','اتحاد طلبة',[30.587,31.5],8,0]]
 .map(([name,by,loc,d,n],i)=>({id:'p'+i,name,by,loc,d,n}));
// كل الحملات مرتبة بالأقرب: دلوقتي، وجاية، وفاتت
function camps(){const km=c=>({...c,km:kmTo(c.loc,myLoc())}),near=(a,b)=>a.km-b.km;
 const off=S.live.filter(c=>c.s=='off').map(c=>km({id:c.id,name:c.name,by:c.remote?'منظّم على نداء':'إنت نظمتها',loc:c.loc,d:0,n:c.got||0}));
 return{now:board().filter(c=>c.seed||c.km<=radius(c)),next:PLAN.filter(c=>c.d>0).map(km).sort(near),past:[...off,...PLAN.filter(c=>c.d<0).map(km)].sort(near)}}
const LIVE_HOURS=6,onAir=()=>S.live.filter(c=>c.s=='on'),mine=()=>S.org&&onAir().find(c=>c.org==S.org.id);
const pts=()=>S.ptl.reduce((a,x)=>a+x[1],0);
const board=()=>[...onAir(),...SEED].map(c=>({...c,km:kmTo(c.loc,myLoc())})).sort((a,b)=>a.km-b.km);
const kmText=k=>k<.3?'جنبك':k<10?k.toFixed(1)+' كم':Math.round(k)+' كم';
// الأقرب الأول: دايرة الإشعار بتوسع من مكان الحملة لحد ما توصل لكل المستخدمين
const secs=c=>(Date.now()-c.at)/1000,radius=c=>{const t=secs(c);return t<1?0:t<7?2+(t-1)*4:26*1.6**(t-7)};
const crowdCache={};
function crowd(c){return crowdCache[c.id]||=DONORS.map((d,i)=>{const loc=locOf(d),km=kmTo(loc,c.loc),ago=S.given[d.id]?daysSince(S.given[d.id]):d.ago+S.off,r=k=>rnd(c.at%1e6+i*53+k*389);
 // الدعوة للكل، بس اللي ميعاده ما جاش مش بنحسبه جاي. الاحتمال من نفس موديل المطابقة
 const p=ago>=GAP[d.sex]&&km<=40?acceptProbability({date:iso(now()),distance_km:km,previous_donations:d.prev,days_since_last_donation:ago,contacts_count:d.calls,accepts_count:d.accepts,urgency_hours:24})*SHOWUP:0;
 return{d,loc,km,go:r(1)<p?4+km*.35+r(2)*14:Infinity,trip:14+km*1.2}}).sort((a,b)=>a.km-b.km)}
const pulse=c=>{const t=secs(c),R=radius(c),all=crowd(c);return{R,hit:all.filter(x=>x.km<=R),go:all.filter(x=>x.go<=t),in:all.filter(x=>x.go+x.trip<=t)}};
