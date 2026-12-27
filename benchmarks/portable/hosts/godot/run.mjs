// GODOT_CPP=/path/to/godot-cpp GODOT=godot node run.mjs INPUT OUTPUT [SKILL_DIR]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(fileURLToPath(import.meta.url));
const { GODOT = 'godot', GODOT_CPP, GODOT_BUILD, GODOT_XVFB } = process.env;
const [inputArg, outputArg, skillArg] = process.argv.slice(2);
if (!GODOT_CPP || !inputArg || !outputArg) {
  throw Error('Usage: GODOT_CPP=... GODOT=... node run.mjs INPUT OUTPUT [SKILL_DIR]');
}
const input = resolve(inputArg);
const output = resolve(outputArg);
const skill = resolve(skillArg ?? join(source, '../../../../skills/portable-3d'));
const sidecar = readFileSync(join(input, 'mobile.json'));
const spec = JSON.parse(sidecar);
const hash = createHash('sha256').update(readFileSync(join(input, 'mobile.glb'))).digest('hex');
if (spec.version !== 1 || hash !== spec.sha256) throw Error('Stale GLB or sidecar');
const integer = v => Number.isInteger(v) && v >= -1 && v <= 0x7fffffff;
if (spec.names.length < 2 || !spec.names.every(v => typeof v === 'string')
    || !spec.parents.every(integer) || !spec.tracks.every(integer)
    || ![spec.rest, spec.times, spec.values].every(a => a.every(Number.isFinite))
    || !spec.captureIndices.every((v, i, a) => integer(v) && v > (a[i - 1] ?? -1) && v < spec.samples.length)
    || !spec.samples.length || !spec.samples.every(s => Number.isFinite(s.seconds) && typeof s.loop === 'boolean')) {
  throw Error('Invalid fixture arrays or schedule');
}
const capture = GODOT_XVFB === '1';
if (capture && process.platform !== 'linux') throw Error('Xvfb capture requires Linux');
const images = [...spec.captureIndices.map((_, i) => `frame-${i}.png`), 'narrow.png'];
if (['result.json', ...images].some(file => existsSync(join(output, file)))) {
  throw Error('Use a fresh output directory');
}
mkdirSync(output, { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'godot-pose-'));
const build = GODOT_BUILD ? resolve(GODOT_BUILD) : join(work, 'build');
const project = join(work, 'project');
const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
const run = (tool, args, options = {}) => execFileSync(tool, args, { env, stdio: 'inherit', ...options });
try {
  run('cmake', ['-S', source, '-B', build, '-DCMAKE_BUILD_TYPE=Release',
    '-DGODOT_CPP=' + resolve(GODOT_CPP), '-DPOSE_SKILL=' + skill]);
  run('cmake', ['--build', build, '--config', 'Release', '--parallel', '3']);
  mkdirSync(join(project, '.godot'), { recursive: true });
  const library = process.platform === 'darwin' ? 'libpose.dylib' : 'libpose.so';
  copyFileSync(join(build, 'bin', library), join(project, library));
  copyFileSync(join(source, 'replay.gd'), join(project, 'replay.gd'));
  writeFileSync(join(project, 'project.godot'), `config_version=5
[application]
config/name="Pose replay"
[display]
window/size/viewport_width=960
window/size/viewport_height=600
[rendering]
renderer/rendering_method="gl_compatibility"
`);
  writeFileSync(join(project, 'pose.gdextension'), `[configuration]
entry_symbol="pose_init"
compatibility_minimum="4.8"
[libraries]
macos="res://libpose.dylib"
linux="res://libpose.so"
`);
  writeFileSync(join(project, '.godot/extension_list.cfg'), 'res://pose.gdextension\n');
  const args = ['--path', project, '--log-file', join(output, 'godot.log'),
    '--script', 'res://replay.gd', '--', input, work, capture ? 'capture' : 'numeric'];
  const options = { timeout: 60000, env: { ...env, HOME: work, XDG_DATA_HOME: work, XDG_CONFIG_HOME: work, XDG_CACHE_HOME: work } };
  if (capture) {
    run('xvfb-run', ['-a', GODOT, '--display-driver', 'x11', '--audio-driver', 'Dummy',
      '--rendering-method', 'gl_compatibility', ...args], options);
  } else {
    run(GODOT, ['--headless', ...args], options);
  }
  const log = readFileSync(join(output, 'godot.log'), 'utf8');
  if (/^(?:SCRIPT )?ERROR:/m.test(log)) throw Error('Godot reported errors, see godot.log');
  const { samples, ...stats } = JSON.parse(readFileSync(join(work, 'result.json'), 'utf8'));
  const complete = row => row.length === spec.names.length * 16 && row.every(Number.isFinite);
  if (samples.length !== spec.samples.length || !samples.every(p => complete(p.local) && complete(p.world))
      || stats.frames !== (capture ? spec.captureIndices.length : 0)) throw Error('Incomplete replay');
  if (capture) {
    const intervals = stats.render.intervalsUsec;
    if (intervals.length !== 120 || !intervals.every(us => Number.isFinite(us) && us > 0)
        || intervals.reduce((a, b) => a + b, 0) !== stats.render.totalUsec) throw Error('Incomplete render timing');
    for (const file of images) copyFileSync(join(work, file), join(output, file), constants.COPYFILE_EXCL);
  }
  writeFileSync(join(output, 'result.json'), JSON.stringify({
    ...stats, samples, sourceSha256:hash, sidecarSha256:createHash('sha256').update(sidecar).digest('hex')
  }) + '\n', {flag: 'wx'});
  console.log(JSON.stringify(stats));
} finally {
  rmSync(work, { recursive: true, force: true });
}
