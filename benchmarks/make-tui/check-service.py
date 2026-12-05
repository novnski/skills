import sys,json,threading,urllib.request as u,urllib.error as err
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'service'))
from server import start
for k in ['slack','discord']:
 for review in [False,True]:
  with start(k,review) as s:
   threading.Thread(target=s.serve_forever,daemon=True).start()
   def call(path='/state',data=None,status=200):
    req=u.Request('http://127.0.0.1:'+str(s.server_port)+path,None if data is None else json.dumps(data).encode(),{'Content-Type':'application/json'})
    try:r=u.urlopen(req,timeout=2)
    except err.HTTPError as e:r=e
    assert r.status==status;return json.load(r)
   st=call();m=next(m for m in st['messages'] if 'handoff for Thursday' in m['text']);r=m['room'];bad=next(x['id'] for x in st['rooms'] if x['name']=='announcements')
   call('/messages',dict(room=bad,text='no'),403);call('/messages',dict(room=r,text='no',parent='missing'),422)
   assert call()==st
   reply=call('/messages',dict(room=r,text='Café ✓',parent=m['id']),201)
   assert call()['messages'][-1]==reply and reply['parent']==m['id']
   assert call('/read',dict(room=r))['unread']==[]
   s.shutdown();print(k,review,len(st['rooms']),len(st['messages']),r,m['id'],'OK')
