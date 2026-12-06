// Use Chromium's debugging pipe and a private profile, with software video decode.
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const executable = process.env.HEADLESS_SHELL;
if (!executable) throw new Error('Set HEADLESS_SHELL to the dedicated Chromium headless shell executable.');
const tmp = path.join(root, '.work', 'tmp');
await fs.mkdir(tmp, { recursive: true });
const profile = await fs.mkdtemp(path.join(tmp, 'headless-'));
const flags = ['--mute-audio','--disable-component-update','--headless', '--disable-gpu', '--disable-software-rasterizer',
  '--disable-accelerated-video-decode', '--disable-accelerated-video-encode', '--disable-webgl',
  '--disable-accelerated-2d-canvas', '--disable-background-networking', '--disable-threaded-animation',
  '--disable-threaded-scrolling', '--video-threads=2', '--num-raster-threads=1', '--renderer-process-limit=1',
  '--use-mock-keychain', '--no-first-run', '--no-sandbox', '--autoplay-policy=no-user-gesture-required',
  '--remote-debugging-pipe', '--hide-scrollbars', '--window-size=1920,1080',
  '--user-data-dir=' + profile, 'about:blank'];
const app = spawn(executable, flags, { cwd:root, env:{...process.env, TMPDIR:tmp, XDG_CACHE_HOME:tmp, XDG_CONFIG_HOME:tmp},
  stdio:['ignore','ignore','pipe','pipe','pipe'] });
const pending = new Map();
let id = 0, buffer = '', log = '';
app.stderr.on('data', chunk => { log += chunk; });
app.stdio[4].setEncoding('utf8');
app.stdio[4].on('data', chunk => {
  buffer += chunk;
  let delimiter;
  while ((delimiter = buffer.indexOf('\0')) >= 0) {
    const result = JSON.parse(buffer.slice(0, delimiter));
    buffer = buffer.slice(delimiter + 1);
    if (pending.has(result.id)) pending.get(result.id)(result);
  }
});
function request(method, params = {}, sessionId) {
  const key = ++id;
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => {pending.delete(key);reject(Error('Timeout '+method));}, 16000);
    pending.set(key, msg => {
      clearTimeout(timer); pending.delete(key);
      if (msg.error) reject(Error(JSON.stringify(msg.error))); else resolve(msg.result);
    });
    app.stdio[3].write(JSON.stringify({id:key,method,params,sessionId})+'\0');
  });
}
try {
  const version = await request('Browser.getVersion');
  const {targetInfos} = await request('Target.getTargets');
  const {sessionId} = await request('Target.attachToTarget', {targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true});
  const page = (method,params) => request(method,params,sessionId);
  const js = async expression => {
    const reply = await page('Runtime.evaluate', {expression,awaitPromise:true,returnByValue:true});
    if (reply.exceptionDetails) throw Error(JSON.stringify(reply.exceptionDetails));
    return reply.result.value;
  };
  const proofs=process.argv.includes('--proofs');
  const cuts=proofs?[['passage-before',21],['passage-after',21],['return-before',81],['return-after',81]]:[['Sounding',456]];
  await page('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,mobile:false,deviceScaleFactor:1});
  await page('Page.navigate',{url:pathToFileURL(path.join(root,'preview.html')).href});
  for(let i=0;i<60&&!await js('!!document.querySelector("video")');i++)
    await new Promise(r=>setTimeout(r,35));
  const results=[];
  for(const [cut,frames] of cuts){
    const src=pathToFileURL(path.join(root,proofs?'proofs':'',cut+'.mp4')).href;
    await js(`(async()=>{
      const v=document.querySelector('video');v.pause();v.src=${JSON.stringify(src)};v.load();
      if(v.readyState<2)await new Promise((ok,no)=>{v.addEventListener('loadeddata',ok,{once:true});v.onerror=()=>no(Error(v.error?.message))});
    })()`);
    const result=await js(`(async()=>{
      const v=document.querySelector('video');let callbacks=0,first=null,last=null;
      const sample=(_,m)=>{callbacks++;first??=m.mediaTime;last=m.mediaTime;if(!v.ended)v.requestVideoFrameCallback(sample)};
      v.requestVideoFrameCallback(sample);
      const done=new Promise((ok,no)=>{v.addEventListener('ended',ok,{once:true});v.onerror=()=>no(Error(v.error?.message))});
      await v.play();await done;
      const b=v.getBoundingClientRect(),q=v.getVideoPlaybackQuality();
      return {ended:v.ended,duration:v.duration,pixels:[v.videoWidth,v.videoHeight],gate:[b.x,b.y,b.width,b.height],
        controls:v.controls,bodyText:document.body.innerText,callbacks,first,last,
        decoded:v.webkitDecodedFrameCount,total:q.totalVideoFrames,dropped:q.droppedVideoFrames,
        decodedAudioBytes:v.webkitAudioDecodedByteCount,mutedElement:v.muted};
    })()`);
    if(!result.ended||result.controls||result.bodyText.trim()||result.gate.join()!=='0,0,1920,1080'||
       result.pixels.join()!=='1920,1080'||Math.abs(result.duration-frames/60)>.002||result.callbacks<3||
       result.decodedAudioBytes<=0)throw Error(JSON.stringify(result));
    results.push({cut,...result});
  }
  if(!proofs){
    const key=async(key,code)=>{
      await page('Input.dispatchKeyEvent',{type:'keyDown',key,code});
      await page('Input.dispatchKeyEvent',{type:'keyUp',key,code});
    };
    await key('r','KeyR');
    if(!await js('!document.querySelector("video").paused && document.querySelector("video").currentTime<.5'))throw Error('Replay failed');
    await key(' ','Space');
    if(!await js('document.querySelector("video").paused'))throw Error('Pause failed');
    await page('Input.dispatchMouseEvent',{type:'mousePressed',x:944,y:505,button:'left',clickCount:1});
    await page('Input.dispatchMouseEvent',{type:'mouseReleased',x:944,y:505,button:'left',clickCount:1});
    if(await js('document.querySelector("video").paused'))throw Error('Click failed');
    for(const frame of [129,455]){
      await js(`(async()=>{const v=document.querySelector('video');v.pause();const seek=new Promise(r=>v.addEventListener('seeked',r,{once:true}));
        v.currentTime=(${frame}+.35)/60;await seek;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()`);
      const {data}=await page('Page.captureScreenshot',{format:'png',fromSurface:true});
      await fs.writeFile(path.join(root,'passes','playback-'+frame+'.png'),Buffer.from(data,'base64'));
    }
  }
  await fs.writeFile(path.join(root,'receipts',proofs?'proof-playback.json':'browser.json'),
    JSON.stringify({product:version.product,flags,results,interactionChecked:!proofs},null,2)+'\n');
  console.log(JSON.stringify(results));
}finally{
  app.kill('SIGTERM');
  await fs.writeFile(path.join(root,'.work','browser.log'),log);
}
