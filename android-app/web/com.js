/* ---------- البحث عن أي مكان: الفهرس جوه التطبيق (أسماء المدن والقرى من OpenStreetMap)، فالكلمة مش بتتبعت لحد ---------- */
let PL=null;const norm=t=>String(t).replace(/[\u064b-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\u0621-\u064aa-z0-9 ]/gi,' ').trim().toLowerCase();
const places=()=>PL||=NIDAA_PLACES.p.split(';').map(r=>{const[n,a,b,g,c]=r.split(',');return{n,k:norm(n),loc:[a/1e4,b/1e4],sub:['مدينة','مدينة','قرية','حي','عزبة'][c]+'، '+NIDAA_PLACES.g[g],icon:c<2?'business':'home',w:+c}});
function findAll(q){const k=norm(q),me=myLoc(),out=[],km=x=>({...x,km:kmTo(x.loc,me)});
 const C=camps(),own=[...C.now.map(c=>({n:c.name,loc:c.loc,id:c.id,sub:'حملة شغالة دلوقتي',icon:'megaphone',cl:'r',w:-3})),...C.next.map(c=>({n:c.name,loc:c.loc,id:c.id,sub:'حملة جاية (تجريبي)',icon:'calendar',w:-1})),...UNIS.map(u=>({n:u[1],loc:[u[2],u[3]],sub:'جامعة',icon:'school',w:-2}))];
 if(!k)return own.map(km).filter(x=>x.km<80).sort((a,b)=>a.w-b.w||a.km-b.km).slice(0,8);
 const sc=x=>{const t=x.k||norm(x.n);return t==k?0:t.startsWith(k)?1:(' '+t).includes(' '+k)?2:t.includes(k)?3:9};
 for(const x of[...own,...places()]){const s=sc(x);if(s<9)out.push({...x,s})}
 // المستشفيات والأماكن اللي في المنطقة المفتوحة على الخريطة
 if(GL.ok)try{const seen=new Set;for(const f of GL.map.querySourceFeatures('omt',{sourceLayer:'poi'})){const n=f.properties.name;if(!n||seen.has(n))continue;seen.add(n);const s=sc({n});if(s<9&&f.geometry.type=='Point')out.push({n:String(n),loc:[f.geometry.coordinates[1],f.geometry.coordinates[0]],sub:'مكان على الخريطة',icon:f.properties.class=='hospital'?'medkit':'location',w:1.5,s})}}catch{}
 return out.map(km).sort((a,b)=>a.s-b.s||(a.w<0?-1:0)-(b.w<0?-1:0)||(a.km+a.w*9)-(b.km+b.w*9)).slice(0,20)}
const findSheet=()=>{const r=findAll(U.find);return sheet('find','عاوز تروح فين؟',`<label class="srch in2">${ic('search')}<input class="in" id="f-q" data-u="find" value="${esc(U.find)}" placeholder="مدينة، قرية، جامعة، حملة" autocomplete="off" enterkeyhint="search" aria-label="ابحث"></label><div class="card">${r.map(x=>`<button class="li" data-a="goto" data-v="${esc([x.loc,x.n,x.id||''].join('|'))}">${ii(x.icon,x.cl||'')}<span class="g">${esc(x.n)}<small>${x.sub}</small></span><span class="val">${kmText(x.km)}</span></button>`).join('')||'<p class="li sub">مش لاقيين المكان ده. جرّب اسم أقرب مدينة أو قرية.</p>'}</div>`,'full')};

/* ---------- الطريق للحملة ---------- */
const minText=m=>m<60?cnt(m,'دقيقة','دقيقتين','دقايق','دقيقة'):`${cnt(m/60|0,'ساعة','ساعتين','ساعات','ساعة')}${m%60?` و${m%60} د`:''}`;
function goTo(loc,name,id=''){U.dest={loc,name,id,mode:kmTo(loc,myLoc())<1.2?'walk':'car',rt:null,st:'wait'};U.find=null;U.com=null;U.info=null;S.role='donor';S.dt='home';U.follow=false;GL.line(null);peek(false);$('view').scrollTo({top:0});setTimeout(()=>{GL.pad();route(true)},60)}
const fitDest=()=>{const d=U.dest,me=myLoc();GL.fit([[me[1],me[0]],[d.loc[1],d.loc[0]],...(d.rt?.path||[])])};
let rseq=0;async function route(fit){const d=U.dest,n=++rseq,me=myLoc();if(!d)return;d.st='wait';
 if(fit)fitDest();let r=null,off=false;try{r=await findRoute(me,d.loc,d.mode)}catch{off=true}
 if(n!=rseq||U.dest!=d)return;d.rt=r;d.st=r?'ok':off?'net':'no';d.at=me;d.left=r?.min;d.lkm=r?.km;GL.line(r?.path,r?.mode);if(r&&fit)fitDest();act()}
