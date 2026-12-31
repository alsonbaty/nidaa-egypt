# اختبارات دالة nidaa_api على Postgres محلي فيه الملف 001_nidaa.sql ودور anon.
# مفتاح التجربة: insert into nidaa.settings values ('server_key_hash', nidaa.hash('test-server-key'));
import psycopg2, json, random, threading
A='0123456789ABCDEFGHJKMNPQRSTVWXYZ'; rid=lambda n:''.join(random.choices(A,k=n))
conn=lambda:psycopg2.connect(host='127.0.0.1',dbname='nd',user='anon',password='x')
db=conn(); db.autocommit=True; K='test-server-key'
def api(a,p,demo=False,key=K,c=None):
    cu=(c or db).cursor(); cu.execute('select public.nidaa_api(%s,%s,%s,%s)',(key,a,json.dumps(p),demo)); return cu.fetchone()[0]
n=bad=0
def ck(name,cond,got=None):
    global n,bad; n+=1
    if not cond: bad+=1; print('FAIL',name,got)
def mk(name='محمد عبد الحميد',lat=31.04,lon=31.38,**k):
    u={'id':rid(16),'secret':'s'*20+rid(20)}; r=api('save',{**u,'nickname':name,'lat':lat,'lon':lon,'visible':True,'invite':(i:=rid(8)),'consent':True,**k}); ck('save '+name,r['ok'],r); return u,i,r
no=lambda r:r['ok'] is False
ck('bad key',no(api('live',{},key='x'))); ck('null key',no(api('live',{},key=None))); ck('unknown',no(api('zz',{}))); ck('null action',no(api(None,{}))); ck('non object',no(api('save',[1])))
for t in ['users','settings','organizers','members','certificates']:
    try: db.cursor().execute('select * from nidaa.'+t); ck('anon reads '+t,False)
    except psycopg2.errors.InsufficientPrivilege: ck('x',True)
