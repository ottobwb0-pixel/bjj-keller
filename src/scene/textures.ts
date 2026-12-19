import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, Vector2 } from 'three'

/** Kachelbares Rauschen */
function makeNoise(seed: number): (x: number, y: number, period: number) => number {
  const hash = (x: number, y: number): number => {
    let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  return (x, y, period) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const fx = x - xi, fy = y - yi
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
    const w = (n: number): number => ((n % period) + period) % period
    const a = hash(w(xi), w(yi)), b = hash(w(xi + 1), w(yi)), c = hash(w(xi), w(yi + 1)), d = hash(w(xi + 1), w(yi + 1))
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
}

type RGB = [number, number, number]
interface Texel { h: number; color: RGB; rough: number }

const clamp = (v: number): number => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Backt Farbe, Rauheit und Normalen aus einer Funktion in Kachelkoordinaten 0..1 */
function bake(size: number, strength: number, fn: (u: number, v: number) => Texel): MeshStandardMaterial {
  const n = size * size
  const color = new Uint8Array(n * 4), normal = new Uint8Array(n * 4), rough = new Uint8Array(n * 4)
  const height = new Float32Array(n)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const t = fn(x / size, y / size)
    height[i] = t.h
    color[i * 4] = clamp(t.color[0]) * 255; color[i * 4 + 1] = clamp(t.color[1]) * 255; color[i * 4 + 2] = clamp(t.color[2]) * 255; color[i * 4 + 3] = 255
    rough[i * 4] = 255; rough[i * 4 + 1] = clamp(t.rough) * 255; rough[i * 4 + 2] = 0; rough[i * 4 + 3] = 255
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const dx = (height[y * size + ((x + 1) % size)] - height[y * size + ((x + size - 1) % size)]) * strength
    const dy = (height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x]) * strength
    const l = 1 / Math.hypot(dx, dy, 1)
    normal[i * 4] = (-dx * l * 0.5 + 0.5) * 255; normal[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; normal[i * 4 + 2] = (l * 0.5 + 0.5) * 255; normal[i * 4 + 3] = 255
  }
  const tex = (data: Uint8Array<ArrayBuffer>, srgb: boolean): DataTexture => {
    const t = new DataTexture(data, size, size, RGBAFormat)
    t.wrapS = t.wrapT = RepeatWrapping
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 8
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
    t.needsUpdate = true
    return t
  }
  return new MeshStandardMaterial({ map: tex(color, true), normalMap: tex(normal, false), roughnessMap: tex(rough, false), normalScale: new Vector2(1, 1) })
}

/** Alte Ziegel, 1 Kachel = 1,6 m */
export function brick(): MeshStandardMaterial {
  const n = makeNoise(3)
  const rows = 20, cols = 6
  return bake(512, 5, (u, v) => {
    const wob = (n(u * 24, v * 24, 24) - 0.5) * 0.12
    const ry = v * rows + wob
    const row = Math.floor(ry)
    const rx = u * cols + (row % 2) * 0.5 + wob * 0.4
    const col = ((Math.floor(rx) % cols) + cols) % cols
    const fx = rx - Math.floor(rx), fy = ry - row
    const edge = Math.min(Math.min(fx, 1 - fx) * 3.2, Math.min(fy, 1 - fy))
    const r = ((row % rows) + rows) % rows
    const id = n(col * 7 + 0.5, r * 5 + 0.5, 1024), id2 = n(col * 3 + 90.5, r * 11 + 0.5, 1024)
    const fine = n(u * 128, v * 128, 128), mid = n(u * 32, v * 32, 32), big = n(u * 5, v * 5, 5)
    const body = smooth(0.05, 0.17, edge + (mid - 0.5) * 0.09)
    const tone = 0.55 + id * 0.5 + (fine - 0.5) * 0.2
    const soot = 0.68 + big * 0.42
    const brickCol: RGB = [0.43 * tone * soot, (0.2 + id2 * 0.07) * tone * soot, (0.14 + id2 * 0.06) * tone * soot]
    const g = (0.27 + fine * 0.1) * soot
    const mortar: RGB = [g, g * 0.94, g * 0.85]
    return {
      h: body * (0.8 + id * 0.35) + mid * 0.22 + fine * 0.1,
      color: [mortar[0] + (brickCol[0] - mortar[0]) * body, mortar[1] + (brickCol[1] - mortar[1]) * body, mortar[2] + (brickCol[2] - mortar[2]) * body],
      rough: 0.84 + fine * 0.14,
    }
  })
}