function destCard(){const d=U.dest,live=onAir().find(c=>c.id==d.id),t=d.left&&new Date(Date.now()+d.left*6e4);
 return`<div class="card dest" data-key="dest"><div class="li"><span class="ico ${live?'r':''}">${ic(live?live.icon:'location')}</span><span class="g"><b>${esc(d.name)}</b><small>${live?'حملة تبرع دلوقتي':'من مكانك'}</small></span><button class="x2" data-a="unroute" aria-label="اقفل الطريق">${ic('close')}</button></div>
 <div class="eta">${d.st=='wait'?'<span class="sk"></span>':d.st=='ok'?`<b>${minText(d.left)}</b><span>${d.lkm<1?Math.round(d.lkm*100)*10+' متر':d.lkm.toFixed(1)+' كم'}، توصل ${fd(t,{hour:'numeric',minute:'2-digit'})}</span>`:`<b>${kmText(kmTo(d.loc,myLoc()))}</b><span>${d.st=='net'?'الطريق محتاج إنترنت':'خط مستقيم، مفيش طريق كامل على الخريطة'}</span>`}</div>
 ${seg('mode',[['car',ic('car')+'عربية'],['walk',ic('walk')+'مشي']],d.mode,'','md')}
 <div class="row">${live?live.me?`<p class="btn soft ok">${live.me=='go'?ic('walk')+'مستنيينك':ic('checkmark')+'سجلنا حضورك'}</p>`:left()?'':`<button class="btn red" data-a="golive" data-v="${live.id}">أنا جاي</button>`:''}<button class="btn ${live&&!live.me?'soft':''} ok" data-a="nav">${ic('navigate')}ابدأ</button></div>${live?.me=='go'?`<button class="btn soft ok" data-a="scan">${ic('scan')}وصلت، امسح الكود</button>`:''}
 <p class="foot">الوقت تقديري من غير زحمة، واتحسب على موبايلك. "ابدأ" بيفتح تطبيق الخرائط اللي عندك.</p></div>`}
const GO={goto(v){const[l,n,id]=v.split('|');goTo(l.split(',').map(Number),n,id)},mode(v){U.dest.mode=v;route(true)},unroute(){U.dest=null;rseq++;GL.line(null);GL.fp=null;cam.key='-'},find(){U.find=''},
 nav(){const d=U.dest;U.follow=true;GL.fp=null;follow(true);try{NidaaNative.nav(d.loc[0],d.loc[1],d.mode=='walk');}catch{window.open(`geo:${d.loc}?q=${d.loc}`)}}};