try: db.cursor().execute("select nidaa.hash('a')"); ck('anon fn',False)
except psycopg2.errors.InsufficientPrivilege: ck('x',True)
ck('reset',api('demo_reset',{})['ok']); ck('reset twice',api('demo_reset',{})['ok'])
P='data:image/png;base64,iVBORw0KGgo='
u1,i1,r=mk(photo=P); ck('peers',len(r['people'])==6 and all(p['demo'] for p in r['people']),r); k1=r['me']['photo_key']; ck('pk',len(k1)==12); ck('pts',r['me']['points']==20)
ck('photo',api('photos',{'keys':[k1,'zz']})=={'ok':True,'photos':{k1:P}})
u2,i2,r=mk('منى',31.05,31.39,invited_by=i1); ck('sees u1',any(p['nickname']=='محمد عبد الحميد' and p['photo_key']==k1 for p in r['people']))
ck('no ids leak',u1['id'] not in json.dumps(r) and u1['secret'] not in json.dumps(r) and i1 not in json.dumps(r))
ck('invite pts',api('nearby',u1)['me']['breakdown']['invite']==30)
base={**u1,'nickname':'محمد','lat':31.04,'lon':31.38,'visible':True,'invite':i1,'consent':True}
for nm,o in {'consent':{'consent':'true'},'phone':{'nickname':'علي 01012345678'},'arphone':{'nickname':'٠١٠ ١٢٣٤ ٥٦٧٨'},'mail':{'nickname':'a@b.c'},'short':{'nickname':'م'},'nonstr':{'nickname':5},'lat':{'lat':'31'},'latnull':{'lat':None},'far':{'lat':48},'secret':{'secret':'x'*40},'secshort':{'secret':'a'},'id':{'id':'abc'},'demo id':{'id':'DEM0PEER00000001'},'photo svg':{'photo':'data:image/svg+xml;base64,AAAA'},'photo big':{'photo':'data:image/png;base64,'+'A'*40000},'photo inj':{'photo':P+'"onerror'},'invite':{'invite':'1'},'huge':{'why':'x'*70000},'idnull':{'id':None}}.items(): ck('reject '+nm,no(api('save',{**base,**o})))
ck('photo kept',api('save',base)['me']['photo_key']==k1); r=api('save',{**base,'photo':P}); ck('same photo same key',r['me']['photo_key']==k1)
ck('photo off',api('save',{**base,'photo':''})['me']['photo_key']==''); ck('gone',api('photos',{'keys':[k1]})['photos']=={})
api('save',{**base,'visible':False}); ck('hidden',not any(p['nickname']=='محمد' for p in api('nearby',u2)['people'])); api('save',{**base,'nickname':'محمد عبد الحميد'})
far,_,_=mk('أسوان',24.09,32.9); ck('far',not any(p['nickname']=='أسوان' for p in api('nearby',{**u2,'radius_km':50})['people']))
# community
C={'name':'نداء صيدلة المنصورة الجديدة','university':'جامعة المنصورة الجديدة','category':'صيدلة','lat':31.44,'lon':31.68}
ck('unsaved create',no(api('community_create',{'id':rid(16),'secret':'q'*40,**C}))); ck('cat',no(api('community_create',{**u1,**C,'category':'x'})))
r=api('community_create',{**u1,**C}); ck('create',r['ok'] and r['community']['status']=='pending' and r['community']['joined'],r); cid=r['community']['id']
ck('second pending',no(api('community_create',{**u1,**C,'name':'تاني اسم'}))); ck('dup',no(api('community_create',{**u2,**C})))
ck('not listed',all(x['example'] for x in api('communities',{})['items'])); ck('own listed',len(api('communities',u1)['items'])==6); ck('join pending',no(api('join',{**u2,'community':cid})))
pd=api('pending',{}); ck('pending list',[x['kind'] for x in pd['items']]==['كوميونيتي'],pd)
ck('null decision',no(api('decide',{'kind':'كوميونيتي','ref':cid}))); ck('approve',api('decide',{'kind':'كوميونيتي','ref':cid,'decision':'approved'})['ok']); ck('again',api('decide',{'kind':'كوميونيتي','ref':cid,'decision':'rejected'})['ok'] is False)
r=api('join',{**u2,'community':cid}); ck('join',r=={'ok':True,'members':2,'joined':True},r); ck('join twice',api('join',{**u2,'community':cid})['members']==2)
r=api('communities',{'q':'نداء صيدلة المنصورة','category':'صيدلة'}); ck('list',len(r['items'])==1 and r['items'][0]['points']==40 and r['items'][0]['leader']=='محمد عبد الحميد' and not r['items'][0]['joined'] and not r['items'][0]['leader_verified'],r); ck('q',api('communities',{'q':'%zz'})['items']==[])
ck('mine member',api('community_mine',u2)['members']==[]); m=api('community_mine',u1); ck('mine lead',m['my_role']=='lead' and len(m['members'])==2,m); ck('none',api('community_mine',far)['community'] is None)
# ambassador
ap={**u1,'nickname':'محمد عبد الحميد','university':'جامعة المنصورة الجديدة','faculty':'صيدلة','role':'قائد','why':'عاوز أنظم حملات','consent':True}
ck('status none',api('status',u1)['status']=='none'); ck('phone why',no(api('apply',{**ap,'why':'كلمني 010 1234 5678'}))); ck('apply',api('apply',ap)['status']=='pending'); ck('other secret',no(api('status',{**u1,'secret':'z'*40})))
ck('cert early',no(api('certificate_issue',{**u1,'consent':True}))); ck('dec',api('decide',{'kind':'سفير','ref':u1['id'],'decision':'approved'})['ok']); s=api('status',u1); code=s['code']; ck('code',s['campaigns']==0,s)
ck('reapply keeps',api('apply',ap)['status']=='approved'); ck('cert no camp',no(api('certificate_issue',{**u1,'consent':True})))
ck('demo code',no(api('publish',{'code':'DEMO-PHARMA','lat':31,'lon':31}))); ck('demo ok inside',api('publish',{'code':'DEMO-PHARMA','lat':31,'lon':31},True)['ok']); ck('pending org',no(api('publish',{'code':'DEMO-PENDING','lat':31,'lon':31},True))); ck('null code',no(api('publish',{'lat':31,'lon':31})))
r=api('publish',{'code':code,'name':'حملة <b>','type':'جامعة','lat':31.4412,'lon':31.6789,'community':cid}); ck('pub',r['ok'] and r['campaign']['lat']==31.441 and r['campaign']['name']=='حملة b',r); cp=r['campaign']['campaign_id']
ck('move',api('publish',{'code':code,'lat':31.45,'lon':31.67,'community':cid})['campaign']['campaign_id']==cp); ck('bad comm',no(api('publish',{'code':code,'lat':31,'lon':31,'community':'ZZZZZZZZ'}))); ck('no loc',no(api('publish',{'code':code})))
L=[x for x in api('live',{})['campaigns'] if x['id']==cp]; ck('live',len(L)==1 and L[0]['community_name']==C['name'],L)
ck('ci',api('checkin',{'campaign':cp,'donor':u2['id']})=={'ok':True,'count':1}); ck('ci2',api('checkin',{'campaign':cp,'donor':u2['id']})['count']==1); ck('ci bad',no(api('checkin',{'campaign':cp,'donor':'x'}))); ck('ci demo',no(api('checkin',{'campaign':cp,'donor':'DEM0PEER00000001'})))
def par(i):
    c=conn(); c.autocommit=True; api('checkin',{'campaign':cp,'donor':rid(16)},c=c); c.close()
