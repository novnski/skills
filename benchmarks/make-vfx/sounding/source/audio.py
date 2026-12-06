"""Seeded stereo plasma score, synthesized directly to a 48 kHz PCM master."""
from pathlib import Path
import json
import subprocess
import wave
import numpy as np

root=Path(__file__).resolve().parents[1]
work=root/".work"
with (work/"stage.csv").open("w") as out:
    subprocess.run([work/"stage",root/"source/scene.ini",work/"cinders.csv"],stdout=out,check=True)
stage=np.genfromtxt(work/"stage.csv",delimiter=",",names=True)
chips=np.genfromtxt(work/"cinders.csv",delimiter=",",names=True)
sr=48000
t=np.arange(456*800)/sr
phase=2*np.pi
rng=np.random.default_rng(19117)
mix=np.zeros((len(t),2))

def read(column):
    return np.interp(t,stage["frame"]/60,stage[column])

def envelope(a,b,x=t):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)

def pulse(start,attack,decay):
    return envelope(start,start+attack)*np.exp(-np.maximum(0,t-start-attack)/decay)

def oscillator(freq):
    return np.sin(phase*np.cumsum(np.broadcast_to(freq,t.shape))/sr)

def band(lo,hi):
    # A whole-shot noise realization avoids periodic block seams.
    f=np.fft.rfftfreq(len(t),1/sr)
    weights=(1-np.exp(-(f/lo)**4))*np.exp(-(f/hi)**4)
    y=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*weights,n=len(t))
    return y/max(1e-9,np.std(y))

def place(signal,pan):
    pan=np.clip(pan,-.96,.96)
    angle=(pan+1)*np.pi/4
    mix[:,0]+=signal*np.cos(angle)
    mix[:,1]+=signal*np.sin(angle)

contact=float(np.interp(.78,stage["time"],stage["frame"]))/60
near=read("plume_distance")
pan=read("plume_pan")*1.65
ret=read("echo_pan")*1.58
source_pressure=1+.2*np.sin(phase*t*.86)+.14*np.sin(phase*t*1.63+.4)
fund=36.71
# A rumbling cavity, under two high, slowly beating magnetic modes.
base=(.125*oscillator(fund+.35*np.sin(2.8*t))+.037*oscillator(2.008*fund))*(.72+.28*np.cos(.81*t))
place(base*(.65+.35*envelope(1.8,4.3)),0)
for i,pan0 in enumerate([-.70,.61]):
    partial=oscillator(146.83+i*1.7+2.2*np.sin(1.3*t+.8*i))
    air=band(145,730)*.047+band(960,3200)*.008
    sliding=envelope(0,contact)*envelope(contact+.18,contact-.05)
    place((partial*.025+air)*source_pressure*(.4+sliding*1.55),pan0)
# First pressure front. The transient has a dry core and a more diffuse stereo tail.
hit=pulse(contact,.006,.28)
boom=oscillator(32+67*np.exp(-np.maximum(0,t-contact)*8.5))
place(.55*hit*boom+.18*pulse(contact+.018,.003,.045)*band(340,6700),-.08)
for side in [-1,1]:
    place((.12*band(42,330)+.055*band(500,1630))*pulse(contact+.039+(side+1)*.028,.065,.62),side*.73)
# Proximity gives the passage its own Doppler arc and stereo motion.
speed=np.gradient(near)*sr
air_freq=126+np.clip(-speed,-9,9)*4+3.4*np.sin(4.2*t)
rush=(1/(.71+.91*near))*envelope(1.64,2.71)*envelope(4.96,3.98)
for side in [-1,1]:
    breath=.19*band(72,585)+.06*band(720,2900)
    throb=.51+.49*np.sin(2.3*t+.42*np.sin(phase*1.84*t))**2
    place(rush*(breath*throb+.095*oscillator(air_freq*(1+.008*side))),pan+.35*side)
place(rush*.13*oscillator(45+10*np.clip(-speed,-3,5)),pan*.65)
# Brittle spall from selected on-screen trajectories. Require temporal separation
# and an interior closest approach, so every transient has a visible world source.
candidates=[]
for ident in np.unique(chips["id"]):
    track=chips[chips["id"]==ident]
    track=track[(track["frame"]>96)&(track["frame"]<270)]
    if len(track)<4:continue
    j=np.argmin(track["distance"])
    q=track[j]
    candidates.append((float(q["distance"]),int(q["frame"]),float(q["pan"]),int(ident)))
cues=[]
for dist,frame,p,ident in sorted(candidates):
    if any(abs(frame-other["frame"])<4 for other in cues):continue
    if len(cues)>=17:break
    at=frame/60
    f=rng.uniform(710,3200)
    tone=oscillator(f*(1-.28*envelope(at,at+.073))+.04*f*np.sin(51*t))
    place((tone*.084*pulse(at,.0013,.028)+.16*band(830,6790)*pulse(at,.0018,.013))/
          (.65+dist*.54),p)
    cues.append({"frame":frame,"id":ident,"pan":round(p,4),"distance":round(dist,4)})
# A low, hollow return travels from the overtaken cap through the waist.
# Widely separated inharmonic partials and delayed reflections keep the
# last image ringing while the same pressure pulse leaves on the opposite pole.
turn=5.26/.84
swell=envelope(4.30,5.18)*envelope(7.90,7.33)
for i,(freq,amp) in enumerate([(54.99,.20),(82.41,.12),(138.59,.075),(226.6,.048),(416.1,.018)]):
    detune=1.2*np.sin(.82*t+i*.77)+freq*.021*(1-envelope(4.65,6.94))
    mode=oscillator(freq+detune)
    arriving=.43+.48*np.exp(-((t-turn-(i-2)*.07)/.58)**2)
    place(mode*amp*swell*arriving,ret*.85+.15*np.sin(t*1.2+i))
place((.22*oscillator(29+34*np.exp(-np.maximum(0,t-turn)*5))+.080*band(45,420))*pulse(turn,.055,.70),ret)
for side in [-1,1]:
    caustic=band(870,3270)*.034+band(115,740)*.050
    place(caustic*swell*(.73+.42*np.sin(2.7*t+.39*side)),ret*.72+side*.33)
# Short, dark stereo reflections, 100% generated from this mix.
dry=mix.copy()
for lag,gain,swap in [(.071,.128,1),(.129,.092,0),(.219,.064,1),(.364,.04,0)]:
    d=round(lag*sr)
    mix[d:]+=gain*(dry[:-d,::-1] if swap else dry[:-d])
mix*= (envelope(0,.055)*envelope(7.6,7.49))[:,None]
mix=np.tanh(mix*1.32)
mix*=.865/np.max(np.abs(mix))
with wave.open(str(work/"mix.wav"),"wb") as out:
    out.setparams((2,2,sr,len(t),"NONE","not compressed"))
    out.writeframes(np.round(mix*32767).astype("<i2").tobytes())
receipt={"sample_rate":sr,"sample_frames":len(t),"first_front_seconds":contact,
         "throat_return_seconds":turn,"peak_linear":float(np.max(np.abs(mix))),
         "stereo_correlation":float(np.corrcoef(mix.T)[0,1]),"fragment_cues":sorted(cues,key=lambda a:a["frame"])}
(root/"receipts/sound-cues.json").write_text(json.dumps(receipt,indent=2)+"\n")
