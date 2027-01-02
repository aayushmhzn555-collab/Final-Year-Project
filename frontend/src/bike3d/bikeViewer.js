// Shows the 3D bike, lets people turn it, and reports which part was clicked.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildBike } from './bikeModel'

const HIGHLIGHT = new THREE.Color('#ff5a1f')
const CENTRE = new THREE.Vector3(-0.05, 0.6, 0)

// Where the camera stands for each view
const VIEWS = {
  right: [0.5, 0.35, 2.7],
  left: [-0.5, 0.35, -2.7],
  front: [2.75, 0.6, 1.8],
  back: [-2.75, 0.7, 1.8]
}

// Parts that cannot be seen well from the right side
const PART_VIEWS = {
  chain: 'left',
  battery: 'left',
  headlight: 'front',
  indicators: 'front',
  meter: 'back',
  'tail-light': 'back'
}

export const createBikeViewer = (container, { onPick, colour }) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.95
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.VSMShadowMap
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab'
  container.appendChild(canvas)

  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.8
  const sun = new THREE.DirectionalLight('#ffffff', 2)
  sun.position.set(0.5, 3, 0.9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.01
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5 })
  scene.add(sun)
  const fill = new THREE.DirectionalLight('#ffffff', 1.1) // lights the left side
  fill.position.set(-0.5, 1.2, -3)
  scene.add(fill)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.22 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  ground.userData.ignore = true
  scene.add(ground)
  const bike = buildBike(colour)
  scene.add(bike)

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30)
  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(CENTRE)
  controls.enablePan = false
  controls.enableZoom = false // so the mouse wheel still scrolls the page
  controls.maxPolarAngle = Math.PI * 0.52
  controls.minPolarAngle = Math.PI * 0.12
  canvas.style.touchAction = 'pan-y' // and a finger can still scroll it

  let zoom = 1
  let selected = []
  let hovered = null
  let clicked = null
  let move = null
  let frame = 0

  // Draw only when something changed, to save battery
  const draw = () => {
    frame = 0
    if (move) {
      move.t = Math.min(1, (performance.now() - move.start) / 550)
      const ease = 1 - (1 - move.t) ** 3
      const now = new THREE.Spherical(
        THREE.MathUtils.lerp(move.from.radius, move.to.radius, ease),
        THREE.MathUtils.lerp(move.from.phi, move.to.phi, ease),
        THREE.MathUtils.lerp(move.from.theta, move.to.theta, ease)
      )
      controls.target.lerpVectors(move.fromTarget, move.toTarget, ease)
      camera.position.setFromSpherical(now).add(controls.target)
      if (move.t === 1) move = null
      controls.update()
      requestDraw()
    }
    renderer.render(scene, camera)
  }
  const requestDraw = () => {
    frame ||= requestAnimationFrame(draw)
  }
  controls.addEventListener('change', requestDraw)

  // A narrow box needs the camera further away to fit the whole bike
  const distance = () => Math.max(2.85, 4.3 / camera.aspect) / zoom

  const moveTo = (direction, target = CENTRE, closer = 1) => {
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...direction))
    to.radius = distance() * closer
    // turn the short way round
    to.theta += Math.round((from.theta - to.theta) / (Math.PI * 2)) * Math.PI * 2
    move = { from, to, fromTarget: controls.target.clone(), toTarget: target.clone(), start: performance.now() }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) move.start = -1e9
    requestDraw()
  }

  const paintHighlights = () => {
    bike.children.forEach((mesh) => {
      const { part } = mesh.userData
      const { material } = mesh
      mesh.userData.normal ??= { emissive: material.emissive.clone(), strength: material.emissiveIntensity }
      const on = selected.includes(part)
      const over = part === hovered
      material.emissive.copy(on || over ? HIGHLIGHT : mesh.userData.normal.emissive)
      material.emissiveIntensity = on ? 0.55 : over ? 0.3 : mesh.userData.normal.strength
    })
    requestDraw()
  }

  // Shoot a ray from the camera through the mouse and take the first mesh it hits
  const raycaster = new THREE.Raycaster()
  const partUnder = (event) => {
    const box = canvas.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2
    ), camera)
    return raycaster.intersectObjects(bike.children)[0]?.object.userData.part ?? null
  }
  let down = null
  canvas.addEventListener('pointerdown', (event) => {
    move = null
    down = [event.clientX, event.clientY]
  })
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const part = partUnder(event)
    canvas.style.cursor = part ? 'pointer' : 'grab'
    if (part !== hovered) {
      hovered = part
      paintHighlights()
    }
  })
  canvas.addEventListener('pointerleave', () => {
    hovered = null
    paintHighlights()
  })
  canvas.addEventListener('pointerup', (event) => {
    // A drag turns the bike; only a click that stayed in place picks a part
    if (!down || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return
    const part = partUnder(event)
    if (!part) return
    clicked = part
    onPick(part)
  })

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    camera.position.sub(controls.target).setLength(distance()).add(controls.target)
    controls.update()
    requestDraw()
  }
  camera.position.set(...VIEWS.right).add(CENTRE)
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  // from the front or back a wheel is close to the camera, so stand further away
  const showSide = (name) => moveTo(VIEWS[name], CENTRE, name === 'front' || name === 'back' ? 1.18 : 1)

  return {
    view: showSide,
    zoomBy: (factor) => {
      zoom = THREE.MathUtils.clamp(zoom * factor, 0.8, 2.6)
      moveTo(camera.position.clone().sub(controls.target).toArray(), controls.target)
    },
    // Light up these parts, and turn the bike so the first one can be seen.
    // A part that was clicked on the bike is already in view, so stay there.
    select: (parts) => {
      selected = parts
      paintHighlights()
      if (parts[0] !== clicked) showSide(PART_VIEWS[parts[0]] || 'right')
      clicked = null
    },
    destroy: () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      controls.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }
}
