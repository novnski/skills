"""Synthetic loopback chat service for terminal client exercises."""
import argparse,json
from http.server import BaseHTTPRequestHandler,HTTPServer
from datetime import datetime,timedelta,timezone

def seed(product,review):
    slack=product=='slack'
    names=['Alex Park','Noor Patel','Mika Chen','Jules Ortiz','Renée Lemaire','Yuki 森','Sam Rivera','Kai Bell']
    people=[dict(id='u'+str(i),name=n,role=['Member','Lead','Moderator','Member'][i%4],status=['online','away','online','offline'][i%4]) for i,n in enumerate(names)]
    groups=[dict(id='g'+str(i),name=n) for i,n in enumerate((['Northline Studio','Paper Radio'] if slack else ['Midnight Arcade','Pixel Foundry']))]
    rooms=[];messages=[]
    token='Juniper' if review else 'Marigold'
    for g,group in enumerate(groups):
        topics=(['general','launch','design-crit','field-notes','announcements','Noor Patel','Renée Lemaire'] if slack else ['general','showcase','looking-for-group','mod-notes','announcements','Lounge','Studio'])
        if review:topics[2]='design-crit-archived' if slack else 'looking-for-group-europe'
        if review:topics.extend(['weekend','accessibility','introductions','links','music','screenshots','events','feedback'])
        for n,title in enumerate(topics):
            rid=('z' if review else 'r')+str(g)+'x'+str(n)
            kind=('dm' if slack else 'voice') if n in (5,6) else 'text'
            category=('Direct messages' if slack else 'Voice') if kind!='text' else ('Channels' if slack else ('Community' if n<3 else 'Info' if n<5 else 'Club'))
            room=dict(id=rid,group=group['id'],name=title,kind=kind,category=category,writable=kind!='voice' and n!=4,topic=('Updates from the team' if n==4 else title.replace('-',' ').capitalize()),unread=[],present=['u1','u5'] if kind=='voice' and n==5 else [])
            rooms.append(room)
            if kind=='voice':continue
            def post(text,author=1,parent=None,ping=False,unread=False):
                m=message(messages,rid,text,'u'+str(author),parent,['u0'] if ping else [])
                if unread:room['unread'].append(m['id'])
                return m['id']
            if kind=='dm':
                post('Can you take a look at the second draft?',1 if n==5 else 4)
                post('Yes, after lunch.',0)
                post('Thanks! I left a note about the opening.',1 if n==5 else 4,unread=True)
                continue
            if n==4:
                post('The community room closes at six on Friday.',2,unread=True);continue
            details=['I put the schedule in the shared folder.','The early session is full.','Does anyone have the original artwork?','I do. I can bring it on Tuesday.','The captions are ready for review.','Small change to the evening slot.','Can we keep the long version too?','Yes, both versions are available.','I fixed the opening credits.','The updated file looks good here.','Thanks for checking on mobile.','See you at the next session.']
            for j,line in enumerate(details[:12 if n in (0,1) else 3]):post(line,(j+g+n)%8)
            if n==1:
                root=post(('@Alex Park please confirm the '+token+' handoff for Thursday.\nUse the revised time, 18:30 in the upstairs room. Bring the Japanese captions (日本語) and the long cut.' if g else '@Alex Park please confirm the old handoff for Tuesday.'),4,ping=True,unread=True)
                post('The earlier time is out of date.' if g else 'Keeping the original time.',2,root,unread=True)
                post('I have the captions ready.' if g else 'See you there.',5,root)
                post('Separately, who has the keys?',3,unread=True)
            elif n==0:post('Welcome to '+group['name']+'!',2,unread=True)
    return dict(product=product,me='u0',people=people,groups=groups,rooms=rooms,messages=messages)

def message(messages,room,text,author,parent=None,mentions=None):
    i=len(messages)+1
    m=dict(id='m'+str(i),room=room,author=author,text=text,parent=parent,mentions=mentions or [],time=(datetime(2026,11,17,8,tzinfo=timezone.utc)+timedelta(minutes=i*3)).isoformat())
    messages.append(m)
    return m

class API(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def reply(self,status,value):
        data=json.dumps(value,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def error(self,status,reason):self.reply(status,dict(error=reason))
    def do_GET(self):
        if self.path!='/state':return self.error(404,'Unknown route')
        self.reply(200,self.server.state)
    def do_POST(self):
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<65536:raise ValueError
            body=json.loads(self.rfile.read(n))
            if not isinstance(body,dict):raise ValueError
        except (TypeError,ValueError):return self.error(400,'Expected a JSON object')
        s=self.server.state
        room=next((r for r in s['rooms'] if r['id']==body.get('room')),None)
        if not room:return self.error(404,'Unknown room')
        if self.path=='/read':room['unread']=[];return self.reply(200,room)
        if self.path!='/messages':return self.error(404,'Unknown route')
        if not room['writable']:return self.error(403,'This room is read-only')
        text=body.get('text');parent=body.get('parent')
        if not isinstance(text,str) or not text.strip() or len(text)>2000:return self.error(422,'Write 1 to 2000 characters')
        if parent is not None:
            p=next((m for m in s['messages'] if m['id']==parent and m['room']==room['id']),None)
            if not p:return self.error(422,'Reply target does not belong to this room')
            if s['product']=='slack':parent=p['parent'] or parent
        self.reply(201,message(s['messages'],room['id'],text,s['me'],parent))

def start(product,review=False):
    server=HTTPServer(('127.0.0.1',0),API);server.state=seed(product,review)
    return server
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('product',choices=['slack','discord']);p.add_argument('--case',choices=['default','review'],default='default');args=p.parse_args()
    with start(args.product,args.case=='review') as s:
        print('http://127.0.0.1:'+str(s.server_port),flush=True)
        try:s.serve_forever()
        except KeyboardInterrupt:pass
