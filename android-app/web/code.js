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
const scanSheet=()=>sheet('scan','امسح كود الحملة',`<div class="cam"><video id="cam" playsinline muted></video><i></i><p>${U.camErr||'وجّه الكاميرا على الكود'}</p></div><label class="btn soft ok">${ic('images')}اختار صورة الكود<input type="file" accept="image/*" data-c="qrimg" hidden></label>`,'full');
let cam$=null;
function camera(){if(U.scan&&!cam$){cam$={};navigator.mediaDevices?.getUserMedia({video:{facingMode:'environment'}}).then(s=>{if(!U.scan||!cam$)return s.getTracks().forEach(t=>t.stop());cam$.s=s;const v=$('cam');v.srcObject=s;v.play();look()}).catch(()=>{U.camErr='الكاميرا مش متاحة، اختار صورة الكود';draw()})||(U.camErr='الكاميرا مش متاحة، اختار صورة الكود')}
 else if(!U.scan&&cam$){cam$.s?.getTracks().forEach(t=>t.stop());cam$=null}}
function read(src,w,h){const k=Math.min(1,640/Math.max(w,h)),c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);return jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height)?.data}
function look(){if(!U.scan||!cam$?.s)return;const v=$('cam');if(v?.videoWidth){const t=read(v,v.videoWidth,v.videoHeight);if(t&&scanned(t))return}setTimeout(look,180)}
function qrImage(f){if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const t=read(i,i.width,i.height);URL.revokeObjectURL(u);if(!t){toast('مش شايفين كود في الصورة دي');draw()}else scanned(t)};i.onerror=()=>{URL.revokeObjectURL(u);toast('الصورة دي مش مدعومة');draw()};i.src=u}
let lastBad='';
function scanned(t){const m=/^NIDAA:C:([\w-]{3,64})$/i.exec(t.trim());if(!m){if(lastBad!=t){lastBad=t;toast(/^NIDAA:D:/i.test(t)?'ده كود متبرع. امسح كود الحملة':'ده مش كود حملة نداء');draw()}return false}
 U.scan=false;U.info=null;checkin(m[1]);return true}
const byCode=id=>onAir().find(c=>[c.rid,c.id].some(x=>x&&String(x).toUpperCase()==id.toUpperCase()));
async function checkin(id){act();let c=byCode(id);if(!c){await poll();c=byCode(id)}
 if(!c){toast('الحملة دي مش شغالة دلوقتي');return act()}
 if(['here','done'].includes(c.me)){toast('وصولك متسجل من قبل كده');return act()}
 arrived(c);S.dt='home';act();if(!c.rid)return;
 const r=await api('checkin',{campaign:c.rid,donor:S.uid});toast(r?.ok?'المنظّم شاف وصولك':r?String(r.error||'').replace(/[<>&]/g,'').slice(0,90):'متسجل على موبايلك، والسيرفر مش بيرد','',c.name);act()}
// النقط على الحضور، اتبرع أو اتأجل، ومفيش نقط على التبرع نفسه
function arrived(c){c.me='here';if(!S.ptl.some(x=>x[2]==c.id)){S.ptl.push(['حضرت '+c.name,30,c.id]);toast('سجلنا حضورك، ورصيدك زاد 30','donor')}}
/* السفراء */
const PERK=[['megaphone','تنظّم حملات في جامعتك أو قريتك'],['ribbon','شهادة تطوع تكتبها في السي في (تجريبية)'],['people','مجتمع سفراء حواليك']];
const ambSheet=()=>sheet('amb','سفير نداء',`<div class="hero"><div class="top" style="margin:0"><div><p>تطوع</p><h2>${S.amb=='ok'?'إنت سفير نداء':'كن صوت نداء في مكانك'}</h2></div><span class="face big">${S.me.photo?`<img src="${S.me.photo}" alt="">`:chr(S.me.ch||0)}</span></div></div>
 <div class="card">${PERK.map(([n,t])=>`<div class="li">${ii(n)}<span class="g">${t}</span></div>`).join('')}</div>
 ${S.amb=='ok'?`<button class="btn" data-a="orgin">ابدأ حملة</button><button class="btn soft" data-a="post" data-v="vol">انشر إنك سفير</button>`:S.amb?`<button class="btn" disabled>بنراجع طلبك</button>`:`<button class="btn" data-a="apply">قدّم دلوقتي</button>`}<p class="foot" style="text-align:center;padding:0">اعتماد تجريبي. في الحقيقة بنك الدم بيراجع كل سفير.</p>`);
/* البوستات: صفحة مستقلة جوه التطبيق */
const postSheet=()=>sheet('post','بوست جاهز',`<iframe class="post" title="بوست جاهز" src="posts.html#${U.post}"></iframe>`,'full');
const OFFERS=[[50,'خصم 10% على تحليل صورة دم'],[100,'خصم 15% على باقة تحاليل'],[200,'كشف باطنة بنص السعر']];
