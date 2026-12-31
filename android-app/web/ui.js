/* ---------- حالة الواجهة (مش بتتحفظ) ---------- */
const U={scan:false,camErr:'',post:null,when:'now',code:'',org:'',info:null,mute:true,pick:null,tour:false,alert:null,banner:null};
const ICON=NIDAA_ICONS,ic=n=>`<svg class="i" viewBox="0 0 512 512" aria-hidden="true">${ICON[n]}</svg>`;
const drop=(f='#fff',h='#cf1b36')=>`<svg width="20" height="26" viewBox="0 0 22 28" aria-hidden="true"><path d="M11 0C14 6 21 12 21 18a10 10 0 0 1-20 0C1 12 8 6 11 0z" fill="${f}"/><path d="M5 18a6 6 0 0 0 5 6" stroke="${h}" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const bag=t=>`<svg class="bag" viewBox="8 0 88 150" aria-hidden="true"><path d="M44 10a8 8 0 0 1 16 0v8H44z" fill="none" stroke="#fff" stroke-width="4"/><rect x="12" y="16" width="80" height="108" rx="20" fill="#fff"/><path d="M18 52q17-9 34 0t34 0v52a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14z" fill="#9e0f26"/><path d="M18 52q17-9 34 0t34 0v8q-17 9-34 0t-34 0z" fill="#d93a52"/><rect x="28" y="68" width="48" height="34" rx="9" fill="#fff"/><text x="52" y="93" text-anchor="middle" direction="ltr" font-weight="700" font-size="21" fill="#101a2b">${t=='?'?'؟':t}</text><path d="M40 124v24M64 124v14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`;
const ring=(p,big,small)=>`<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="52"/><circle class="f" cx="60" cy="60" r="52" transform="rotate(-90 60 60)" stroke-dasharray="326.7" stroke-dashoffset="${(326.7*(1-p)).toFixed(1)}"/><text x="60" y="66" font-size="34">${big}</text><text x="60" y="86" font-size="14" font-weight="500">${small}</text></svg>`;
const seg=(a,items,cur,k='',cls='')=>`<div class="seg ${cls}" role="group" style="--n:${items.length};--i:${Math.max(0,items.findIndex(([v])=>v==cur))}${items.some(([v])=>v==cur)?'':';--o:0'}">${items.map(([v,t])=>`<button class="${v==cur?'on':''}" aria-pressed="${v==cur}" data-a="${a}" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
const title=(h,p='',info='')=>`<div class="lt"><div><h1>${h}</h1>${p?`<p>${p}</p>`:''}</div>${info?`<button class="inf" data-a="info" data-v="${info}" aria-label="تفاصيل">${ic('information-circle-outline')}</button>`:''}</div>`;
const sec=(h,body,foot='')=>`<section>${h?`<h2 class="hd">${h}</h2>`:''}${body}${foot?`<p class="foot">${foot}</p>`:''}</section>`;
const ii=(n,c='')=>`<span class="ico ${c}">${ic(n)}</span>`;
const chev=ic('chevron-back');

/* ---------- المتبرع ---------- */
function journey(){const q=myReq(),r=q?.res.me;if(!r||r.s=='sent')return'';const i={yes:1,done:2,reached:3}[r.s];
 return sec('رحلة تبرعك',`<ol class="card jr">${[['checkmark','وافقت على النداء',r.slot],['water','بنك الدم أكّد إنك اتبرعت','بنك دم تجريبي، '+q.gov],['heart','الكيس وصل لمريض','شكراً ليك']].map(([n,t,s],k)=>`<li class="${k<i?'ok':''}"><i>${ic(n)}</i><div><p>${t}</p>${k<i?`<span class="sub">${s}</span>`:''}</div></li>`).join('')}</ol>`)}
const TIPS=[['restaurant','كُل كويس'],['water','اشرب ميه'],['card','هات بطاقتك']];
function status(){const m=S.me,q=myReq(),r=q?.res.me,l=left();
 if(r?.s=='sent')return`<div class="hero call"><div class="top"><div><p>${q.gov}، ${URG[q.urg]}</p><h2 class="xl">${bt(q.type)}</h2><p>مريض محتاجك</p></div>${bag(q.type)}</div><div class="row"><button class="btn wh" data-a="accept" data-v="${q.id}">أقدر أتبرع</button><button class="btn cl" data-a="decline" data-v="${q.id}">مش دلوقتي</button></div></div>`;
 if(r?.s=='yes')return`<div class="hero"><div class="top"><div><p>ميعادك، ${q.gov}</p><h2>${r.slot}</h2></div>${bag(q.type)}</div><div class="tips">${TIPS.map(([n,t])=>`<span>${ic(n)}${t}</span>`).join('')}</div><button class="btn cl" data-a="cancel" data-v="${q.id}">مش هقدر أروح</button></div>`;
 return`<div class="card"><label class="li"><span class="bt big">${m.type=='?'?'؟':bt(m.type)}</span><span class="g"><b>${l?'ميعادك الجاي '+fd(nextDate(),{day:'numeric',month:'long'}):m.avail?'جاهز تتبرع':'النداءات مقفولة'}</b><small>${l?'فاضل '+days(l):m.avail?'هنكلمك وقت الحاجة':'افتحها وقت ما تحب'}</small></span><input class="sw" type="checkbox" role="switch" aria-label="استقبل النداءات" data-c="avail" ${m.avail?'checked':''}></label>${l?`<button class="li act" data-a="jump">${ii('play-forward')}<span class="g">للتجربة: عدّي ${days(l)}</span></button>`:!S.steps[0]?`<button class="li act" data-a="tour" data-v="0">${ii('play-forward')}<span class="g">جرّب أول نداء</span></button>`:''}</div>`}
const WHEN=[['now','دلوقتي'],['next','جاية'],['past','فاتت']];
function dash(C){const w=U.when,N=U.all?999:4,day=c=>c.d?fd(new Date(now()+c.d*DAY),{weekday:'long',day:'numeric',month:'long'}):'النهارده',lc=liveCard();
 const li=(c,icon,k,sub,end)=>`<div class="li"><button class="li flat g" data-a="goto" data-v="${esc([c.loc,c.name,c.id].join('|'))}">${ii(icon,k)}<span class="g">${c.name}<small>${sub}</small></span></button>${end}</div>`,km=c=>`<span class="val">${kmText(c.km)}</span>`;
 const list=w=='now'?C.now.filter(c=>!lc.includes(`data-v="${c.id}"`)).map(c=>li(c,'megaphone','r',`<span class="lvt">مباشر</span>${c.by?'، '+c.by:''}`,km(c))):w=='next'?[...C.next].sort((a,b)=>!!S.rem[b.id]-!!S.rem[a.id]).map(c=>li(c,'calendar','',`${day(c)}<br>${c.by}، ${kmText(c.km)}`,`<button class="bell ${S.rem[c.id]?'on':''}" data-a="rem" data-v="${c.id}" aria-pressed="${!!S.rem[c.id]}" aria-label="احفظها">${ic(S.rem[c.id]?'notifications':'notifications-outline')}</button>`)):C.past.map(c=>li(c,'checkmark','gr',`${day(c)}، ${c.by}${c.n?`<br>${cnt(c.n,'متبرع واحد','متبرعين','متبرعين','متبرع')} قبلك`:''}`,km(c)));
 return`<section><div class="lt sm"><h2>الحملات</h2></div>${seg('when',WHEN.map(([k,t])=>[k,`${t} <b class="n">${C[k].length}</b>`]),w)}<div class="card" data-key="w${w}">${list.slice(0,N).join('')||'<p class="li sub">مفيش حملات تانية دلوقتي</p>'}${list.length>4?`<button class="li act" data-a="all">${U.all?'اعرض أقل':`شوف الكل (${list.length})`}</button>`:''}</div></section>`}
const gt=c=>`data-a="goto" data-v="${esc([c.loc,c.name,c.id||''].join('|'))}"`;
function dHome(){const m=S.me;
 if(!m.consent)return title('نداء')+`<div class="hero"><div class="top"><h2>سجّل مرة، ونكلمك وقت الحاجة</h2></div><button class="btn wh" data-a="reg">سجّل كمتبرع</button></div>`;
 const all=around(),me=myLoc(),near=all.filter(d=>kmTo(d.loc,me)<=15),C=camps();
 return`<div class="mapw" data-key="mapw">${mapSvg(m.gov)}<div class="pins">
 ${REGIONS[REG(m.gov)].map(g=>pin('lb',[MC[g][0]-.13,MC[g][1]],g)).join('')}${all.map(d=>pin('d',d.loc,'')).join('')}${pin('bk',[MC[m.gov][0]-.018,MC[m.gov][1]+.02],ic('medkit'))}${C.past.map(c=>pin('ps',c.loc,ic('checkmark'),gt(c))).join('')}${C.next.map(c=>pin('nx',c.loc,ic('calendar'),gt(c))).join('')}${C.now.map(livePin).join('')}${peoplePins()}${U.dest?pin('dst',U.dest.loc,ic('location')):''}${pin('me'+(m.photo?' ph':''),me,'<u></u>'+(m.photo?`<img src="${m.photo}" alt="">`:''))}</div>
 ${mapCtl('')}${credit}</div>
 <div class="mpan"><button class="mg" data-a="peek" aria-label="كبّر أو صغّر الخريطة"></button>${U.dest?destCard():`<button class="srch" data-a="find">${ic('search')}<span>عاوز تروح فين؟</span></button>`}
 ${U.dest?.id&&onAir().some(c=>c.id==U.dest.id)?'':liveCard()}${m.quick?`<div class="card"><button class="li" data-a="more1">${ii('person-add')}<span class="g"><b>كمّل بياناتك</b><small>رقمك وفصيلتك، عشان نكلمك وقت الحاجة</small></span>${chev}</button></div>`:''}${status()}${campCard()}${dash(C)}${journey()}
 <p class="foot" style="padding:0 4px">${m.gov}، ${near.length?cnt(near.length,'متبرع واحد','متبرعين','متبرعين','متبرع')+' حواليك قبلك (تجريبي)':'كن أول متبرع في منطقتك'} <button class="act" data-a="info" data-v="map">تفاصيل</button></p>
 <div class="two"><button class="card stat" data-a="info" data-v="share">${ic('qr-code')}<b class="t">شارك نداء</b><span class="sub">اللي جنبك يعمل سكان</span></button><button class="card stat" data-a="info" data-v="amb">${ic('ribbon').replace('class="i"','class="i r"')}<b class="t">سفير نداء</b><span class="sub">اعمل حملة متطوع</span></button></div></div>`}
