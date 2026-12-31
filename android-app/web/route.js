/* الطريق ووقت الوصول: بيتحسبوا على الموبايل نفسه من شوارع الخريطة، فمكان المتبرع مش بيروح لأي سيرفر طرق */
// قارئ قطع الخريطة (Mapbox Vector Tile 2.1)، الطبقات المطلوبة بس
function mvt(buf,want){const b=new Uint8Array(buf),dv=new DataView(b.buffer,b.byteOffset,b.length),td=new TextDecoder;let p=0;
 const vi=()=>{let r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128}while(c>127);return r},zz=n=>n%2?-(n+1)/2:n/2;
 const msg=(end,f)=>{while(p<end){const t=vi(),w=t&7,k=t>>3;if(w==2){const n=vi(),e=p+n;f(k,e,w);p=e}else if(w==0)f(k,vi(),w);else if(w==5){f(k,dv.getFloat32(p,true),w);p+=4}else if(w==1){f(k,dv.getFloat64(p,true),w);p+=8}else throw 0}};
 const str=e=>td.decode(b.subarray(p,e)),pack=e=>{const a=[];while(p<e)a.push(vi());return a},out={};
 msg(b.length,(k,e)=>{if(k!=3)return;let name='',ext=4096;const keys=[],vals=[],fs=[];
  msg(e,(k,e)=>{if(k==1)name=str(e);else if(k==5)ext=e;else if(k==3)keys.push(str(e));else if(k==4)msg(e,(k,v)=>vals.push(k==1?str(v):k==6?zz(v):k==7?!!v:v));else if(k==2)fs.push([p,e])});
  if(!want.includes(name))return;
  out[name]=fs.map(([s,e])=>{let tg=[],type=0,g=[];p=s;msg(e,(k,e)=>{if(k==2)tg=pack(e);else if(k==3)type=e;else if(k==4)g=pack(e)});
   const props={},lines=[];for(let i=0;i<tg.length;i+=2)props[keys[tg[i]]]=vals[tg[i+1]];
   let x=0,y=0,l;for(let i=0;i<g.length;){const c=g[i]&7,n=g[i++]>>3;if(c==7)continue;for(let j=0;j<n;j++){x+=zz(g[i++]);y+=zz(g[i++]);if(c==1)lines.push(l=[]);l.push([x/ext,y/ext])}}
   return{type,props,lines}})});
 return out}
const TX=(lon,z)=>(lon+180)/360*2**z,TY=(lat,z)=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z;
const UNX=(x,z)=>x/2**z*360-180,UNY=(y,z)=>Math.atan(Math.sinh(Math.PI*(1-2*y/2**z)))*180/Math.PI;
const RD={motorway:[95,0],trunk:[75,0],primary:[52,1],secondary:[42,1],tertiary:[34,1],minor:[24,1],service:[15,1],track:[12,1],path:[0,1]};
const tileMem=new Map;
async function roadTile(x,y,z){const k=z+'/'+x+'/'+y;if(tileMem.has(k))return tileMem.get(k);
 const pr=(async()=>{const c=new AbortController,t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(`${TILES}/planet/latest/${k}.pbf`,{signal:c.signal});if(r.status==204)return[];if(!r.ok)throw r.status;return mvt(await r.arrayBuffer(),['transportation']).transportation||[]}finally{clearTimeout(t)}})();
 tileMem.set(k,pr);pr.catch(()=>tileMem.delete(k));if(tileMem.size>160)tileMem.delete(tileMem.keys().next().value);return pr}
