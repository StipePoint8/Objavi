"""Local-only HTTP integration checks. Uses the Sites development sign-in.
Runs against localhost; creates uniquely named fixtures and removes only those fixtures.
No external advertising, contacts, messages or payment calls are made.
"""
import concurrent.futures, http.cookiejar, json, pathlib, sqlite3, urllib.request, urllib.error, uuid
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE='http://localhost:3000'
jar=http.cookiejar.CookieJar()
sign_in=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
with sign_in.open(BASE+'/signin-with-chatgpt?return_to=/api/studio',timeout=40) as response:
    assert response.status==200
COOKIE='; '.join(c.name+'='+c.value for c in jar)
assert COOKIE, 'Start the local demo with npm run demo first.'
prefix='qa-'+uuid.uuid4().hex[:10]
tracked={k:set() for k in ['appointments','imports','drafts','media','campaigns','campaign_reports','audience_plans','opportunities','services','staff']}
passed=[]
def call(action=None,payload=None,path='/api/studio',auth=True,origin=BASE,raw=None,headers=None):
    h={'Origin':origin}
    if auth:h['Cookie']=COOKIE
    if raw is None and action is not None:raw=json.dumps({'action':action,'payload':payload or {}}).encode();h['Content-Type']='application/json'
    if headers:h.update(headers)
    req=urllib.request.Request(BASE+path,data=raw,headers=h)
    try:
        with urllib.request.urlopen(req,timeout=40) as r: status=r.status;body=r.read()
    except urllib.error.HTTPError as e:status=e.code;body=e.read()
    try:body=json.loads(body)
    except (ValueError,UnicodeDecodeError):pass
    return status,body
def check(label,truth):
    assert truth,label
    passed.append(label)
def post(action,payload,expected=200):
    status,r=call(action,payload)
    assert status==expected,(action,status,r)
    return r
