// A motorcycle built from simple three.js shapes, so no downloaded model is needed.
// Units are metres. x points to the front, y up, z to the rider's right.
// Every shape is tagged with the part it belongs to, which is how clicks are matched.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const REAR = new THREE.Vector3(-0.69, 0.31, 0)
const FRONT = new THREE.Vector3(0.69, 0.31, 0)
const v = (x, y, z = 0) => new THREE.Vector3(x, y, z)

const makeMaterials = (paintColour) => {
  const metal = (color, roughness, metalness = 1) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  return {
    paint: new THREE.MeshPhysicalMaterial({
      color: paintColour, roughness: 0.35, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06
    }),
    chrome: metal('#e3e6ea', 0.12),
    steel: metal('#a7adb4', 0.32),
    alloy: metal('#8d9299', 0.45),
    engine: metal('#6f757c', 0.5, 0.85),
    black: metal('#1b1d20', 0.45, 0.5),
    plastic: metal('#16181a', 0.7, 0),
    rubber: metal('#17181a', 0.92, 0),
    leather: metal('#2b211c', 0.75, 0),
    gold: metal('#b98b3c', 0.35),
    spring: metal('#c9302c', 0.4, 0.3),
    orange: new THREE.MeshStandardMaterial({ color: '#ff8a1f', roughness: 0.25, emissive: '#7a3200', emissiveIntensity: 0.5 }),
    red: new THREE.MeshStandardMaterial({ color: '#c4151c', roughness: 0.2, emissive: '#6d0006', emissiveIntensity: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#f4f8ff', roughness: 0.05, metalness: 0, clearcoat: 1, emissive: '#dfe9ff', emissiveIntensity: 0.25 }),
    dial: new THREE.MeshStandardMaterial({ color: '#f2f3ee', roughness: 0.5 })
  }
}

// ---- shape helpers ----

const tube = (points, radius, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'centripetal'), 64, radius, 14, closed)

// A straight rod between two points
const rod = (from, to, radius, radiusEnd = radius) => {
  const length = from.distanceTo(to)
  const geometry = new THREE.CylinderGeometry(radiusEnd, radius, length, 28)
  geometry.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(v(0, 1), to.clone().sub(from).normalize())
  )
  return geometry.translate(...from.clone().add(to).multiplyScalar(0.5))
}

const box = (w, h, d, r, at, tilt = 0) =>
  new RoundedBoxGeometry(w, h, d, 4, r).rotateZ(tilt).translate(at.x, at.y, at.z)

// Spin a profile [[radius, sideways], ...] around an axle. Angle 0 is the bottom.
const spin = (profile, at, start = 0, angle = Math.PI * 2, steps = 96) =>
  new THREE.LatheGeometry(profile.map(([r, side]) => new THREE.Vector2(r, side)), steps, start, angle)
    .rotateX(Math.PI / 2)
    .translate(at.x, at.y, at.z)

// A smooth body through cross-sections [x, bottom, top, halfWidth], like slices of a loaf.
const loft = (sections, squareness = 2.4) => {
  const curves = [1, 2, 3].map(
    (i) => new THREE.CatmullRomCurve3(sections.map((s) => v(s[0], s[i])), false, 'centripetal')
  )
  const rings = 40
  const sides = 36
  const positions = []
  const index = []
  const power = (n) => Math.sign(n) * Math.abs(n) ** (2 / squareness)
  for (let i = 0; i <= rings; i++) {
    const [bottom, top, width] = curves.map((curve) => curve.getPoint(i / rings))
    const middle = (bottom.y + top.y) / 2
    const half = (top.y - bottom.y) / 2
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2
      positions.push(bottom.x, middle + half * power(Math.sin(a)), Math.max(width.y, 0.002) * power(Math.cos(a)))
      if (i < rings && j < sides) {
        const p = i * (sides + 1) + j
        index.push(p, p + sides + 1, p + 1, p + 1, p + sides + 1, p + sides + 2)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// A flat plate cut from an outline of [x, y] points
const plate = (outline, depth, z, bevel = 0.008, holes = []) => {
  const shape = new THREE.Shape(new THREE.SplineCurve([...outline, outline[0]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80))
  shape.holes = holes
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4
  }).translate(0, 0, z)
}

const brakeDisc = (outer, inner, at) => {
  const shape = new THREE.Shape().absarc(0, 0, outer, 0, Math.PI * 2)
  shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, Math.PI * 2))
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2
    const r = inner + (outer - inner) * (0.3 + 0.2 * (i % 3))
    shape.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0045, 0, Math.PI * 2))
  }
  return new THREE.ExtrudeGeometry(shape, { depth: 0.005, bevelEnabled: false, curveSegments: 48 })
    .translate(at.x, at.y, at.z)
}