/** Bruchstein, 1 Kachel = 2,2 m */
export function fieldstone(): MeshStandardMaterial {
  const n = makeNoise(11)
  const cx = 7, cy = 10
  return bake(512, 7, (u, v) => {
    const px = u * cx + (n(u * 12, v * 12, 12) - 0.5) * 0.3, py = v * cy + (n(u * 12 + 40, v * 12, 12) - 0.5) * 0.3
    let d1 = 9, d2 = 9, id = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = Math.floor(px) + i, gy = Math.floor(py) + j
      const wx = ((gx % cx) + cx) % cx, wy = ((gy % cy) + cy) % cy
      const jx = gx + 0.5 + (wy % 2) * 0.35 + (n(wx * 13 + 0.5, wy * 7 + 0.5, 1024) - 0.5) * 0.65
      const jy = gy + 0.5 + (n(wx * 5 + 70.5, wy * 17 + 0.5, 1024) - 0.5) * 0.6
      const d = Math.hypot((px - jx) * 0.82, py - jy)
      if (d < d1) { d2 = d1; d1 = d; id = wx * 31 + wy * 17 } else if (d < d2) d2 = d
    }
    const body = smooth(0.03, 0.2, d2 - d1)
    const fine = n(u * 128, v * 128, 128), mid = n(u * 28, v * 28, 28), big = n(u * 4, v * 4, 4)
    const a = n(id + 0.5, 3.5, 1024), b = n(id + 0.5, 9.5, 1024)
    const tone = (0.2 + a * 0.2 + (mid - 0.5) * 0.12 + (fine - 0.5) * 0.08) * (0.72 + big * 0.4)
    const stone: RGB = [tone * (1.06 + b * 0.12), tone, tone * (0.84 + b * 0.1)]
    const m = 0.15 + fine * 0.06
    return {
      h: body * (0.8 + a * 0.6) + (1 - d1) * 0.5 * body + mid * 0.3 + fine * 0.08,
      color: [m + (stone[0] - m) * body, m * 0.95 + (stone[1] - m * 0.95) * body, m * 0.86 + (stone[2] - m * 0.86) * body],
      rough: 0.8 + fine * 0.18,
    }
  })
}

/** Betonboden mit Flecken und feuchten Stellen, 1 Kachel = 3 m */
export function concrete(): MeshStandardMaterial {
  const n = makeNoise(23)
  return bake(512, 3, (u, v) => {
    const big = n(u * 4, v * 4, 4) * 0.6 + n(u * 9, v * 9, 9) * 0.4
    const mid = n(u * 40, v * 40, 40), fine = n(u * 200, v * 200, 200)
    const crack = smooth(0.0, 0.018, Math.abs(n(u * 6 + 20, v * 6, 6) - 0.5))
    const damp = smooth(0.56, 0.72, big)
    const g = (0.19 + big * 0.07 + (mid - 0.5) * 0.05 + (fine - 0.5) * 0.05) * (1 - damp * 0.4) * (0.6 + crack * 0.4)
    return { h: mid * 0.25 + fine * 0.14 + crack * 0.35, color: [g * 1.05, g, g * 0.93], rough: 0.92 - damp * 0.45 }
  })
}

/** Holzbretter, 1 Kachel = 1,2 m, Maserung entlang u */
export function planks(): MeshStandardMaterial {
  const n = makeNoise(41)
  const boards = 6
  return bake(256, 4, (u, v) => {
    const b = Math.floor(v * boards), f = v * boards - b
    const gap = smooth(0, 0.06, Math.min(f, 1 - f))
    const id = n(b * 9 + 0.5, 4.5, 1024)
    const grain = n(u * 4 + b * 13, v * 110, 220) * 0.6 + n(u * 14, v * 200, 200) * 0.4
    const t = (0.55 + id * 0.5) * (0.6 + grain * 0.55) * (0.25 + gap * 0.75)
    return { h: gap * 0.8 + grain * 0.35, color: [0.25 * t, 0.165 * t, 0.105 * t], rough: 0.9 }
  })
}

/** Ganze Matte (5 x 5 m): 8 Bahnen zu 1 x 2 m, hellerer Rand */
export function tatami(): MeshStandardMaterial {
  const n = makeNoise(57)
  return bake(1024, 2.2, (u, v) => {
    const x = u * 5, y = v * 5
    const border = Math.min(x, y, 5 - x, 5 - y) < 0.5
    const ix = x - 0.5, iy = y - 0.5
    // Versetzt wie echte Tatami: je 2 x 2 m wechselt die Richtung
    const bx = Math.floor(ix / 2), by = Math.floor(iy / 2)
    const flip = (bx + by) % 2 !== 0
    const lx = flip ? iy - by * 2 : ix - bx * 2
    let seam = border ? Math.min(Math.abs(ix), Math.abs(iy), Math.abs(ix - 4), Math.abs(iy - 4)) : Math.min(Math.abs(lx), Math.abs(lx - 1), Math.abs(lx - 2), ix - bx * 2, 2 - (ix - bx * 2), iy - by * 2, 2 - (iy - by * 2))
    if (border) {
      const along = (p: number): number => Math.abs(p - Math.round(p))
      seam = Math.min(seam, ix < 0 || ix > 4 ? along(y - 0.5) : 9, iy < 0 || iy > 4 ? along(x - 0.5) : 9)
    }
    const s = smooth(0.003, 0.014, seam)
    const weave = Math.sin(x * 210) * Math.sin(y * 210) * 0.5 + 0.5
    const wear = n(u * 7, v * 7, 7) * 0.6 + n(u * 23, v * 23, 23) * 0.4
    const t = (0.84 + wear * 0.3 + (weave - 0.5) * 0.03) * (0.3 + s * 0.7)
    const c: RGB = border ? [0.36, 0.215, 0.17] : [0.2, 0.062, 0.064]
    return { h: s * 1.2 + weave * 0.07, color: [c[0] * t, c[1] * t, c[2] * t], rough: 0.66 + wear * 0.16 }
  })
}
