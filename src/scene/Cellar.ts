import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  DoubleSide, FogExp2, Group, HemisphereLight, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
  PlaneGeometry, PointLight, Points, Quaternion, Scene, ShaderMaterial, SphereGeometry, SpotLight, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type Camera, type Material, type WebGLRenderer,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { belts, MAT_HALF, qualityLevels, ROOM_HALF as R, ROOM_HEIGHT as H, type Quality } from '../data/config.ts'
import { brick, concrete, fieldstone, planks, tatami } from './textures.ts'

const FLOOR = -0.045
const BULB = 11
const ROOM = 4.5
const WINDOW = { x: 1.1, y: 2.12, w: 1.15, h: 0.5 }

/** Sammelt eingefärbte Teile und verschmilzt sie zu einem einzigen Netz */
class Kit {
  private readonly parts: BufferGeometry[] = []
  add(g: BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): void {
    const geo = g.index ? g.toNonIndexed() : g
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k)
    geo.applyMatrix4(new Matrix4().makeRotationFromEuler(new Mesh().rotation.set(rx, ry, rz)).setPosition(x, y, z))
    const c = new Color(color)
    const n = geo.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
    geo.setAttribute('color', new BufferAttribute(col, 3))
    this.parts.push(geo)
  }
  build(roughness: number, metalness = 0): Mesh {
    const m = new Mesh(mergeGeometries(this.parts), new MeshStandardMaterial({ vertexColors: true, roughness, metalness }))
    m.receiveShadow = true
    return m
  }
}

/** Ebene mit Texturkoordinaten in Metern */
function surface(w: number, h: number, tile: number, mat: Material): Mesh {
  const g = new PlaneGeometry(w, h)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile)
  const m = new Mesh(g, mat)
  m.receiveShadow = true
  return m
}

export class Cellar {
  readonly scene = new Scene()
  private readonly bulbLight = new SpotLight('#ffc182', BULB, 12, 1.12, 0.85, 0.85)
  private readonly roomLight = new PointLight('#ffa860', ROOM, 10, 1.3)
  private readonly moon = new SpotLight('#86aef2', 48, 12, 0.42, 0.7, 1.4)
  private readonly fill = new DirectionalLight('#d8dcea', 0.95)
  private readonly glow = new MeshBasicMaterial({ color: '#ffe0ad' })
  private readonly bulbPivot = new Group()
  private readonly shafts = new Group()
  private readonly uniforms = { time: { value: 0 }, flicker: { value: 1 }, scale: { value: 1 } }
  private dust: Points | null = null

  constructor() {
    this.scene.background = new Color('#070809')
    this.scene.fog = new FogExp2('#0c1016', 0.045)
    this.buildRoom()
    this.buildProps()
    this.buildLights()
  }

