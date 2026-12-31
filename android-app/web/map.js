/* خريطة الشوارع: MapLibre وبيانات OpenStreetMap من OpenFreeMap. من غير إنترنت، الخريطة البسيطة (SVG) بتفضل مكانها */
const TILES='https://tiles.openfreemap.org';
const LX=([x,y])=>[x/MAP.k+24.5,32-y/100],Z=(w,W=390)=>Math.log2(360*W/(512*w/MAP.k)),WOF=(z,W=390)=>360*W/(512*2**z)*MAP.k;
const mapStyle=()=>{
 // جوه مصر الاسم المكتوب على الأرض، وبره مصر الاسم العربي لو موجود
 const n=['get','name'],ar=['case',['all',['has','name'],['>=',n,'\u0600'],['<=',n,'\u06ff']],n,['coalesce',['get','name:ar'],['get','name:latin'],n]];
 const z=(...s)=>['interpolate',['exponential',1.4],['zoom'],...s],cls=(...c)=>['match',['get','class'],c,true,false],line=['match',['geometry-type'],['LineString','MultiLineString'],true,false],B=['Noto Sans Bold'],R=['Noto Sans Regular'];
 const L=(id,type,src,filter,paint,layout={},x={})=>({id,type,source:'omt','source-layer':src,...(filter?{filter}:{}),paint,layout,...x});
 const road=(id,c,w,col,edge,mz)=>[L(id+'-c','line','transportation',['all',line,cls(...c)],{'line-color':edge,'line-width':z(...w.map((v,i)=>i%2?v+(v>2?2:.8):v))},{'line-cap':'round','line-join':'round'},{minzoom:mz}),L(id,'line','transportation',['all',line,cls(...c)],{'line-color':col,'line-width':z(...w)},{'line-cap':'round','line-join':'round'},{minzoom:mz})];
 const halo={'text-halo-color':'#fff','text-halo-width':1.6},place=(id,c,mz,size,font,col,x={})=>L(id,'symbol','place',cls(...c),{'text-color':col,...halo},{'text-field':ar,'text-font':font,'text-size':size,'text-max-width':8,'text-padding':1,'symbol-sort-key':['coalesce',['get','rank'],20]},{minzoom:mz,...x});
 const poi=(id,f,mz,col)=>L(id,'symbol','poi',['all',['has','name'],f],{'text-color':col,...halo},{'icon-image':['coalesce',['image',['case',['==',['get','subclass'],'muslim'],'religious_muslim',['get','class']]],['image','circle_11']],'icon-size':.85,'text-field':ar,'text-font':R,'text-size':12,'text-anchor':'top','text-offset':[0,.8],'text-max-width':8,'text-optional':true,'symbol-sort-key':['get','rank']},{minzoom:mz});
 const all=[...road('serv',['service','track'],[14,.6,18,9],'#fff','#e2e1dc',14.5),...road('min',['minor'],[12,.5,14,2.6,18,15],'#fff','#dcdbd5',12),...road('ter',['tertiary'],[10,.5,14,4.4,18,19],'#fff','#d5d4cd',10),...road('sec',['secondary'],[9,.6,14,5.4,18,22],'#fff','#cfcec6',9),...road('pri',['primary'],[7,.6,14,6.4,18,25],'#ffe9ae','#e9c874',7),...road('trk',['motorway','trunk'],[5,.7,14,7.4,18,28],'#ffd777','#e2b04a',5)];
 return{version:8,glyphs:TILES+'/fonts/{fontstack}/{range}.pbf',sprite:TILES+'/sprites/ofm_f384/ofm',sources:{omt:{type:'vector',tiles:[TILES+'/planet/latest/{z}/{x}/{y}.pbf'],maxzoom:14},rt:{type:'geojson',data:FC([])},dn:{type:'geojson',data:FC([]),cluster:true,clusterRadius:44,clusterMaxZoom:15}},layers:[
  {id:'bg',type:'background',paint:{'background-color':'#f4f3ee'}},
  L('green','fill','landcover',cls('grass','wood','farmland'),{'fill-color':'#dcebcf','fill-opacity':.65}),
  L('built','fill','landuse',cls('residential','suburb','neighbourhood','commercial','retail','industrial'),{'fill-color':'#eae8e2','fill-opacity':.8}),
  L('park','fill','park',null,{'fill-color':'#d3ebc4','fill-opacity':.6}),
  L('uni','fill','landuse',cls('university','school','college'),{'fill-color':'#dfe9f8'}),L('hos','fill','landuse',cls('hospital'),{'fill-color':'#fbdfe3'}),
  L('river','line','waterway',null,{'line-color':'#9fd0ee','line-width':z(8,.5,14,2.4,18,8)}),
  L('water','fill','water',null,{'fill-color':'#9fd0ee'}),
  L('air','line','aeroway',line,{'line-color':'#dcdce6','line-width':z(11,1,16,18)},{},{minzoom:11}),
  L('bld','fill','building',null,{'fill-color':'#e3e0d8','fill-outline-color':'#d2cec4'},{},{minzoom:14,maxzoom:15}),
  ...all.filter(l=>l.id.endsWith('-c')),...all.filter(l=>!l.id.endsWith('-c')),
  L('path','line','transportation',['all',line,cls('path')],{'line-color':'#c9c5ba','line-width':1.4,'line-dasharray':[2,2]},{},{minzoom:15}),
  L('rail','line','transportation',['all',line,cls('rail','transit')],{'line-color':'#b3b3bd','line-width':z(9,.6,16,2.4),'line-dasharray':[4,2]},{},{minzoom:9}),
  // المباني المجسمة: الارتفاع من بيانات الخريطة، ولو مش مسجل بيبقى دور واحد تقديري
  L('bld3','fill-extrusion','building',null,{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],5],0,'#ebe8e1',20,'#dcdfe8',60,'#c3cfe2'],'fill-extrusion-height':['interpolate',['linear'],['zoom'],15,0,15.8,['coalesce',['get','render_height'],5]],'fill-extrusion-base':['interpolate',['linear'],['zoom'],15,0,15.8,['coalesce',['get','render_min_height'],0]],'fill-extrusion-opacity':.86,'fill-extrusion-vertical-gradient':true},{},{minzoom:15}),
  {id:'rt-c',type:'line',source:'rt',paint:{'line-color':'#fff','line-width':z(8,7,14,11,18,20)},layout:{'line-cap':'round','line-join':'round'}},
  {id:'rt',type:'line',source:'rt',filter:['==',['get','m'],'car'],paint:{'line-color':'#0b57a4','line-width':z(8,4,14,7,18,14)},layout:{'line-cap':'round','line-join':'round'}},
  {id:'rt-w',type:'line',source:'rt',filter:['==',['get','m'],'walk'],paint:{'line-color':'#0b57a4','line-width':z(8,4,14,6,18,11),'line-dasharray':[.1,1.7]},layout:{'line-cap':'round','line-join':'round'}},
  L('gov','line','boundary',['all',['==',['get','admin_level'],4],['!=',['get','maritime'],1]],{'line-color':'#a9a4b8','line-width':1.1,'line-dasharray':[3,2]},{},{minzoom:5}),
  L('ctry','line','boundary',['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1]],{'line-color':'#8f8a9d','line-width':1.6}),
  L('way','symbol','transportation',['all',line,['==',['get','oneway'],1]],{'icon-opacity':.45},{'icon-image':'arrow','symbol-placement':'line'},{minzoom:16.5}),
  L('wname','symbol','water_name',null,{'text-color':'#2f6f9f'},{'text-field':ar,'text-font':R,'text-size':12,'symbol-placement':['case',true,'point','point']}),
  L('rname','symbol','waterway',['has','name'],{'text-color':'#2f6f9f','text-halo-color':'#e8f4fb','text-halo-width':1},{'text-field':ar,'text-font':R,'text-size':12,'symbol-placement':'line'},{minzoom:11}),
  L('st2','symbol','transportation_name',cls('minor','service','tertiary'),{'text-color':'#5d5d63',...halo},{'text-field':ar,'text-font':R,'text-size':z(14,11,18,15),'symbol-placement':'line'},{minzoom:14}),
  L('st1','symbol','transportation_name',cls('motorway','trunk','primary','secondary'),{'text-color':'#4a4a50',...halo},{'text-field':ar,'text-font':R,'text-size':z(12,11,18,16),'symbol-placement':'line'},{minzoom:12}),
  poi('poi3',['>',['coalesce',['get','rank'],99],14],16.5,'#6a6a72'),poi('poi2',['<=',['coalesce',['get','rank'],99],14],15,'#5a5a66'),
  poi('uni-n',cls('college','university'),12.5,'#0b57a4'),poi('hos-n',cls('hospital'),12,'#b3152d'),
  place('ham',['hamlet','isolated_dwelling','suburb','quarter','neighbourhood'],12.5,z(12,11,16,14),R,'#5c5b57'),
  place('vil',['village'],9.5,z(9.5,10.5,14,15),R,'#33322f'),place('town',['town'],7.5,z(8,12,14,19),B,'#222'),place('city',['city'],5,z(5,11.5,12,22),B,'#111'),
  L('ctry-n','symbol','place',cls('country'),{'text-color':'#55535f',...halo},{'text-field':['coalesce',['get','name:ar'],n],'text-font':B,'text-size':15},{maxzoom:7}),
  // المتبرعين: القريبين من بعض بيتجمعوا في دايرة بعددهم، وبتفك لما تقرّب
  {id:'dn-p',type:'circle',source:'dn',filter:['!',['has','point_count']],paint:{'circle-color':'#cf1b36','circle-radius':6,'circle-stroke-color':'#fff','circle-stroke-width':2}},
  {id:'dn-c',type:'circle',source:'dn',filter:['has','point_count'],paint:{'circle-color':'#cf1b36','circle-opacity':.92,'circle-radius':['step',['get','point_count'],14,8,18,30,23],'circle-stroke-color':'#fff','circle-stroke-width':3}},
  {id:'dn-n',type:'symbol',source:'dn',filter:['has','point_count'],layout:{'text-field':['to-string',['get','point_count']],'text-font':B,'text-size':13,'text-allow-overlap':true},paint:{'text-color':'#fff'}}]}};
