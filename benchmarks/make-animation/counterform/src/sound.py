"""All exciters and room taps are synthesized here in stereo on the picture clock."""
from pathlib import Path
import math
import wave
import numpy as np

SR=48000
SPF=2000
FRAMES=320
def score(path):
    mix=np.zeros((SPF*FRAMES,2))
    rng=np.random.default_rng(21861)
    def place(frame,waveform,pan=0):
        offset=round(SPF*frame)
        signal=waveform[:max(0,len(mix)-offset)]
        angle=math.pi/4*(1+pan)
        mix[offset:offset+len(signal)]+=signal[:,None]*[math.cos(angle),math.sin(angle)]
    def stock(frame,span,amp,pan,width=13,bow=False):
        t=np.arange(round(SR*span))/SR
        kernel=np.hanning(width); kernel/=np.linalg.norm(kernel)
        rough=np.convolve(rng.normal(size=len(t)+width-1),kernel,'valid')
        rough-=.65*np.roll(rough,max(1,width//4))
        if bow:
            env=np.sin(np.pi*t/span)**1.1*(.58+.42*np.sin(7+39*t+2*np.sin(10*t))**4)
        else:
            env=(1-np.exp(-t*1900))*np.exp(-5*t/span)
        place(frame,rough*env*amp,pan)
    def body(frame,hz,span,amp,pan=0,attack=.003,decay=5,bend=0,partials=(1,2.04,3.81)):
        t=np.arange(round(SR*span))/SR
        phase=2*np.pi*(hz*t+.065*bend*(1-np.exp(-t/.065)))
        sig=sum(np.sin(ratio*phase+.13*i)*np.exp(-decay*t*(1+.68*i))/(1+i*2.8)
                for i,ratio in enumerate(partials))
        env=(1-np.exp(-t/attack))*np.minimum(1,(span-t)/.04)
        place(frame,amp*env*sig,pan)
    def knuckle(f,hz,g,pan):
        body(f,hz,.48,g,pan,decay=11,bend=hz*.33)
        stock(f+.04,.10,g*.72,pan,8)
    # Wind up. The short bass pattern reappears, tipped over, at the impression.
    stock(.12,.66,.095,-.28,39,True)
    for f,p,g,pan in [(7,196,.11,-.46),(14.5,147,.15,.22),(21,98,.30,-.14),
                        (30.5,220,.19,.41),(36.3,164.8,.14,-.53),(43,110,.24,.17),
                        (53.2,293.7,.15,-.34),(60.6,82.4,.22,.24)]:
        knuckle(f,p,g,pan)
    for i in range(41):
        f=8+i*1.02+rng.uniform(-1.4,1.4)
        stock(f,.049+rng.random()*.09,.074+.085*rng.random(),np.clip(-.68+i*.037,-.8,.77),7+i%14)
    stock(44,.78,.088,.31,21,True)
    # The entrance cuts off the room. A rubbed, corrugated pitch crosses the stereo field.
    t=np.arange(round(2.85*SR))/SR
    phase=np.cumsum(2*np.pi*(87+17*np.sin(1.78*t)+13*t)/SR)
    env=np.sin(np.pi*t/2.85)**.85
    bore=(np.sin(phase)+.29*np.sin(2*phase)+.12*np.sin(3.003*phase))*env
    place(62.5,.128*bore,-.47); place(63.05,.112*bore,.58)
    for i in range(17):
        f=65+i*3.52+.5*np.sin(i*1.1)
        stock(f,.17,.095,(-1)**i*(.62-i*.012),18+i%7)
        body(f+.23,196+49*(i%3),.37,.052,(-1)**i*.37,decay=11,bend=-27)
    stock(115,.50,.12,.23,30,True)
    body(127.8,73.42,1.15,.33,-.05,decay=3.9,bend=23,partials=(1,2,2.99))
    stock(128,.25,.135,-.04,30)
    # Fifteen ink-bearing lamellae: opening scratch, then the taller pitches found on arrival.
    for j in range(15):
        f=145+j*.61
        stock(f,.18,.093,-.71+j*.10,13+j%8)
        body(f+.3,147*2**(j/12),.37,.059,-.55+j*.077,decay=13,bend=-18)
    for f,h,pan in [(166,146.8,-.4),(174.5,220,.24),(183,293.7,-.22)]:
        body(f,h,.83,.14,pan,attack=.024,decay=3.9,partials=(1,1.502,2.003))
    stock(173,.68,.10,.13,32,True)
    # Registration: comb teeth stop, three coincident partials resolve into a sustained fifth.
    body(198,146.83,1.40,.225,-.11,decay=3,partials=(1,1.5,2))
    body(198.14,440,1.07,.096,.28,decay=3.8,partials=(1,2,3.01))
    stock(198,.073,.11,-.05,8)
    for j in range(8):
        f=210+(j**1.12)*1.78
        body(f,448*.902**j,.34,.093,.70-.17*j,decay=14,bend=-12)
        stock(f,.095,.065,.70-.17*j,11)
    # Tendon tugs land before the wider concertina return. Finish with a low dry imprint.
    for f,h,g,pan in [(228,277,.185,.58),(233.2,220,.15,.42),(239,147,.21,.24),
                        (247.8,98,.32,.03),(253,196,.18,-.40),(260,146.8,.22,.22),
                        (267.6,73.42,.32,-.12),(278.2,220,.13,.42)]:
        knuckle(f,h,g,pan)
    for j in range(24):
        f=236+j*1.38+rng.uniform(-.45,.45)
        stock(f,.15,.087+.047*rng.random(),.62-j*.046,8+j%13)
    for f,h,pan,g in [(270,146.8,-.13,.19),(280,220.,.31,.15),(292,110,-.34,.14),(303,146.8,.12,.095)]:
        body(f,h,1.23,g,pan,attack=.015,decay=3.7,bend=-8,partials=(1,2.007,3.013))
        stock(f+.14,.30,.61*g,pan,34,True)
    stock(292,.56,.072,.28,26,True)
    knuckle(307.6,196,.18,.26)
    dry=mix.copy()
    for sec,g in [(.012,.114),(.024,.092),(.047,.045),(.081,.022)]:
        n=round(sec*SR);mix[n:]+=g*dry[:-n,::-1]
    mix=np.tanh(mix*1.13)
    mix*=.845/np.abs(mix).max()
    mix[-4800:]*=np.linspace(1,0,4800)[:,None]
    with wave.open(str(path),'wb') as dest:
        dest.setparams((2,2,SR,0,'NONE','PCM'))
        dest.writeframes(np.rint(mix*32767).astype('<i2').tobytes())
