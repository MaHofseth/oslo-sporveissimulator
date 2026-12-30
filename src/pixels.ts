import * as THREE from 'three';

/** How many rows of blocks the picture has, about: fewer are coarser. */
const ROWS = 450;
/** Steps from dark to light in each colour, and how much darker the corners get. */
const TONES = 32, CORNERS = 0.24;

/** How many pixels of the canvas a block is wide and high. Whole ones only, or some blocks would be larger than others. */
export const blockOf = (height: number): number => Math.max(2, Math.round(height / ROWS));

const VERTEX = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }';
const FRAGMENT = `uniform sampler2D picture; uniform vec2 size; uniform float block;
  float two(vec2 p) { p = mod(floor(p), 2.); return mod(2. * p.x + 3. * p.y, 4.); }
  void main() {
    vec2 at = floor(gl_FragCoord.xy / block), one = block / size, from = at * one;
    // Each reading is between pixels, so that four of them make the mean of the block: thin wires stay whole and do not flicker.
    vec3 c = .25 * (texture2D(picture, from + one * vec2(.25, .25)).rgb + texture2D(picture, from + one * vec2(.75, .25)).rgb
      + texture2D(picture, from + one * vec2(.25, .75)).rgb + texture2D(picture, from + one * vec2(.75, .75)).rgb);
    vec2 out_ = (from + .5 * one) * 2. - 1.;
    c = mix(c, c * c * (3. - 2. * c), .2) * (1. - ${CORNERS.toFixed(2)} * smoothstep(.5, 2., dot(out_, out_)));
    // Between two steps, neighbours in a pattern of four by four take one or the other.
    float grain = (4. * two(at) + two(at / 2.) + .5) / 16.;
    gl_FragColor = vec4(floor(c * ${TONES.toFixed(1)} + grain) / ${TONES.toFixed(1)}, 1.);
  }`;

/**
 * The finished picture made of small blocks in few tones, somewhat like Inscryption. It works on what is on the canvas already: drawing the
 * town to a picture of its own instead would need every shader in another kind than src/ahead.ts has made.
 */
export class Pixels {
  on = true;
  private readonly size = new THREE.Vector2();
  private picture?: THREE.FramebufferTexture;
  private readonly uniforms = { picture: { value: null as THREE.Texture | null }, size: { value: this.size }, block: { value: 2 } };
  private readonly sheet = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), // one triangle that covers it all
    new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false }));
  private readonly camera = new THREE.Camera();
  constructor(private readonly renderer: THREE.WebGLRenderer) { this.sheet.frustumCulled = false; }

  /** Right after the picture has been drawn. */
  apply(): void {
    if (!this.on) return;
    const { renderer, size, uniforms } = this, auto = renderer.autoClear;
    renderer.getDrawingBufferSize(size);
    if (this.picture?.image.width !== size.x || this.picture.image.height !== size.y) {
      this.picture?.dispose();
      this.picture = new THREE.FramebufferTexture(size.x, size.y);
      this.picture.minFilter = this.picture.magFilter = THREE.LinearFilter;
      uniforms.picture.value = this.picture;
    }
    uniforms.block.value = blockOf(size.y);
    renderer.copyFramebufferToTexture(this.picture);
    renderer.autoClear = false;
    renderer.render(this.sheet, this.camera);
    renderer.autoClear = auto;
  }
}