const FC=f=>({type:'FeatureCollection',features:f});
const GL={map:null,ok:false,el:null,bad:0,want:null,
 boot(w){if(GL.map||!self.maplibregl)return;GL.el=document.createElement('div');GL.el.className='gl';GL.host(w);
  try{maplibregl.setRTLTextPlugin('data:text/javascript;charset=utf-8,'+encodeURIComponent($('rtl').textContent),false).catch(()=>{});
   // الـ worker من صفحة file:// مايقدرش يفتح blob، فالإضافة بتتبعت data URL
   GL.map=new maplibregl.Map({container:GL.el,style:mapStyle(),center:LX([cam.x,cam.y]),zoom:Z(cam.w),minZoom:5,maxZoom:19,attributionControl:false,maxPitch:65,fadeDuration:150,maxBounds:[[19,18],[42,36]],refreshExpiredTiles:false})}
  catch(e){GL.el.remove();GL.map=null;GL.boot=()=>{};return} // جهاز من غير WebGL يكمّل على الخريطة البسيطة
  // أي لمسة من المستخدم بتوقف متابعة مكانه، وبتنزّل اللوحة عشان الخريطة تبان
  for(const t of['dragstart','zoomstart','rotatestart','pitchstart'])GL.map.on(t,e=>{if(!e.originalEvent)return;U.follow=false;GL.fp=null;if(t=='dragstart'&&S.role=='donor')peek(true);ctl()});
  // الكيبورد لما يقفل بيغيّر مقاس الخريطة ويوقف حركتها في النص، فبنظبط الطريق تاني على المقاس الجديد
  GL.map.on('resize',()=>{clearTimeout(GL.rz);GL.rz=setTimeout(()=>{GL.pad();GL.again()},160)});
  GL.map.on('click','dn-c',async e=>{const f=e.features[0],s=GL.map.getSource('dn');try{GL.map.easeTo({center:f.geometry.coordinates,zoom:await s.getClusterExpansionZoom(f.properties.cluster_id)+.3})}catch{}});
  GL.map.on('move',()=>{if(!GL.ok)return;const c=GL.map.getCenter();ctl();[cam.x,cam.y]=XY([c.lat,c.lng]);cam.w=WOF(GL.map.getZoom(),GL.el.clientWidth||390);place()});
  GL.map.on('sourcedata',e=>{if(e.tile&&e.tile.state=='loaded'){GL.bad=0;if(!GL.ok)GL.show(true)}});
  GL.map.on('error',e=>{if(e.sourceId||e.tile||/fetch|network/i.test(e.error?.message||'')){if(++GL.bad>5&&GL.ok)GL.show(false)}});
  // النت رجع؟ نجرب تاني كل شوية طول ما الخريطة قدام المستخدم
  setInterval(()=>{if(!GL.ok&&GL.el.isConnected&&!document.hidden)GL.map.getSource('omt')?.setTiles([TILES+'/planet/latest/{z}/{x}/{y}.pbf'])},9000)},
 host(w){const h=w.querySelector('.glh');if(h&&GL.el.parentNode!==h){h.append(GL.el);GL.map?.resize()}},
 show(on){GL.ok=on;document.body.classList.toggle('glon',on);if(on){const t=GL.want||cam;cancelAnimationFrame(fly);GL.map.jumpTo({center:LX([t.x,t.y]),zoom:t.z??Z(t.w,GL.el.clientWidth||390)});GL.again()}else{cam.w=Math.max(18,cam.w);place()}},
 // الجزء اللي اللوحة مغطياه من تحت، عشان المركز يبقى في نص اللي باين
 pad(ms=0){const b=padB();if(GL.map&&GL.pb!==b){GL.pb=b;const p={top:b?60:0,bottom:b,left:0,right:0};if(GL.fp){GL.map.setPadding(p);GL.again()}else ms&&slow()?GL.map.easeTo({padding:p,duration:ms}):GL.map.setPadding(p)}},
 again(){if(GL.fp)GL.fit(GL.fp)},
 set(id,f){const k=JSON.stringify(f);if(!GL.map||GL['k'+id]===k)return;const go=()=>{GL['k'+id]=k;GL.map.getSource(id).setData(FC(f))};GL.map.getSource(id)?go():GL.map.once('styledata',()=>GL.map.getSource(id)&&go())},
 line(path,m){cancelAnimationFrame(GL.ra);if(!path)return GL.set('rt',[]);const mk=n=>[{type:'Feature',properties:{m},geometry:{type:'LineString',coordinates:path.slice(0,Math.max(2,n))}}],t0=performance.now();if(!slow())return GL.set('rt',mk(path.length));
  const f=t=>{const p=Math.min(1,(t-t0)/800);GL.set('rt',mk(Math.ceil(path.length*p)));if(p<1)GL.ra=requestAnimationFrame(f)};f(t0)},
 fit(pts){GL.fp=pts;if(!GL.ok)return;const b=new maplibregl.LngLatBounds;for(const p of pts)b.extend(p);GL.want=null;const k=GL.pb=padB();GL.map.setPadding({top:k?60:0,bottom:k,left:0,right:0});GL.map.fitBounds(b,{padding:{top:90,bottom:54,left:88,right:40},maxZoom:16.5,pitch:0,bearing:0,duration:slow()?1100:0})}};
