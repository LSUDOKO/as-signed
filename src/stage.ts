import * as THREE from "three";

const RIBBON = `
uniform float t, part, side; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
float open(float x){ return smoothstep(-1.2, 4.2, x) * part; }
vec3 at(vec2 q){
  float x = q.x, w = q.y;
  float wave = sin(x*.55 + t*.5)*.3 + sin(x*1.15 - t*.33)*.1;
  float gap = side*(.36 + open(x)*(side > 0. ? 2.3 : .5));
  float twist = sin(x*.42 + t*.28 + side*.5)*.9 + open(x)*side*.5;
  return vec3(x, wave + gap + w*cos(twist), w*sin(twist)*1.5 - 1.6 + open(x)*side*.7);
}
void main(){
  vUv = uv; vec2 q = position.xy; vec3 p = at(q);
  vec3 dx = at(q + vec2(.03,0.)) - p, dy = at(q + vec2(0.,.03)) - p;
  vN = normalize(normalMatrix * cross(dx, dy)); vec4 m = modelViewMatrix * vec4(p,1.); vP = m.xyz;
  gl_Position = projectionMatrix * m;
}`;
const GLASS = `
precision highp float; uniform vec3 lo, mid, hi; uniform float t; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){
  vec3 n = normalize(vN), v = normalize(-vP); if (!gl_FrontFacing) n = -n;
  float f = pow(1. - abs(dot(n, v)), 2.2);
  vec3 r = reflect(-v, n);
  float band = smoothstep(.55,.98, sin(r.y*7. + r.x*2.2 + t*.25)*.5+.5);
  float soft = pow(max(dot(r, normalize(vec3(-.35,.75,.55))),0.), 18.);
  float edge = smoothstep(.06,0., vUv.y) + smoothstep(.94,1., vUv.y);
  vec3 c = mix(lo, mid, .45 + .5*n.y) + hi*(f*.6 + soft*.7 + band*.2 + edge*.45);
  float a = (.5 + f*.45 + soft*.4 + edge*.4) * smoothstep(0.,.1,vUv.x) * smoothstep(1.,.88,vUv.x);
  gl_FragColor = vec4(c, clamp(a,0.,.96));
}`;
const FLAT = "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
/** The file holds the picture in its top half and how solid each point is in its bottom half. */
const SIGNER = `
precision mediump float; varying vec2 v; uniform sampler2D map;
void main(){
  float a = smoothstep(.06, .94, texture2D(map, vec2(v.x, v.y * .5)).r);
  // The ribbons light the signer: gold from the left, blue from the right.
  vec3 c = texture2D(map, vec2(v.x, .5 + v.y * .5)).rgb * 1.16 + .025;
  gl_FragColor = vec4(c + a * (1. - a) * 2.6 * mix(vec3(1., .72, .2), vec3(.3, .42, 1.), smoothstep(.35, .65, v.x)), a * smoothstep(0., .16, v.y));
}`;

const FOV = 34;
const FAR = 11.5;

/**
 * Two glass ribbons, blue for what was signed and gold for what was said, with a signer standing in front of them.
 * `place` is the element that keeps the signer's spot on the page. `part(1)` lifts the gold ribbon away.
 */
export function stage(canvas: HTMLCanvasElement, video: HTMLVideoElement, place: HTMLElement, still: boolean, painted: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = FAR;
  const time = { value: 3 };
  const apart = { value: 0 };
  const color = (c: string) => ({ value: new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace) });
  const both = new THREE.Group();
  for (const [side, lo, mid, hi] of [[1, "#5a3300", "#f0a21c", "#ffe9b0"], [-1, "#0a1450", "#3f5cf5", "#c3ceff"]] as const) {
    both.add(new THREE.Mesh(
      new THREE.PlaneGeometry(20, 0.95, 260, 14),
      new THREE.ShaderMaterial({ vertexShader: RIBBON, fragmentShader: GLASS, transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: time, part: apart, side: { value: side }, lo: color(lo), mid: color(mid), hi: color(hi) } }),
    ));
  }
  scene.add(both);

  const texture = new THREE.VideoTexture(video);
  texture.generateMipmaps = false;
  const signer = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: FLAT, fragmentShader: SIGNER, transparent: true, depthWrite: false, uniforms: { map: { value: texture } } }));
  signer.renderOrder = 2;
  signer.visible = false;
  scene.add(signer);

  let target = 0;
  let settled = false;
  /** Puts the signer where the page wants them. They glide there, except on the first frame and for people who asked for less motion. */
  const seat = () => {
    const [box, spot] = [canvas.getBoundingClientRect(), place.getBoundingClientRect()];
    const unit = (2 * FAR * Math.tan((FOV * Math.PI) / 360)) / box.height;
    const ease = settled && !still ? 0.09 : 1;
    const to = [(spot.left + spot.width / 2 - box.left - box.width / 2) * unit, -(spot.top + spot.height / 2 - box.top - box.height / 2) * unit, spot.width * unit, spot.height * unit] as const;
    signer.position.x += (to[0] - signer.position.x) * ease;
    signer.position.y += (to[1] - signer.position.y) * ease;
    signer.scale.x += (to[2] - signer.scale.x) * ease;
    signer.scale.y += (to[3] - signer.scale.y) * ease;
    both.position.y = signer.position.y + signer.scale.y * 0.05;
    settled = true;
  };
  const size = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    settled = false;
  };
  let raf = 0;
  let seen = true;
  let tilt = 0;
  const start = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!seen) return;
    if (!still) time.value = 3 + (performance.now() - start) / 1000;
    apart.value += (target - apart.value) * (still ? 1 : 0.045);
    both.rotation.y += (tilt * 0.12 - both.rotation.y) * 0.04;
    signer.rotation.y += (tilt * 0.05 - signer.rotation.y) * 0.04;
    seat();
    if (!signer.visible && video.readyState >= 2) { signer.visible = true; painted(); }
    renderer.render(scene, camera);
  };
  const move = (e: PointerEvent) => { tilt = (e.clientX / innerWidth) * 2 - 1; };
  const watch = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; });
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  watch.observe(canvas);
  size();
  if (!still) addEventListener("pointermove", move, { passive: true });
  frame();
  return {
    part: (to: number) => { target = to; },
    stop: () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      watch.disconnect();
      resize.disconnect();
      texture.dispose();
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      renderer.dispose();
    },
  };
}