/* موقعك بيتحرك مع حركتك طول ما الخريطة مفتوحة */
let fid=null,mv=0,lastRe=0;
function follow(on){try{NidaaNative.follow(on);return}catch{}if(!navigator.geolocation)return;if(on&&fid==null)fid=navigator.geolocation.watchPosition(p=>nidaaMove(p.coords.latitude,p.coords.longitude,p.coords.speed>1?p.coords.heading:null),()=>{},{enableHighAccuracy:true,maximumAge:2000});else if(!on&&fid!=null){navigator.geolocation.clearWatch(fid);fid=null}}
self.nidaaMove=(lat,lon,head)=>{if(S.role!='donor'||S.reg||!S.auth)return;const to=[+(+lat).toFixed(5),+(+lon).toFixed(5)],from=myLoc(),d=kmTo(from,to);if(!to.every(Number.isFinite)||nearGov(to)[1]>250)return;
 U.real=true;U.head=head;S.me.loc=to;S.me.gov=nearGov(to)[0];const e=document.querySelector('.pin.me');
 if(e){e.classList.toggle('hd',head!=null);const x0=+e.dataset.x,y0=+e.dataset.y,[x1,y1]=XY(to),t0=performance.now(),ms=d<2&&slow()?900:0;cancelAnimationFrame(mv);
  const f=t=>{const p=ms?Math.min(1,(t-t0)/ms):1;e.dataset.x=x0+(x1-x0)*p;e.dataset.y=y0+(y1-y0)*p;if(head!=null)e.querySelector('u').style.transform=`rotate(${head-(GL.ok?GL.map.getBearing():0)}deg)`;place();if(p<1)mv=requestAnimationFrame(f)};f(t0)}
 if(U.follow&&GL.ok)GL.map.easeTo({center:[to[1],to[0]],zoom:Math.max(15.5,GL.map.getZoom()),duration:slow()?900:0});
 // اللي فاضل من الطريق، ولو خرج عنه نحسبه من جديد
 const q=U.dest;if(q?.rt){let bi=0,bd=9;q.rt.path.forEach((p,i)=>{const k=kmTo(to,[p[1],p[0]]);if(k<bd){bd=k;bi=i}});
  if(bd>.12&&Date.now()-lastRe>9000){lastRe=Date.now();route(false)}else if(bd<=.12){let k=bd;for(let i=bi+1;i<q.rt.path.length;i++)k+=kmTo([q.rt.path[i-1][1],q.rt.path[i-1][0]],[q.rt.path[i][1],q.rt.path[i][0]]);q.lkm=k;q.left=Math.max(1,Math.round(q.rt.min*k/Math.max(q.rt.km,.05)))}}
 if(d>.03){act()}};

/* ---------- المجتمعات ---------- */
const CATS=[['صيدلة','flask'],['طب','medkit'],['تمريض','bandage'],['هندسة','construct'],['اتحاد طلبة','school'],['متطوعين','heart'],['عام','people']],catIc=c=>(CATS.find(x=>x[0]==c)||CATS[6])[1];
// جامعات المنطقة، والإحداثيات من ملف الجهات. المجتمعات مقترحة ومفتوحة لأول قائد، ومش تابعة رسمياً لأي جامعة
const UNIS=[['mnu','جامعة المنصورة الجديدة',31.461,31.457],['mans','جامعة المنصورة',31.0408,31.3581],['mnnu','جامعة المنصورة الأهلية',31.4487,31.4809],['delta','جامعة الدلتا',31.4426,31.4939],['horus','جامعة حورس',31.4491,31.6573],['dam','جامعة دمياط',31.4242,31.6493]];
const BASE=UNIS.flatMap(([k,u,lat,lon])=>(k=='mans'?['عام','صيدلة','طب','تمريض','هندسة','اتحاد طلبة']:k=='dam'?['عام']:['عام','صيدلة']).map((c,i)=>({id:k+'-'+i,name:c=='عام'?`نداء ${u}`:`${c} ${u}`,university:u,category:c,lat,lon,members:0,points:0,leader:'',status:'approved'})));
const comms=()=>[...(U.srv||BASE),...S.myc.filter(c=>!(U.srv||[]).some(x=>x.id==c.id))].map(c=>({...c,joined:U.srv&&c.joined!=null?c.joined:!!S.com[c.id]||!!c.mine,km:kmTo([c.lat,c.lon],myLoc())}));
const mem=c=>{const n=c.members+(!U.srv&&c.joined?1:0);return c.status=='pending'?'مستني المراجعة':n?cnt(n,'عضو واحد','عضوين','أعضاء','عضو'):'كن أول عضو'};
const cRow=c=>`<div class="li"><button class="li flat g" data-a="com" data-v="${c.id}">${ii(catIc(c.category),c.joined?'gr':'')}<span class="g">${esc(c.name)}<small>${mem(c)}، ${kmText(c.km)}</small></span></button>${c.joined?`<span class="tag ok2">${ic('checkmark')}عضو</span>`:`<button class="btn sm soft" data-a="cjoin" data-v="${c.id}">انضم</button>`}</div>`;
function dCom(){const v=U.ctab||'com';return title(v=='com'?'المجتمعات':'أبطال '+S.me.gov,'',v=='com'?'com':'map')+seg('ctab',[['com','المجتمعات'],['top','الأبطال']],v)+(v=='top'?dTop():comList())}
function comList(){const q=norm(U.cq||''),all=comms().filter(c=>(!U.cat||c.category==U.cat)&&(!q||norm(c.name+' '+c.university).includes(q))).sort((a,b)=>a.km-b.km||(a.category=='عام'?-1:1)),my=comms().filter(c=>c.joined);
 const by=new Map;for(const c of all)(by.get(c.university)||by.set(c.university,[]).get(c.university)).push(c);
 return`${my.length?sec('مجتمعاتي',`<div class="card">${my.map(cRow).join('')}</div>`):`<div class="hero"><div class="top" style="margin:0"><div><p>نداء بيكبر بالناس</p><h2>انضم لمجتمع جامعتك</h2></div>${ic('people-circle').replace('class="i"','class="i huge"')}</div></div>`}
 <label class="srch in2">${ic('search')}<input class="in" id="c-q" data-u="cq" value="${esc(U.cq||'')}" placeholder="دوّر على جامعتك" autocomplete="off" aria-label="دوّر على جامعتك"></label>
 <div class="chips" role="group" aria-label="التصنيف">${[['','الكل'],...CATS].map(([c,i])=>`<button class="${(U.cat||'')==c?'on':''}" aria-pressed="${(U.cat||'')==c}" data-a="ccat" data-v="${c}">${c?ic(i)+c:'الكل'}</button>`).join('')}</div>
 ${[...by].map(([u,l])=>sec(esc(u),`<div class="card">${l.map(cRow).join('')}</div>`)).join('')||'<p class="sub" style="text-align:center">مفيش مجتمع بالاسم ده. اعمله إنت.</p>'}
 <div class="row"><button class="btn ok" data-a="mk">${ic('add')}مجتمع جديد</button><button class="btn soft ok" data-a="scan">${ic('scan')}امسح كود</button></div>`}
