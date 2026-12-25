// The lake at night, seen from above. One runner is the visitor's own: grab it and
// drag it, throw it so it slides, or tap the ice to send it somewhere. Every
// sign-up is another lamp running the loop around the name frozen in the ice.
// Three layers: a small light map (2D) feeds the ice shader (WebGL), and runners,
// footprints and cracks are drawn on top (2D).

type Point = { x: number; y: number };

const EDGE = 16; // how close to the edge of the ice the runner may come
const TAP = 8; // a finger that moves less than this has tapped, not dragged
const REST = 3500; // milliseconds it waits after a touch before running on
type Crack = { lines: { pts: Point[]; start: number }[]; born: number };
type Step = Point & { a: number; born: number };
type Box = { x: number; y: number; w: number; h: number };

export type Lake = {
  setCount(n: number): void;
  setLogo(nameUrl: string, mottoUrl: string): void;
  /** 0 to 1: how strongly the visitor's own lamp burns. */
  setPower(v: number): void;
  /** The visitor's runner joins the loop. */
  join(): void;
  destroy(): void;
};

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `precision highp float;
uniform sampler2D deep,surf,logo,light;uniform vec2 res,par;uniform vec4 box;uniform float dpr;
float A(vec2 u){vec2 i=step(vec2(0.),u)*step(u,vec2(1.));return texture2D(logo,clamp(u,0.,1.)).a*i.x*i.y;}
void main(){
  vec2 p=gl_FragCoord.xy/dpr;p.y=res.y-p.y;
  vec2 lu=(p-box.xy)/box.zw,e=2.5/box.zw;
  float m=A(lu);
  vec2 g=vec2(A(lu+vec2(e.x,0.))-A(lu-vec2(e.x,0.)),A(lu+vec2(0.,e.y))-A(lu-vec2(0.,e.y)));
  vec2 w=p/980.+vec2(.13,.41);
  vec3 L=texture2D(light,p/res).rgb;
  float lum=dot(L,vec3(.4,.4,.2));
  vec3 s=texture2D(surf,w+g*.006).rgb;          // r snow, g crack line, b crack depth
  vec3 d=texture2D(deep,w*1.04+par+g*.02).rgb;
  vec3 ice=mix(d,vec3(.42,.66,.86),s.b*.8);
  ice=mix(ice,vec3(.80,.92,.98),s.g*.8);
  ice=mix(ice,vec3(.80,.90,.96),s.r*.8);
  vec3 col=ice*vec3(.46,.62,.86)+ice*L*2.2+L*L*.10;
  vec4 t=texture2D(logo,clamp(lu,0.,1.));
  vec3 own=t.rgb/max(t.a,.01);
  float ember=smoothstep(.1,.35,own.r-own.b);
  float grain=.80+.45*(d.b-.3)+.18*s.r;
  vec3 frost=vec3(.70,.88,.96)*grain;
  vec3 let_=frost*(.86+s.g*.35)+vec3(.92,.96,.92)*L*.55;
  let_-=s.b*.10;
  let_+=(g.x+g.y)*.10;
  let_=mix(let_,vec3(1.,.74,.40)*(1.+lum*.3),ember);
  col=mix(col,let_,m*.96);
  float v=length((p/res-vec2(.5,.42))*vec2(1.,.9));
  col*=1.-smoothstep(.38,.95,v)*.45;
  gl_FragColor=vec4(col,1.);
}`;

const TAU = Math.PI * 2;
const MAX_LAMPS = 260;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

