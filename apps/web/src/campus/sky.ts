import * as T from 'three'
import { Kit, signs, pi, timber, cream, steel } from './kit.ts'

const directions = [
  [42, 32, -19],
  [45, 15, -13],
  [-27, 37, 11],
  [27, 31, -20],
]
export const direction = (weather: number) => new T.Vector3(...directions[weather])
const rgb = (v: number) => new T.Color(v).convertLinearToSRGB()
export function skyDome(scene: T.Scene, weather: number) {
  const data = new Uint8Array(256 * 256)
  let seed = 945
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    data[i] = seed >>> 24
  }
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      tex: { value: noise },
      sun: { value: direction(weather).normalize() },
      time: { value: 0 },
      weather: { value: weather },
      top: { value: rgb([0x2056d9, 0x684586, 0x09142b, 0x4f6683][weather]) },
      low: { value: rgb([0xb4ecff, 0xffb176, 0x30518b, 0xb3cbd9][weather]) },
      light: { value: rgb([0xfffcf5, 0xffdfab, 0x809bc1, 0xdce6eb][weather]) },
      shade: { value: rgb([0x94baf9, 0xbc718a, 0x24345c, 0x667990][weather]) },
    },
    vertexShader:
      'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position.z=gl_Position.w;}',
    fragmentShader: `
   precision highp float;
   varying vec3 ray;
   uniform sampler2D tex;
   uniform vec3 light,shade,sun,top,low;
   uniform float time,weather;
   float n(vec2 p){
    vec2 f=fract(p); f=f*f*(3.-2.*f);
    return texture2D(tex,(floor(p)+f+.5)/256.).r;
   }
   float billow(vec2 p){
    mat2 m=mat2(1.68,1.24,-1.24,1.68);
    float a=0.,b=.53;
    for(int i=0;i<6;i++){a+=b*n(p);p=m*p+11.2;b*=.49;}
    return a;
   }
   void main(){
    vec3 d=normalize(ray);
    float h=max(d.y,0.), mu=max(dot(d,sun),0.);
    vec3 sky=mix(low,top,pow(h,.65));
    float glow=pow(mu,10.);
    if(weather<2.5){
      sky+=light*(.16*glow+.46*pow(mu,140.)+smoothstep(.9994,.9998,mu));
    }
    if(weather==2.)sky+=smoothstep(.995,1.,n(d.xz*280.))*smoothstep(.12,.42,h)*.97;
    // Ray intersections with wind-advected decks. The second sample approximates
    // the lit edge and the rounded self-shadow of each cloud bank.
    vec2 p=(d.xz/(h+.16))*1.46+vec2(9.5+time*.004,34.2);
    float f=billow(p);
    float cover=(weather==3.)?.36:.505;
    float amount=smoothstep(cover-.035,cover+.028,f)*smoothstep(.005,.105,h);
    float edge=billow(p+sun.xz*.17-p*.046);
    vec3 cloud=mix(shade,light,clamp(.69+(f-edge)*3.2-(f-cover)*1.4+glow*.55,0.,1.));
    cloud+=vec3(1.,.83,.77)*.11*(1.-smoothstep(.0,.1,f-cover))*glow;
    sky=mix(sky,cloud,amount);
    gl_FragColor=vec4(mix(low,sky,smoothstep(-.14,.12,d.y)),1.);
   }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(100, 24, 16), mat)
  dome.renderOrder = 20
  dome.frustumCulled = false
  scene.add(dome)
  return {
    update(dt: number) {
      mat.uniforms.time.value += dt
    },
    dispose() {
      noise.dispose()
      mat.dispose()
      dome.geometry.dispose()
      scene.remove(dome)
    },
  }
}

// Static environment probe. Broad warm ceiling strips and cool window highlights
// give the varnish, metal and glazing a response without an extra scene render.
export function probe(weather: number) {
  const w = 256,
    h = 128,
    bytes = new Uint16Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i / w,
        y = j / h,
        band = Math.abs(y - 0.61)
      const window = band < 0.086 && Math.abs(((x * 18) % 1) - 0.5) < 0.39
      const bulb = Math.abs(y - 0.8) < 0.014 && Math.abs(((x * 14) % 1) - 0.5) < 0.27
      const c = new T.Color(y > 0.5 ? 0xacb9ce : 0xd18d6a).multiplyScalar(0.44)
      if (window)
        c.set([0xffede4, 0xff975a, 0x5898ff, 0xbcdcff][weather]).multiplyScalar(weather === 2 ? 0.68 : 3)
      if (bulb) c.set(0xffecc8).multiplyScalar(5)
      const k = (j * w + i) * 4
      for (const [p, t] of [c.r, c.g, c.b, 1].entries()) bytes[k + p] = T.DataUtils.toHalfFloat(t)
    }
  const tex = new T.DataTexture(bytes, w, h, T.RGBAFormat, T.HalfFloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  return tex
}
export function exterior(k: Kit, night: boolean) {
  const leaves = new T.IcosahedronGeometry(1, 1)
  const v = leaves.attributes.position
  for (let j = 0; j < v.count; j++) {
    const p = new T.Vector3().fromBufferAttribute(v, j)
    p.multiplyScalar(1 + 0.162 * Math.sin(22 * p.x + 29 * p.y + 37 * p.z))
    v.setXYZ(j, p.x, p.y, p.z)
  }
  leaves.computeVertexNormals()
  const rnd = (n: number) => 0.5 + 0.5 * Math.sin(n * 29.78 + 3)
  k.box(0x66ac75, 0, -1.45, 0, 142, 0.4, 153)
  for (const s of signs)
    for (let axis = 0; axis < 2; axis++) {
      k.at(0, 0, 0, (s * pi) / 2 + (axis * pi) / 2, () => {
        for (let j = -6; j <= 6; j++) {
          const y = 4 + Math.round(rnd(3 * j + s) * 12),
            x = j * 8.2
          k.at(x, 0, 58 + rnd(j) * 14, 0, () => {
            k.box(j % 2 ? 0xb2c5d9 : cream, 0, y / 2, 0, 7.7, y, 8)
            k.box(steel, 0, y, 0, 8, 0.41, 8.2)
            k.box(0xa3b2bf, 1, y + 0.65, 0, 3, 1.3, 2.5)
            for (let row = 2; row < y - 1; row += 2.8) {
              k.box(0x507394, 0, row, -4, 7.45, 1.6, 0.06)
              for (let t = -2; t < 3; t++)
                k.box(
                  night && rnd(row * t) > 0.6 ? 0xffd997 : 0x89c8eb,
                  t * 1.45,
                  row,
                  -4.05,
                  1.32,
                  1.33,
                  0.08,
                  night ? 'bulb' : 'paint',
                )
            }
          })
        }
        for (let j = -6; j <= 6; j++) {
          const h = 1.28 + rnd(j + 3) * 2.05
          k.at(j * 7.33, -1.35, (axis % 2 ? 43 : 32) + rnd(j) * 4, 0, () => {
            k.bar(timber, [0, 0, 0], [0.26, h + 1.6, 0.11], 0.21, 'paint')
            for (let t = 0; t < 7; t++) {
              const a = t * 2.45,
                r = 1.12 + rnd(j + t) * 0.99
              const x = Math.sin(a) * r,
                z = Math.cos(a) * r,
                y = h + t * 0.382
              k.bar(timber, [0, h * 0.6, 0], [x, y, z], 0.09, 'paint')
              k.part(
                leaves,
                [0x1c7356, 0x40aa64, 0x77c746, 0xb5d946][Math.floor(t / 2)],
                'paint',
                new T.Matrix4().makeScale(r, r * 0.88, r * 0.89).setPosition(x, y, z),
              )
            }
          })
        }
        k.box(0xc8dbdc, 0, -0.85, axis ? 37 : 29, 80, 1.9, 0.25)
        k.box(steel, 0, 0.15, axis ? 37 : 29, 80, 0.14, 0.32)
      })
    }
}