T=[threading.Thread(target=par,args=(i,)) for i in range(24)]; [t.start() for t in T]; [t.join() for t in T]
ck('parallel',api('checkins',{'code':code,'campaign':cp})['count']==25); ck('other org',no(api('checkins',{'code':'DEMO-PHARMA','campaign':cp},True)))
ck('attend pts',api('nearby',u2)['me']['breakdown']['attend']==50); r=api('communities',{})['items'][0]; ck('comm pts',r['points']==40+100+250 and r['leader_verified'],r)
ck('cert consent',no(api('certificate_issue',u1))); z=api('certificate_issue',{**u1,'consent':True}); ck('cert',z['valid'] and z['people']==25 and z['community']==C['name'],z); z2=api('certificate_issue',{**u1,'consent':True}); ck('revoked',api('certificate',{'number':z['number']})['valid'] is False and z2['valid']); ck('cert no',no(api('certificate',{'number':'N-1'})))
ck('end wrong id',no(api('end',{'code':code,'id':'x'}))); ck('end',api('end',{'code':code,'id':cp})['campaign']['status']=='ended'); ck('ended ci',no(api('checkin',{'campaign':cp,'donor':rid(16)})))
# roles, handover
ref=[x['ref'] for x in m['members'] if x['name']=='منى'][0]; ck('role by member',no(api('community_role',{**u2,'ref':ref,'role':'lead'}))); ck('lead leaves',no(api('leave',{**u1,'community':cid})))
ck('org',[x['role'] for x in api('community_role',{**u1,'ref':ref,'role':'organizer'})['members']].count('organizer')==1); ck('badrole',no(api('community_role',{**u1,'ref':ref,'role':'king'}))); r=api('community_role',{**u1,'ref':ref,'role':'lead'}); ck('handover',r['my_role']=='organizer' and r['members']==[],r); ck('new lead',api('community_mine',u2)['my_role']=='lead'); ck('cleave',api('leave',{**u1,'community':cid})['members']==1); api('join',{**u1,'community':cid})
# delete
api('publish',{'code':code,'name':'محمد عبد الحميد بنفسه','lat':31.45,'lon':31.67})
ck('del secret',no(api('delete',{**u1,'secret':'z'*40}))); ck('del',api('delete',u1)=={'ok':True,'deleted':True}); ck('dead code',no(api('publish',{'code':code,'lat':31,'lon':31}))); ck('cert gone',no(api('certificate',{'number':z2['number']})))
json.dump([u1['id'],i1],open('/tmp/del.json','w'))
ck('live gone',not any('محمد' in x['name'] for x in api('live',{})['campaigns'])); ck('del again',no(api('delete',u1)))
r=api('delete',u2); r=api('communities',{})['items'][0]; ck('leaderless',r['leader']=='' and r['members']==0 and r['points']==340,r)
api('demo_reset',{}); ck('real kept',api('nearby',far)['ok'] and len(api('communities',{})['items'])==6)
print(n,'checks',bad,'failed')