const coil = (from, to, radius, turns, thickness) => {
  const axis = to.clone().sub(from)
  const turn = new THREE.Quaternion().setFromUnitVectors(v(0, 1), axis.clone().normalize())
  const points = []
  for (let i = 0; i <= turns * 14; i++) {
    const a = (i / 14) * Math.PI * 2
    points.push(
      v(Math.cos(a) * radius, (i / (turns * 14)) * axis.length(), Math.sin(a) * radius)
        .applyQuaternion(turn).add(from)
    )
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), turns * 24, thickness, 8)
}

const treadTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 256
  const c = canvas.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 64, 256)
  c.strokeStyle = '#000'
  c.lineWidth = 7
  for (const [x1, y1, x2, y2] of [[6, 122, 34, 84], [34, 84, 42, 52], [38, 134, 60, 172], [60, 172, 52, 206]]) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.repeat.set(30, 1)
  return texture
}

// ---- the bike ----

export const buildBike = (paintColour = '#7d1116') => {
  const bike = new THREE.Group()
  const m = makeMaterials(paintColour)
  const add = (part, material, ...geometries) => {
    for (const geometry of geometries) {
      // Each mesh gets its own material copy, so one part can light up alone
      const mesh = new THREE.Mesh(geometry, m[material].clone())
      mesh.material.side = THREE.DoubleSide // thin shapes like mudguards show both faces
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.userData.part = part
      bike.add(mesh)
    }
  }
  const bothSides = (make) => [make(1), make(-1)]
  m.rubber.bumpMap = treadTexture()
  m.rubber.bumpScale = 4

  // Wheels: tyre, rim, spokes, hub
  for (const [part, at, w] of [['front-tyre', FRONT, 0.052], ['rear-tyre', REAR, 0.066]]) {
    const profile = []
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI
      profile.push([0.243 + 0.072 * Math.sin(a) ** 0.75, -Math.cos(a) * w * (1 - 0.12 * Math.cos(a) ** 8)])
    }
    add(part, 'rubber', spin(profile, at))
    const r = w * 0.8
    add('rims', 'black', spin([[0.247, -r], [0.252, -r], [0.243, -r * 0.8], [0.222, -r * 0.5], [0.216, 0], [0.222, r * 0.5], [0.243, r * 0.8], [0.252, r], [0.247, r]], at))
    for (let i = 0; i < 10; i++) {
      const a = Math.floor(i / 2) * ((Math.PI * 2) / 5) + (i % 2 ? 0.17 : -0.17)
      const b = Math.floor(i / 2) * ((Math.PI * 2) / 5) + (i % 2 ? 0.08 : -0.08)
      add('rims', 'black', rod(v(at.x + Math.cos(b) * 0.03, at.y + Math.sin(b) * 0.03), v(at.x + Math.cos(a) * 0.222, at.y + Math.sin(a) * 0.222), 0.014, 0.009))
    }
    add('rims', 'black', rod(v(at.x, at.y, -0.06), v(at.x, at.y, 0.06), 0.036))
    add('rims', 'steel', rod(v(at.x, at.y, -0.125), v(at.x, at.y, 0.125), 0.011))
  }

  // Brakes
  const discAt = (wheel, z) => v(wheel.x, wheel.y, z)
  add('front-brake', 'steel', brakeDisc(0.148, 0.1, discAt(FRONT, 0.066)))
  add('front-brake', 'black', brakeDisc(0.104, 0.05, discAt(FRONT, 0.064)))
  add('front-brake', 'gold', box(0.05, 0.105, 0.05, 0.012, v(0.575, 0.375, 0.072), 0.45))
  add('front-brake', 'plastic', tube([v(0.58, 0.42, 0.085), v(0.5, 0.56, 0.13), v(0.44, 0.78, 0.14), v(0.4, 0.97, 0.2)], 0.005))
  add('rear-brake', 'steel', brakeDisc(0.118, 0.076, discAt(REAR, 0.08)))
  add('rear-brake', 'black', brakeDisc(0.08, 0.04, discAt(REAR, 0.078)))
  add('rear-brake', 'gold', box(0.1, 0.045, 0.045, 0.012, v(-0.63, 0.425, 0.085), -0.45))
  add('brake-lever', 'steel', tube([v(0.36, 1.035, 0.2), v(0.4, 1.03, 0.25), v(0.395, 1.025, 0.34), v(0.37, 1.02, 0.385)], 0.006))
  add('brake-lever', 'plastic', box(0.05, 0.035, 0.05, 0.01, v(0.365, 1.065, 0.19)))
  add('brake-lever', 'steel', tube([v(-0.16, 0.34, 0.19), v(-0.05, 0.31, 0.2), v(0.02, 0.32, 0.2)], 0.007))

  // Suspension: fork, clamps, swingarm, two rear shocks
  const forkTop = (z) => v(0.385, 0.985, z)
  const forkAt = (t, z) => v(0.69, 0.31, z).lerp(forkTop(z), t)
  add('fork', 'chrome', ...bothSides((s) => rod(forkAt(0.3, s * 0.1), forkTop(s * 0.1), 0.0185)))
  add('fork', 'black', ...bothSides((s) => rod(forkAt(-0.03, s * 0.1), forkAt(0.46, s * 0.1), 0.027, 0.029)))
  add('fork', 'plastic', ...bothSides((s) => rod(forkAt(0.45, s * 0.1), forkAt(0.49, s * 0.1), 0.032)))
  add('fork', 'alloy', box(0.075, 0.028, 0.26, 0.012, forkAt(0.97, 0), 0.43), box(0.085, 0.032, 0.265, 0.012, forkAt(0.72, 0), 0.43))
  const pivot = (z) => v(-0.17, 0.37, z)
  add('swingarm', 'black', ...bothSides((s) => tube([pivot(s * 0.1), v(-0.42, 0.335, s * 0.105), v(-0.73, 0.31, s * 0.105)], 0.02)))
  add('swingarm', 'alloy', rod(pivot(-0.135), pivot(0.135), 0.018))
  for (const s of [1, -1]) {
    const low = v(-0.585, 0.36, s * 0.14)
    const high = v(-0.44, 0.735, s * 0.14)
    add('shocks', 'chrome', rod(low, high, 0.011))
    add('shocks', 'black', rod(low, low.clone().lerp(high, 0.3), 0.021), rod(low.clone().lerp(high, 0.84), high, 0.027))
    add('shocks', 'spring', coil(low.clone().lerp(high, 0.16), low.clone().lerp(high, 0.86), 0.029, 9, 0.0055))
  }

  // Frame
  add('frame', 'black',
    tube([v(0.42, 0.87), v(0.2, 0.79), v(-0.05, 0.735)], 0.026),
    rod(v(0.395, 0.95), v(0.455, 0.79), 0.034),
    ...bothSides((s) => tube([v(-0.02, 0.735, s * 0.04), v(-0.2, 0.735, s * 0.1), v(-0.45, 0.755, s * 0.115), v(-0.76, 0.8, s * 0.07)], 0.014)),
    ...bothSides((s) => tube([v(0.43, 0.81, s * 0.02), v(0.335, 0.52, s * 0.05), v(0.27, 0.27, s * 0.08), v(0.05, 0.235, s * 0.1), v(-0.16, 0.26, s * 0.11), v(-0.18, 0.5, s * 0.11), v(-0.12, 0.73, s * 0.06)], 0.015)),
    ...bothSides((s) => rod(v(-0.17, 0.42, s * 0.11), v(-0.45, 0.75, s * 0.115), 0.012))
  )
  add('frame', 'rubber', ...bothSides((s) => rod(v(-0.1, 0.29, s * 0.13), v(-0.1, 0.29, s * 0.23), 0.013)))
  add('frame', 'black', tube([v(-0.02, 0.25, -0.12), v(-0.07, 0.12, -0.17), v(-0.1, 0.012, -0.22)], 0.01), box(0.06, 0.012, 0.035, 0.005, v(-0.1, 0.008, -0.225)))
  add('frame', 'black', tube([v(0.35, 1.035, 0.38), v(0.345, 1.045, 0.2), v(0.385, 1.015, 0.07), v(0.385, 1.015, -0.07), v(0.345, 1.045, -0.2), v(0.35, 1.035, -0.38)].map((p) => v(p.x - Math.abs(p.z) * 0.12, p.y, p.z)), 0.011))
  add('frame', 'rubber', ...bothSides((s) => rod(v(0.32, 1.042, s * 0.26), v(0.305, 1.036, s * 0.39), 0.0165)))
  for (const s of [1, -1]) {
    add('frame', 'black', tube([v(0.33, 1.05, s * 0.22), v(0.35, 1.13, s * 0.25), v(0.345, 1.18, s * 0.28)], 0.0055))
    add('frame', 'black', new THREE.SphereGeometry(0.05, 32, 20).scale(0.22, 0.8, 1.1).translate(0.345, 1.2, s * 0.295))
    add('frame', 'chrome', new THREE.CircleGeometry(0.046, 32).scale(1.08, 0.78, 1).rotateY(-Math.PI / 2).translate(0.333, 1.2, s * 0.295))
  }

  // Bodywork
  add('tank', 'paint', loft([[-0.15, 0.755, 0.79, 0.04], [-0.12, 0.735, 0.83, 0.085], [-0.02, 0.72, 0.893, 0.118], [0.12, 0.715, 0.94, 0.147], [0.25, 0.735, 0.945, 0.148], [0.345, 0.78, 0.91, 0.115], [0.385, 0.815, 0.87, 0.05]], 2.7))
  add('tank', 'chrome', rod(v(0.13, 0.935), v(0.131, 0.952), 0.032, 0.028))
  add('seat', 'leather', loft([[-0.69, 0.84, 0.86, 0.05], [-0.65, 0.805, 0.895, 0.095], [-0.48, 0.785, 0.9, 0.122], [-0.38, 0.775, 0.868, 0.13], [-0.26, 0.765, 0.84, 0.13], [-0.15, 0.765, 0.84, 0.095], [-0.115, 0.775, 0.825, 0.06]], 3))
  add('tail', 'paint', loft([[-0.83, 0.815, 0.835, 0.03], [-0.78, 0.785, 0.85, 0.065], [-0.66, 0.76, 0.835, 0.1], [-0.5, 0.745, 0.8, 0.118], [-0.34, 0.745, 0.785, 0.1]], 2.6))
  add('tail', 'black', ...bothSides((s) => tube([v(-0.45, 0.8, s * 0.13), v(-0.64, 0.86, s * 0.125), v(-0.8, 0.885, s * 0.075), v(-0.83, 0.887, 0)], 0.009)))
  const panel = [[-0.36, 0.72], [-0.14, 0.715], [-0.14, 0.6], [-0.2, 0.53], [-0.3, 0.57]]
  add('tail', 'paint', plate(panel, 0.014, 0.112), plate([[-0.36, 0.72], [-0.15, 0.72], [-0.2, 0.665], [-0.33, 0.67]], 0.012, -0.126))
  const guard = (w, r) => Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12 - 0.5) * 2
    return [r - Math.abs(a) ** 2.6 * 0.032, a * w]
  })
  add('mudguards', 'paint', spin(guard(0.062, 0.338), FRONT, Math.PI * 0.74, Math.PI * 0.64, 48))
  add('mudguards', 'black', ...bothSides((s) => tube([forkAt(0.4, s * 0.085), v(0.6, 0.6, s * 0.065), v(0.66, 0.642, s * 0.04)], 0.007)))
  add('mudguards', 'plastic', spin(guard(0.078, 0.36), v(REAR.x, REAR.y + 0.035, 0), Math.PI * 0.88, Math.PI * 0.56, 48))
  add('mudguards', 'dial', box(0.006, 0.12, 0.19, 0.002, v(-1.035, 0.5, 0), -0.22))

  // Engine
  const LEAN = -0.16 // the cylinder leans forward a little
  add('engine-block', 'engine', plate([[-0.19, 0.42], [-0.15, 0.49], [0.03, 0.5], [0.2, 0.47], [0.235, 0.38], [0.2, 0.28], [0.03, 0.255], [-0.14, 0.275]], 0.17, -0.085, 0.022))
  const cover = (r, h) => [[0, h], [r * 0.6, h * 0.96], [r * 0.86, h * 0.72], [r, h * 0.2], [r, 0]]
  add('engine-block', 'alloy', spin(cover(0.092, 0.04), v(0.02, 0.37, 0.106)), spin(cover(0.056, 0.03), v(0.155, 0.375, 0.106)))
  add('engine-block', 'alloy', spin(cover(0.086, -0.036), v(0.12, 0.37, -0.106)), spin(cover(0.05, -0.026), v(-0.09, 0.385, -0.106)))
  add('engine-block', 'black', spin([[0.03, 0.041], [0.05, 0.04], [0.05, 0.037]], v(0.02, 0.37, 0.108)))
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    const wide = 0.168 - 0.018 * Math.abs(t - 0.4)
    add('cylinder', i % 2 ? 'engine' : 'alloy', box(wide, 0.0105, 0.19, 0.004, v(0.118 + t * 0.026, 0.5 + t * 0.145), LEAN))
  }
  add('cylinder', 'black', rod(v(0.112, 0.47), v(0.145, 0.67), 0.064))
  add('cylinder', 'alloy', box(0.15, 0.05, 0.165, 0.018, v(0.149, 0.677), LEAN), box(0.1, 0.026, 0.12, 0.012, v(0.154, 0.708), LEAN))
  add('cylinder', 'black', rod(v(0.07, 0.625), v(-0.07, 0.64), 0.026), box(0.13, 0.12, 0.13, 0.025, v(-0.125, 0.64, 0)))
  const pipe = [v(0.2, 0.635, 0.035), v(0.3, 0.63, 0.06), v(0.345, 0.5, 0.1), v(0.31, 0.3, 0.13), v(0.18, 0.215, 0.145), v(-0.1, 0.215, 0.155), v(-0.3, 0.25, 0.17)]
  add('exhaust', 'chrome', tube(pipe, 0.0195))
  add('exhaust', 'chrome', rod(v(-0.27, 0.243, 0.168), v(-0.37, 0.265, 0.176), 0.021, 0.044), rod(v(-0.37, 0.265, 0.176), v(-0.86, 0.375, 0.192), 0.044, 0.05))
  add('exhaust', 'black', rod(v(-0.86, 0.375, 0.192), v(-0.885, 0.381, 0.193), 0.046, 0.032), box(0.17, 0.03, 0.01, 0.004, v(-0.5, 0.3, 0.229), -0.22))

  // Chain set on the left
  const sprocket = (r, at) => brakeDisc(r, r * 0.45, at)
  add('chain', 'steel', sprocket(0.088, v(REAR.x, REAR.y, -0.095)), sprocket(0.036, v(-0.12, 0.385, -0.095)))
  const loop = []
  for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.5 + i / 14) ; loop.push(v(REAR.x + Math.cos(a) * 0.09, REAR.y + Math.sin(a) * 0.09, -0.0925)) }
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.5 + i / 8); loop.push(v(-0.12 + Math.cos(a) * 0.038, 0.385 + Math.sin(a) * 0.038, -0.0925)) }
  add('chain', 'gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true, 'centripetal'), 220, 0.0075, 6, true))

  // Electricals
  const lamp = (profile, at) => new THREE.LatheGeometry(profile.map(([r, d]) => new THREE.Vector2(r, d)), 48).rotateZ(-Math.PI / 2).translate(at.x, at.y, at.z)
  const lampAt = v(0.5, 0.875)
  add('headlight', 'black', lamp([[0, -0.085], [0.045, -0.078], [0.08, -0.04], [0.09, 0.01], [0.09, 0.03]], lampAt))
  add('headlight', 'chrome', lamp([[0.09, 0.022], [0.095, 0.03], [0.092, 0.042], [0.08, 0.043]], lampAt))
  add('headlight', 'glass', lamp([[0.082, 0.038], [0.06, 0.05], [0.03, 0.057], [0, 0.059]], lampAt))
  add('headlight', 'black', ...bothSides((s) => rod(v(0.44, 0.87, s * 0.1), v(0.5, 0.875, s * 0.088), 0.01)))
  add('meter', 'black', rod(v(0.415, 1.0), v(0.4, 1.035), 0.05, 0.054))
  add('meter', 'dial', rod(v(0.4, 1.035), v(0.3985, 1.0385), 0.046))
  add('meter', 'red', box(0.004, 0.003, 0.05, 0.001, v(0.397, 1.041, 0.014)))
  for (const s of [1, -1]) {
    for (const [x, y, z] of [[0.45, 0.82, 0.17], [-0.8, 0.765, 0.13]]) {
      add('indicators', 'black', rod(v(x, y, s * (z - 0.07)), v(x, y, s * z), 0.006))
      add('indicators', 'orange', new THREE.CapsuleGeometry(0.018, 0.03, 8, 20).rotateZ(Math.PI / 2).translate(x, y, s * (z + 0.008)))
    }
  }
  add('tail-light', 'red', new RoundedBoxGeometry(0.03, 0.04, 0.115, 4, 0.012).translate(-0.835, 0.825, 0))
  add('battery', 'plastic', box(0.13, 0.095, 0.05, 0.008, v(-0.235, 0.6, -0.095)))
  add('battery', 'dial', box(0.09, 0.035, 0.004, 0.001, v(-0.235, 0.595, -0.122)))
  add('battery', 'red', rod(v(-0.275, 0.645, -0.095), v(-0.275, 0.66, -0.095), 0.01))
  add('battery', 'steel', rod(v(-0.195, 0.645, -0.095), v(-0.195, 0.66, -0.095), 0.01))

  return bike
}