/* الخريطة البسيطة: حدود المحافظات من Natural Earth جوه التطبيق، بتشتغل من غير إنترنت */
const MAP=NIDAA_MAP,XY=([lat,lon])=>[(lon-24.5)*MAP.k,(32-lat)*100];
const cam={x:0,y:0,w:0,key:''};
/*MAP*/
/*ROUTE*/
const pin=(cls,loc,html,at='')=>{const[x,y]=XY(loc);return`<span class="pin ${cls}" ${at} data-x="${x.toFixed(4)}" data-y="${y.toFixed(4)}">${html}</span>`};
const mapSvg=on=>`<svg id="map" viewBox="0 0 390 390" preserveAspectRatio="xMidYMid slice" aria-label="خريطة ${on}"><path class="nb" d="${MAP.neigh}"/><g>${Object.entries(MAP.govs).map(([n,d])=>`<path class="gv ${n==on?'on':''}" d="${d}"/>`).join('')}</g><path class="lk" d="${MAP.lakes}"/><path class="nl" d="${MAP.nile}"/></svg><div class="glh" data-key="gl"></div>`;
const mapCtl=cls=>`<div class="mctl glass ${cls}"><button data-a="tilt" class="tl" aria-label="مباني مجسمة"><b>3D</b></button><button data-a="zoom" data-v=".6" aria-label="قرّب">${ic('add')}</button><button data-a="zoom" data-v="1.6" aria-label="بعّد">${ic('remove')}</button><button data-a="locate" class="lc" aria-label="مكاني">${ic('navigate')}</button></div>`;
const padB=()=>S.role=='donor'?Math.round(innerHeight*(U.peek?.2:.46)):0;
const credit='<button class="cred" data-a="info" data-v="credit">© OpenStreetMap</button>';
const livePin=c=>pin('lv',c.loc,ic('megaphone'),`data-a="goto" data-v="${esc([c.loc,c.name,c.id].join('|'))}"`);
// كارت الحملة المباشرة عند المتبرع
function liveCard(){const c=onAir().filter(c=>c.me!='done').map(c=>({...c,km:kmTo(c.loc,myLoc())})).sort((a,b)=>a.km-b.km)[0];if(!c||c.km>radius(c)||c.km>60)return'';
 return`<div class="card livec" data-key="live"><div class="li"><span class="ico r">${ic(c.icon)}</span><span class="g"><b>${c.name}</b><small>حملة تبرع دلوقتي</small></span><button class="kmb" ${gt(c)}>${kmText(c.km)}${ic('navigate')}</button></div><div class="pad" style="padding-top:4px">${c.me?`<div class="row"><p class="btn soft ok">${c.me=='here'?ic('checkmark')+'سجلنا حضورك':ic('walk')+'مستنيينك'}</p><button class="btn sm soft" style="min-height:52px;border-radius:26px" data-a="${c.me=='here'?'post':'nogo'}" data-v="${c.me=='here'?'join|':''}${c.id}">${c.me=='here'?'شارك':'إلغاء'}</button></div>${c.me=='go'?`<div class="row" style="margin-top:10px"><button class="btn sm soft ok" data-a="scan">${ic('scan')}وصلت</button><button class="btn sm soft ok" data-a="post" data-v="join|${c.id}">${ic('share-social')}قول لصحابك</button></div>`:''}`:left()?`<p class="sub">ميعادك لسه، فاضل ${days(left())}</p>`:`<button class="btn red" data-a="golive" data-v="${c.id}">أنا جاي</button>`}</div></div>`}
function dTop(){const m=S.me;const all=around(),top=all.slice(0,3),my=m.hist.length,rank=all.filter(d=>d.n>my).length+1,me=myLoc();
 const row=(d,n)=>`<div class="li"><span class="bt">${n}</span><span class="g">${d.name}<small>${d.gov}</small></span><span class="val">${cnt(d.n,'تبرع واحد','تبرعين','تبرعات','تبرع')}</span></div>`;
 return`<div class="card pod">${[1,0,2].map(i=>{const d=top[i];return d?`<div class="p${i+1}"><span class="av">${d.name[0]}<i>${i+1}</i></span><b>${d.name}</b><small>${bt(d.type)}</small><span class="col">${d.n}</span></div>`:''}).join('')}</div>
 <div class="card">${[...all.slice(3,rank<=7?Math.max(3,rank-1):7).map((d,i)=>row(d,i+4)),`<div class="li on"><span class="bt">${rank}</span><b class="g">أنت</b><span class="val">${my?cnt(my,'تبرع واحد','تبرعين','تبرعات','تبرع'):'ابدأ أول تبرع'}</span></div>`,...(rank<=7?all.slice(Math.max(3,rank-1),7).map((d,i)=>row(d,Math.max(3,rank-1)+i+2)):[])].join('')}</div>`}
function place(){const w=document.querySelector('.mapw');if(!w)return;const W=w.clientWidth,H=w.clientHeight-padB(),k=W/cam.w,FH=w.clientHeight,h=cam.w*FH/W,m=GL.ok;
 if(!m)$('map').setAttribute('viewBox',`${cam.x-cam.w/2} ${cam.y-cam.w*H/W/2} ${cam.w} ${h}`);
 for(const e of w.querySelectorAll(m&&S.role=='donor'?'.pin:not(.d):not(.lb)':'.pin')){let x,y;if(m){const p=GL.map.project(LX([+e.dataset.x,+e.dataset.y]));x=p.x;y=p.y}else{x=(e.dataset.x-cam.x)*k+W/2;y=(e.dataset.y-cam.y)*k+H/2}e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}
let fly=0;function flyTo(x,y,w,ms=700,z){cancelAnimationFrame(fly);GL.fp=null;GL.want={x,y,w,z};if(GL.ok){GL.pad();GL.map.flyTo({center:LX([x,y]),zoom:z??Z(w),pitch:U.tilt?55:0,duration:slow()?ms:0});return}w=Math.max(18,w);const a={...cam},t0=performance.now();if(!slow())ms=0;const f=t=>{const p=ms?Math.min(1,(t-t0)/ms):1,e=1-(1-p)**4;cam.x=a.x+(x-a.x)*e;cam.y=a.y+(y-a.y)*e;cam.w=a.w*(w/a.w)**e;place();if(p<1)fly=requestAnimationFrame(f)};f(t0)}
function mapCam(){const mw=document.querySelector('.mapw');if(!S.auth||!mw){cam.key='';return}const org=S.role=='org',at=org?mine()?.loc||S.org.loc||myLoc():myLoc(),near=!org&&!!liveCard(),key=S.role+(org?at+!!mine():S.me.gov)+near;
 GL.boot(mw);if(GL.map)GL.host(mw);GL.pad(350);
 if(!org)GL.set('dn',around().map(d=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:[d.loc[1],d.loc[0]]}})));else GL.set('dn',[]);if(org)GL.line(null);else if(U.dest?.rt&&!GL.krt)GL.line(U.dest.rt.path,U.dest.rt.mode);
 if(cam.key!=key){const[x,y]=XY(at),first=!cam.key||!(cam.w>0);cam.key=key;if(first&&!GL.ok)Object.assign(cam,{x,y,w:420});if(U.dest&&!org){if(first)fitDest();place()}else flyTo(x,y,org?mine()?58:26:62,1100,org?mine()?10.6:15.4:near?12.8:13.2)}else place()}
// لوحة الرئيسية: تنزل لما تمسك الخريطة، وتطلع لما تسحبها لفوق
function peek(on){if(!!U.peek==on)return;U.peek=on;document.body.classList.toggle('peek',on);if(on)$('view').scrollTo({top:0,behavior:'smooth'});GL.ok?0:place()}
const ctl=()=>{const w=document.querySelector('.mctl');if(!w)return;w.querySelector('.tl')?.classList.toggle('on',!!U.tilt||GL.ok&&(Math.abs(GL.map.getBearing())>3||GL.map.getPitch()>8));w.querySelector('.lc')?.classList.toggle('on',!!U.follow)};
document.addEventListener('scroll',e=>{if(e.target.id=='view')document.body.classList.toggle('up',$('view').scrollTop>innerHeight*.36||!document.querySelector('.mapscr'))},true);
let sw=null;document.addEventListener('touchstart',e=>{sw=e.target.closest('.mpan')&&$('view').scrollTop<4?e.touches[0].clientY:null},{passive:true});
document.addEventListener('touchend',e=>{if(sw==null)return;const d=e.changedTouches[0].clientY-sw;sw=null;if(d>60&&$('view').scrollTop<4||d<-24&&U.peek){peek(d>0);GL.pad(350)}},{passive:true});
/* ---------- منظّم الحملة ---------- */
const oLogin=()=>title('منظّم حملة','','org')+`<div class="hero"><div class="top" style="margin:0"><div><p>زرار واحد</p><h2>كل اللي حواليك يعرف إنك هنا</h2></div>${ic('radio').replace('class="i"','class="i huge"')}</div></div>
 <div class="card">${ORGS.map(([id,n,i])=>`<button class="li" aria-pressed="${U.org==id}" data-a="porg" data-v="${id}">${ii(i)}<span class="g">${n}</span>${U.org==id?ic('checkmark').replace('class="i"','class="i act"'):''}</button>`).join('')}</div>
 ${U.org?`<div data-key="code" class="stepw"><div class="otp" dir="ltr">${[2,0,2,6].map((n,i)=>`<i style="animation-delay:${i*.1}s">${n}</i>`).join('')}</div><button class="btn" data-a="orglog">دخول</button><p class="foot" style="text-align:center;padding:0">كود تجريبي على الموبايل ده بس</p><div class="card"><label class="li"><input class="in" data-u="code" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="معاك كود منظّم؟ اكتبه" aria-label="كود المنظّم" value="${esc(U.code)}"></label></div></div>`:''}`;
