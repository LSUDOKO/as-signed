import { useEffect, useRef, type RefObject } from "react";

const VERTEX = "attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }";
/** The file holds the picture in its top half and how solid each point is in its bottom half. */
const FRAGMENT = "precision mediump float; varying vec2 v; uniform sampler2D t; void main(){ float a = smoothstep(.06, .94, texture2D(t, vec2(v.x, v.y * .5)).r); gl_FragColor = vec4(texture2D(t, vec2(v.x, .5 + v.y * .5)).rgb * a, a); }";

function painter(canvas: HTMLCanvasElement): ((video: HTMLVideoElement) => void) | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return (video) => {
    if (video.readyState < 2) return;
    const [w, h] = [video.videoWidth, video.videoHeight / 2];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.on = "";
  };
}

/** A signer standing on the page itself, with no box around them. */
export function Cutout({ video, src, label, muted, onTime, onEnd }: { video: RefObject<HTMLVideoElement | null>; src: string; label: string; muted: boolean; onTime: (t: number) => void; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef(onTime);
  time.current = onTime;
  useEffect(() => {
    const paint = painter(canvas.current!);
    let frame = 0;
    const loop = () => {
      const v = video.current;
      if (v) {
        paint?.(v);
        if (!v.paused) time.current(v.currentTime);
      }
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <canvas ref={canvas} className="signer" role="img" aria-label={label} />
      <video ref={video} src={src} muted={muted} playsInline preload="auto" className="sr" tabIndex={-1} aria-hidden="true" onEnded={onEnd} />
    </>
  );
}