function comSheet(){const c=comms().find(c=>c.id==U.com);if(!c)return'';
 return sheet('com',esc(c.category),`<div class="chd"><span class="ico big ${c.joined?'gr':''}">${ic(catIc(c.category))}</span><h2>${esc(c.name)}</h2><p class="sub">${esc(c.university)}</p></div>
 <div class="card pad" style="padding:14px"><div class="sumline three"><div><b>${c.members+(!U.srv&&c.joined?1:0)}</b><span class="sub">عضو</span></div><div><b>${c.points}</b><span class="sub">نقطة</span></div><div><b>${kmText(c.km)}</b><span class="sub">منك</span></div></div></div>
 <div class="card"><div class="li">${ii('ribbon')}<span class="g">${c.leader?esc(c.leader):c.mine?'إنت القائد':'القائد'}<small>${c.leader||c.mine?'قائد المجتمع':'المكان فاضي، ممكن يبقى إنت'}</small></span>${c.leader||c.mine?'':'<button class="btn sm soft" data-a="info" data-v="amb">قدّم</button>'}</div><button class="li" data-a="goto" data-v="${esc([[c.lat,c.lon],c.university,''].join('|'))}">${ii('navigate')}<span class="g">الطريق للجامعة</span>${chev}</button>${c.joined?`<button class="li" data-a="cpost" data-v="${c.id}">${ii('share-social')}<span class="g">ادعي زمايلك ببوست جاهز</span>${chev}</button>`:''}</div>
 ${c.status=='pending'?'<p class="btn soft">مستني المراجعة</p>':c.joined?c.mine?'':`<button class="btn soft redt" data-a="cleave" data-v="${c.id}">اخرج من المجتمع</button>`:`<button class="btn" data-a="cjoin" data-v="${c.id}">انضم</button>`}
 <p class="foot" style="text-align:center;padding:0">${c.ex?'مثال، والجامعة ما وافقتش على حاجة لسه. ':''}مجتمع متطوعين مستقل، مش تابع رسمياً للجامعة.${U.srv?'':' والعضوية دلوقتي على موبايلك بس.'}</p>`)}