function oGo(){const o=S.org,c=mine(),P=c&&pulse(c),n=P?.go.length+(c?.me?1:0),inn=P?.in.length+(c?.me=='done'?1:0);
 const dots=c?crowd(c).filter(x=>x.km<120).map(x=>pin('d '+(x.go<=secs(c)?'go':x.km<=P.R?'hit':'off'),x.loc,'')).join(''):DONORS.map(d=>pin('d off',locOf(d),'')).join('');
 return`<div class="mapw full" data-key="orgmap">${mapSvg('')}<div class="pins">${dots}${c?`${pin('wave',c.loc,'<i></i><i></i><i></i>')}${livePin(c)}${c.me?pin('me',myLoc(),''):''}`:''}</div>${c?'':`<span class="aim">${ic('megaphone')}</span>`}${mapCtl('hi')}${credit}
 <div class="opan glass"><div class="li" style="padding:0">${ii(o.icon)}<span class="g"><b>${o.name}</b><small class="vf">${ic('shield-checkmark')}جهة موثّقة (تجريبي)</small></span>${c?'<span class="tag low lvt">مباشر</span>':`<button class="act" style="min-height:44px" data-a="orgout">خروج</button>`}</div>
 ${c?`<div class="sumline three">${[[P.hit.length+(kmTo(c.loc,myLoc())<=P.R?1:0),'وصلهم إشعار'],[n,'جايين'],[inn,'اتبرعوا']].map(([a,b])=>`<div><b>${a}</b><span class="sub">${b}</span></div>`).join('')}</div>
 ${['go','here'].includes(c.me)?`<div class="li on rr"><b class="g">${esc(S.me.name)}<small>${kmText(kmTo(c.loc,myLoc()))}، الموبايل ده</small></b><button class="btn sm" data-a="${c.me=='go'?'arrive':'came'}" data-v="${c.id}">${c.me=='go'?'وصل':'اتبرع'}</button></div>`:''}<div class="row"><button class="btn soft ok" data-a="info" data-v="ccode">${ic('qr-code')}كود الحملة</button><button class="btn soft redt" data-a="ask" data-v="offair">اقفل</button></div>`:`<button class="gob" data-a="onair"><i></i><b>إحنا هنا</b></button><p class="sub" style="text-align:center">${o.code?'هتوصل لكل موبايلات نداء':'تجربة على الموبايل ده بس'}. حرّك الخريطة لو المكان مش مظبوط</p>`}</div></div>`}
const medal=()=>`<svg viewBox="0 0 52 60" aria-hidden="true"><path d="M14 34l-4 24 16-8 16 8-4-24z" fill="#cf1b36"/><circle cx="26" cy="22" r="21" fill="#0b57a4"/><circle cx="26" cy="22" r="16" fill="none" stroke="#fff" stroke-width="2"/><path d="M26 11c2 5 8 9 8 14a8 8 0 0 1-16 0c0-5 6-9 8-14z" fill="#fff"/></svg>`;
const history_=()=>{const m=S.me,n=m.hist.length;return sec('الإنجازات',`<div class="card bdg">${[[1,'أول تبرع'],[3,'منتظم'],[5,'سند']].map(([k,t])=>`<div class="${n>=k?'':'off'}">${medal()}${t}<small>${n>=k?'اتحققت':n+' من '+k}</small></div>`).join('')}</div>`)
 +(n?sec('السجل',`<div class="card">${[...m.hist].sort((a,b)=>b.d>a.d?1:-1).map(h=>`<div class="li">${ii(h.s=='reached'?'heart':'water','r')}<span class="g">${fd(new Date(h.d+'T12:00'),{day:'numeric',month:'long',year:'numeric'})}</span><span class="tag">${h.s=='reached'?'وصل لمريض':'اتسجل'}</span></div>`).join('')}</div>`):'')};
const dMsgs=()=>title('الرسايل','','msgs')+`<div class="chat">${S.msgs.map((m,i)=>{const r=m.req&&S.reqs.find(q=>q.id==m.req)?.res.me,live=r?.s=='sent'&&S.me.consent,day=fd(m.ts);
 return(i&&fd(S.msgs[i-1].ts)==day?'':`<p class="day">${day}</p>`)+`<div class="msg ${m.me?'me':''}">${esc(m.t)}<time>${fd(m.ts,{hour:'numeric',minute:'2-digit'})}</time></div>`+(live?`<div class="qr"><button class="btn sm" data-a="accept" data-v="${m.req}">أقدر أتبرع</button><button class="btn sm soft" data-a="decline" data-v="${m.req}">مش دلوقتي</button></div>`:'')}).join('')}</div>`;
function dMe(){const m=S.me;if(!m.consent)return dHome();
 return title('حسابي')+`<label class="pic">${avatar()}<i>${ic('camera')}</i><input type="file" accept="image/*" data-c="photo" aria-label="غيّر صورتك"></label><div class="pass"><div class="sp"><span class="lg">${drop()}نداء مصر</span><small>بطاقة تجريبية</small></div><div class="sp" style="align-items:flex-end"><div><small>${S.amb=='ok'?'متبرع وسفير':'متبرع'}</small><p class="n">${esc(m.name)}</p><small>${m.gov}</small></div><span class="t">${m.type=='?'?'؟':bt(m.type)}</span></div></div>`
 +roleCard()+callCard()+history_()+netCard()+sec('بياناتي',`<div class="card">${[['الموبايل',m.phone?`<bdi dir="ltr">•••• ${esc(m.phone.slice(-3))}</bdi>`:'لسه'],['مجتمعي',partner(m.org)?.name||'مش محدد']].map(([a,b])=>`<div class="li"><span class="g">${a}</span><span class="val">${b}</span></div>`).join('')}<button class="li act" data-a="reg">تسجيل متبرع جديد</button><button class="li act r" data-a="ask" data-v="wipe">امسح بياناتي واخرج</button></div>`)}

/* ---------- بنك الدم ---------- */
const tube=(t,x)=>{const p=Math.min(1,x.cover/12),y=52-44*p,col=x.low?'#cf1b36':x.warn?'#c98500':'#0b57a4';return`<button class="${t==S.sel?'on':''}" aria-pressed="${t==S.sel}" aria-label="${t}، ${bags(S.stock[t])}" data-a="sel" data-v="${t}"><svg viewBox="0 0 44 58" aria-hidden="true"><defs><clipPath id="dc"><path d="M22 2C27 13 40 23 40 36a18 18 0 0 1-36 0C4 23 17 13 22 2z"/></clipPath></defs><path d="M22 2C27 13 40 23 40 36a18 18 0 0 1-36 0C4 23 17 13 22 2z" fill="#e6e6ec"/><g clip-path="url(#dc)"><path d="M0 ${y.toFixed(1)}q11-5 22 0t22 0V58H0z" fill="${col}"/></g></svg><b>${bt(t)}</b><small>${S.stock[t]}</small></button>`};
function bStock(){const f=forecast(S.sel),pm=Math.max(S.stock[S.sel],1);
 return title('المخزون','','stock')+`<div class="card tubes">${TYPES.map(t=>tube(t,forecast(t))).join('')}</div>
 <div class="card pad"><div class="big2"><div><span class="sub">${bt(S.sel)} في 7 أيام</span><b class="${f.gap?'bad':''}">${f.gap?'ناقص '+f.gap:'كفاية'}</b></div><span class="tag ${f.low?'low':f.warn?'mid':''}">${f.cover<1?'أقل من يوم':days(Math.floor(f.cover))}</span></div>
 <div class="chart">${f.out.map(o=>`<div><span>${o.left}</span><i class="${o.left?'':'z'}" style="height:${o.left/pm*76}%"></i></div>`).join('')}</div><div class="days">${f.out.map(o=>`<span>${fd(o.day,{weekday:'short'})}</span>`).join('')}</div>
 <div class="row"><button class="btn ${f.warn?'red':''}" data-a="prep">نادي متبرعين</button>${f.gap?`<button class="btn soft" data-a="gocamp">نسّق حملة</button>`:''}</div></div>`}
const av=(d,f)=>`<div class="li ${d.id=='me'?'on':''}"><svg class="pr" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="none" stroke="#e3e3e9" stroke-width="4"/><circle cx="22" cy="22" r="19" fill="none" stroke="#0b57a4" stroke-width="4" stroke-linecap="round" transform="rotate(-90 22 22)" stroke-dasharray="119.4" stroke-dashoffset="${(119.4*(1-d.score)).toFixed(1)}"/><text x="22" y="26.5" text-anchor="middle" font-size="12" font-weight="700">${Math.round(d.score*100)}%</text></svg><span class="g">${d.id=='me'?'الموبايل ده':'متبرع '+(+d.id.slice(1)+101)}<small>${d.gov}</small></span><b>${bt(d.type)}</b></div>`;
function bNew(){const f=S.form,m=match(f),mx=m.n[0]||1;
 return title('نداء جديد','','new')
 +`<div class="card types">${TYPES.map(t=>`<button class="${f.type==t?'on':''}" aria-pressed="${f.type==t}" data-a="fset" data-k="type" data-v="${t}">${bt(t)}</button>`).join('')}</div>
 <div class="card"><div class="li"><span class="g">${bags(f.units)}</span><span class="stp"><button data-a="unit" data-v="-1" aria-label="قلّل" ${f.units<2?'disabled':''}>${ic('remove')}</button><button data-a="unit" data-v="1" aria-label="زوّد" ${f.units>9?'disabled':''}>${ic('add')}</button></span></div>
 <button class="li" data-a="pick" data-v="fgov"><span class="g">المكان</span><span class="val">${f.gov}${chev}</span></button>
 <div class="li">${seg('fset',[['3','3 ساعات'],['24','24 ساعة'],['72','3 أيام']],f.urg,'urg')}</div>
 <label class="li"><span class="g">المحافظات القريبة كمان</span><input class="sw" type="checkbox" role="switch" data-c="scope" ${f.scope=='region'?'checked':''}></label></div>
 <div><button class="btn red" data-a="send" ${m.wave.length?'':'disabled'}>${m.wave.length?'ابعت لـ '+ppl(m.wave.length):'مفيش متبرعين مطابقين'}</button>${m.me?'':`<p class="foot">الموبايل ده مش هيوصله النداء: ${whyNotMe(f)}.</p>`}</div>`
 +sec('مين هنكلمه',`<div class="card pad fnl">${['فصيلة مناسبة','في المنطقة','ميعادهم جه','متاحين'].map((t,i)=>`<div><i style="width:${Math.max(14,m.n[i]/mx*100)}%">${m.n[i]}</i><span>${t}</span></div>`).join('')}</div>`)
 +(m.wave.length?sec('احتمال الموافقة',`<div class="card">${m.wave.slice(0,4).map(d=>av(d,f)).join('')}</div>`):'')}
