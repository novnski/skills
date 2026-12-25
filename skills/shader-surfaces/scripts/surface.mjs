export function localPoint(event, rect) {
  if (!event || rect.width <= 0 || rect.height <= 0) return null;
  const u = (event.clientX - rect.left) / rect.width;
  const v = (event.clientY - rect.top) / rect.height;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [u, v] : null;
}

export const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
}`;

export const fragment = `#version 300 es
precision highp float;
uniform sampler2D plate;
uniform vec2 extent, pointer, anchor;
uniform float phase, strength;
uniform vec2 lightSlope;
uniform int viewMode;
in vec2 uv;
out vec4 color;

float radiusAt(vec2 at) {
  return length((at - pointer) * extent / min(extent.x, extent.y));
}
float maskAt(vec2 at) {
  return 1.0 - smoothstep(0.0, 0.23, radiusAt(at));
}
float heightAt(vec2 at) {
  return maskAt(at) * cos(6.2831853 * (radiusAt(at) * 5.0 - phase));
}
void main() {
  vec2 pixel = 1.0 / extent;
  vec2 tilt = vec2(heightAt(uv + vec2(pixel.x, 0.0)) - heightAt(uv - vec2(pixel.x, 0.0)),
                   heightAt(uv + vec2(0.0, pixel.y)) - heightAt(uv - vec2(0.0, pixel.y)));
  tilt *= 0.5 * min(extent.x, extent.y) * strength / 32.0;
  vec2 ratio = extent / vec2(textureSize(plate, 0));
  vec2 crop = ratio / max(ratio.x, ratio.y);
  vec2 sampleAt = uv + 0.024 * tilt * min(extent.x, extent.y) * pixel;
  vec4 source = texture(plate, anchor + (sampleAt - anchor) * crop);
  float sheen = clamp(dot(tilt, lightSlope), 0.0, 0.4);
  color = vec4(mix(source.rgb, vec3(source.a), sheen), source.a);
  if (viewMode == 1) color = texture(plate, anchor + (uv - anchor) * crop);
  if (viewMode == 2) color = vec4(vec3(maskAt(uv)), 1.0);
  if (viewMode == 3) color = vec4(vec3(0.5 + 0.5 * heightAt(uv)), 1.0);
  if (viewMode == 4) color = vec4(0.5 + 0.5 * normalize(vec3(-tilt, 1.0)), 1.0);
  if (viewMode == 5) color = vec4(vec3(sheen), 1.0);
  if (viewMode == 6) color = vec4(anchor + (sampleAt - anchor) * crop, 0.0, 1.0);
}`;

// Dedicated display-space overlay. Caller owns visibility, timing and restoration.
export function mountSurface(canvas, image) {
  if (!image.naturalWidth || !image.naturalHeight) throw Error("Decode the image first");
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true });
  if (!gl) throw Error("WebGL 2 unavailable");
  const program = gl.createProgram();
  const texture = gl.createTexture();
  let closed = false;
  function dispose() {
    if (closed) return;
    closed = true;
    gl.useProgram(null);
    gl.deleteProgram(program);
    gl.deleteTexture(texture);
  }
  try {
    if (!program || !texture) throw Error("Surface allocation failed");
    for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      if (!shader) throw Error("Shader allocation failed");
      try {
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      } finally {
        gl.deleteShader(shader);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    }
    if (gl.getError() !== gl.NO_ERROR) throw Error("Image upload failed");
    const uniform = name => gl.getUniformLocation(program, name);
    gl.uniform1i(uniform("plate"), 0);
    const size = uniform("extent"), hit = uniform("pointer"), focal = uniform("anchor");
    const time = uniform("phase"), amount = uniform("strength");
    const slope = uniform("lightSlope"), mode = uniform("viewMode");
    const views = ["final", "base", "mask", "height", "normal", "lighting", "uv"];
    function draw({ pointer = null, anchor = [0.5, 0.5], phase = 0, strength = 0, scale = 1,
                    view = "final", light = [-0.16, -0.19] } = {}) {
      const index = views.indexOf(view);
      const pair = v => v?.length === 2 && Array.from(v).every(Number.isFinite);
      if (index < 0 || !pair(light) || !pair(anchor) || (pointer != null && !pair(pointer)) ||
          ![phase, strength, scale].every(Number.isFinite) || scale <= 0) throw Error("Invalid surface parameters");
      if (closed || gl.isContextLost() || !canvas.clientWidth || !canvas.clientHeight) return false;
      const width = Math.max(1, Math.round(canvas.clientWidth * scale));
      const height = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(size, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2fv(hit, pointer || [-1, -1]);
      gl.uniform2fv(focal, anchor);
      gl.uniform1f(time, phase % 1);
      gl.uniform1f(amount, strength);
      gl.uniform1i(mode, index);
      gl.uniform2fv(slope, light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return !gl.isContextLost();
    }
    return { draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
