import * as THREE from 'three';

/** How many rows of blocks the picture has, about: fewer are coarser. */
const ROWS = 450;
/** The same close by and far away, in blocks of the middle size, and from how many metres to how many it goes from one to the other. */
const NEAR = 1.6, FAR = 0.6, FROM = 4, TO = 90;
/** Within so many metres is the desk with its instruments, signs and papers, which have to be read: no blocks. From there they grow until FROM. */
const REACH = 2.2;
/** Steps from dark to light in each colour, at the desk, close by and far away; how much darker the corners get, and what lies just behind an edge. */
const TONES = [160, 28, 56], CORNERS = 0.24, SHADE = 0.22;

/** How many pixels of the canvas a block is wide and high. Whole ones only, or some blocks would be larger than others. */
export const blockOf = (height: number): number => Math.max(2, Math.round(height / ROWS));
/** The same close by and far away: large blocks look near and small ones far, as with any pattern that goes off into the distance. */
export const blocksOf = (height: number): { near: number; far: number } => { const b = blockOf(height); return { near: Math.max(b + 1, Math.round(b * NEAR)), far: Math.max(1, Math.round(b * FAR)) }; };

const VERTEX = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }';
/** The picture as it is. */
const PLAIN = 'uniform sampler2D picture; uniform vec2 size; void main() { gl_FragColor = texture2D(picture, gl_FragCoord.xy / size); }';
const f = (n: number) => n.toFixed(4);
const FRAGMENT = `uniform sampler2D picture, depth; uniform vec2 size, lens; uniform vec2 blocks; uniform vec4 kept;
  float two(vec2 p) { p = mod(floor(p), 2.); return mod(2. * p.x + 3. * p.y, 4.); }
  float four(vec2 p) { return (4. * two(p) + two(p / 2.) + .5) / 16.; }
  /** One over the distance in metres: it changes evenly across anything flat. */
  float near(vec2 at) { return mix(1. / lens.x, 1. / lens.y, texture2D(depth, at / size).x); }
  /** 0 close by, 1 far away, evenly by how many times farther. */
  float away(float n) { return clamp(log2(1. / (n * ${f(FROM)})) / ${f(Math.log2(TO / FROM))}, 0., 1.); }
  /** 1 at the desk, 0 from where the blocks are largest. */
  float desk(float n) { return clamp((${f(FROM)} - 1. / n) / ${f(FROM - REACH)}, 0., 1.); }
  float wants(vec2 at) {
    if (all(greaterThan(at, kept.xy)) && all(lessThan(at, kept.zw))) return blocks.y;
    float n = near(at);
    return mix(mix(blocks.x, blocks.y, away(n)), 1., desk(n));
  }
  void main() {
    // The largest block over this place whose own middle asks for that size. All of a block sees the same middle, so blocks stay whole.
    // What is at the desk is never painted over by a block of the street behind it, so its edges stay as sharp as the rest of it.
    float block = 1.; vec2 at = floor(gl_FragCoord.xy); bool sharp = desk(near(gl_FragCoord.xy)) > .99;
    for (int i = 0; i < 24; i++) {
      if (sharp) break;
      float s = blocks.x - float(i); if (s < 1.5) break;
      vec2 a = floor(gl_FragCoord.xy / s);
      if (wants((a + .5) * s) >= s - .5) { block = s; at = a; break; }
    }
    vec2 middle = (at + .5) * block, one = block / size, from = at * one;
    // Each reading is between pixels, so that four of them make the mean of the block: thin wires stay whole and do not flicker.
    float n = near(middle), far = away(n), close = desk(n), r = size.y / 100., m = 0.;
    // One that falls on the desk is left out of a block of the street, or a dark one would be seen all round it.
    vec3 c = texture2D(picture, middle / size).rgb;
    if (block > 1.5) {
      vec4 sum = vec4(c, 1.) * .001;
      for (int i = 0; i < 4; i++) { vec2 on = from + one * (vec2(mod(float(i), 2.), floor(float(i) / 2.)) * .5 + .25); sum += vec4(texture2D(picture, on).rgb, 1.) * (1. - clamp(desk(near(on * size)) - close, 0., 1.)); }
      c = sum.rgb / sum.a;
    }
    // A little shade on what lies behind an edge, but not behind the desk's: that is so near that all round it would be dark. Readings on both sides of a place cancel out on anything flat.
    if (close < 1.) for (int i = 0; i < 8; i++) { float t = (float(i) + .5) * .7853982, k = near(clamp(middle + vec2(cos(t), sin(t)) * r * (i % 2 == 0 ? 1. : .5), vec2(0.), size)); m += mix(k, n, desk(k)); }
    float shade = ${f(SHADE)} * (1. - exp(-1.5 * max(m / (8. * n) - 1.05, 0.))) * (1. - smoothstep(150., 500., 1. / n)) * (1. - close);
    vec2 aside = (from + .5 * one) * 2. - 1.;
    c = mix(c, c * c * (3. - 2. * c), .2 * (1. - close)) * (1. - ${f(CORNERS)} * (1. - .5 * close) * smoothstep(.5, 2., dot(aside, aside))) * (1. - shade);
    // Between two steps, neighbours in a pattern of four by four take one or the other. Finer steps far away: the same dots over everything look like a net in front of it.
    float steps = floor(mix(mix(${f(TONES[1])}, ${f(TONES[2])}, far), ${f(TONES[0])}, close));
    gl_FragColor = vec4(floor(c * steps + four(at)) / steps, 1.);
  }`;