const cday=c=>fd(new Date(c.day+'T12:00'),{weekday:'long',day:'numeric',month:'long'});
function bCamp(){const gaps=TYPES.filter(t=>forecast(t).gap>0),t=gaps.includes(S.ct)?S.ct:gaps[0];
 let h=title('الحملات','','camp');
 if(!t)h+=`<div class="card pad"><b>مفيش نقص متوقع</b><p class="sub">خلّي المتبرعين جاهزين لوقت الحاجة.</p></div>`;
 else{const P=planCamps(t),g=forecast(t).gap,pl=planned(t);
  h+=`<div class="card pad">${gaps.length>1?`<div style="margin-bottom:14px">${seg('ct',gaps.map(x=>[x,bt(x)]),t)}</div>`:''}<div class="big2"><div><span class="sub">${bt(t)} في 7 أيام</span><b class="bad">ناقص ${g}</b></div>${ring(Math.min(1,pl/g),Math.min(pl,g),'اتنسق').replace('class="ring"','class="ring dk"')}</div></div>`;
  if(P.out.length)h+=sec('الخطة',P.out.map(c=>{const p=partner(c.p);return`<div class="card" style="margin-bottom:12px" data-key="${c.p}"><div class="li">${ii(p.icon)}<span class="g"><b>${p.name}</b><small>${cday(c)}</small></span><button class="btn sm soft" data-a="camp" data-v="${c.p}" data-k="${t}">نسّق</button></div><div class="mix"><i style="width:${c.inv.length/c.members*100}%"></i><i class="b" style="width:${(c.due-c.inv.length)/c.members*100}%"></i></div><p class="sub mixl"><b>${c.inv.length}</b> مدعو من ${c.members}، يجيبوا ${bags(c.units)}</p></div>`}).join(''))}
 if(onAir().length)h+=sec('مباشر دلوقتي',`<div class="card">${onAir().map(c=>{const P=pulse(c);return`<div class="li">${ii(c.icon,'r')}<span class="g"><b>${c.name}</b><small>${c.remote?'من موبايل تاني':P.go.length+(c.me?1:0)+' جايين، '+(P.in.length+(c.me=='done'?1:0))+' اتبرعوا'}</small></span><span class="tag low lvt">مباشر</span></div>`}).join('')}</div>`);
 if(S.camps.length)h+=sec('حملاتك',[...S.camps].reverse().map(c=>{const p=partner(c.p);return`<div class="card" style="margin-bottom:12px" data-key="${c.id}"><div class="li">${ii(p.icon,c.s=='done'?'gr':'')}<span class="g"><b>${p.name}</b><small>${cday(c)}، ${c.s=='done'?`اتجمع ${bags(c.got)}، والمطلوب ${c.units}`:`${bags(c.units)} ${bt(c.type)}، ${c.inv.length} مدعو`}</small></span><span class="tag ${c.s=='sent'?'mid':''}">${{sent:'مستنيين الجهة',ok:'اتأكدت',done:'خلصت'}[c.s]}</span></div>${c.s=='ok'?`<button class="li act" data-a="campday" data-v="${c.id}">للتجربة: يوم الحملة</button>`:''}</div>`}).join(''));
 return h}
function campCard(){const c=myCamp();if(!c||myReq()&&!c.me)return'';const p=partner(c.p),m=S.me,ok=GIVES[c.type].includes(m.type)&&!left()&&m.avail;
 return`<div class="card" data-key="camp"><div class="li">${ii(p.icon)}<span class="g"><b>حملة ${p.name}</b><small>${cday(c)}، محتاجين ${bt(c.type)}</small></span>${c.me?'<span class="tag">محجوز</span>':''}</div>${c.me?'':ok?`<div class="pad" style="padding-top:4px"><button class="btn" data-a="join" data-v="${c.id}">احجز مكانك</button></div>`:`<p class="foot" style="padding:0 16px 14px">${left()?'ميعادك لسه ما جاش':'مش فصيلتك المرة دي'}</p>`}</div>`}
function bReqs(){if(!S.reqs.length)return title('النداءات')+`<div class="card pad" style="text-align:center;display:grid;gap:14px"><p class="sub">مفيش نداءات لسه</p><button class="btn" data-a="bt" data-v="new">اكتب نداء</button></div>`;
 return title('النداءات','','reqs')+[...S.reqs].reverse().map(q=>{const e=Object.entries(q.res),by=s=>e.filter(([,r])=>r.s==s),yes=by('yes'),done=[...by('done'),...by('reached')],ok=done.length;
 const nm=id=>id=='me'?esc(S.me.consent?S.me.name:'متبرع مسح بياناته'):DONORS[id.slice(1)].name,ty=id=>id=='me'?q.res.me.type:DONORS[id.slice(1)].type;
 return`<section class="card" data-key="${q.id}"><div class="pad"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="font-size:20px;font-weight:700">${bags(q.units)} ${bt(q.type)}</h2><span class="tag ${q.open?'low':''}">${q.open?'مفتوح':'مقفول'}</span></div><p class="sub">${q.gov}، ${URG[q.urg]}</p>
 <span class="bar" style="display:block;height:9px;border-radius:5px;background:var(--fill);overflow:hidden;margin-top:14px"><i style="width:${Math.min(100,ok/q.units*100)}%"></i></span>
 <div class="sumline">${[[ok+' من '+q.units,'اتبرع'],[yes.length,'وافق'],[by('no').length,'اعتذر'],[by('sent').length,'مستنيين']].map(([a,b])=>`<div><b>${a}</b><span class="sub">${b}</span></div>`).join('')}</div></div>
 ${[...yes,...done].sort((a,b)=>(b[0]=='me')-(a[0]=='me')).map(([id,r])=>`<div class="li ${id=='me'?'on':''}" data-key="${id}"><span class="bt">${bt(ty(id))}</span><span class="g">${nm(id)}<small>${r.s=='yes'?r.slot:r.s=='done'?'اتبرع':'وصل لمريض'}${id=='me'?'، الموبايل ده':''}</small></span>${r.s=='yes'?`<button class="btn sm" data-a="confirm" data-v="${q.id}|${id}">أكّد التبرع</button>`:r.s=='done'?`<button class="btn sm soft" data-a="reach" data-v="${q.id}|${id}">وصل لمريض</button>`:ic('checkmark-circle').replace('class="i"','class="i" style="color:var(--green)"')}</div>`).join('')}
 ${q.open?`<button class="li act" data-a="more" data-v="${q.id}">كلّم دفعة تانية</button><button class="li act r" data-a="shut" data-v="${q.id}">اقفل النداء</button>`:''}</section>`}).join('')}

/* ---------- الشيتات ---------- */
const TOUR=[['ابعت نداء','bank','new','من بنك الدم'],['رد المتبرع','donor','home','وافق واختار ميعاد'],['أكّد التبرع','bank','reqs','من بنك الدم'],['وصل لمريض','bank','reqs','والمتبرع يعرف'],['ذكّره يرجع','donor','home','بعد فترة الأمان']];
const LAST=[['','أول مرة'],[30,'من أقل من شهر'],[60,'من حوالي شهرين'],[90,'من حوالي 3 شهور'],[120,'من حوالي 4 شهور'],[180,'من 6 شهور أو أكتر']];
const lastLabel=()=>LAST.find(([n])=>n===S.reg.ago)?.[1]||'أول مرة';
const PICK={fgov:()=>['محافظة بنك الدم',GOVS.map(g=>[g,g]),S.form.gov,v=>S.form.gov=v],rgov:()=>['المحافظة',GOVS.map(g=>[g,g]),S.reg.gov,v=>S.reg.gov=v],
 rorg:()=>['جامعتك أو مجتمعك',[['','مش محدد'],...PARTNERS.map(p=>[p.id,p.name])],S.reg.org,v=>S.reg.org=v],
 rlast:()=>['آخر تبرع',LAST,S.reg.ago,v=>{S.reg.ago=v===''?'':+v;S.reg.last=v===''?'':iso(now()-v*DAY)}]};
const sheet=(k,h,body,full='',x='close')=>`<div class="scrim" data-key="sc-${k}" data-a="${x}"></div><div class="sheet ${full}" data-key="sh-${k}" role="dialog" aria-modal="true" aria-label="${h}"><div class="grab"><div><button class="x" data-a="${x}" aria-label="إغلاق">${ic('add')}</button><span>${h}</span></div></div><div class="body">${body}</div></div>`;
const LOC=()=>S.reg.loc?'موقعك الحالي':S.reg.gov;
function dReg(){const r=S.reg,go=t=>`${r.err?`<p class="err" role="alert">${r.err}</p>`:''}<button class="btn" data-a="regnext">${t}</button>`;
 const step={1:()=>`<div class="card"><div class="li"><input class="in" id="r-name" data-i="name" aria-label="الاسم" value="${esc(r.name)}" placeholder="اسمك" autocomplete="off"></div><div class="li"><input class="in" id="r-phone" data-i="phone" aria-label="رقم الموبايل" value="${esc(r.phone)}" inputmode="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx" autocomplete="off"></div></div>${go('كمّل')}<p class="foot" style="text-align:center;padding:0">نسخة تجريبية: اكتب بيانات وهمية.</p>`,
 2:()=>`<div class="otp" dir="ltr">${[1,2,3,4].map((n,i)=>`<i style="animation-delay:${i*.13+.25}s">${n}</i>`).join('')}</div>${go('دخول')}<p class="foot" style="text-align:center;padding:0">كود تجريبي، مفيش رسالة اتبعتت.</p>`,
 3:()=>`<div class="card types three">${[...TYPES,'?'].map(t=>`<button class="${r.type==t?'on':''}" aria-pressed="${r.type==t}" data-a="rset" data-k="type" data-v="${t}">${t=='?'?'مش عارف':bt(t)}</button>`).join('')}</div><div class="card"><div class="li">${seg('rset',[['m','ذكر'],['f','أنثى']],r.sex,'sex')}</div><button class="li" data-a="pick" data-v="rlast"><span class="g">آخر تبرع</span><span class="val">${lastLabel()}${chev}</span></button></div>${go('كمّل')}`,
 4:()=>`<div class="card"><button class="li act" data-a="locate">${ii('navigate')}<span class="g">استخدم موقعي</span>${r.loc?ic('checkmark'):''}</button><button class="li" data-a="pick" data-v="rgov"><span class="g">المحافظة</span><span class="val">${r.gov}${chev}</span></button><button class="li" data-a="pick" data-v="rorg"><span class="g">جامعتك أو مجتمعك</span><span class="val">${partner(r.org)?.name||'اختياري'}${chev}</span></button></div><div class="card"><label class="li"><span class="g">موافق نداء يحفظ بياناتي ويكلمني وقت الحاجة</span><input class="sw" type="checkbox" role="switch" data-c="rok" ${r.ok?'checked':''}></label></div>${go('يلا نبدأ')}`}[r.st]();
 return sheet('reg',['','أهلاً بيك','اكتب الكود','فصيلتك','مكانك'][r.st],`<div class="prog">${[1,2,3,4].map(i=>`<i class="${i<=r.st?'on':''}"></i>`).join('')}</div><div class="stepw" data-key="st${r.st}">${step}</div>`,'','regno')}
