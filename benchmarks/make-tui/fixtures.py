from pathlib import Path as P
from email.message import EmailMessage
from email.policy import SMTP
from email.utils import format_datetime
from datetime import datetime,timezone,timedelta
import math,json,csv,sys
d=P(sys.argv[1] if len(sys.argv)>1 else 'fixtures/data')
d.mkdir(parents=True,exist_ok=False)
def stock(name,rows):
 with (d/name).open('w',newline='',encoding='utf-8') as f:
  w=csv.writer(f);w.writerow(['sku','name','quantity']);w.writerows(rows)
before=[('001','Canvas roll',8),('A-22','Café cups, blue',120),('B-02','Tea towels',4),('L-98','Desk lamp',0),('R-07','Rivets',15000),('T-44','東京 notebook',18)]
after=[('T-44','東京 notebook',24),('R-07','Rivets',12100),('N-90','New stand',0),('A-22','Café cups, blue',92),('001','Canvas roll',8),('W-10','Wool throw',31)]
stock('before.csv',before);stock('after.csv',after);stock('same.csv',before[::-1])
stock('duplicate.csv',after+[('001','Different roll',17)])
stock('negative.csv',[('bad','Invalid',-5)])
stock('late.csv',[(str(i),'Supply '+str(i),i*2) for i in range(1,501)])
stock('late-new.csv',[(str(i),'Supply '+str(i),i*2+int(i==500)) for i in range(1,501)])
def gpx(name,segments):
 text='<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Trail fixture" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Col du Verre · East traverse</name>\n'
 for seg in segments:
  text+='<trkseg>\n'
  for lat,lon,h in seg:
   text+=f'<trkpt lat="{lat:.8f}" lon="{lon:.8f}">'+('' if h is None else f'<ele>{h}</ele>')+'</trkpt>\n'
  text+='</trkseg>\n'
 (d/name).write_text(text+'</trk></gpx>\n')
def facts(segments):
 dist=up=down=0
 for seg in segments:
  for a,b in zip(seg,seg[1:]):
   x,y=map(math.radians,a[:2]);u,v=map(math.radians,b[:2])
   h=math.sin((u-x)/2)**2+math.cos(x)*math.cos(u)*math.sin((v-y)/2)**2
   dist+=12742000*math.asin(math.sqrt(h))
   if a[2] is not None and b[2] is not None:
    up+=max(0,b[2]-a[2]);down+=max(0,a[2]-b[2])
 return dict(distance_m=dist,ascent_m=up,descent_m=down,points=sum(map(len,segments)))
simple=[[(0,j*.01,h) for j,h in enumerate([100,160,130,205,180])],[(0,1+j*.01,h) for j,h in enumerate([10,55,45,60])]]
rich=[]
for k,anchors in enumerate([[410,460,620,615,812,910,780,810,640],[590,695,685,820,975,899,755,660,610]]):
 seg=[];lon=6.1+k*.7
 for j in range(81):
  a=min(j//10,7);t=(j-a*10)/10
  h=round(anchors[a]*(1-t)+anchors[a+1]*t+7*math.sin(j*.86))
  lon+=.0004 if j<43 else .0012
  seg.append((round(45.2+k*.12+j*.00032,8),round(lon,8),h))
 rich.append(seg)
gpx('ridge.gpx',rich);gpx('gap.gpx',simple)
gpx('missing.gpx',[[(0,0,50),(0,.01,None),(0,.02,200),(0,.03,210)]])
gpx('flat.gpx',[[(1,0,22),(1,.01,22)]])
gpx('empty.gpx',[]);(d/'broken.gpx').write_text('<gpx><trk>')
mail=d/'inbox';mail.mkdir();(d/'empty').mkdir()
for n in range(1,39):
 m=EmailMessage(policy=SMTP)
 m['From']=['Luc Martin <luc@example.invalid>','Ana Ionescu <ana@example.invalid>','Studio Desk <desk@example.invalid>'][n%3]
 m['To']='Renée <renee@example.invalid>'
 m['Date']=format_datetime(datetime(2026,10,3,8,0,tzinfo=timezone.utc)+timedelta(minutes=n*39))
 m['Message-ID']=f'<note-{n:03}@example.invalid>'
 m['Subject']=['Delivery window','Type specimen proofs','Studio booking','Paper stock','Courier update'][n%5]
 body=f'Hello Renée,\n\nThe studio reference is BATCH-{n:03}. Please check the attached schedule before Thursday.\n\nStudio desk'
 if n in (7,32):
  m.replace_header('Subject','Quartz · Café reopening')
  body='Hello Renée,\n\n'+('The revised delivery is Thursday.' if n==32 else 'The original delivery was Tuesday.')+'\n\n'+'\n'.join(f'Item {j:02} — Vérifier la livraison à 東京.' for j in range(1,38))+f'\n\nClosing reference LANTERN-{n:03}.'
 m.set_content(body,cte='base64' if n%2==0 else 'quoted-printable')
 if n in (7,32):
  m.add_alternative('<html><body>Alternate rendering of this note.</body></html>',subtype='html')
  m.add_attachment(b'ATTACHMENT ONLY',maintype='application',subtype='octet-stream',filename='notes.bin')
 (mail/f'letter {n:03}.eml').write_bytes(m.as_bytes())
(d/'expected.json').write_text(json.dumps(dict(ridge=facts(rich),gap=facts(simple),stock=dict(added=['N-90','W-10'],removed=['B-02','L-98'],changed={'A-22':-28,'R-07':-2900,'T-44':6},unchanged=['001']),mail=dict(count=38,quartz=[7,32],target=32)),indent=2))