// إنشاء مجتمع: سؤال واحد في كل خطوة
function mkSheet(){const m=U.mk,B=[()=>`<div class="card">${UNIS.map(u=>({u,k:kmTo([u[2],u[3]],myLoc())})).sort((a,b)=>a.k-b.k).map(({u,k})=>`<button class="li" data-a="mku" data-v="${u[0]}">${ii('school')}<span class="g">${u[1]}</span><span class="val">${kmText(k)}</span></button>`).join('')}</div><div class="card"><div class="li"><input class="in" data-mk="other" value="${esc(m.other||'')}" placeholder="جامعة أو مكان تاني" aria-label="جامعة أو مكان تاني" maxlength="60" autocomplete="off"><button class="btn sm soft" data-a="mku">كمّل</button></div></div>`,
 ()=>`<div class="types two2">${CATS.map(([c,i])=>`<button class="${m.category==c?'on':''}" data-a="mkc" data-v="${c}">${ic(i)}${c}</button>`).join('')}</div>`,
 ()=>`<div class="card"><div class="li"><input class="in" id="mk-n" data-mk="name" value="${esc(m.name)}" maxlength="60" aria-label="اسم المجتمع" autocomplete="off"></div></div><button class="btn" data-a="mkdone">اعمل المجتمع</button><p class="foot" style="text-align:center;padding:0">بنراجع كل مجتمع قبل ما يظهر للناس، وإنت بتبقى القائد.</p>`];
 return sheet('mk',['','فين؟','نوع المجتمع','اسمه إيه؟'][m.st],`<div class="prog">${[1,2,3].map(i=>`<i class="${i<=m.st?'on':''}"></i>`).join('')}</div><div class="stepw" data-key="mk${m.st}">${m.err?`<p class="err" role="alert">${m.err}</p>`:''}${B[m.st-1]()}</div>`)}