const welcome=()=>`<div class="wel" data-key="wel"><video id="film" src="intro.mp4" poster="${NIDAA_POSTER}" autoplay loop playsinline muted></video><div class="shade"></div><button class="x snd" data-a="sound" aria-label="الصوت">${ic(U.mute?'volume-mute':'volume-high')}</button><div class="wb"><span class="wl">${drop('#fff','#cf1b36')}</span><h1>نداء مصر</h1><p>نقطة منك، حياة لغيرك</p><button class="btn red ok" data-a="quick">${ic('scan')}أنا في حملة دلوقتي</button><button class="btn wh" data-a="reg">ابدأ</button><span class="lks"><button class="lk2" data-a="guest">جرّب كضيف</button><button class="lk2" data-a="orgin">منظّم حملة؟</button></span><small>نسخة تجريبية ببيانات غير حقيقية</small></div></div>`;
function dSheet(){const s=S.sheet,slots=slotList(s.id),all=s.chk.every(Boolean);return sheet('book','احجز ميعادك',`<div class="slots">${slots.map((t,i)=>`<button class="${s.slot==i?'on':''}" aria-pressed="${s.slot==i}" data-a="slot" data-v="${i}">${t.split(' ')[0]}<b>${t.split(' ').slice(1).join(' ')}</b></button>`).join('')}</div>
 <div class="card">${CHECK.map((c,i)=>`<label class="li"><span class="g">${c}</span><input class="ck" type="checkbox" id="k${i}" data-k="${i}" data-c="chk" ${s.chk[i]?'checked':''}></label>`).join('')}${all?'':'<button class="li act" data-a="chkall">كله ينطبق عليا</button>'}</div>
 <button class="btn" data-a="book">أكّد الميعاد</button><p class="foot" style="text-align:center;padding:0">${all?'القرار النهائي لطبيب بنك الدم.':'فيه نقطة مش منطبقة؟ اسأل الطبيب الأول، والقرار ليه.'}</p>`)}
// عنوان صفحة التحميل: يتكتب هنا بس لما اللاندنج بيج تتنشر، والـ QR يشتغل لوحده
const DOWNLOAD='';
const invite=()=>DOWNLOAD&&DOWNLOAD+'?i='+S.inv;
function shareSheet(){const u=invite();let q='';if(u){const c=qrcode(0,'M');c.addData(u);c.make();q=c.createSvgTag({cellSize:6,margin:0,scalable:true})}
 return sheet('share','شارك نداء',(u?`<div class="card qr2">${q}</div><p class="foot" style="text-align:center">خلّي اللي جنبك يصوّر الكود</p>`:`<div class="card qr2 no">${ic('qr-code')}<b>الكود جاهز ومستني اللينك</b><p class="sub">هيشتغل أول ما صفحة التحميل تتنشر</p></div>`)+`<button class="btn ok" data-a="invite">${ic('person-add')}ادعي صاحبك من الأسماء</button><button class="btn soft" data-a="sendapp">${u?'ابعت اللينك':'ابعت التطبيق نفسه'}</button>${u?'':'<p class="foot" style="text-align:center;padding:0">الرسالة جاهزة، وإنت اللي بتدوس إرسال. أسماءك مش بتتبعت لحد.</p>'}`)}
function ptsSheet(){return sheet('pts','رصيدك',`<div class="big3">${ic('star')}<b>${pts()}</b><span>نقطة</span></div><button class="btn soft ok" data-a="spost">${ic('share-social')}شارك نقطك</button><div class="card">${[...S.ptl].reverse().slice(0,6).map(([t,n])=>`<div class="li"><span class="g">${t}</span><span class="val" dir="ltr">${n>0?'+':''}${n}</span></div>`).join('')}</div>${S.cop.length?sec('كوبوناتك',`<div class="card">${S.cop.map(([t,c])=>`<div class="li">${ii('gift','gr')}<span class="g">${t}<small>تجريبي، مش صالح للاستخدام</small></span><span class="tag" dir="ltr">${c}</span></div>`).join('')}</div>`):''}${sec('بدّل نقطك',`<div class="card">${OFFERS.map(([n,t],i)=>`<div class="li">${ii('gift')}<span class="g">${t}<small>معمل شريك (مثال)</small></span><button class="btn sm soft" data-a="redeem" data-v="${i}" ${pts()<n?'disabled':''}>${n}</button></div>`).join('')}</div>`)}<p class="foot">النقط على الحضور والتطوع، اتبرعت أو اتأجلت. التبرع نفسه من غير مقابل.</p>`)}
const campCode=()=>{const c=mine();return c?sheet('ccode','كود الحملة',`<div class="card qr2">${qr('NIDAA:C:'+(c.rid||c.id).toUpperCase())}<b>${c.name}</b><p class="sub">المتبرع يمسحه وهو واصل، بدل ورقة الإمضاء</p></div>`):''};
const INFO={credit:['الخريطة','بيانات الشوارع والقرى من خريطة الشارع المفتوحة ومساهميها، برخصة مفتوحة (openstreetmap.org/copyright).','الخريطة: OpenFreeMap وOpenMapTiles وMapLibre.','من غير إنترنت بتظهر خريطة بسيطة.'],org:['وضع المنظّم','بنك الدم بيراجع الجهة ويديها كود قبل ما تقدر تنشر، عشان مفيش حملة وهمية توصل للناس.','الإشعار بيوصل للأقرب الأول وبيوسع لحد كل المستخدمين. المسافة خط مستقيم.','بكود منظّم حقيقي، اسم الحملة ومكانها بيتبعتوا لسيرفر نداء، وبيظهروا على كل الموبايلات وهي مفتوحة. من غيره، التجربة على الموبايل ده بس.','أعداد اللي وصلهم إشعار واللي جايين محاكاة.'],stock:['المخزون','التوقع من نموذج إحصائي (انحدار بواسون) على سجل آخر 91 يوم.','الموديل متدرب على داتا اصطناعية، فالأرقام للعرض بس.','نسب الفصائل من متبرعين مستشفى الفيوم الجامعي (عيد وآخرون، 2022).'],
 new:['إزاي بنختار','القواعد الطبية بتستبعد الأول: الفصيلة، والمكان، و12 أسبوع بين كل تبرعين للرجال و16 للسيدات (منظمة الصحة العالمية، 2012).','بعدها نموذج إحصائي (انحدار لوجستي) بيرتب المتبرعين باحتمال الموافقة، ويقترح نكلم كام واحد عشان العدد يكتمل باحتمال 90%.','الموديل متدرب على داتا اصطناعية، فالنسب للعرض بس.'],
 camp:['حملة منظمة','كل حملة للفصيلة الناقصة بس، وفي يوم لوحدها.','بنعزم أقل عدد يجيب الأكياس المطلوبة باحتمال 90%، والباقي يفضل جاهز.','الجهات تجريبية، ومفيش شراكات فعلية لسه. نسبة الحضور 75% افتراض.'],
 com:['المجتمعات','مجتمعات متطوعين مستقلة ومقترحة، ومفيش اتفاق رسمي مع أي جامعة لسه.','النقط بتتحسب من عدد الأعضاء والحملات والحضور، مش من التبرع نفسه.','أسامي الأعضاء مش بتظهر لحد.'],
 reqs:['النداءات','ردود باقي المتبرعين محاكاة.'],msgs:['الرسايل','نفس الرسايل دي هتتبعت على واتساب بعد الربط.'],
 map:['الخريطة','المتبرعين والحملات هنا بيانات تجريبية، وأماكنهم تقريبية مش عناوين.','مكانك والطريق بيتحسبوا على موبايلك. سيرفر الخريطة بيشوف بس المنطقة اللي بتفتحها أو الطريق بيعدي منها.','وقت الوصول تقديري من غير زحمة، وارتفاع بعض المباني تقديري.','الترتيب تقدير معنوي، من غير فلوس أو هدايا.']};
const infoSheet=()=>{if(U.info=='pts')return ptsSheet();if(U.info=='share')return shareSheet();if(U.info=='code')return codeSheet();if(U.info=='amb')return ambSheet();if(U.info=='cv')return cvSheet();if(U.info=='ccode')return campCode();const[h,...t]=INFO[U.info];return sheet('info',h,`<div class="card">${t.map(x=>`<p class="li">${x}</p>`).join('')}</div>`)};
function tourSheet(){const cur=S.steps.indexOf(0);return sheet('tour','رحلة التجربة',`${seg('role',ROLES,S.role)}<div class="card">${TOUR.map(([t,,,s],i)=>`<button class="li" data-a="tour" data-v="${i}">${S.steps[i]?ii('checkmark'):`<span class="ico" style="${i==cur?'':'background:#8a8a92'};font-weight:700">${i+1}</span>`}<span class="g">${i==cur?`<b>${t}</b>`:t}<small>${s}</small></span>${chev}</button>`).join('')}</div><p class="foot" style="padding:0 16px">كل البيانات تجريبية.</p><div class="card"><button class="li act r" data-a="ask" data-v="reset">ابدأ من جديد</button></div>`)}
function pickSheet(){const[h,opts,cur]=PICK[U.pick]();return sheet('pick',h,`<div class="card">${opts.map(([v,t])=>`<button class="li" aria-pressed="${v===cur}" data-a="choose" data-v="${v}"><span class="g">${t}</span>${v===cur?ic('checkmark').replace('class="i"','class="i act"'):''}</button>`).join('')}</div>`)}
const ASK={offair:['تقفل الحملة؟','هتختفي من عند كل المستخدمين.','اقفل'],reset:['نبدأ من جديد؟','هيمسح كل اللي عملته في التجربة.','ابدأ من جديد'],wipe:['تمسح بياناتك وتخرج؟','مش هيوصلك أي نداء بعد كده.','امسح']};
const alertBox=()=>{const[h,p,b]=ASK[U.alert];return`<div class="scrim" data-key="sc-al" style="z-index:20" data-a="noask"></div><div class="alert" data-key="al" role="alertdialog" aria-modal="true" aria-label="${h}"><b>${h}</b><p>${p}</p><div class="row"><button class="btn soft" data-a="noask">إلغاء</button><button class="btn red" data-a="yesask">${b}</button></div></div>`};

/* ---------- الرسم: بيعدّل الموجود بدل ما يعيد بناءه، عشان الحركة تفضل ناعمة ---------- */
const $=i=>document.getElementById(i);
let filmOn=0;
const keyOf=n=>n.nodeType==1?n.tagName+(n.dataset.key||''):n.nodeName;
function morph(a,b){
 for(const x of[...a.attributes])if(!b.hasAttribute(x.name)&&!(x.name=='style'&&a.classList.contains('pin')))a.removeAttribute(x.name);
 if(a.id=='film'||a.classList.contains('glh'))return;
 for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value&&!(a.id=='map'&&x.name=='viewBox'))a.setAttribute(x.name,x.value);
 if(a.tagName=='INPUT'){if(a.type=='checkbox')a.checked=b.hasAttribute('checked');else if(a!=document.activeElement)a.value=b.getAttribute('value')||'';return}
 kids(a,b)}
