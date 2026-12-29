import * as THREE from "three";

const VERT = `
uniform float t, part, side; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
float open(float x){ return smoothstep(-.8, 3.6, x) * part; }
vec3 at(vec2 q){
  float x = q.x, w = q.y;
  float wave = sin(x*.55 + t*.5)*.34 + sin(x*1.15 - t*.33)*.12;
  float gap = side*(.34 + open(x)*(side > 0. ? 1.75 : 1.15));
  float twist = sin(x*.42 + t*.28 + side*.5)*.95 + open(x)*side*.55;
  return vec3(x, wave + gap + w*cos(twist), w*sin(twist)*1.5 + open(x)*side*.7);
}
void main(){
  vUv = uv; vec2 q = position.xy; vec3 p = at(q);
  vec3 dx = at(q + vec2(.03,0.)) - p, dy = at(q + vec2(0.,.03)) - p;
  vN = normalize(normalMatrix * cross(dx, dy)); vec4 m = modelViewMatrix * vec4(p,1.); vP = m.xyz;
  gl_Position = projectionMatrix * m;
}`;
const FRAG = `
precision highp float; uniform vec3 lo, mid, hi; uniform float t; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){
  vec3 n = normalize(vN), v = normalize(-vP); if (!gl_FrontFacing) n = -n;
  float f = pow(1. - abs(dot(n, v)), 2.2);
  vec3 r = reflect(-v, n);
  float band = smoothstep(.55,.98, sin(r.y*7. + r.x*2.2 + t*.25)*.5+.5);
  float soft = pow(max(dot(r, normalize(vec3(-.35,.75,.55))),0.), 18.);
  float edge = smoothstep(.06,0., vUv.y) + smoothstep(.94,1., vUv.y);
  vec3 c = mix(lo, mid, .35 + .5*n.y) + hi*(f*.75 + soft*.9 + band*.22 + edge*.45);
  float a = (.42 + f*.5 + soft*.5 + edge*.4) * smoothstep(0.,.12,vUv.x) * smoothstep(1.,.86,vUv.x);
  gl_FragColor = vec4(c, clamp(a,0.,.96));
}`;

/** Two glass ribbons that travel together and then part. Returns a function that stops them. */
export function ribbons(canvas: HTMLCanvasElement, still: boolean): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  const clock = { t: { value: 0 }, part: { value: still ? 1 : 0 } };
  const make = (side: number, lo: string, mid: string, hi: string) => {
    const color = (c: string) => ({ value: new THREE.Color(c).convertLinearToSRGB() });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 0.95, 260, 14),
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...clock, side: { value: side }, lo: color(lo), mid: color(mid), hi: color(hi) } }),
    );
    scene.add(mesh);
    return mesh;
  };
  const meshes = [make(1, "#0a1440", "#3d5af0", "#c3ceff"), make(-1, "#3a1a08", "#e08345", "#ffe3cc")];
  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, camera.aspect < 1 ? 15 : 11.5);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  let raf = 0;
  let seen = true;
  let tilt = 0;
  const start = performance.now();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!seen) return;
    const s = (performance.now() - start) / 1000;
    clock.t.value = s;
    clock.part.value = 1 - Math.pow(1 - Math.min(1, Math.max(0, (s - 0.8) / 2.6)), 3);
    scene.rotation.y += (tilt * 0.12 - scene.rotation.y) * 0.04;
    renderer.render(scene, camera);
  };
  const move = (e: PointerEvent) => { tilt = (e.clientX / innerWidth) * 2 - 1; };
  const watch = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; });
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  watch.observe(canvas);
  clock.t.value = 3;
  size();
  if (!still) { addEventListener("pointermove", move, { passive: true }); frame(); }
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("pointermove", move);
    watch.disconnect();
    resize.disconnect();
    meshes.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
    renderer.dispose();
  };
}
