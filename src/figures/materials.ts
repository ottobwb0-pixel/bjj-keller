import { MeshStandardMaterial } from 'three'

/**
 * Stoff mit Webstruktur. Die Struktur wird aus den Ruhekoordinaten berechnet,
 * braucht also keine Textur und klebt fest am Stoff, auch wenn er sich biegt.
 */
export function clothMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        float weave(vec3 p) {
          vec2 u = vec2(p.x + p.z, p.y) * 950.0;
          float row = floor(u.y / 3.14159);
          return sin(u.x + row * 1.5708) * sin(u.y);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // Aus der Ferne ausblenden, sonst flimmert das Muster
          float px = length(fwidth(vRest)) * 950.0;
          float amount = 1.0 - smoothstep(0.5, 1.9, px);
          if (amount > 0.01) {
            float h = weave(vRest) * 0.00055 * amount;
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
            normal = normalize(abs(det) * normal - grad);
          }
        }`)
  }
  return m
}