function kids(a,b){let x=[...a.childNodes].find(n=>!n.classList?.contains('out'))||null;const next=n=>{do n=n.nextSibling;while(n?.classList?.contains('out'));return n};
 for(const y of[...b.childNodes]){
  if(x&&keyOf(x)==keyOf(y)){if(y.nodeType==1)morph(x,y);else if(x.data!==y.data)x.data=y.data;x=next(x)}
  else if(x&&y.dataset?.key&&[...a.children].some(n=>keyOf(n)==keyOf(y)&&!n.classList.contains('out'))){while(x&&keyOf(x)!=keyOf(y)){const d=x;x=next(x);drop_(d)}morph(x,y);x=next(x)}
  else a.insertBefore(y,x)}
 while(x){const d=x;x=next(x);drop_(d)}}
const slow=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches;
function drop_(n){if(slow()&&n.nodeType==1&&n.matches('.sheet,.scrim,.alert,.bn,.wel')){n.classList.add('out');n.style.pointerEvents='none';n.removeAttribute('data-a');n.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));setTimeout(()=>n.remove(),n.matches('.wel')?430:n.matches('.sheet')?280:170)}else n.remove()}
const tpl=document.createElement('template');
const put=(el,html)=>{if(el._h===html)return;el._h=html;tpl.innerHTML=html;kids(el,tpl.content)};
const ROLES=[['donor','المتبرع'],['bank','بنك الدم'],['org','منظّم']];
const VIEW={donor:{home:dHome,top:dCom,msgs:dMsgs,me:dMe},org:{login:oLogin,go:oGo},bank:{stock:bStock,new:bNew,camp:bCamp,reqs:bReqs}};
const TABS={org:[],donor:[['home','الرئيسية','home'],['top','المجتمعات','people-circle'],['code','كودي','qr-code'],['msgs','الرسايل','chatbubble'],['me','حسابي','person-circle']],bank:[['stock','المخزون','cube'],['new','نداء جديد','megaphone'],['camp','الحملات','calendar'],['reqs','النداءات','list']]};
let lastKey='';
function draw(){
 put($('auth'),S.auth?'':welcome());document.body.classList.toggle('in',S.auth);try{NidaaNative.bars(!S.auth||!!U.call)}catch{}
 const film=$('film');if(film){if(U.mute&&!film.muted){const t=film.currentTime;film.muted=true;film.addEventListener('loadedmetadata',()=>film.currentTime=t,{once:true});film.load()/* يقفل مشغل الصوت نفسه، مش الصوت بس */}film.muted=U.mute;film.play?.().catch(()=>{})}
 if(S.dt=='don')S.dt='me';if(S.dt=='map')S.dt='home';const d=S.role=='donor',tab=d?S.dt:S.role=='org'?(S.org?'go':'login'):S.bt,reading=d&&tab=='msgs'&&!S.reg,un0=S.msgs.filter(m=>!m.me).length;if(reading&&S.read!=un0){S.read=un0;save()}const un=un0-S.read;
 const done=S.steps.filter(Boolean).length;
 put($('top'),(d?`<button class="me glass" data-a="dt" data-v="me" aria-label="حسابي">${avatar()}<b>${esc(S.me.name.split(' ')[0])}</b></button><span class="g"></span><button class="pill glass" data-a="info" data-v="pts" aria-label="رصيدك ${pts()} نقطة">${ic('star').replace('class="i"','class="i gold"')}${pts()}</button>`:seg('role',ROLES,S.role,'','glass'))+`<button class="pill glass" data-a="opentour" aria-label="رحلة التجربة، ${done} من 5">${ic('flask')}<bdi dir="ltr">${done}/5</bdi></button>`);
 const key=S.role+tab,changed=key!=lastKey;put($('view'),`<div class="scr ${key=='donorhome'&&S.me.consent?'mapscr':''}" data-key="${key}">${VIEW[S.role][tab]()}</div>`);
 if(changed){lastKey=key;$('view').scrollTop=0;document.body.classList.toggle('up',key!='donorhome')}if(reading&&(changed||draw.n!=S.msgs.length))$('view').scrollTop=$('view').scrollHeight;draw.n=S.msgs.length;
 const list=TABS[S.role],op=S.reqs.filter(q=>q.open).length,nav=$('tabs');nav.className='glass';nav.hidden=!list.length;nav.style.setProperty('--n',list.length);nav.style.setProperty('--i',list.findIndex(([k])=>k==tab));
 put(nav,list.map(([k,t,n])=>{const c=k=='msgs'?un:k=='reqs'?op:0;return`<button class="${k==tab?'on':''}" ${k==tab?'aria-current="page"':''} data-a="${k=='code'?'info':d?'dt':'bt'}" data-v="${k}">${ic(k==tab?n:n+'-outline')}${t}${c?`<span class="dot">${c}</span>`:''}</button>`}).join(''));
 put($('layer'),(S.reg?dReg():'')+(U.info?infoSheet():'')+(U.find!=null?findSheet():'')+(U.com?comSheet():'')+(U.mk?mkSheet():'')+(U.net?netSheet():'')+(U.q?quickSheet():'')+(U.scan?scanSheet():'')+(U.post?postSheet():'')+(S.sheet&&d?dSheet():'')+(U.tour?tourSheet():'')+(U.pick?pickSheet():'')+(U.alert?alertBox():'')+(U.call?callScreen():''));
 const b=U.banner,modal=!S.auth||!!(U.call||U.q||S.reg||U.info||U.find!=null||U.com||U.mk||U.net||U.scan||U.post||U.tour||U.pick||U.alert||S.sheet&&d);for(const i of['top','view','tabs'])$(i).inert=modal;$('auth').inert=S.auth||!!(S.reg||U.pick||U.q||U.scan);put($('banner'),b?`<button class="bn glass" data-key="${b.id}" data-a="banner"><span class="lg">${drop()}</span><span class="g"><b>${b.h}</b><p>${b.t}</p></span><small>الآن</small></button>`:'');mapCam();camera()}
let tt;function toast(t,role,h='نداء'){U.banner={id:'b'+Date.now(),t,h,role:role&&role!=S.role?role:''};clearTimeout(tt);tt=setTimeout(()=>{U.banner=null;draw()},role?6000:3200)}
const haptic=()=>{try{NidaaNative.haptic()}catch{}};

// الصورة بتتصغر وتتحفظ على الموبايل بس
function photo(f){if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(i.width,i.height);c.width=c.height=240;c.getContext('2d').drawImage(i,(i.width-k)/2,(i.height-k)/2,k,k,0,0,240,240);S.me.photo=c.toDataURL('image/jpeg',.85);URL.revokeObjectURL(u);act()};i.onerror=()=>{URL.revokeObjectURL(u);toast('الصورة دي مش مدعومة، جرّب واحدة تانية');draw()};i.src=u}
/*CODE*/
/*CALL*/
/*COM*/
/* ---------- الأفعال ---------- */
const rq=id=>S.reqs.find(q=>q.id==id);
function contact(q,wave){q.at=Date.now();q.crit=q.urg=='3'||forecast(q.type).low;for(const d of wave){if(d.id=='me'){q.res.me={s:'sent',type:S.me.type};channel.send(T.call(q),{req:q.id})}
 else{const r=Math.random();q.res[d.id]={s:'sent',at:Date.now()+2500+Math.random()*16000,will:r<d.score?'yes':r<.75?'no':''}}}}