// بيبني شبكة الشوارع بين نقطتين، ويدور على أسرع طريق (A*). بيرجّع null لو مفيش طريق متصل
async function findRoute(a,b,mode='car'){
 const crow=kmTo(a,b),z=crow>14?crow>45?11:12:14,rung=z==14?0:z==12?1:2;if(crow>170)return null;
 const X=l=>TX(l[1],z),Y=l=>TY(l[0],z),m=40075016*Math.cos((a[0]+b[0])/2*Math.PI/180)/2**z,pad=z==14?.55:.7;
 const ax=X(a),ay=Y(a),bx=X(b),by=Y(b),dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1,tiles=[];
 for(let x=Math.floor(Math.min(ax,bx)-pad);x<=Math.floor(Math.max(ax,bx)+pad);x++)for(let y=Math.floor(Math.min(ay,by)-pad);y<=Math.floor(Math.max(ay,by)+pad);y++){
  const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/L2));if(Math.hypot(ax+t*dx-x-.5,ay+t*dy-y-.5)<1.3+pad*.6)tiles.push([x,y])}
 if(tiles.length>90)return null;
 const got=await Promise.all(tiles.map(async([x,y])=>[x,y,await roadTile(x,y,z)]));
 // كل خط بيبقى قطع مستقيمة، وبعدين نقسم أي قطعة عند التقاطعات
 const seg=[],walk=mode=='walk';
 for(const[tx,ty,fs]of got)for(const f of fs){const r=RD[f.props.class];if(f.type!=2||!r||f.props.access===0||f.props.subclass=='steps'&&!walk)continue;const v=walk?(r[1]?4.7:0):r[0]*(f.props.ramp?.6:1);if(!v)continue;const lay=(f.props.layer||0)*3+(f.props.brunnel=='bridge'?1:f.props.brunnel=='tunnel'?-1:0),ow=walk?0:f.props.oneway||0;
  for(const l of f.lines)for(let i=1;i<l.length;i++){const p=l[i-1],q=l[i];if(p[0]==q[0]&&p[1]==q[1])continue;seg.push({x1:tx+p[0],y1:ty+p[1],x2:tx+q[0],y2:ty+q[1],v,ow,lay,e1:i==1,e2:i==l.length-1,cut:[]})}}
 if(!seg.length)return null;
 const G=z==14?24:z==12?16:14,grid=new Map,key=(x,y)=>x*65536*32+y,each=(s,f)=>{const x0=Math.floor(Math.min(s.x1,s.x2)*G),x1=Math.floor(Math.max(s.x1,s.x2)*G),y0=Math.floor(Math.min(s.y1,s.y2)*G),y1=Math.floor(Math.max(s.y1,s.y2)*G);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)f(key(x,y))};
 seg.forEach((s,i)=>each(s,k=>{let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(i)}));
 const eps=3/m*(1+rung*3);// حوالي 3 متر
 for(const g of grid.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const A=seg[g[i]],B=seg[g[j]];
  const rx=A.x2-A.x1,ry=A.y2-A.y1,sx=B.x2-B.x1,sy=B.y2-B.y1,den=rx*sy-ry*sx,qx=B.x1-A.x1,qy=B.y1-A.y1,la=Math.hypot(rx,ry),lb=Math.hypot(sx,sy);
  if(Math.abs(den)>1e-3*la*lb&&A.lay==B.lay){const t=(qx*sy-qy*sx)/den,u=(qx*ry-qy*rx)/den,et=eps/la,eu=eps/lb;if(t>-et&&t<1+et&&u>-eu&&u<1+eu){A.cut.push(Math.max(0,Math.min(1,t)));B.cut.push(Math.max(0,Math.min(1,u)))}continue}
  // طرف كوبري أو نفق بيتوصل بالشارع اللي بيبدأ منه
  for(const[P,Q]of[[A,B],[B,A]])for(const e of[P.e1&&[P.x1,P.y1],P.e2&&[P.x2,P.y2]])if(e){const ux=Q.x2-Q.x1,uy=Q.y2-Q.y1,ll=ux*ux+uy*uy,t=((e[0]-Q.x1)*ux+(e[1]-Q.y1)*uy)/ll;if(t>-.001&&t<1.001&&Math.hypot(Q.x1+t*ux-e[0],Q.y1+t*uy-e[1])<eps)Q.cut.push(Math.max(0,Math.min(1,t)))}}
 // العقد: أي نقطتين أقرب من eps يبقوا نقطة واحدة
 const nx=[],ny=[],adj=[],nb=new Map,node=(x,y)=>{const gx=Math.floor(x/eps),gy=Math.floor(y/eps);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=nb.get((gx+i)+','+(gy+j));if(l)for(const n of l)if(Math.hypot(nx[n]-x,ny[n]-y)<eps)return n}const n=nx.push(x)-1;ny.push(y);adj.push([]);const k=gx+','+gy;(nb.get(k)||nb.set(k,[]).get(k)).push(n);return n};
 for(const s of seg){const c=[0,...s.cut.sort((a,b)=>a-b),1];let last=-1;for(const t of c){const n=node(s.x1+(s.x2-s.x1)*t,s.y1+(s.y2-s.y1)*t);if(last>=0&&n!=last){const d=Math.hypot(nx[n]-nx[last],ny[n]-ny[last])*m,w=d/(s.v/3.6);if(s.ow!=-1)adj[last].push(n,w,d);if(s.ow!=1)adj[n].push(last,w,d)}last=n}}
 // أكبر شبكة متصلة، عشان مانبدأش من حارة مقفولة على نفسها
 const comp=new Int32Array(nx.length).fill(-1),size=[],und=adj.map(()=>[]);adj.forEach((l,i)=>{for(let k=0;k<l.length;k+=3){und[i].push(l[k]);und[l[k]].push(i)}});
 for(let i=0;i<nx.length;i++)if(comp[i]<0){const id=size.length;let n=0;const st=[i];comp[i]=id;while(st.length){const c=st.pop();n++;for(const o of und[c])if(comp[o]<0){comp[o]=id;st.push(o)}}size.push(n)}
 const big=size.indexOf(Math.max(...size)),snap=(x,y)=>{let best=-1,bd=1e9;for(let i=0;i<nx.length;i++)if(comp[i]==big){const d=(nx[i]-x)**2+(ny[i]-y)**2;if(d<bd){bd=d;best=i}}return[best,Math.sqrt(bd)*m]};
 const[s,sd]=snap(ax,ay),[t,td]=snap(bx,by);if(s<0||sd>2500*(1+rung)||td>2500*(1+rung))return null;
 const vmax=(walk?4.7:95)/3.6,h=i=>Math.hypot(nx[i]-nx[t],ny[i]-ny[t])*m/vmax,D=new Float64Array(nx.length).fill(1/0),M=new Float64Array(nx.length),prev=new Int32Array(nx.length).fill(-1),heap=[];
 const push=(k,v)=>{let i=heap.push([k,v])-1;while(i){const q=(i-1)>>1;if(heap[q][0]<=k)break;heap[i]=heap[q];i=q}heap[i]=[k,v]},pop=()=>{const r=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=e[0])break;heap[i]=heap[c];i=c}heap[i]=e}return r};
 D[s]=0;push(h(s),s);while(heap.length){const[k,c]=pop();if(c==t)break;if(k>D[c]+h(c)+1e-6)continue;const l=adj[c];for(let i=0;i<l.length;i+=3){const n=l[i],nd=D[c]+l[i+1]+(l.length>6&&!walk?1.5:0);if(nd<D[n]){D[n]=nd;M[n]=M[c]+l[i+2];prev[n]=c;push(nd+h(n),n)}}}
 if(!isFinite(D[t]))return null;
 const path=[];for(let c=t;c>=0;c=prev[c])path.push([UNX(nx[c],z),UNY(ny[c],z)]);path.reverse();
 // السرعات دي متوسطات من غير زحمة، فبنزود 20% للعربية
 const extra=(sd+td)/(walk?1.3:4);return{path,km:(M[t]+sd+td)/1000,min:Math.max(1,Math.round((D[t]*(walk?1:1.2)+extra)/60)),mode,rough:z<14}}