function glow(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return c;
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function growCrack(at: Point, reach: number): Crack {
  const lines: Crack["lines"] = [];
  const grow = (from: Point, heading: number, length: number, start: number, depth: number) => {
    const pts = [from];
    let a = heading;
    let p = from;
    for (let done = 0; done < length; ) {
      a += (heading - a) * 0.25 + (Math.random() - 0.5) * 0.75;
      const step = 7 + Math.random() * 13;
      p = { x: p.x + Math.cos(a) * step, y: p.y + Math.sin(a) * step };
      pts.push(p);
      done += step;
      if (depth < 2 && Math.random() < 0.13) {
        const side = Math.random() < 0.5 ? -1 : 1;
        grow(p, a + side * (0.4 + Math.random() * 0.7), length * 0.4, start + done, depth + 1);
      }
    }
    lines.push({ pts, start });
  };
  const arms = 5 + Math.floor(Math.random() * 3);
  const turn = Math.random() * TAU;
  for (let i = 0; i < arms; i++) {
    grow(at, turn + (i / arms) * TAU, reach * (0.4 + Math.random() * 0.6), 0, 0);
  }
  return { lines, born: performance.now() };
}

export function startLake(
  root: HTMLElement,
  iceCanvas: HTMLCanvasElement,
  topCanvas: HTMLCanvasElement,
  banner: HTMLElement,
  onCrack: (strength: number, side: number) => void,
  onGrab: () => void,
): Lake {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top = topCanvas.getContext("2d")!;
  const lightCanvas = document.createElement("canvas");
  const light = lightCanvas.getContext("2d")!;
  const pool = glow(256, [
    [0, "rgba(255,205,140,1)"],
    [0.18, "rgba(255,186,108,.62)"],
    [0.5, "rgba(235,150,80,.17)"],
    [1, "rgba(200,120,60,0)"],
  ]);
  const spark = glow(64, [
    [0, "rgba(255,250,235,1)"],
    [0.12, "rgba(255,214,150,.95)"],
    [0.35, "rgba(255,180,90,.28)"],
    [1, "rgba(255,170,80,0)"],
  ]);

  let W = 1;
  let H = 1;
  let dpr = 1;
  let box: Box = { x: 0, y: 0, w: 1, h: 1 };
  let logo: HTMLCanvasElement | null = null;
  let count = 0;
  let power = 0;
  let shownPower = 0;
  let joined = false;
  let joinAt = 0;
  let loopPos = 0;
  let settled = false;
  // The runner goes its own way until this time, then after every touch rests a moment.
  let ownWayAt = 0;
  let grabbed = false; // in the visitor's hand right now
  let everGrabbed = false;
  let pressing = false; // a finger is down on bare ice and the runner follows it
  let lift = 0; // 0 on the ice, 1 in the hand
  const grip: Point = { x: 0, y: 0 }; // where the hand holds, from the runner's centre
  const slide: Point = { x: 0, y: 0 }; // pixels a millisecond after a throw
  let handAt = 0;
  let heldFrom = { x: 0, y: 0, at: 0 }; // to tell a tap on the runner from a hold
  let raf = 0;
  let last = 0;
  let phase = 0;
  let stride = 0;
  let dead = false;
  const target: Point = { x: 0, y: 0 };
  const me = { x: 0, y: 0, a: 0, speed: 0 };
  const par: Point = { x: 0, y: 0 };
  let cracks: Crack[] = [];
  let steps: Step[] = [];

  // ---- ice shader
  const gl = iceCanvas.getContext("webgl", { antialias: false, alpha: false });
  const uni: Record<string, WebGLUniformLocation | null> = {};
  const tex: Record<string, WebGLTexture | null> = {};
  let iceReady = false;

  function texture(name: string, unit: number, wrap: number) {
    if (!gl) return;
    tex[name] = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.uniform1i(gl.getUniformLocation(program!, name), unit);
  }
  function upload(unit: number, source: TexImageSource) {
    if (!gl) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  let program: WebGLProgram | null = null;
  if (gl) {
    program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
    for (const n of ["res", "par", "box", "dpr"]) uni[n] = gl.getUniformLocation(program, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    // Repeating textures must be a power of two in WebGL 1, so they are redrawn at that size.
    texture("deep", 0, gl.REPEAT);
    texture("surf", 1, gl.REPEAT);
    texture("logo", 2, gl.CLAMP_TO_EDGE);
    texture("light", 3, gl.CLAMP_TO_EDGE);
    const big = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    void Promise.all(["/assets/deep.webp", "/assets/surf.webp"].map(loadImage))
      .then((images) => {
        if (dead) return;
        images.forEach((image, unit) => {
          const c = document.createElement("canvas");
          c.width = c.height = big;
          c.getContext("2d")!.drawImage(image, 0, 0, big, big);
          upload(unit, c);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        });
        iceReady = true;
        root.dataset.ice = "ready";
        if (still) requestDraw();
      })
      .catch(() => undefined); // the CSS photo of the ice stays in place
  }

  function drawLogo() {
    if (!logo) return;
    const free = { top: 76, bottom: banner.getBoundingClientRect().top - root.getBoundingClientRect().top };
    const room = Math.max(120, free.bottom - free.top);
    const ratio = logo.width / logo.height;
    const w = Math.min(W * (W < 700 ? 0.7 : 0.56), room * (room < 260 ? 0.86 : 0.72) * ratio);
    const h = w / ratio;
    box = { x: (W - w) / 2, y: free.top + (room - h) / 2, w, h };
    const c = document.createElement("canvas");
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.getContext("2d")!.drawImage(logo, 0, 0, c.width, c.height);
    upload(2, c);
  }

  function resize() {
    const r = root.getBoundingClientRect();
    const first = W === 1;
    W = r.width;
    H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.5);
    for (const c of [iceCanvas, topCanvas]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    lightCanvas.width = Math.ceil(W / 4);
    lightCanvas.height = Math.ceil(H / 4);
    gl?.viewport(0, 0, iceCanvas.width, iceCanvas.height);
    drawLogo();
    if (first) {
      me.x = target.x = W * (W < 700 ? 0.3 : 0.24);
      me.y = target.y = box.y + box.h * 0.9;
    }
    requestDraw();
  }

  // ---- the loop the lamps run, around the name
  function loop(u: number): Point {
    const a = u * TAU;
    const wob = 1 + 0.05 * Math.sin(a * 3 + 1.3) + 0.035 * Math.sin(a * 5 + 0.4);
    const rx = Math.min(W * 0.46, box.w / 2 + W * 0.17);
    const ry = Math.min(box.h / 2 + 64, box.y + box.h / 2 - 40);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
    return { x: W / 2 + sq(c) * rx * wob, y: box.y + box.h / 2 + sq(s) * ry * wob };
  }
  function lamp(i: number, now: number): Point {
    const shown = Math.min(count, MAX_LAMPS);
    const u = (i + rand(i) * 0.7) / Math.max(shown, 9) + (still ? 0 : now * 0.0000085);
    const p = loop(u % 1);
    const spread = 7 + Math.min(26, shown * 0.16);
    return { x: p.x + (rand(i + 91) - 0.5) * spread * 2, y: p.y + (rand(i + 37) - 0.5) * spread * 2 };
  }

  function body(p: Point, a: number, ph: number, size: number, alpha: number) {
    const swing = Math.sin(ph);
    top.save();
    top.translate(p.x, p.y);
    top.rotate(a);
    top.scale(size, size);
    top.globalAlpha = alpha;
    top.lineCap = "round";
    // shadow falls behind, away from the lamp
    const shade = top.createLinearGradient(0, 0, -46, 0);
    shade.addColorStop(0, "rgba(3,9,20,.6)");
    shade.addColorStop(1, "rgba(3,9,20,0)");
    top.fillStyle = shade;
    top.beginPath();
    top.moveTo(0, -7);
    top.lineTo(-46, -13 + swing * 3);
    top.lineTo(-46, 13 + swing * 3);
    top.lineTo(0, 7);
    top.fill();
    const limb = (x1: number, y1: number, x2: number, y2: number, w: number, colour: string) => {
      top.strokeStyle = colour;
      top.lineWidth = w;
      top.beginPath();
      top.moveTo(x1, y1);
      top.lineTo(x2, y2);
      top.stroke();
    };
    limb(-1, -3, -1 + swing * 9, -3.4, 4, "#101d33");
    limb(-1, 3, -1 - swing * 9, 3.4, 4, "#101d33");
    limb(0, -7, -swing * 7 + 2, -9, 3.2, "#2b479f");
    limb(0, 7, swing * 7 + 2, 9, 3.2, "#2b479f");
    top.fillStyle = "#24409a";
    top.beginPath();
    top.ellipse(0, 0, 5, 8.6, 0, 0, TAU);
    top.fill();
    top.fillStyle = "#d3f0f7";
    top.beginPath();
    top.arc(1.8, 0, 4.7, 0, TAU);
    top.fill();
    top.restore();
  }
  const sprite = (c: CanvasRenderingContext2D, s: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
    c.globalAlpha = clamp(a, 0, 1);
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
  };

  /** Where the ice ends and the sign-up panel begins. */
  const floor = () => H - banner.offsetHeight;

  function move(now: number, dt: number) {
    steps = steps.filter((s) => now - s.born < 9000);
    lift += ((grabbed ? 1 : 0) - lift) * Math.min(1, dt * 0.016);
    if (grabbed) {
      const dx = target.x - me.x;
      const dy = target.y - me.y;
      const far = Math.hypot(dx, dy);
      if (far > 1.5) turnTo(Math.atan2(dy, dx), dt);
      me.x += dx * Math.min(1, dt * 0.045);
      me.y += dy * Math.min(1, dt * 0.045);
      me.speed = 0;
      phase += dt * 0.022; // legs keep running in the air
      lean(dt);
      return;
    }
    if (Math.hypot(slide.x, slide.y) > 0.03) {
      me.x += slide.x * dt;
      me.y += slide.y * dt;
      const edge = { x: clamp(me.x, EDGE, W - EDGE), y: clamp(me.y, EDGE, floor() - EDGE) };
      if (edge.x !== me.x) slide.x *= -0.5;
      if (edge.y !== me.y) slide.y *= -0.5;
      me.x = target.x = edge.x;
      me.y = target.y = edge.y;
      const drag = Math.exp(-dt * 0.0026);
      slide.x *= drag;
      slide.y *= drag;
      me.a += slide.x * dt * 0.012; // spins a little, it is ice
      ownWayAt = now + REST;
      lean(dt);
      return;
    }
    if (joined) {
      loopPos += dt * 0.000014 * (settled ? 1 : 0);
      const p = loop(loopPos % 1);
      target.x = p.x;
      target.y = p.y;
    } else if (!pressing && now > ownWayAt) {
      // nobody is playing with it: the runner looks around by itself
      const p = loop(0.42 + now * 0.000022);
      target.x = p.x;
      target.y = p.y;
    }
    const dx = target.x - me.x;
    const dy = target.y - me.y;
    const far = Math.hypot(dx, dy);
    const top_ = clamp(Math.max(W, H) * 0.00042, 0.24, 0.62);
    const want = far < 3 ? 0 : Math.min(top_, far * 0.0045);
    me.speed += (want - me.speed) * Math.min(1, dt * 0.009);
    if (far > 3) {
      turnTo(Math.atan2(dy, dx), dt);
      const go = Math.min(far, me.speed * dt);
      me.x += (dx / far) * go;
      me.y += (dy / far) * go;
      phase += go * 0.16 + dt * 0.002;
      stride += go;
    }
    if (joined && far < 8) settled = true;
    if (stride > 13) {
      stride = 0;
      const side = steps.length % 2 ? 1 : -1;
      steps.push({
        x: me.x - Math.sin(me.a) * 4 * side,
        y: me.y + Math.cos(me.a) * 4 * side,
        a: me.a,
        born: now,
      });
    }
    lean(dt);
  }
  function turnTo(heading: number, dt: number) {
    me.a += Math.atan2(Math.sin(heading - me.a), Math.cos(heading - me.a)) * Math.min(1, dt * 0.011);
  }
  // The deep ice shifts a little against the surface as the runner moves.
  function lean(dt: number) {
    par.x += ((me.x / W - 0.5) * 0.02 - par.x) * Math.min(1, dt * 0.004);
    par.y += ((me.y / H - 0.5) * 0.02 - par.y) * Math.min(1, dt * 0.004);
  }

  function draw(now: number) {
    raf = 0;
    const dt = Math.min(50, now - (last || now));
    last = now;
    if (still) {
      const p = joined && !grabbed ? loop(loopPos % 1) : target;
      me.x = p.x;
      me.y = p.y;
      shownPower = power;
    } else {
      move(now, dt);
      shownPower += (power - shownPower) * Math.min(1, dt * 0.006);
    }

    const small = W < 700;
    const wave = joined && !still ? Math.max(0, now - joinAt) / 2600 : 2;
    const others = Math.min(count - (joined ? 1 : 0), MAX_LAMPS);
    const lamps = Array.from({ length: Math.max(0, others) }, (_, i) => lamp(i, now));

    // light map, a quarter of the size
    light.setTransform(1, 0, 0, 1, 0, 0);
    light.globalCompositeOperation = "source-over";
    light.globalAlpha = 1;
    light.fillStyle = "#000";
    light.fillRect(0, 0, lightCanvas.width, lightCanvas.height);
    light.setTransform(0.25, 0, 0, 0.25, 0, 0);
    light.globalCompositeOperation = "lighter";
    const dim = 0.55 / (1 + others / 90);
    for (const p of lamps) sprite(light, pool, p.x, p.y, small ? 60 : 84, dim);
    const flicker = still ? 1 : 1 + 0.025 * Math.sin(now * 0.013) + 0.02 * Math.sin(now * 0.031);
    const reach = (small ? 150 : 235) * (1 + shownPower * 0.45) * flicker;
    const ahead = reach * 0.34;
    sprite(light, pool, me.x + Math.cos(me.a) * ahead, me.y + Math.sin(me.a) * ahead, reach, 0.72 + shownPower * 0.28);
    sprite(light, pool, me.x, me.y, reach * 0.45, 0.6);
    // the lamp in the first letter
    sprite(light, pool, lampInName().x, lampInName().y, box.w * 0.17, 0.5);
    if (wave < 1) {
      const r = wave * Math.hypot(W, H);
      light.globalAlpha = (1 - wave) * 0.8;
      light.strokeStyle = "rgb(255,190,115)";
      for (const w of [150, 90, 40]) {
        light.lineWidth = w;
        light.globalAlpha = (1 - wave) * 0.3;
        light.beginPath();
        light.arc(me.x, me.y, r, 0, TAU);
        light.stroke();
      }
    }

    if (gl && iceReady && !gl.isContextLost()) {
      upload(3, lightCanvas);
      gl.uniform2f(uni.res, W, H);
      gl.uniform2f(uni.par, par.x, par.y);
      gl.uniform4f(uni.box, box.x, box.y, box.w, box.h);
      gl.uniform1f(uni.dpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    top.setTransform(dpr, 0, 0, dpr, 0, 0);
    top.globalCompositeOperation = "source-over";
    top.globalAlpha = 1;
    top.clearRect(0, 0, W, H);
    if (!iceReady) {
      if (logo) top.drawImage(logo, box.x, box.y, box.w, box.h);
    }

    top.fillStyle = "#e4f4fa";
    for (const s of steps) {
      const age = (now - s.born) / 9000;
      top.globalAlpha = 0.5 * (1 - age) ** 1.5;
      top.save();
      top.translate(s.x, s.y);
      top.rotate(s.a);
      top.beginPath();
      top.ellipse(0, 0, 3.2, 1.5, 0, 0, TAU);
      top.fill();
      top.restore();
    }

    top.lineJoin = "round";
    cracks = cracks.filter((c) => now - c.born < 7000);
    for (const c of cracks) {
      const age = Math.max(0, now - c.born);
      const front = still ? 1e6 : age * 1.5;
      const fade = clamp(1 - (age - 1800) / 5200, 0, 1);
      for (const [width, alpha, colour] of [
        [7, 0.2, "#7fc4ea"],
        [1.7, 1, "#f2fbff"],
      ] as const) {
        top.lineWidth = width;
        top.strokeStyle = colour;
        top.globalAlpha = alpha * fade;
        top.beginPath();
        for (const l of c.lines) {
          let run = l.start;
          if (run > front) continue;
          top.moveTo(l.pts[0].x, l.pts[0].y);
          for (let i = 1; i < l.pts.length && run < front; i++) {
            run += 14;
            top.lineTo(l.pts[i].x, l.pts[i].y);
          }
        }
        top.stroke();
      }
    }

    const size = small ? 1.05 : 1.35;
    lamps.forEach((p, i) => {
      const next = lamp(i, now + 400);
      if (others < 120) {
        body(p, Math.atan2(next.y - p.y, next.x - p.x), now * 0.009 + i * 2, size * 0.42, 0.9);
      }
    });
    if (!everGrabbed && !still) {
      // a quiet ring says: this one can be held
      const t = (now % 2200) / 2200;
      top.globalAlpha = 0.75 * (1 - t) ** 1.5;
      top.strokeStyle = "#d3f0f7";
      top.lineWidth = 2;
      top.beginPath();
      top.arc(me.x, me.y, 15 + t * 22, 0, TAU);
      top.stroke();
    }
    body(me, me.a, phase, size * (0.95 + lift * 0.4), 1);
    top.globalCompositeOperation = "lighter";
    for (const p of lamps) sprite(top, spark, p.x, p.y, small ? 11 : 14, 0.95);
    const hx = me.x + Math.cos(me.a) * 6 * size;
    const hy = me.y + Math.sin(me.a) * 6 * size;
    sprite(top, spark, hx, hy, (small ? 20 : 26) * (1 + shownPower * 0.5) * flicker, 1);

    if (!still && !dead) requestDraw();
  }

  // The name with the motto set small under it, so both freeze into the ice.
  function compose(name: HTMLImageElement, motto: HTMLImageElement) {
    const w = 1800;
    const nameH = (w * name.naturalHeight) / name.naturalWidth;
    const mottoW = w * 0.8;
    const mottoH = (mottoW * motto.naturalHeight) / motto.naturalWidth;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = Math.round(nameH + 95 + mottoH);
    const x = c.getContext("2d")!;
    x.drawImage(name, 0, 0, w, nameH);
    x.drawImage(motto, (w - mottoW) / 2, nameH + 95, mottoW, mottoH);
    return c;
  }

  // Centre of the headlamp in the first Ө / O of the drawn name.
  function lampInName(): Point {
    return { x: box.x + box.w * emberAt.x, y: box.y + box.h * emberAt.y };
  }
  let emberAt = { x: 0.33, y: 0.13 };
  function findEmber(image: HTMLImageElement, whole: HTMLCanvasElement) {
    const w = 240;
    const h = Math.round((w * image.naturalHeight) / image.naturalWidth);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(image, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h).data;
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 200 && px[i] - px[i + 2] > 90) {
        sx += (i / 4) % w;
        sy += Math.floor(i / 4 / w);
        n++;
      }
    }
    if (n) {
      const nameH = (whole.width * image.naturalHeight) / image.naturalWidth;
      emberAt = { x: sx / n / w, y: ((sy / n / h) * nameH) / whole.height };
    }
  }

  function requestDraw() {
    if (!raf && !dead) raf = requestAnimationFrame(draw);
  }

  const inPanel = (event: Event) => !!(event.target as Element).closest("[data-ui]");
  function spot(event: { clientX: number; clientY: number }): Point {
    const r = root.getBoundingClientRect();
    return { x: event.clientX - r.left, y: event.clientY - r.top };
  }
  /** Is this close enough to pick the runner up? Fingers get more room than a mouse. */
  const reaches = (p: Point, touch: boolean) => Math.hypot(p.x - me.x, p.y - me.y) < (touch ? 52 : 34);
  function aim(p: Point) {
    target.x = clamp(p.x, EDGE, W - EDGE);
    target.y = clamp(p.y, EDGE, floor() - EDGE);
  }

  function onMove(event: PointerEvent) {
    const p = spot(event);
    if (grabbed) {
      const before = { x: target.x, y: target.y };
      aim({ x: p.x - grip.x, y: p.y - grip.y });
      const dt = Math.max(4, event.timeStamp - handAt);
      handAt = event.timeStamp;
      slide.x += ((target.x - before.x) / dt - slide.x) * 0.5;
      slide.y += ((target.y - before.y) / dt - slide.y) * 0.5;
      if (!everGrabbed && Math.hypot(p.x - heldFrom.x, p.y - heldFrom.y) > TAP) {
        everGrabbed = true;
        onGrab();
      }
      if (still) requestDraw();
    } else if (pressing) {
      aim(p);
      if (still) requestDraw();
    } else if (event.pointerType === "mouse") {
      root.style.cursor = !inPanel(event) && reaches(p, false) ? "grab" : "";
    }
  }
  function crackAt(p: Point) {
    cracks.push(growCrack(p, Math.min(W, H) * 0.42));
    if (cracks.length > 6) cracks.shift();
    onCrack(0.6 + Math.random() * 0.4, (p.x / W) * 2 - 1);
    requestDraw();
  }
  function onPress(event: PointerEvent) {
    if (inPanel(event) || !event.isPrimary || event.button !== 0) return;
    const p = spot(event);
    root.setPointerCapture(event.pointerId);
    slide.x = slide.y = 0;
    if (reaches(p, event.pointerType !== "mouse")) {
      grabbed = true;
      grip.x = p.x - me.x;
      grip.y = p.y - me.y;
      target.x = me.x;
      target.y = me.y;
      handAt = event.timeStamp;
      heldFrom = { x: p.x, y: p.y, at: event.timeStamp };
      root.style.cursor = "grabbing";
      requestDraw();
      return;
    }
    if (!joined) {
      pressing = true;
      aim(p);
    }
    crackAt(p);
  }

  function onLetGo(event: PointerEvent) {
    if (!event.isPrimary || !(grabbed || pressing)) return;
    if (grabbed) {
      const p = spot(event);
      const tapped = event.timeStamp - heldFrom.at < 250 && Math.hypot(p.x - heldFrom.x, p.y - heldFrom.y) <= TAP;
      if (tapped && event.type === "pointerup") crackAt(p);
      // held still before letting go: set down, not thrown
      const speed = Math.hypot(slide.x, slide.y);
      const keep = still || event.timeStamp - handAt > 90 ? 0 : Math.min(1, 1.6 / (speed || 1));
      slide.x *= keep;
      slide.y *= keep;
      root.style.cursor = event.pointerType === "mouse" ? "grab" : "";
      if (joined) nearestOnLoop();
    }
    grabbed = pressing = false;
    ownWayAt = performance.now() + REST;
    requestDraw();
  }
  // Holding the runner must not scroll the page; the rest of the ice still may.
  function onTouch(event: TouchEvent) {
    if (!inPanel(event) && reaches(spot(event.touches[0]), true)) event.preventDefault();
  }
  function nearestOnLoop() {
    settled = false;
    let best = Infinity;
    for (let u = 0; u < 1; u += 0.01) {
      const p = loop(u);
      const far = Math.hypot(p.x - me.x, p.y - me.y);
      if (far < best) {
        best = far;
        loopPos = u;
      }
    }
  }

  const watcher = new ResizeObserver(resize);
  watcher.observe(root);
  watcher.observe(banner);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerdown", onPress);
  root.addEventListener("pointerup", onLetGo);
  root.addEventListener("pointercancel", onLetGo);
  root.addEventListener("touchstart", onTouch, { passive: false });

  let logoAsk = 0;
  return {
    setCount(n) {
      count = n;
      requestDraw();
    },
    setLogo(nameUrl, mottoUrl) {
      const ask = ++logoAsk;
      void Promise.all([loadImage(nameUrl), loadImage(mottoUrl)]).then(([image, motto]) => {
        if (dead || ask !== logoAsk) return;
        logo = compose(image, motto);
        findEmber(image, logo);
        drawLogo();
        requestDraw();
      });
    },
    setPower(v) {
      power = clamp(v, 0, 1);
      requestDraw();
    },
    join() {
      joined = true;
      joinAt = performance.now();
      nearestOnLoop();
      power = 1;
      requestDraw();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onPress);
      root.removeEventListener("pointerup", onLetGo);
      root.removeEventListener("pointercancel", onLetGo);
      root.removeEventListener("touchstart", onTouch);
    },
  };
}