const A={
 when(v){U.when=v;U.all=false},all(){U.all=!U.all},rem(v){S.rem[v]=!S.rem[v];if(S.rem[v])toast('اتحفظت في أول القايمة')},role(v){U.tour=false;S.role=v;U.banner=null},dt(v){S.dt=v},bt(v){S.bt=v},sel(v){S.sel=v;$('view').scrollTo({top:0,behavior:'smooth'})},
 opentour(){U.tour=true},tour(v){const[,r,t]=TOUR[v];U.tour=false;S.role=r;S.reg=null;S.sheet=null;if(r=='donor')S.dt=t;else S.bt=t},
 pick(v){U.pick=v},choose(v){PICK[U.pick]()[3](v);U.pick=null},unit(v){S.form.units=Math.min(10,Math.max(1,S.form.units+ +v))},
 ask(v){U.alert=v},noask(){U.alert=null},yesask(){const v=U.alert;U.alert=null;U.tour=false;A[v]()},
 banner(){const b=U.banner;U.banner=null;if(b?.role){S.role=b.role;if(b.role=='donor')S.dt='home'}},
 reset(){bye();U.dest=null;U.people=[];S=fresh();lastKey=''},
 prep(){S.form.type=S.sel;S.bt='new'},
 fset(v,el){S.form[el.dataset.k]=v},rset(v,el){S.reg[el.dataset.k]=v},
 send(){const m=match(S.form);if(!m.wave.length)return;const q={id:'q'+Date.now(),...S.form,open:true,ts:now(),res:{}};S.reqs.push(q);contact(q,m.wave);S.steps[0]=1;S.bt='reqs';
  if(m.me&&!S.sheet&&!S.reg)S.dt='home';if(m.me)toast(T.call(q),'donor','نداء عاجل');else toast('النداء اتبعت لـ '+ppl(m.wave.length))},
 more(v){const q=rq(v),m=match(q);if(!m.wave.length)return toast('مفيش متبرعين تانيين مطابقين دلوقتي');contact(q,m.wave);toast('كلمنا '+ppl(m.wave.length)+' كمان')},
 shut(v){const q=rq(v);q.open=false;for(const[id,r]of Object.entries(q.res))if(r.s=='sent'){r.s='closed';if(id=='me')channel.send(T.closed())}if(S.sheet?.id==v)S.sheet=null},
 accept(v){S.sheet={id:v,chk:CHECK.map(()=>false),slot:0}},
 close(){if(U.pick)U.pick=null;else if(U.post)U.post=null;else if(U.scan)U.scan=false;else if(U.q)U.q=null;else if(U.net)U.net=null;else if(U.mk)U.mk=null;else if(U.com)U.com=null;else if(U.find!=null)U.find=null;else if(U.info)U.info=null;else if(U.tour)U.tour=false;else S.sheet=null},slot(v){S.sheet.slot=+v},
 book(){const q=rq(S.sheet.id),s=slotList(q.id)[S.sheet.slot];Object.assign(q.res.me,{s:'yes',slot:s});S.msgs.push({me:1,t:'أقدر أتبرع',ts:now()});channel.send(T.booked(s));S.sheet=null;S.dt='home';S.bt='reqs';S.steps[1]=1;toast('الميعاد اتحجز','bank')},
 decline(v){rq(v).res.me.s='no';S.msgs.push({me:1,t:'مش دلوقتي',ts:now()});channel.send('ولا يهمك، هنكلمك مرة تانية لما نحتاجك.');S.steps[1]=1},
 cancel(v){rq(v).res.me.s='no';S.msgs.push({me:1,t:'مش هقدر أروح',ts:now()});channel.send('تمام، لغينا الميعاد. شكراً إنك بلغتنا.')},
 confirm(v){const[i,id]=v.split('|'),q=rq(i),r=q.res[id],t=id=='me'?r.type:DONORS[id.slice(1)].type;r.s='done';if(t!='?')S.stock[t]++;
  if(id=='me'){if(S.me.consent){S.me.last=iso(now());S.me.hist.push({d:S.me.last,s:'done',q:i});channel.send(T.done());S.dt='home'}S.steps[2]=1;toast('اتسجل، والمتبرع وصلته رسالة شكر','donor')}else S.given[id]=iso(now())},
 reach(v){const[i,id]=v.split('|'),q=rq(i),r=q.res[id],t=id=='me'?r.type:DONORS[id.slice(1)].type;r.s='reached';if(S.stock[t])S.stock[t]--;
  if(id=='me'){const h=S.me.hist.find(h=>h.q==i);if(h)h.s='reached';if(S.me.consent)channel.send(T.reached());S.steps[3]=1;toast('المتبرع عرف إن دمه وصل لمريض','donor')}},
 ct(v){S.ct=v},
 camp(v,el){const c=planCamps(el.dataset.k).out.find(c=>c.p==v);if(!c)return;S.camps.push({...c,id:'c'+Date.now(),s:'sent',at:Date.now()+3500});toast('طلب التنسيق اتبعت لـ '+partner(v).name)},
 join(v){const c=S.camps.find(c=>c.id==v);c.me=1;channel.send(`حجزنا لك مكان في حملة ${partner(c.p).name} يوم ${cday(c)}. خد بطاقتك معاك، وطبيب بنك الدم هو اللي بيقرر إذا كان التبرع مناسب ليك.`);toast('مكانك في الحملة اتحجز')},
 campday(v){const c=S.camps.find(c=>c.id==v);let got=0;S.off=Math.max(S.off,Math.round((new Date(c.day+'T12:00')-new Date(iso(Date.now())+'T12:00'))/DAY));
  for(const[id,p]of c.inv)if(Math.random()<p*SHOWUP){got++;S.given[id]=iso(now())}
  S.stock[c.type]+=got;if(c.me&&S.me.consent){const mt=S.me.type;if(mt!='?')S.stock[mt]++;got++;S.me.last=iso(now());S.me.hist.push({d:S.me.last,s:'done',q:c.id});channel.send(T.done())}
  c.got=got;c.s='done';toast(`حملة ${partner(c.p).name} جمعت ${bags(got)}، والمخزون اتحدث`)},
 jump(){S.off+=left();for(const q of S.reqs)if(q.open)A.shut(q.id);channel.send(T.remind());S.steps[4]=1;S.dt='msgs';toast('النهارده بقى '+fd(now(),{day:'numeric',month:'long',year:'numeric'}))},
 more1(){A.reg();Object.assign(S.reg,{up:1,name:S.me.name,gov:S.me.gov,loc:S.me.loc})},reg(){S.reg={st:1,name:'',phone:'',type:'',sex:'',ago:'',org:'',gov:'القاهرة',loc:null,last:'',ok:false,err:''}},regno(){S.reg=null},char(v){S.me.ch=+v;S.me.photo=''},scan(){U.info=null;U.camErr='';lastBad='';U.scan=true},post(v){const[t,id]=v.split('|'),c=id&&S.live.find(c=>c.id==id);U.info=null;U.post=Object.entries({t,n:S.me.name,...(c?{c:c.name,d:'النهارده'}:{}),...(S.me.sex=='f'?{g:'f'}:{}),...(invite()?{u:invite()}:{})}).map(([k,x])=>k+'='+encodeURIComponent(x)).join('&')},apply(){try{if(NidaaNative.organizer())return}catch{}S.amb='wait';S.ambAt=Date.now()+5000},invite(){const u=invite(),t='أنا متبرع على نداء مصر. لو حد محتاج دم قريب منك، التطبيق بيقولك. تنضم لينا؟'+(u?' '+u:'');try{NidaaNative.invite(t)}catch{navigator.share?.({text:t}).catch(()=>{})}},redeem(v){const[n,t]=OFFERS[v];if(pts()<n)return;S.ptl.push([t,-n]);S.cop.push([t,rid(6)]);toast('الكوبون التجريبي في رصيدك')},
 sendapp(){const u=invite(),t='انضم لنداء مصر، ونقطة منك تبقى حياة لغيرك.'+(u?' '+u:'');try{NidaaNative.share(t,!u)}catch{navigator.share?.({text:t}).catch(()=>{})}},
 guest(){S.auth=S.guest=true;U.mute=true;toast('أهلاً بيك في نداء مصر')},sound(){U.mute=!U.mute},info(v){U.info=v},gocamp(){S.ct=S.sel;S.bt='camp'},chkall(){S.sheet.chk=CHECK.map(()=>true)},
 zoom(v){GL.fp=null;if(GL.ok)GL.map.easeTo({zoom:GL.map.getZoom()-Math.log2(v)*1.4,duration:300});else flyTo(cam.x,cam.y,Math.min(1300,Math.max(18,cam.w*v)),350)},
 orgin(){U.info=null;if(!S.auth)S.guest=true;S.auth=true;U.mute=true;S.role='org'},porg(v){U.org=v},orglog(){const[id,name,icon]=ORGS.find(o=>o[0]==U.org);S.org={id,name,icon,loc:null,code:U.code.trim()};U.org=U.code='';A.locate()},orgout(){S.org=null},
 // زرار واحد: الحملة بتتنشر فوراً من مكان المؤشر على الخريطة
 onair(){if(mine())return;const o=S.org,loc=[+(32-cam.y/100).toFixed(4),+(cam.x/MAP.k+24.5).toFixed(4)];o.loc=loc;S.live.push({id:'l'+Date.now(),org:o.id,name:o.name,icon:o.icon,loc,at:Date.now(),s:'on',me:null,seen:false,...(o.code?{wait:1}:{})});if(o.code)publish(S.live.at(-1),o.code);
  // الضيف متبرع وهمي، فبنحطه قريب من الحملة عشان التجربة
  if(S.guest&&!U.real){S.me.loc=[loc[0]+.009,loc[1]+.007];S.me.gov=nearGov(S.me.loc)[0]}},
 offair(){const c=mine();if(!c)return;const P=pulse(c);c.s='off';c.got=P.in.length+(c.me=='done'?1:0);if(c.rid&&S.org.code)api('campaign-end',{code:S.org.code,id:c.rid});for(const x of P.in){S.given[x.d.id]=iso(now());S.stock[x.d.type]++}toast(`الحملة اتقفلت، واتجمع ${bags(P.in.length+(c.me=='done'?1:0))}`)},
 golive(v){{const c=S.live.find(c=>c.id==v);goTo(c.loc,c.name,c.id)}S.live.find(c=>c.id==v).me='go';if(S.live.find(c=>c.id==v).remote)toast('مستنيينك هناك');else toast('المنظّم عرف إنك جاي','org')},nogo(v){S.live.find(c=>c.id==v).me=null},
 arrive(v){arrived(S.live.find(c=>c.id==v))},
 came(v){const c=S.live.find(c=>c.id==v),t=S.me.type;c.me='done';if(t!='?')S.stock[t]++;S.me.last=iso(now());S.me.hist.push({d:S.me.last,s:'done',q:c.id});channel.send(T.done());toast('اتسجل، والمتبرع وصلته رسالة شكر','donor')},
 peek(){peek(!U.peek);GL.pad(350)},tilt(){GL.fp=null;U.tilt=!(U.tilt||GL.ok&&(GL.map.getPitch()>8||Math.abs(GL.map.getBearing())>3));if(!GL.ok)return toast('المباني المجسمة محتاجة إنترنت');GL.map.easeTo({pitch:U.tilt?58:0,bearing:U.tilt?-20:0,zoom:U.tilt?Math.max(16.2,GL.map.getZoom()):GL.map.getZoom(),duration:900});ctl()},
 ...GO,...COM_ACT,...Q,...CALL,
 locate(){if(S.role=='donor'&&!S.reg){U.follow=true;GL.fp=null;follow(true)}try{NidaaNative.locate(S.role=='org'||!S.reg);return}catch{}if(S.role=='org'){cam.key='-';return}if(S.reg)toast('اختار المحافظة من القايمة');else{cam.key='-'}},
 regnext(){const r=S.reg,ph=r.phone.replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');
  r.err=r.st==1?(r.name.trim().length<2?'اكتب اسمك.':!/^01[0125]\d{8}$/.test(ph)?'رقم الموبايل 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.':''):r.st==3?(!r.type?'اختار فصيلتك، أو "مش عارف".':!r.sex?'اختار النوع، عشان نحسب ميعادك.':''):r.st==4&&!r.ok?'محتاجين موافقتك الأول.':'';
  if(r.err)return;if(r.st<4){r.st++;return}
  if(r.up){Object.assign(S.me,{name:r.name.trim(),phone:ph,type:r.type,sex:r.sex,gov:r.gov,loc:r.loc,org:r.org,last:S.me.last||r.last,quick:0});S.reg=null;toast('بياناتك كملت');return}
  bye();S.net=null;S.sec='';S.callOk=false;S.com={};S.myc=[];U.people=[];U.dest=null;leaveOpen();S.me={name:r.name.trim(),phone:ph,type:r.type,sex:r.sex,gov:r.gov,loc:r.loc,org:r.org,last:r.last,avail:true,consent:true,hist:[]};S.ptl=[['سجلت في نداء',20]];S.rem={};S.cop=[];S.amb='';S.uid=rid(16);S.reg=null;S.auth=true;S.guest=false;U.mute=true;S.role='donor';S.dt='home';S.msgs=[];S.read=0;S.form.gov=r.gov;
  channel.send(`أهلاً ${S.me.name.split(' ')[0]}، تسجيلك في نداء تم. ${r.type=='?'?'هتعرف فصيلتك في أول تبرع.':'هنكلمك لما فصيلتك تكون مطلوبة قريب منك.'}`);toast('أهلاً بيك في نداء مصر')},
 wipe(){bye();U.dest=null;U.people=[];S=fresh();lastKey=''}
};
// لما المتبرع يتغير أو يمسح بياناته، يخرج من أي نداء لسه ما اتبرعش فيه
function leaveOpen(){for(const q of S.reqs)if(q.res.me)delete q.res.me;for(const c of S.camps)c.me=0;S.sheet=null}
// اللي بياناته على السيرفر بتتمسح من هناك كمان
const bye=()=>{if(S.net?.on&&S.sec)api('user-delete',{...who()})};
const act=()=>{save();draw();if(S.auth&&!act.on){act.on=1;poll();sync()}};
/* ---------- السيرفر: الحملات المباشرة بين الموبايلات (n8n). لو مش بيرد، المحاكاة بتكمل ---------- */
const API='https://shawky.arabautomators.com/webhook/nidaa-',KIND={school:'جامعة',business:'مؤسسة',people:'أخرى',medkit:'مستشفى'};
async function api(p,body){const c=new AbortController,t=setTimeout(()=>c.abort(),9000);try{return await(await fetch(API+p,{signal:c.signal,...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})).json()}catch{return null}finally{clearTimeout(t)}}
let polled=false;
async function poll(){if(!S.auth||document.hidden||S.live.some(c=>c.wait))return;const r=await api('campaigns-live');if(!r?.ok||!Array.isArray(r.campaigns)||S.live.some(c=>c.wait))return;
 takeLive(r.campaigns);polled=true;act();if(S.pend?.length)flush()}