def remember(table,ident):tracked[table].add(ident);return ident
local=list((ROOT/'.wrangler/state/v3/d1/miniflare-D1DatabaseObject').glob('*.sqlite'))
DB=next(p for p in local if sqlite3.connect(p).execute("select 1 from sqlite_master where name='salons'").fetchone())
other=prefix+'-other';other_service=other+'-service';other_media=other+'-media'
try:
    status,d=call();check('Authenticated snapshot',status==200)
    check('Unauthenticated API denied',call(auth=False)[0]==401)
    check('Cross-origin mutation denied',call('createCampaign',{},origin='https://untrusted.example')[0]==403)
    check('Malformed JSON rejected',call(raw=b'{bad',headers={'Content-Type':'application/json'})[0]==400)
    check('Unbounded JSON rejected',call(raw=b'a'*700001,headers={'Content-Type':'application/json'})[0]==413)
    service=next(s for s in d['services'] if s['category']=='nails')
    worker=next(s for s in d['staff'] if s['category'] in ['nails','all'])
    hair=next(s for s in d['staff'] if s['category']=='hair')
    base={'client':prefix,'phone':'','serviceId':service['id'],'staffId':worker['id'],'date':'2030-06-10','start':'09:00'}
    aid=remember('appointments',prefix+'-appointment')
    r=post('createAppointment',{**base,'id':aid,'end':'09:15'});check('Appointment saved',r['result']['id']==aid)
    check('Caller cannot shorten the service duration',next(a for a in r['data']['appointments'] if a['id']==aid)['end']==540+service['duration'])
    post('createAppointment',{**base,'id':aid});check('Retry does not duplicate',len([a for a in call()[1]['appointments'] if a['id']==aid])==1)
    conflict=remember('appointments',prefix+'-conflict');post('createAppointment',{**base,'id':conflict},409)
    check('Conflicting creation rolls back appointment',not any(a['id']==conflict for a in call()[1]['appointments']))
    post('createAppointment',{**base,'id':prefix+'-bad','date':'2030-02-30'},400)
    post('createAppointment',{**base,'staffId':hair['id']},400)
    post('createAppointment',{**base,'start':'09:01'},400);check('Invalid date, worker and time rejected',True)
    ids=[remember('appointments',prefix+'-race'+str(i)) for i in range(2)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        statuses=list(pool.map(lambda ident:call('createAppointment',{**base,'id':ident,'date':'2030-06-11'})[0],ids))
    check('Concurrent last-slot race has one winner',sorted(statuses)==[200,409])
    winner=next(a['id'] for a in call()[1]['appointments'] if a['id'] in ids)
    post('updateAppointment',{'id':winner,'date':base['date'],'start':'09:00'},409)
    check('Failed move retains original time',next(a for a in call()[1]['appointments'] if a['id']==winner)['date']=='2030-06-11')
    post('updateAppointment',{'id':aid,'status':'cancelled'})
    post('createAppointment',{**base,'id':conflict});check('Cancellation frees occupied time',True)
    post('updateAppointment',{'id':conflict,'status':'attended'});check('Attendance persists',next(a for a in call()[1]['appointments'] if a['id']==conflict)['status']=='attended')
    preview=remember('appointments',prefix+'-preview');post('createAppointment',{**base,'id':preview,'date':'2030-06-12','preview':True})
    check('Booking preview is excluded from real results',next(a for a in call()[1]['appointments'] if a['id']==preview)['demo']==1)
    post('createAppointment',{**base,'date':'2021-01-01','preview':True},400)
    header='datum,pocetak,kraj,klijent,telefon,usluga,djelatnik\n'
    csv=header+f'2030-06-13,09:00,10:00,{prefix},,{service["name"]},{worker["name"]}'
    r=post('stageImport',{'csv':csv});bid=remember('imports',r['result']['id']);remember('appointments',bid+'-0')
    post('commitImport',{'id':bid},400)
    post('saveImport',{'id':bid,'rows':[None]},400)
    records=next(b for b in r['data']['imports'] if b['id']==bid)['rows'];records[0]['reviewed']=True
    post('saveImport',{'id':bid,'rows':records});post('commitImport',{'id':bid});post('commitImport',{'id':bid})
    check('Reviewed CSV import is idempotent',len([a for a in call()[1]['appointments'] if a['id']==bid+'-0'])==1)
    r=post('stageImport',{'csv':header+f'2030-06-14,09:00,,{prefix},,{service["name"]},{worker["name"]}'});bid2=remember('imports',r['result']['id'])
    records=next(b for b in r['data']['imports'] if b['id']==bid2)['rows'];records[0]['reviewed']=True
    post('saveImport',{'id':bid2,'rows':records});post('commitImport',{'id':bid2},400);check('Unknown imported end time cannot be guessed',True)
    raw=(ROOT/'public/images/manicure-demo.png').read_bytes()
    check('Upload permission required',call(path='/api/upload',raw=raw)[0]==400)
    check('Unrecognized file rejected',call(path='/api/upload',raw=b'not-a-picture-here',headers={'x-media-permission':'confirmed'})[0]==400)
    status,r=call(path='/api/upload',raw=raw,headers={'x-media-permission':'confirmed','x-file-name':prefix+'.png'})
    mid=remember('media',r.get('id',''));check('Media upload succeeds',status==201)
    check('Original media bytes preserved',call(path='/api/media/'+mid)[1]==raw)
    check('Media requires sign-in',call(path='/api/media/'+mid,auth=False)[0]==401)
    check('Unknown media not exposed',call(path='/api/media/does-not-exist')[0]==404)
    r=post('createDraft',{'mediaId':mid,'serviceId':service['id']});did=remember('drafts',r['result']['id'])
    post('saveDraft',{'id':did,'title':'Test title','caption':'Test caption','layout':'minimal','status':'ready','scheduledFor':''})
    check('Editable content saved',next(x for x in call()[1]['drafts'] if x['id']==did)['status']=='ready')
    r=post('createCampaign',{'serviceId':service['id'],'area':prefix,'budget':15000,'startDate':'2026-09-01','endDate':'2026-09-08'})
    cid=remember('campaigns',next(c['id'] for c in r['data']['campaigns'] if c['area']==prefix))
    check('Campaign remains an uncharged draft',next(c for c in r['data']['campaigns'] if c['id']==cid)['status']=='draft' and not r['data']['capabilities']['advertising'])
    post('createCampaign',{'serviceId':service['id'],'area':prefix,'budget':-1,'startDate':'2026-09-01','endDate':'2026-09-08'},400)
    r=post('saveAudiencePlan',{'serviceId':service['id'],'title':prefix,'area':'Zagreb','approach':'occasion','reason':'Test: contextual need, no personal inference.','hypothesis':'Measure attended appointments with source.','offer':'Actual service, confirmed price.'});pid=remember('audience_plans',r['result']['id'])
    check('Audience rationale saved',any(a['id']==pid for a in call()[1]['audiencePlans']))
    prospect={'name':prefix,'kind':'partner','sourceUrl':'https://example.com/'+prefix,'evidence':'Fictional local test fixture 2026-09-08','reason':'Test partner','permission':'research','permissionNote':'','message':'','status':'saved'}
    r=post('saveOpportunity',prospect);oid=remember('opportunities',r['result']['id'])
    post('saveOpportunity',{**prospect,'id':oid,'status':'contacted'},400)
    post('saveOpportunity',{**prospect,'id':oid,'permission':'invited','permissionNote':'Fictional invitation test','status':'contacted','message':'Draft only'})
    check('Permission-gated opportunity persists',next(o for o in call()[1]['opportunities'] if o['id']==oid)['status']=='contacted')
    post('saveOpportunity',prospect,409)
    post('saveOpportunity',{**prospect,'id':oid,'status':'do_not_contact'})
    post('saveOpportunity',{**prospect,'id':oid},400);check('Do-not-contact cannot be casually reactivated',True)
    rp={'campaignId':cid,'startDate':'2026-09-01','endDate':'2026-09-08','spend':10000,'reach':1000,'impressions':2000,'clicks':100,'inquiries':None,'bookings':8,'attended':5,'value':17500,'sourceNote':'Fictional QA fixture; no real advertising results.'}
    r=post('saveCampaignReport',rp);rid=remember('campaign_reports',next(x['id'] for x in r['data']['reports'] if x['campaignId']==cid))
    post('saveCampaignReport',{**rp,'spend':12000});saved=next(x for x in call()[1]['reports'] if x['campaignId']==cid)
    check('Report update avoids duplicate totals and preserves unknowns',saved['id']==rid and saved['spend']==12000 and saved['inquiries'] is None)
    post('saveCampaignReport',{**rp,'attended':9},400)
    post('saveCampaignReport',{**rp,'reach':3000},400)
    post('saveCampaignReport',{**rp,'endDate':'2030-01-01'},400);check('Inconsistent or future analytics rejected',True)
    with sqlite3.connect(DB) as c:
        c.execute('INSERT INTO salons(id,owner_id,name,owner_name,city,seeded) VALUES(?,?,?,?,?,1)',(other,other,'QA Other','QA','Zagreb'))
        c.execute('INSERT INTO services(id,salon_id,name,price,duration,category) VALUES(?,?,?,?,?,?)',(other_service,other,'Other',1000,60,'nails'))
        c.execute('INSERT INTO media(id,salon_id,name,mime,size,storage_key,created_at) VALUES(?,?,?,?,?,?,?)',(other_media,other,'Other','image/png',1,'unused','2026-09-08'))
    check('Other tenant media denied',call(path='/api/media/'+other_media)[0]==404)
    post('saveService',{'id':other_service,'name':'Forbidden','price':100,'duration':60},404)
    check('Other tenant records absent from snapshot',all(s['id']!=other_service for s in call()[1]['services']))
    print(json.dumps({'passed':len(passed),'checks':passed},indent=2))
finally:
    # Remove only explicitly tracked fixtures, never user-created records.
    with sqlite3.connect(DB,timeout=30) as c:
        for ident in tracked['appointments']:c.execute('DELETE FROM occupancy WHERE appointment_id=?',(ident,))
        for table in ['campaign_reports','audience_plans','opportunities','drafts','appointments','imports','campaigns','media','services','staff']:
            for ident in tracked[table]:c.execute('DELETE FROM '+table+' WHERE id=?',(ident,))
        c.execute('DELETE FROM media WHERE id=?',(other_media,));c.execute('DELETE FROM services WHERE id=?',(other_service,));c.execute('DELETE FROM salons WHERE id=?',(other,))