/** Where in the picture something floats that has to be read, from its lower left to its upper right corner. */
const kept = new THREE.Vector4(), corner = new THREE.Vector3();
/** For what can be seen through and has to be read, as the head-up display: it would get the blocks of the street behind it. There can be one in a picture. */
export function legible(mesh: THREE.Mesh): void {
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox!;
  mesh.onBeforeRender = (renderer, _, camera) => {
    const to = renderer.getRenderTarget() as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean } | null;
    if (!to?.isXRRenderTarget) return;
    kept.set(Infinity, Infinity, -Infinity, -Infinity);
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z).applyMatrix4(mesh.matrixWorld).project(camera);
      const x = (corner.x + 1) / 2 * to.width, y = (corner.y + 1) / 2 * to.height;
      kept.set(Math.min(kept.x, x), Math.min(kept.y, y), Math.max(kept.z, x), Math.max(kept.w, y));
    }
  };
}

/**
 * The picture made of small blocks in few tones, somewhat like Inscryption, with larger blocks close by. The town is drawn to a picture of
 * its own, as only there one can ask how far away things are. To three.js it passes for the canvas (`isXRRenderTarget`): any other would need
 * every shader in another kind than src/ahead.ts has made.
 */
export class Pixels {
  on = true;
  private readonly size = new THREE.Vector2();
  private readonly uniforms = {
    picture: { value: null as THREE.Texture | null }, depth: { value: null as THREE.Texture | null }, size: { value: this.size },
    lens: { value: new THREE.Vector2() }, blocks: { value: new THREE.Vector2() }, kept: { value: kept },
  };
  private readonly blocks = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false }); 
  private readonly sheet = cover(this.blocks);
  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly smooth: Smooth) {}

  /** Has the picture drawn, and puts it on the canvas in blocks. */
  show(camera: THREE.PerspectiveCamera, draw: () => void): void {
    const { renderer, size, uniforms } = this;
    if (!this.on) return this.smooth.show(draw);
    const target = this.smooth.picture(); renderer.getDrawingBufferSize(size);
    kept.set(0, 0, 0, 0);
    renderer.setRenderTarget(target);
    try { draw(); } finally { renderer.setRenderTarget(null); }
    const { near, far } = blocksOf(size.y);
    uniforms.picture.value = target.texture; uniforms.depth.value = target.depthTexture;
    uniforms.lens.value.set(camera.near, camera.far); uniforms.blocks.value.set(near, far);
    renderer.render(this.sheet, EYE);
  }
}

/** One triangle that covers all of the canvas, and somebody to look at it. */
function cover(material: THREE.ShaderMaterial): THREE.Mesh {
  const sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), material); sheet.frustumCulled = false; return sheet;
}
const EYE = new THREE.Camera();

/**
 * Where edges are smoothed: a picture as large as the canvas, with four samples a dot. The canvas has one only, as with samples of its own the two
 * together took twice the room, and hardly anything but this picture ever goes on it. One for the menu and the game together.
 */
export class Smooth {
  private readonly size = new THREE.Vector2();
  private target?: THREE.WebGLRenderTarget;
  private readonly uniforms = { picture: { value: null as THREE.Texture | null }, size: { value: this.size } };
  private readonly sheet = cover(new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PLAIN, uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false }));
  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  /** The picture, as large as the canvas is now, and all of it to be drawn on. */
  picture(): THREE.WebGLRenderTarget {
    const { renderer, size } = this; renderer.getDrawingBufferSize(size);
    if (this.target?.width !== size.x || this.target.height !== size.y) { this.target?.dispose(); this.target = like(size); }
    this.target.viewport.set(0, 0, size.x, size.y); this.target.scissorTest = false; return this.target;
  }
  /**
   * Has something drawn there instead of on the canvas, in the part of it that the renderer is set to, and puts it on the canvas dot for dot.
   * `over`: it is drawn in several goes on top of each other. three.js throws the samples away after each, so they are held on to meanwhile.
   */
  show(draw: () => void, over = false): void {
    const { renderer, uniforms } = this, target = this.picture(), dots = renderer.getPixelRatio(), gl = renderer.getContext() as Partial<WebGL2RenderingContext>;
    renderer.getViewport(target.viewport).multiplyScalar(dots).round(); renderer.getScissor(target.scissor).multiplyScalar(dots).round(); target.scissorTest = renderer.getScissorTest();
    if (over) gl.invalidateFramebuffer = () => {};
    renderer.setRenderTarget(target);
    try { draw(); } finally { if (over) delete gl.invalidateFramebuffer; renderer.setRenderTarget(null); }
    uniforms.picture.value = target.texture; renderer.render(this.sheet, EYE);
  }
}

/** A picture that is drawn to exactly as the canvas is. */
function like({ x, y }: THREE.Vector2): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(x, y, { samples: 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', depthTexture: new THREE.DepthTexture(x, y, THREE.UnsignedIntType) });
  return Object.assign(target, { isXRRenderTarget: true });
}