function takeLive(list){if(!Array.isArray(list))return;const ids=new Set;for(const x of list.slice(0,50)){const id=String(x.id).replace(/[^\w-]/g,''),at=Math.min(Date.now(),Date.parse(x.started_at)||Date.now()),loc=[+x.lat,+x.lon];if(!id||!loc.every(Number.isFinite))continue;ids.add(id);
  if(!S.live.some(c=>c.rid==id))S.live.push({id:'r'+id,rid:id,remote:1,name:String(x.name).replace(/[<>&"'`]/g,'').slice(0,60),icon:Object.keys(KIND).find(k=>KIND[k]==x.type)||'people',loc,at,s:'on',me:null,seen:!polled&&Date.now()-at>6e5})}
 for(const c of S.live)if(c.rid&&c.s=='on'&&!ids.has(c.rid))c.s='off';
 S.live=S.live.filter(c=>c.s=='on'||Date.now()-c.at<2*DAY)}
async function publish(c,code){const r=await api('campaign-publish',{code,name:c.name,type:KIND[c.icon]||'أخرى',lat:c.loc[0],lon:c.loc[1]});c=S.live.find(x=>x.id==c.id);if(!c)return;delete c.wait;
 if(r?.ok){c.rid=String(r.id);if(c.s=='off')api('campaign-end',{code,id:c.rid});else toast('كل موبايلات نداء هتشوف الحملة','','اتنشرت')}
 else if(r){c.s='off';S.org=null;U.org=c.org;toast(String(r.error||'الكود مش مقبول').replace(/[<>&]/g,'').slice(0,90),'','ما اتنشرتش')}else toast('الحملة ظاهرة على الموبايل ده بس','','السيرفر مش بيرد');act()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;haptic();A[b.dataset.a](b.dataset.v,b);act()});
document.addEventListener('keydown',e=>{if(e.key=='Escape')nidaaBack()});
document.addEventListener('input',e=>{const d=e.target.dataset;if(d.u){U[d.u]=e.target.value;if(d.u=='find'||d.u=='cq')draw()}if(d.q&&U.q)U.q[d.q]=e.target.value;if(d.mk&&U.mk)U.mk[d.mk]=e.target.value;if(d.i&&S.reg){S.reg[d.i]=e.target.value;save()}});
document.addEventListener('change',e=>{const el=e.target,d=el.dataset;if(!d.c)return;haptic();if(d.c=='avail')S.me.avail=el.checked;else if(d.c=='callok')S.callOk=el.checked;else if(d.c=='qrimg'){qrImage(el.files[0]);return}else if(d.c=='vis'){A.vis();return}else if(d.c=='photo'){photo(el.files[0]);return}else if(d.c=='rok')S.reg.ok=el.checked;else if(d.c=='scope')S.form.scope=el.checked?'region':'gov';else S.sheet.chk[d.k]=el.checked;act()});
// سحب الشيت لتحت أو الإشعار لفوق عشان يتقفل
let drag=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.grab,.bn');if(g&&!e.target.closest('.x'))drag={el:g.closest('.sheet,.bn'),y:e.clientY,d:0,up:g.matches('.bn')}});
document.addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientY-drag.y;drag.d=drag.up?Math.min(0,d):Math.max(0,d);drag.el.style.transition='none';drag.el.style.transform=`translateY(${drag.d}px)`});
const endDrag=()=>{if(!drag)return;const{el,d,up}=drag;drag=null;el.style.transition='transform .35s var(--spring)';
 if(up?d<-24:d>90){if(up)U.banner=null;else{el.style.transform='translateY(110%)';el.style.animation='none';A[el.querySelector('.x').dataset.a]()}act()}else el.style.transform=''};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
function tick(){if(!S.auth)return;callTick();let ch=0;
 if(S.amb=='wait'&&Date.now()>S.ambAt){S.amb='ok';S.ptl.push(['بقيت سفير نداء',30]);toast('إنت دلوقتي سفير نداء','','مبروك');ch=1}
 for(const c of onAir()){if(Date.now()-c.at>LIVE_HOURS*36e5){c.s='off';ch=1;continue}if(secs(c)<240)ch=1;
  const km=kmTo(c.loc,myLoc());if(!c.seen&&km<=radius(c)&&S.me.consent&&S.me.avail){c.seen=true;ch=1;const t=km<.3?'حملة تبرع جنبك':`حملة تبرع على بعد ${kmText(km)}`;channel.send(`${t}: ${c.name}.`);toast(c.name,'donor',t)}}for(const q of S.reqs)if(q.open){let n=Object.values(q.res).filter(r=>['yes','done','reached'].includes(r.s)).length;
  for(const r of Object.values(q.res))if(r.s=='sent'&&r.will&&Date.now()>r.at){if(r.will=='yes'&&n<q.units+1){n++;Object.assign(r,{s:'yes',slot:(a=>a[Math.random()*a.length|0])(slotList(q.id))})}else r.s='no';ch=1}}
 for(const c of S.camps)if(c.s=='sent'&&Date.now()>c.at){c.s='ok';ch=1;const p=partner(c.p),mine=c.p==S.me.org&&S.me.consent;if(mine)channel.send(`حملة ${p.name} يوم ${cday(c)}. محتاجين ${bt(c.type)}.`);toast(`${p.name} وافقت على الحملة`,mine?'donor':'','حملة منظمة')}
 if(ch)act()}
// سحب الخريطة بصباع، وتقريبها بصباعين
const touch=new Map();
document.addEventListener('pointerdown',e=>{if(!GL.ok&&e.target.closest('.mapw')&&!e.target.closest('.mctl')){cancelAnimationFrame(fly);touch.set(e.pointerId,[e.clientX,e.clientY])}});
document.addEventListener('pointermove',e=>{const o=touch.get(e.pointerId);if(!o)return;const w=document.querySelector('.mapw');if(!w)return;const k=cam.w/w.clientWidth,n=[e.clientX,e.clientY],other=[...touch].find(([i])=>i!=e.pointerId)?.[1];
 if(other){const a=Math.hypot(o[0]-other[0],o[1]-other[1]),b=Math.hypot(n[0]-other[0],n[1]-other[1]);cam.w=Math.min(1300,Math.max(18,cam.w*a/Math.max(b,1)))}else{cam.x-=(n[0]-o[0])*k;cam.y-=(n[1]-o[1])*k}
 touch.set(e.pointerId,n);place()});
for(const t of['pointerup','pointercancel'])document.addEventListener(t,e=>touch.delete(e.pointerId));
// بينادي عليها كود أندرويد بعد ما المستخدم يوافق على الموقع التقريبي
const nearGov=l=>GOVS.map(g=>[g,kmTo(MC[g],l)]).sort((a,b)=>a[1]-b[1])[0];
self.nidaaLoc=(lat,lon)=>{const here=[+lat,+lon],near=lat==null?null:nearGov(here);
 if(!near||near[1]>250)toast(lat==null?'مقدرناش نحدد موقعك. اختار المحافظة.':'موقعك بره مصر. اختار المحافظة.');
 else if(S.role=='org'){if(S.org&&!mine()){S.org.loc=here.map(x=>+x.toFixed(4));cam.key='-'}}
 else{const t=S.reg||S.me;t.gov=near[0];t.loc=here.map(x=>+x.toFixed(S.reg?2:4));cam.key=cam.key&&'-';if(!S.reg){U.real=true;S.geo=1;cam.key=''}toast((S.reg?'موقعك التقريبي: ':'إنت هنا، ')+near[0])}act()};
// زرار الرجوع في أندرويد: يقفل اللي مفتوح الأول، ولو مفيش حاجة يرجّع false فالتطبيق يخرج
self.nidaaBack=()=>{if(U.call){if(U.call.st=='ring')CALL.callhang();else{hush();U.call=null}}else if(U.alert)U.alert=null;else if(U.post)U.post=null;else if(U.scan)U.scan=false;else if(U.pick)U.pick=null;else if(U.q){U.q=U.q.st==2?{st:1}:null}else if(U.net)U.net=null;else if(U.mk){if(U.mk.st>1)U.mk.st--;else U.mk=null}else if(U.com)U.com=null;else if(U.find!=null)U.find=null;else if(U.info)U.info=null;else if(U.tour)U.tour=false;else if(S.sheet)S.sheet=null;else if(S.reg){if(S.reg.st>1){S.reg.st--;S.reg.err=''}else S.reg=null}else if(!S.auth)return false;else if(S.role=='donor'&&S.dt!='home')S.dt='home';else if(S.role=='donor'&&U.dest)GO.unroute();else if(S.role=='bank'&&S.bt!='stock')S.bt='stock';else if(S.role!='donor')S.role='donor';else return false;act();return true};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o?.v==1)S={...fresh(),...o};if(S.me.name=='كريم حسن'){S.me.name='محمد عبد الحميد';S.me.photo||=NIDAA_ME}}catch{}
draw();setInterval(tick,800);poll();setInterval(poll,25000);setInterval(sync,60000);sync();if(S.auth&&S.geo)follow(true);document.addEventListener('visibilitychange',poll);