  private buildRoom(): void {
    const s = this.scene
    const brickMat = brick(), stoneMat = fieldstone()

    const floor = surface(R * 2, R * 2, 3, concrete())
    floor.rotation.x = -Math.PI / 2
    floor.position.y = FLOOR
    const ceiling = surface(R * 2, R * 2, 1.2, planks())
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.y = H
    s.add(floor, ceiling)

    // Fensterwand aus vier Stücken um die Öffnung herum
    const { x, y, w, h } = WINDOW
    const wallH = H - FLOOR
    const piece = (x0: number, x1: number, y0: number, y1: number): void => {
      const g = new PlaneGeometry(x1 - x0, y1 - y0)
      const p = g.attributes.position, uv = g.attributes.uv
      for (let i = 0; i < p.count; i++) {
        p.setXYZ(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2, -R)
        uv.setXY(i, (p.getX(i) + R) / 1.6, (p.getY(i) - FLOOR) / 1.6)
      }
      const m = new Mesh(g, brickMat)
      m.receiveShadow = true
      s.add(m)
    }
    piece(-R, x - w / 2, FLOOR, H)
    piece(x + w / 2, R, FLOOR, H)
    piece(x - w / 2, x + w / 2, FLOOR, y - h / 2)
    piece(x - w / 2, x + w / 2, y + h / 2, H)

    const front = surface(R * 2, wallH, 1.6, brickMat)
    front.position.set(0, FLOOR + wallH / 2, R)
    front.rotation.y = Math.PI
    const left = surface(R * 2, wallH, 2.2, stoneMat)
    left.position.set(-R, FLOOR + wallH / 2, 0)
    left.rotation.y = Math.PI / 2
    const right = surface(R * 2, wallH, 2.2, stoneMat)
    right.position.set(R, FLOOR + wallH / 2, 0)
    right.rotation.y = -Math.PI / 2
    s.add(front, left, right)

    // Matte mit sichtbarer Kante
    const mat = tatami()
    const top = new Mesh(new PlaneGeometry(MAT_HALF * 2, MAT_HALF * 2), mat)
    top.rotation.x = -Math.PI / 2
    top.receiveShadow = true
    const side = new Mesh(new BoxGeometry(MAT_HALF * 2 + 0.02, -FLOOR - 0.004, MAT_HALF * 2 + 0.02), new MeshStandardMaterial({ color: '#4a2219', roughness: 0.8 }))
    side.position.y = FLOOR / 2 - 0.002
    side.receiveShadow = true
    s.add(top, side)

    // Balken, Rohre, Fensterrahmen
    const wood = new Kit()
    for (const z of [-3.3, -1.1, 1.1, 3.3]) wood.add(new BoxGeometry(R * 2, 0.2, 0.17), z === -1.1 ? '#2d1e14' : '#332317', 0, H - 0.1, z)
    for (const bx of [-2.6, 2.6]) wood.add(new BoxGeometry(0.2, 0.1, R * 2), '#291b12', bx, H - 0.25, 0)
    for (const [bx, bz] of [[-2.6, -R + 0.1], [2.6, -R + 0.1], [-2.6, R - 0.1], [2.6, R - 0.1]]) wood.add(new BoxGeometry(0.2, H - 0.25, 0.2), '#2f2016', bx, (H - 0.3) / 2 + FLOOR, bz)
    const d = 0.34
    wood.add(new BoxGeometry(w + 0.16, 0.08, d), '#3b3f46', x, y - h / 2 - 0.03, -R - d / 2 + 0.05)
    wood.add(new BoxGeometry(w + 0.16, 0.08, d), '#2a2d33', x, y + h / 2 + 0.03, -R - d / 2 + 0.05)
    for (const e of [-1, 1]) wood.add(new BoxGeometry(0.08, h + 0.1, d), '#30343a', x + e * (w / 2 + 0.03), y, -R - d / 2 + 0.05)
    s.add(wood.build(0.88))

    const metal = new Kit()
    const pipe = (pts: number[][], r: number, color: string): void => {
      metal.add(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...(p as [number, number, number]))), false, 'catmullrom', 0.05), 40, r, 10), color)
    }
    pipe([[-R + 0.16, FLOOR, 3.5], [-R + 0.16, 2.28, 3.5], [-R + 0.16, 2.42, 3.36], [-R + 0.16, 2.42, -R]], 0.055, '#4c3a2c')
    pipe([[-R + 0.12, 2.6, R], [-R + 0.12, 2.6, -R]], 0.03, '#5d6064')
    for (const z of [2.2, 0, -2.2]) metal.add(new TorusGeometry(0.066, 0.016, 8, 16), '#2e2620', -R + 0.16, 2.42, z)
    for (let i = 0; i < 4; i++) metal.add(new CylinderGeometry(0.011, 0.011, h, 8), '#15171a', x - w / 2 + (w * (i + 1)) / 5, y, -R - 0.12)
    s.add(metal.build(0.55, 0.45))

    const sky = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: '#9dbdf5', fog: false }))
    sky.position.set(x, y, -R - 0.28)
    s.add(sky)
  }

  private buildProps(): void {
    const k = new Kit()
    // Sandsack an der Kette
    const [bx, bz] = [-3.65, -3.5]
    k.add(new LatheGeometry([[0, 0], [0.15, 0.01], [0.172, 0.06], [0.176, 0.4], [0.18, 0.75], [0.172, 1.08], [0.15, 1.13], [0, 1.14]].map(([r, y]) => new Vector2(r, y)), 28), '#4d241b', bx, 0.72, bz)
    for (const y of [0.86, 1.28, 1.7]) k.add(new TorusGeometry(0.176, 0.009, 6, 28), '#241410', bx, y, bz, Math.PI / 2)
    k.add(new CylinderGeometry(0.177, 0.177, 0.11, 28, 1, true), '#6f6250', bx, 1.5, bz)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      k.add(new CylinderGeometry(0.006, 0.006, 0.34, 6), '#25272a', bx + Math.cos(a) * 0.075, 2.0, bz + Math.sin(a) * 0.075, -Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42)
    }
    for (let i = 0; i < 9; i++) k.add(new TorusGeometry(0.019, 0.006, 6, 10), '#33363a', bx, 2.18 + i * 0.05, bz, 0, i % 2 ? Math.PI / 2 : 0)

    // Bank an der Steinwand
    const [cx, cz] = [4.08, 0.9]
    for (const o of [-0.12, 0.02, 0.16]) k.add(new BoxGeometry(0.125, 0.04, 1.7), o ? '#4d3420' : '#553a24', cx + o, 0.4, cz)
    for (const z of [-0.65, 0.65]) {
      k.add(new BoxGeometry(0.4, 0.05, 0.07), '#38251a', cx, 0.35, cz + z)
      for (const o of [-0.14, 0.16]) k.add(new BoxGeometry(0.06, 0.39, 0.06), '#38251a', cx + o, 0.15, cz + z)
    }
    // Zusammengelegtes Handtuch und Wasserflasche
    for (let i = 0; i < 3; i++) k.add(new BoxGeometry(0.24 - i * 0.008, 0.026, 0.33 - i * 0.012), i % 2 ? '#8d8676' : '#989180', cx, 0.434 + i * 0.027, cz - 0.45)
    k.add(new LatheGeometry([[0, 0], [0.036, 0], [0.037, 0.02], [0.034, 0.1], [0.037, 0.17], [0.03, 0.205], [0.014, 0.225], [0.014, 0.245]].map(([r, y]) => new Vector2(r, y)), 18), '#34697a', cx - 0.06, 0.42, cz + 0.35)
    k.add(new CylinderGeometry(0.017, 0.017, 0.026, 14), '#c9c2b0', cx - 0.06, 0.676, cz + 0.35)

    // Gürtel an Wandhaken, in Reihenfolge der Stufen
    k.add(new BoxGeometry(0.04, 0.09, 1.5), '#3a281b', R - 0.03, 1.78, -1.7)
    belts.slice(1).forEach((b, i) => {
      const z = -2.3 + i * 0.3
      k.add(new CylinderGeometry(0.011, 0.011, 0.1, 8), '#1d1e20', R - 0.08, 1.78, z, 0, 0, Math.PI / 2)
      const len = [0.95, 1.05, 0.9, 1.1, 0.98][i]
      for (const [o, l] of [[-0.028, len], [0.026, len - 0.14]]) {
        k.add(new BoxGeometry(0.012, l, 0.042), b.id === 'black' ? '#232123' : b.color, R - 0.075, 1.79 - l / 2, z + o, 0, 0, 0)
        k.add(new BoxGeometry(0.014, 0.1, 0.044), b.id === 'black' ? '#8e1f1c' : '#161516', R - 0.075, 1.79 - l + 0.12, z + o)
      }
      k.add(new BoxGeometry(0.02, 0.03, 0.1), b.id === 'black' ? '#232123' : b.color, R - 0.075, 1.79, z)
    })
    // Holzkiste und Eimer als Silhouetten in der Ecke
    k.add(new BoxGeometry(0.62, 0.5, 0.5), '#3d2a1b', 3.75, 0.2, -3.9, 0, 0.3)
    for (const y of [0.06, 0.34]) k.add(new BoxGeometry(0.65, 0.07, 0.53), '#4a3422', 3.75, y, -3.9, 0, 0.3)
    k.add(new CylinderGeometry(0.15, 0.115, 0.28, 18, 1), '#3f4447', -3.95, 0.095, 2.6)
    this.scene.add(k.build(0.8))
  }

  private buildLights(): void {
    const s = this.scene
    s.add(new HemisphereLight('#8e9cba', '#5a4030', 1.15))

    // Glühbirne mit Kabel und Fassung
    this.bulbPivot.position.set(0, H, 0)
    const cord = new Mesh(new CylinderGeometry(0.006, 0.006, 0.33, 6), new MeshStandardMaterial({ color: '#111111', roughness: 0.7 }))
    cord.position.y = -0.165
    const socket = new Mesh(new CylinderGeometry(0.022, 0.026, 0.07, 14), new MeshStandardMaterial({ color: '#2a211a', roughness: 0.4, metalness: 0.6 }))
    socket.position.y = -0.36
    const bulb = new Mesh(new SphereGeometry(0.038, 18, 14), this.glow)
    bulb.position.y = -0.428
    bulb.scale.y = 1.18
    const halo = new Mesh(new PlaneGeometry(0.95, 0.95), this.additive(`
      float d = length(vUv - 0.5) * 2.0;
      float a = pow(max(0.0, 1.0 - d), 3.0) * 0.75 * flicker;
      gl_FragColor = vec4(vec3(1.0, 0.68, 0.36) * a, 1.0);`))
    halo.position.y = -0.43
    halo.name = 'halo'
    this.bulbPivot.add(cord, socket, bulb, halo)
    s.add(this.bulbPivot)

    this.bulbLight.position.set(0, H - 0.5, 0)
    this.bulbLight.castShadow = true
    this.bulbLight.shadow.bias = -0.0006
    this.bulbLight.shadow.normalBias = 0.018
    this.bulbLight.shadow.radius = 2.5
    this.bulbLight.shadow.camera.near = 0.2
    this.bulbLight.shadow.camera.far = 5
    this.roomLight.position.set(0, H - 0.6, 0)
    s.add(this.bulbLight, this.bulbLight.target, this.roomLight)

    const from = new Vector3(WINDOW.x, WINDOW.y + 0.4, -R - 0.7), to = new Vector3(-0.5, 0, 0.4)
    this.moon.position.copy(from)
    this.moon.target.position.copy(to)
    s.add(this.moon, this.moon.target, this.fill, this.fill.target)

    // Sichtbarer Mondstrahl und Lichtkegel der Birne
    const dir = to.clone().sub(from)
    const len = dir.length() + 0.4
    const beam = new Mesh(new CylinderGeometry(0.42, 1.25, len, 36, 1, true), this.shaftMaterial('vec3(0.36, 0.52, 0.95)', 0.2))
    beam.position.copy(from).addScaledVector(dir.clone().normalize(), len / 2)
    beam.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), dir.clone().normalize()))
    const cone = new Mesh(new ConeGeometry(2.5, 2.3, 40, 1, true), this.shaftMaterial('vec3(1.0, 0.6, 0.28)', 0.055))
    cone.position.y = H - 0.45 - 1.15
    this.shafts.add(beam, cone)
    s.add(this.shafts)
  }

  private additive(body: string): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float time; uniform float flicker; varying vec2 vUv; void main(){ ${body} }`,
    })
  }

  private shaftMaterial(color: string, strength: number): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){
          // Kanten weich ausblenden, damit der Kegel wie Licht und nicht wie Glas wirkt
          float rim = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
          float along = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          float drift = 0.85 + 0.15 * sin(vUv.x * 18.0 + time * 0.25) * sin(vUv.y * 7.0 - time * 0.18);
          gl_FragColor = vec4(${color} * rim * along * drift * ${strength.toFixed(3)}, 1.0);
        }`,
    })
  }

  setQuality(q: Quality, renderer: WebGLRenderer): void {
    const level = qualityLevels[q]
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    const sh = this.bulbLight.shadow
    if (sh.mapSize.x !== level.shadowSize) {
      sh.mapSize.set(level.shadowSize, level.shadowSize)
      sh.map?.dispose()
      sh.map = null
    }
    this.shafts.visible = level.shafts
    if (this.dust) { this.scene.remove(this.dust); this.dust.geometry.dispose(); this.dust = null }
    if (level.dust) {
      const pos = new Float32Array(level.dust * 3)
      for (let i = 0; i < level.dust; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 7; pos[i * 3 + 1] = Math.random() * 2.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 7
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(pos, 3))
      this.dust = new Points(g, new ShaderMaterial({
        uniforms: this.uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
        vertexShader: `uniform float time; uniform float scale; varying float vA;
          void main(){
            vec3 p = position;
            p.x += sin(time * 0.11 + position.z * 3.0) * 0.35;
            p.z += cos(time * 0.09 + position.x * 3.0) * 0.35;
            p.y = mod(position.y - time * 0.018 + sin(time * 0.2 + position.x * 5.0) * 0.06, 2.5);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float twinkle = 0.5 + 0.5 * sin(time * 0.9 + position.x * 40.0);
            vA = (0.12 + 0.3 * twinkle) * smoothstep(0.35, 0.9, -mv.z) * (1.0 - smoothstep(2.0, 3.6, length(p.xz)) * 0.7);
            gl_PointSize = clamp(scale * 4.2 / -mv.z, 1.0, 14.0);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.82, 0.6) * vA * pow(max(0.0, 1.0 - d), 1.6), 1.0); }',
      }))
      this.dust.frustumCulled = false
      this.scene.add(this.dust)
    }
  }

  update(time: number, camera: Camera, pixelRatio: number): void {
    this.uniforms.time.value = time
    this.uniforms.scale.value = pixelRatio * 2
    // Ruhiges Grundflackern, selten ein kurzer Einbruch
    const dip = Math.max(0, Math.sin(time * 0.37) * Math.sin(time * 0.91 + 1.3) - 0.86) * 2.4 * (0.5 + 0.5 * Math.sin(time * 47))
    const f = 1 + Math.sin(time * 11) * 0.012 + Math.sin(time * 17.3) * 0.01 - dip
    this.uniforms.flicker.value = f
    this.bulbLight.intensity = BULB * f
    this.roomLight.intensity = ROOM * f
    this.glow.color.setRGB(1 * f, 0.86 * f, 0.62 * f)
    this.bulbPivot.rotation.set(Math.sin(time * 0.5) * 0.012, 0, Math.cos(time * 0.43) * 0.012)
    const halo = this.bulbPivot.getObjectByName('halo')
    halo?.quaternion.copy(this.bulbPivot.quaternion).invert().multiply(camera.quaternion)
    // Leichtes Fülllicht aus Kamerarichtung, damit die Kämpfer immer lesbar bleiben
    this.fill.position.copy(camera.position).setY(camera.position.y + 0.6)
    this.fill.target.position.set(0, 0.8, 0)
  }
}