const clean=t=>String(t||'').replace(/[<>&"`|]/g,'').trim();
const COM_ACT={ctab(v){U.ctab=v},ccat(v){U.cat=v},com(v){U.com=v},mk(){U.com=null;U.mk={st:1,name:'',category:''}},
 mku(v){const m=U.mk,u=UNIS.find(x=>x[0]==v),o=clean(m.other);m.err='';if(!u&&o.length<3){m.err='اكتب اسم الجامعة أو المكان.';return}[m.university,m.lat,m.lon]=u?u.slice(1):[o,...myLoc().map(x=>+x.toFixed(2))];m.st=2},
 mkc(v){U.mk.category=v;U.mk.name=v=='عام'?'نداء '+U.mk.university:v+' '+U.mk.university;U.mk.st=3},
 mkdone(){const m=U.mk,name=clean(m.name);if(name.length<3){m.err='اكتب اسم المجتمع.';return}if(comms().some(c=>c.mine&&c.status=='pending')){m.err='عندك مجتمع مستني المراجعة. نخلّصه الأول.';return}
  const c={id:'my'+Date.now(),name,university:m.university,category:m.category,lat:m.lat,lon:m.lon,members:0,points:0,leader:'',status:'pending',mine:1};S.myc.push(c);U.mk=null;U.com=c.id;toast('مجتمعك اتسجل، ومستني المراجعة');
  withNet(async()=>{const r=await api('community-create',{...who(),name,university:c.university,category:c.category,lat:+(+c.lat).toFixed(2),lon:+(+c.lon).toFixed(2)});if(r?.ok&&r.community?.id){const o=c.id;c.id=clean(r.community.id);if(U.com==o)U.com=c.id;save()}else if(r?.ok===false){S.myc=S.myc.filter(x=>x!=c);U.com=null;toast(clean(r.error)||'السيرفر رفض الطلب')}act()})},
 cjoin(v){const c=comms().find(c=>c.id==v);if(Object.values(S.com).filter(Boolean).length>=10)return toast('عشر مجتمعات بالكتير');S.com[v]=1;if(U.srv){const x=U.srv.find(c=>c.id==v);x.joined=true;x.members++}toast('أهلاً بيك في '+c.name);S.net?.on?tell('community-join',v):withNet(()=>{})},
 cleave(v){delete S.com[v];if(U.srv){const x=U.srv.find(c=>c.id==v);x.joined=false;x.members--}U.com=null;toast('خرجت من المجتمع');if(S.net?.on)tell('community-leave',v)},
 cpost(v){const c=comms().find(c=>c.id==v);openPost({t:'rec',c:c.name})},spost(){openPost({t:'pts',s:pts()})},apost(){openPost({t:'amb',r:role()||'member'})},rpost(){openPost({t:'ready'})},
 netask(){U.net={vis:!!S.net?.vis}},vis(){U.net.vis=!U.net.vis;draw()},netno(){U.net=null},
 netok(){const f=U.net.then;S.net={on:1,vis:U.net.vis};U.net=null;S.sec||=rid(40);sync(true).then(async()=>{for(const k of Object.keys(S.com))if(S.com[k]&&U.srv?.some(c=>c.id==k))await tell('community-join',k);f?.()})},
 async netoff(){const r=await api('user-delete',{...who()});if(r?.ok){S.net=null;U.people=[];U.me=null;toast('اتمسحت بياناتك من السيرفر')}else toast('السيرفر مش بيرد، وبياناتك لسه عليه. جرّب تاني');act()},
 copycv(v){const t=cvs()[v][1];(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>{toast('اتنسخ');draw()}).catch(()=>{try{NidaaNative.share(t,false)}catch{}})}};
function openPost(o){U.com=null;U.info=null;const v={...o,n:S.me.name,...(S.me.sex=='f'?{g:'f'}:{}),...(invite()?{u:invite()}:{})};U.post=Object.entries(v).map(([k,x])=>k+'='+encodeURIComponent(x)).join('&')}
/* الألقاب التطوعية (titles.js): مقترحة، ومش وظايف */
const role=()=>S.amb=='ok'?'ambassador':S.myc.some(c=>c.mine&&c.status=='approved')?'lead':comms().some(c=>c.joined&&c.status!='pending')?'member':'',RIC={ambassador:'ribbon',lead:'people-circle',member:'people',organizer:'megaphone'};
const rName=(r,f=S.me.sex=='f')=>NIDAA_ROLES[r][f?'f':'m'];
const cvs=()=>{const c=comms().filter(c=>c.joined&&c.status!='pending')[0];return nidaaCv({role:role()||'member',f:S.me.sex=='f',c:c?c.name:'[اسم مجتمعك أو جامعتك]',d:String(new Date(now()).getFullYear()),k:S.ptl.filter(x=>x[2]).length})};
const cvSheet=()=>sheet('cv','نداء في السي في',`${role()?'':'<p class="foot" style="padding:0 8px">انضم لمجتمع أو بقى سفير، والكلام ده يبقى ليك. اكتب اللي عملته فعلاً بس.</p>'}${cvs().map(([h,t],i)=>sec(h,`<div class="card"><p class="li cv">${esc(t).replace(/\n/g,'<br>')}</p><button class="li act" data-a="copycv" data-v="${i}">${ii('copy')}<span class="g">انسخ</span></button></div>`)).join('')}<p class="foot">تطوع، مش وظيفة. والأرقام من سجلك في التطبيق.</p>`,'full');
const roleCard=()=>{const r=role();return sec('لقبك التطوعي',`<div class="card">${r?`<div class="li">${ii(RIC[r])}<span class="g"><b>${rName(r)}</b><small>تطوع، مش وظيفة</small></span><button class="btn sm soft" data-a="apost">شارك</button></div>`:`<button class="li" data-a="dt" data-v="top">${ii('people-circle')}<span class="g">انضم لمجتمع<small>وخد أول لقب ليك في نداء</small></span>${chev}</button>`}<button class="li act" data-a="info" data-v="cv">${ii('copy')}<span class="g">إزاي تكتبها في السي في والماستر</span></button></div>`)};

/* ---------- الناس الحقيقيين على السيرفر: بموافقة، ومنطقة تقريبية بس ---------- */
const who=()=>({id:S.uid,secret:S.sec}),near2=()=>myLoc().map(x=>+(Math.round(x/.02)*.02).toFixed(2));
const withNet=f=>{if(S.net?.on)f();else if(U.up)U.net={vis:false,then:f}};
const tell=async(p,v)=>{const r=await api(p,{...who(),community:v});if(r?.ok===false){toast(clean(r.error));loadCom()}};
const netSheet=()=>sheet('net','ناس نداء حواليك',`<div class="card"><p class="li">${ii('location')}<span class="g">منطقتك التقريبية (حوالي 2 كم)<small>عمرنا ما بنبعت مكانك بالظبط</small></span></p><p class="li">${ii('person')}<span class="g">اسمك الأول<small>قائد المجتمع اللي بتنضم له بيشوفه، من غير موبايلك أو فصيلتك</small></span></p></div><div class="card"><label class="li"><span class="g">اظهر للي حواليا باسمي وصورتي<small>أي مستخدم لنداء قريب منك هيشوفهم</small></span><input class="sw" type="checkbox" role="switch" data-c="vis" ${U.net.vis?'checked':''}></label></div><button class="btn" data-a="netok">موافق</button><p class="foot" style="text-align:center;padding:0">تقدر تمسحهم من السيرفر في أي وقت من "حسابي".</p>`);
const netCard=()=>U.up||S.net?.on?sec('ناس نداء',`<div class="card"><button class="li" data-a="netask">${ii('people')}<span class="g">${S.net?.on?S.net.vis?'ظاهر للي حواليك':'متصل ومش ظاهر':'شوف مين حواليك'}<small>${S.net?.on?U.up?'منطقة تقريبية بس':'السيرفر مش بيرد دلوقتي':'بموافقتك، ومنطقة تقريبية بس'}</small></span>${chev}</button>${S.net?.on?'<button class="li act r" data-a="netoff">امسحني من السيرفر</button>':''}</div>`):'';
const peoplePins=()=>(U.people||[]).map(p=>pin('pp',[p.lat,p.lon],p.photo?`<img src="${p.photo}" alt="">`:`<b>${esc(p.nickname[0]||'؟')}</b>`)).join('');
async function loadCom(){const r=await api('communities',S.net?.on?who():{});if(!r?.ok||!Array.isArray(r.items)||!r.items.length)return;
 U.srv=r.items.map(c=>({id:clean(c.id),name:clean(c.name).slice(0,80),university:clean(c.university).slice(0,80),category:clean(c.category),lat:+c.lat,lon:+c.lon,members:+c.members||0,points:+c.points||0,leader:clean(c.leader).slice(0,40),status:c.status=='pending'?'pending':'approved',...(c.joined==null?{}:{joined:!!c.joined}),ex:!!c.example,mine:S.myc.some(x=>x.id==c.id)?1:0})).filter(c=>c.id&&Number.isFinite(c.lat+c.lon));for(const c of U.srv)if(c.joined)S.com[c.id]=1;act()}
const phs={};
async function sync(now_){if(!S.auth||document.hidden||S.role!='donor')return;
 if(U.up==null||Date.now()-(U.upAt||0)>3e5){U.upAt=Date.now();await loadCom();U.up=!!U.srv}
 if(!S.net?.on)return;S.sec||=rid(40);const[lat,lon]=near2(),full=S.net.vis,ph=full&&S.me.photo?await small(S.me.photo):'';
 const r=await api('user-save',{...who(),nickname:clean(full?S.me.name:S.me.name.split(' ')[0]).slice(0,40),lat,lon,visible:full,invite:S.inv,photo:ph,consent:true});
 if(!r?.ok){if(now_)toast(r?.error?clean(r.error):'السيرفر مش بيرد دلوقتي، وهنجرب تاني لوحدنا');return act()}
 U.up=true;U.me=r.me;
 // زيارة سجلها المنظّم: السيرفر هو اللي بيأكد نقطها
 const at=r.me?.breakdown?.attend,vs=S.ptl.filter(x=>x[2]);if(Number.isFinite(at))for(const x of vs)if(x[3])x[1]=at>=50*vs.length?50:0;const pp=(r.people||[]).slice(0,30).map(p=>({nickname:clean(p.nickname),lat:+p.lat,lon:+p.lon,points:+p.points||0,demo:!!p.demo,key:p.photo_key||''})).filter(p=>Number.isFinite(p.lat+p.lon));
 const need=[...new Set(pp.map(p=>p.key).filter(k=>k&&!phs[k]))].slice(0,20);if(need.length){const g=await api('photos',{keys:need});for(const[k,v]of Object.entries(g?.photos||{}))if(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v))phs[k]=v}
 // الأماكن مقربة لشبكة، فبنفرق اللي في نفس المربع عشان يبانوا
 const cell={};for(const p of pp){p.photo=phs[p.key];const k=p.lat+','+p.lon,i=cell[k]=(cell[k]||0)+1;p.lat+=.0022*Math.sin(i*2.4)*Math.sqrt(i);p.lon+=.0026*Math.cos(i*2.4)*Math.sqrt(i)}
 U.people=pp;if(now_)toast(pp.length?cnt(pp.length,'شخص واحد','شخصين','أشخاص','شخص')+' من نداء حواليك':'إنت أول واحد في منطقتك');act()}
const small=u=>new Promise(ok=>{const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;c.getContext('2d').drawImage(i,0,0,160,160);const d=c.toDataURL('image/jpeg',.7);ok(d.length<4e4?d:'')};i.onerror=()=>ok('');i.src=u});
