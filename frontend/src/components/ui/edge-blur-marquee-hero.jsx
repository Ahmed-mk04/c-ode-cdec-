import "./edge-blur-marquee-hero.css"
import * as React from "react"
import { useEffect, useRef, useState } from "react"

/**
 * Edge Blur Marquee Hero by Cycloto (https://cycloto.com)
 *
 * A full-screen hero with up to three endless rows of images drifting
 * sideways, each in its own direction. The middle stays crisp; toward the
 * edges the rows curve into a tunnel and melt like liquid: cards flare
 * taller, smear outward, blur and split into rainbow streaks. A headline,
 * subheadline and button (or your own children) sit in the middle on a soft
 * blurred backdrop.
 *
 * Drawn with WebGL in a single pass. If WebGL is missing (or an image host
 * blocks cross-origin use) a simple flat marquee is shown instead.
 * No dependencies besides React. White by default; every colour is a
 * prop (background, backdropColor, headlineColor, subheadlineColor,
 * buttonColor, buttonTextColor) and accepts any CSS colour or theme variable.
 *
 * Images must allow cross-origin use (CORS), e.g. Unsplash or your own CDN.
 */

// ---------- small helpers ----------

function mod(n, m) {
  return ((n % m) + m) % m
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function rotate(list, by) {
  if (!list.length) return list
  const k = mod(by, list.length)
  return list.slice(k).concat(list.slice(0, k))
}

// Live "prefers-reduced-motion" value (updates if the user changes it).
function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return reduced
}

// True while at least a sliver of the element is on screen.
function useInView(ref) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let intersecting = typeof IntersectionObserver === "undefined"
    const update = () => setInView(intersecting && !document.hidden)
    const io = intersecting ? null : new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting
      update()
    }, { threshold: 0.05 })
    io?.observe(el)
    document.addEventListener("visibilitychange", update)
    update()
    return () => {
      document.removeEventListener("visibilitychange", update)
      io?.disconnect()
    }
  }, [ref])
  return inView
}

// Console warnings, each shown once per page.
const warned = new Set()
function warnOnce(key, msg) {
  if (warned.has(key)) return
  warned.add(key)
  console.warn("[EdgeBlurMarqueeHero] " + msg)
}

// ---------- WebGL ----------

const VERT = "attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }"

// All rows are drawn in one pass. For every pixel we work out where it would
// be on flat, undistorted rows (warp), find the row and card that point lands
// on, and read that card from one big texture (the atlas). Near the edges we
// take 12 samples with slightly different warp per colour: liquid smear,
// blur and rainbow streaks.
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform vec2 uCard; uniform vec2 uGrid;
uniform vec4 uPos; uniform vec4 uCnt; uniform vec4 uOff;
uniform float uRows; uniform float uPitch; uniform float uStep; uniform float uRadius;
uniform float uBlur; uniform float uStretch; uniform float uSmear; uniform float uRainbow;
uniform float uFade; uniform float uFadeY; uniform float uTime; uniform float uWobble;
uniform float uEdge; uniform float uStart; uniform float uDepth; uniform float uCurve; uniform float uRepeat;
uniform sampler2D uTex;
float pick(vec4 v, float r) { return r < 0.5 ? v.x : (r < 1.5 ? v.y : (r < 2.5 ? v.z : v.w)); }
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 card(vec2 q) {
  vec2 c = uRes * 0.5;
  float dy = q.y - c.y;
  float rr = floor(dy / uPitch + uRows * 0.5);
  if (uRepeat < 0.5 && (rr < 0.0 || rr > uRows - 1.0)) return vec4(0.0);
  float rc = (rr - (uRows - 1.0) * 0.5) * uPitch;
  float r = rr - uRows * floor((rr + 0.5) / uRows);
  float f = (q.x - c.x) / uStep + pick(uPos, r);
  float s = floor(f + 0.5);
  vec2 l = vec2((f - s) * uStep, dy - rc);
  float a = clamp(0.5 - box(l, uCard * 0.5, uRadius), 0.0, 1.0);
  if (a <= 0.0) return vec4(0.0);
  float cnt = max(pick(uCnt, r), 1.0);
  float idx = floor(mod(s + 0.5, cnt)) + pick(uOff, r);
  float col = floor(mod(idx + 0.5, uGrid.x));
  float row = floor((idx + 0.5) / uGrid.x);
  vec2 uv = clamp(l / uCard + 0.5, 0.002, 0.998);
  vec3 rgb = texture2D(uTex, (vec2(col, row) + uv) / uGrid).rgb;
  return vec4(rgb * a, a);
}
vec2 warp(vec2 d, float k, float e) {
  float e2 = e * e;
  float ny = min(abs(d.y) / max(1.0, uRes.y * 0.5), 1.2);
  float z = 1.0 + uDepth * e2 * k;
  float sy = d.y / (z * (1.0 + uStretch * e2 * k * (0.55 + 0.45 * ny)));
  float sx = d.x * (1.0 - uSmear * e2 * k * 0.35) / z;
  sx += uWobble * e * uCard.x * 0.05 * sin(d.y * 6.0 / uCard.y + uTime * 1.3);
  sy += uWobble * e * uCard.y * 0.03 * sin(d.x * 4.0 / uCard.x - uTime * 1.1);
  return uRes * 0.5 + vec2(sx, sy);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d0 = p - uRes * 0.5;
  float xn = d0.x / uEdge;
  vec2 d = vec2(d0.x, d0.y / (1.0 + uCurve * xn * xn));
  float e = smoothstep(uStart, 1.1, abs(d.x) / uEdge);
  vec4 col;
  if (e < 0.003) {
    col = card(uRes * 0.5 + d);
  } else {
    vec3 acc = vec3(0.0); vec3 ws = vec3(0.0); float aSum = 0.0;
    float dir = d.x < 0.0 ? -1.0 : 1.0;
    for (int i = 0; i < 12; i++) {
      float t = float(i) / 11.0;
      float k = 1.0 + (t - 0.5) * uRainbow * 0.9;
      vec2 j = vec2((t - 0.5) * uBlur * e * 2.0 * dir, (fract(t * 7.13) - 0.5) * uBlur * e * 0.7);
      vec4 sm = card(warp(d + j, k, e));
      vec3 w = vec3(1.0 - smoothstep(0.0, 0.55, t), 1.0 - abs(t - 0.5) * 1.8, smoothstep(0.45, 1.0, t));
      w = mix(vec3(1.0), max(w, 0.0), clamp(uRainbow, 0.0, 1.0));
      acc += sm.rgb * w; ws += w; aSum += sm.a;
    }
    col = vec4(acc / max(ws, vec3(0.0001)), aSum / 12.0);
  }
  float fx = p.x / uRes.x;
  float fy = p.y / uRes.y;
  float fd = max(uFade, 0.0001);
  float fe = max(uFadeY, 0.0001);
  col *= smoothstep(0.0, fd, fx) * smoothstep(0.0, fd, 1.0 - fx);
  col *= smoothstep(0.0, fe, fy) * smoothstep(0.0, fe, 1.0 - fy);
  gl_FragColor = col;
}
`

const UNIFORMS = [
  "uRes", "uCard", "uGrid", "uPos", "uCnt", "uOff", "uRows", "uPitch", "uStep", "uRadius",
  "uBlur", "uStretch", "uSmear", "uRainbow", "uFade", "uFadeY", "uTime", "uWobble", "uEdge",
  "uStart", "uDepth", "uCurve", "uRepeat", "uTex",
]

function compile(gl, type, src) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

// Frees everything the GPU holds for this component. Safe with missing parts
// (used when setup fails and when the component unmounts).
function freeGL(gl, parts) {
  if (gl.isContextLost()) return
  gl.useProgram(null) // a program still in use is only freed once released
  if (parts.prog) {
    if (parts.vs) gl.detachShader(parts.prog, parts.vs)
    if (parts.fs) gl.detachShader(parts.prog, parts.fs)
    gl.deleteProgram(parts.prog)
  }
  if (parts.vs) gl.deleteShader(parts.vs)
  if (parts.fs) gl.deleteShader(parts.fs)
  if (parts.buf) gl.deleteBuffer(parts.buf)
  if (parts.tex) gl.deleteTexture(parts.tex)
}

function initGL(canvas) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true })
  if (!gl) return null
  const vs = compile(gl, gl.VERTEX_SHADER, VERT)
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
  const prog = vs && fs ? gl.createProgram() : null
  if (!vs || !fs || !prog) {
    freeGL(gl, { vs, fs, prog })
    return null
  }
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    freeGL(gl, { vs, fs, prog })
    return null
  }
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  const tex = gl.createTexture()
  if (!buf || !tex) {
    freeGL(gl, { vs, fs, prog, buf, tex })
    return null
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, "aPos")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const u = {}
  UNIFORMS.forEach((n) => (u[n] = gl.getUniformLocation(prog, n)))
  const maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
  return { gl, prog, vs, fs, buf, tex, u, maxTex }
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.onload = () => resolve(img)
    img.onerror = () => {
      warnOnce("img:" + src, "Image failed to load (check the URL and CORS): " + src)
      resolve(null)
    }
    img.src = src
  })
}

// Packs every picture (cropped to the card shape) into one canvas.
async function buildAtlas(srcs, ratio, maxTex) {
  const n = Math.max(1, srcs.length)
  const cols = Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  let cw = Math.min(720, Math.floor(maxTex / cols))
  let ch = Math.round(cw / ratio)
  if (ch * rows > maxTex) {
    ch = Math.floor(maxTex / rows)
    cw = Math.round(ch * ratio)
  }
  const canvas = document.createElement("canvas")
  canvas.width = cols * cw
  canvas.height = rows * ch
  const ctx = canvas.getContext("2d")
  const imgs = await Promise.all(srcs.map(loadImage))
  if (!ctx) return null
  imgs.forEach((img, i) => {
    const x = (i % cols) * cw
    const y = Math.floor(i / cols) * ch
    if (!img || !img.naturalWidth) {
      ctx.fillStyle = "#808080"
      ctx.fillRect(x, y, cw, ch)
      return
    }
    // "Cover" crop, like object-fit: cover, clipped to its own cell.
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
    const w = img.naturalWidth * s
    const h = img.naturalHeight * s
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, cw, ch)
    ctx.clip()
    ctx.drawImage(img, x + (cw - w) / 2, y + (ch - h) / 2, w, h)
    ctx.restore()
  })
  return { canvas, cols, rows }
}

// ---------- component ----------

export function EdgeBlurMarqueeHero({
  images = [],
  rowImages,
  rows = 3,
  directions = ["ltr", "rtl", "ltr"],
  repeatRows = false,
  speed = 36,
  draggable = true,
  alwaysAnimate = false,
  globalDrag = false,
  dragMode = "row",
  hoverPause = false,
  cardWidth = 360,
  cardHeight = 270,
  phoneCardWidth = 170,
  phoneCardHeight = 130,
  cardGap = 28,
  rowGap = 28,
  radius = 22,
  sharp = 52,
  curve = 90,
  depth = 70,
  blur = 18,
  stretch = 140,
  smear = 55,
  rainbow = 75,
  wobble = 20,
  sideFade = 4,
  edgeFade = 6,
  backdrop = true,
  backdropShape = "rect",
  backdropWidth = 56,
  backdropHeight = 62,
  backdropSoftness = 20,
  backdropOpacity = 92,
  backdropBlur = 10,
  headline = "Motion that melts at the edges",
  headlineContent,
  beforeHeadline,
  headlineAs = "h1",
  subheadline = "Three endless rows of pictures, each drifting its own way. Grab any row and drag it.",
  buttonText = "Start building",
  buttonHref,
  buttonOnClick,
  buttonNewTab = false,
  contentWidth = 640,
  phoneTextScale = 60,
  children,
  background = "#FFFFFF",
  backdropColor,
  headlineColor = "#0E0F12",
  subheadlineColor = "#4A4D55",
  buttonColor = "#0E0F12",
  buttonTextColor = "#FFFFFF",
  className = "",
  style,
}) {
  const reduceMotion = useReducedMotion()
  const hintId = "ebm-hint-" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const rowCount = clamp(Math.round(rows || 3), 1, 3)

  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  // Keep drawing while an ancestor keeps the fixed canvas on screen even when
  // this element itself has scrolled out of view.
  const inView = useInView(rootRef) || alwaysAnimate

  // Which pictures each row shows: its own list > the first list (shifted) >
  // `images` (shifted per row).
  const clean = (list) => (list || []).filter((p) => p && p.src)
  const perRow = (rowImages || []).map(clean)
  const firstList = perRow.find((l) => l.length) || clean(images)
  const rowLists = []
  for (let r = 0; r < rowCount; r++) {
    if (perRow[r] && perRow[r].length) rowLists.push(perRow[r])
    else rowLists.push(rotate(firstList, Math.ceil((firstList.length * r) / rowCount)))
  }
  const hasImages = firstList.length > 0
  const counts = rowLists.map((l) => l.length)
  const offsets = []
  let total = 0
  rowLists.forEach((l) => {
    offsets.push(total)
    total += l.length
  })
  const allSrcs = rowLists.reduce((acc, l) => acc.concat(l.map((p) => p.src)), [])
  const srcKey = allSrcs.join("|")

  // ---- Size ----
  const [size, setSize] = useState({ w: 1200, h: 760 })
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height })
    }
    read()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const small = size.w < 810
  const gapY = small ? Math.round(rowGap * 0.6) : rowGap
  const gapX = small ? Math.round(cardGap * 0.6) : cardGap
  const cardW = Math.max(24, small ? phoneCardWidth : cardWidth)
  const cardH = Math.max(24, small ? phoneCardHeight : cardHeight)
  const pitch = cardH + gapY
  // The atlas only needs the shape, rounded so tiny changes do not rebuild it.
  const safeRatio = Math.round(clamp(cardW / cardH, 0.2, 5) * 50) / 50
  const step = cardW + gapX
  // Phones are narrow: measure the melt against at least 300px so the
  // middle stays clear and only the outer edges melt.
  const edgeSpan = Math.max(size.w / 2, 300)

  // ---- Motion state (refs, so nothing re-renders per frame) ----
  // pos[r] = which card of row r sits in the middle; vel[r] in cards/second.
  const posRef = useRef([0.15, 0.55, 0.35, 0])
  const velRef = useRef([0, 0, 0, 0])
  const hoveredRef = useRef(false)
  const dragRef = useRef({
    active: false,
    rows: [],
    x: 0,
    starts: [],
    lastX: 0,
    lastT: 0,
    v: 0,
  })
  const [dragging, setDragging] = useState(false)

  // WebGL: null = not tried yet, false = not available (flat fallback).
  const [glOk, setGlOk] = useState(null)
  const glRef = useRef(null)
  const atlasRef = useRef(null)
  const dirty = useRef(true)
  const kickRef = useRef(null)
  const flatRow0 = useRef(null)
  const flatRow1 = useRef(null)
  const flatRow2 = useRef(null)
  const flatRowRefs = [flatRow0, flatRow1, flatRow2]
  const flat = glOk === false

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const state = initGL(canvas)
    glRef.current = state
    setGlOk(!!state)
    if (!state) {
      warnOnce("nogl", "WebGL is not available, showing the simple version without the edge effect.")
      return
    }
    const onLost = (e) => {
      e.preventDefault()
      glRef.current = null
      setGlOk(false)
    }
    canvas.addEventListener("webglcontextlost", onLost)
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost)
      freeGL(state.gl, state) // free GPU memory on unmount
      glRef.current = null
    }
  }, [])

  // (Re)build the picture atlas when the pictures or card shape change.
  useEffect(() => {
    const state = glRef.current
    if (!glOk || !state || !allSrcs.length) return
    let cancelled = false
    buildAtlas(allSrcs, safeRatio, state.maxTex).then((atlas) => {
      if (cancelled || !atlas || !glRef.current) return
      const gl = state.gl
      gl.bindTexture(gl.TEXTURE_2D, state.tex)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      // An image from a host without CORS "taints" the canvas and makes this
      // upload throw. That is expected, so switch to the flat fallback.
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas)
      } catch (err) {
        warnOnce("upload:" + srcKey, "Images are not CORS-enabled, showing the simple version. " + String(err))
        setGlOk(false)
        return
      }
      atlasRef.current = { cols: atlas.cols, rows: atlas.rows }
      dirty.current = true
      if (kickRef.current) kickRef.current()
    })
    return () => {
      cancelled = true
    }
  }, [glOk, srcKey, safeRatio])

  // Everything the frame loop needs, refreshed on every render.
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.5) : 1
  const params = {
    w: size.w,
    h: size.h,
    cardW,
    cardH,
    step,
    pitch,
    radius,
    rowCount,
    counts,
    offsets,
    dirs: directions,
    speed: reduceMotion ? 0 : speed,
    hoverPause,
    wobble: reduceMotion ? 0 : wobble,
    edgeSpan,
    repeatRows,
    sharp,
    curve,
    depth,
    blur,
    stretch,
    smear,
    rainbow,
    sideFade,
    edgeFade,
  }
  const paramsRef = useRef(params)
  paramsRef.current = params
  useEffect(() => {
    dirty.current = true
    if (kickRef.current) kickRef.current()
  })

  // Reduced motion draws only on demand (atlas load, resize or user input).
  useEffect(() => {
    if (glOk === null || !inView) return
    dirty.current = true
    if (reduceMotion) velRef.current.fill(0)
    let raf = 0
    let alive = true
    let last = 0

    const draw = (time) => {
      const pr = paramsRef.current
      const pos = posRef.current
      if (glOk === false) {
        // Flat fallback: slide each row with a CSS transform.
        for (let r = 0; r < pr.rowCount; r++) {
          const el = flatRowRefs[r].current
          const n = pr.counts[r] || 1
          if (!el) continue
          const c0 = Math.ceil(pr.w / (2 * n * pr.step)) + 1
          const t = pr.w / 2 - pr.cardW / 2 - (mod(pos[r], n) + c0 * n) * pr.step
          el.style.transform = `translateX(${t.toFixed(2)}px)`
        }
        return true
      }
      const state = glRef.current
      const atlas = atlasRef.current
      const canvas = canvasRef.current
      if (!state || !atlas || !canvas) return false
      const W = Math.max(1, Math.round(pr.w * dpr))
      const H = Math.max(1, Math.round(pr.h * dpr))
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      const { gl, u } = state
      gl.viewport(0, 0, W, H)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(u.uRes, W, H)
      gl.uniform2f(u.uCard, pr.cardW * dpr, pr.cardH * dpr)
      gl.uniform2f(u.uGrid, atlas.cols, atlas.rows)
      gl.uniform4f(u.uPos, pos[0], pos[1], pos[2], pos[3])
      gl.uniform4f(u.uCnt, pr.counts[0] || 1, pr.counts[1] || 1, pr.counts[2] || 1, 1)
      gl.uniform4f(u.uOff, pr.offsets[0] || 0, pr.offsets[1] || 0, pr.offsets[2] || 0, 0)
      gl.uniform1f(u.uRows, pr.rowCount)
      gl.uniform1f(u.uPitch, pr.pitch * dpr)
      gl.uniform1f(u.uStep, pr.step * dpr)
      gl.uniform1f(u.uRadius, Math.min(pr.radius, pr.cardW / 2, pr.cardH / 2) * dpr)
      gl.uniform1f(u.uBlur, pr.blur * dpr)
      gl.uniform1f(u.uStretch, pr.stretch / 100)
      gl.uniform1f(u.uDepth, pr.depth / 100)
      gl.uniform1f(u.uCurve, pr.curve / 100)
      gl.uniform1f(u.uRepeat, pr.repeatRows ? 1 : 0)
      gl.uniform1f(u.uSmear, pr.smear / 100)
      gl.uniform1f(u.uRainbow, pr.rainbow / 100)
      gl.uniform1f(u.uFade, pr.sideFade / 100)
      gl.uniform1f(u.uFadeY, pr.edgeFade / 100)
      gl.uniform1f(u.uTime, time / 1000)
      gl.uniform1f(u.uWobble, pr.wobble / 100)
      gl.uniform1f(u.uEdge, pr.edgeSpan * dpr)
      gl.uniform1f(u.uStart, clamp(pr.sharp / 100, 0, 0.95))
      gl.uniform1i(u.uTex, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      return true
    }

    const advance = (time) => {
      const pr = paramsRef.current
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0
      last = time
      const pos = posRef.current
      const vel = velRef.current
      const drag = dragRef.current
      const ease = 1 - Math.exp(-dt * 2.5)
      let moved = false
      for (let r = 0; r < pr.rowCount; r++) {
        if (drag.active && drag.rows.indexOf(r) >= 0) continue
        const sign = pr.dirs[r] === "rtl" ? 1 : -1
        const paused = pr.hoverPause && hoveredRef.current
        const target = paused ? 0 : (sign * pr.speed) / Math.max(1, pr.step)
        vel[r] += (target - vel[r]) * ease
        if (Math.abs(vel[r]) > 0.00001) {
          pos[r] += vel[r] * dt
          moved = true
        }
      }
      return moved || drag.active
    }

    const loop = (time) => {
      if (!alive) return
      const moved = advance(time)
      if (moved || dirty.current || paramsRef.current.wobble > 0) {
        if (draw(time)) dirty.current = false
      }
      raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!reduceMotion || raf) return
      raf = requestAnimationFrame((time) => {
        raf = 0
        if (alive && draw(time)) dirty.current = false
      })
    }
    kickRef.current = kick
    if (reduceMotion) kick()
    else raf = requestAnimationFrame(loop)
    return () => {
      alive = false
      kickRef.current = null
      cancelAnimationFrame(raf)
    }
  }, [glOk, inView, dpr, reduceMotion])

  // ---- Drag / swipe (vertical page scroll on phones still works) ----
  const rowAt = (clientY) => {
    const el = rootRef.current
    if (!el) return 0
    const rect = globalDrag ? { top: 0, height: window.innerHeight } : el.getBoundingClientRect()
    const y = clientY - rect.top - rect.height / 2
    const rr = Math.floor(y / pitch + rowCount / 2)
    return repeatRows ? mod(rr, rowCount) : clamp(rr, 0, rowCount - 1)
  }
  const startDrag = (e, captureTarget) => {
    const picked = dragMode === "all" ? Array.from({ length: rowCount }, (_, i) => i) : [rowAt(e.clientY)]
    dragRef.current = {
      active: true,
      rows: picked,
      x: e.clientX,
      starts: posRef.current.slice(),
      lastX: e.clientX,
      lastT: performance.now(),
      v: 0,
    }
    setDragging(true)
    if (captureTarget?.setPointerCapture) {
      try { captureTarget.setPointerCapture(e.pointerId) } catch {}
    }
  }
  const updateDrag = (e) => {
    const d = dragRef.current
    if (!d.active) return
    const now = performance.now()
    d.v = d.v * 0.4 + ((e.clientX - d.lastX) / Math.max(1, now - d.lastT)) * 0.6
    d.lastX = e.clientX
    d.lastT = now
    d.rows.forEach((r) => {
      posRef.current[r] = d.starts[r] - (e.clientX - d.x) / step
    })
    dirty.current = true
    kickRef.current?.()
  }
  const releaseDrag = () => {
    const d = dragRef.current
    if (!d.active) return
    // Let go: the row keeps the swipe speed, then eases back to its drift.
    const fling = clamp((-d.v * 1000) / step, -25, 25)
    const stale = performance.now() - d.lastT > 80
    d.rows.forEach((r) => {
      velRef.current[r] = stale || reduceMotion ? 0 : fling
    })
    d.active = false
    setDragging(false)
  }
  const isForegroundDragTarget = (target, pointerType) => {
    if (!(target instanceof Element)) return true
    if (target.closest("a, button, input, textarea, select, summary, label, [role='button'], [contenteditable='true'], dialog[open], .deck-reveal[open], .code-nav, .bottom-nav-bar, .lgmobius-gp-back, .deck-inspect, [data-home-snap-ignore]")) return true
    // Touch inside the open carousel belongs to the carousel's swipe gestures.
    if (globalDrag && pointerType === "touch" && target.closest(".lgmobius-gp-view, .lgmobius-dc-carousel")) return true
    return false
  }
  const globalDragRef = useRef(null)
  globalDragRef.current = { startDrag, updateDrag, releaseDrag, isForegroundDragTarget }
  useEffect(() => {
    if (!globalDrag || !draggable) return
    const down = (event) => {
      const api = globalDragRef.current
      if (!api || event.button !== 0) return
      if (api.isForegroundDragTarget(event.target, event.pointerType)) return
      api.startDrag(event, event.target)
    }
    const move = (event) => globalDragRef.current?.updateDrag(event)
    const up = () => globalDragRef.current?.releaseDrag()
    window.addEventListener("pointerdown", down)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    window.addEventListener("blur", up)
    return () => {
      window.removeEventListener("pointerdown", down)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      window.removeEventListener("blur", up)
      if (dragRef.current.active) {
        dragRef.current.active = false
        setDragging(false)
      }
    }
  }, [globalDrag, draggable])
  const onPointerDown = (e) => {
    if (!draggable || e.button !== 0) return
    if ((e.target).closest("a,button,input,textarea,select")) return
    startDrag(e, e.currentTarget)
  }
  const onPointerMove = (e) => updateDrag(e)
  const onPointerUp = () => releaseDrag()

  const onKeyDown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    e.preventDefault()
    const push = e.key === "ArrowRight" ? 4 : -4
    for (let r = 0; r < rowCount; r++) {
      if (reduceMotion) posRef.current[r] += Math.sign(push)
      else velRef.current[r] += push
    }
    kickRef.current?.()
  }

  // ---- Text ----
  const scale = small ? clamp(phoneTextScale, 20, 100) / 100 : 1
  const HeadTag = headlineAs
  const hint =
    "Use the Left and Right arrow keys to push the rows of images in that direction." +
    (draggable ? " With a mouse or touch, drag a row sideways to move it." : "")

  // Soft panel behind the text: a rectangle (or oval) whose edges fade out.
  const softPct = clamp(backdropSoftness, 0, 50)
  const edge = (dir) =>
    `linear-gradient(${dir}, transparent 0%, #000 ${softPct}%, #000 ${100 - softPct}%, transparent 100%)`
  const panelMask =
    backdropShape === "oval"
      ? `radial-gradient(closest-side, #000 ${100 - softPct * 2}%, transparent 100%)`
      : `${edge("to right")}, ${edge("to bottom")}`
  const panelW = small ? Math.max(backdropWidth, 92) : backdropWidth
  const panelBox = {
    width: `${clamp(panelW, 5, 100)}%`,
    height: `${clamp(backdropHeight, 5, 100)}%`,
    WebkitMaskImage: panelMask,
    maskImage: panelMask,
    // Rectangle = both fades kept only where they overlap.
    WebkitMaskComposite: backdropShape === "oval" ? undefined : "source-in",
    maskComposite: backdropShape === "oval" ? undefined : "intersect",
  }

  // Side and top/bottom fades for the flat version, matching the WebGL one.
  const fadeX = clamp(sideFade, 0, 40)
  const fadeY = clamp(edgeFade, 0, 40)
  const flatMask =
    `linear-gradient(to right, transparent 0%, #000 ${fadeX}%, #000 ${100 - fadeX}%, transparent 100%), ` +
    `linear-gradient(to bottom, transparent 0%, #000 ${fadeY}%, #000 ${100 - fadeY}%, transparent 100%)`

  // Alt texts for screen readers (each picture once).
  const unique = []
  rowLists.forEach((l) =>
    l.forEach((p) => {
      if (p.alt && !unique.some((x) => x.alt === p.alt) && unique.length < 30) unique.push(p)
    })
  )

  const showText = !children && (headline || subheadline || buttonText)

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="image marquee"
      aria-label={headline || "Image marquee"}
      aria-describedby={hintId}
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => (hoveredRef.current = true)}
      onMouseLeave={() => (hoveredRef.current = false)}
      onPointerDown={globalDrag ? undefined : onPointerDown}
      onPointerMove={globalDrag ? undefined : onPointerMove}
      onPointerUp={globalDrag ? undefined : onPointerUp}
      onPointerCancel={globalDrag ? undefined : onPointerUp}
      className={"ebm-hero " + className}
      style={{
        background,
        touchAction: draggable ? "pan-y" : "auto",
        cursor: draggable ? (dragging ? "grabbing" : "grab") : "default",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="ebm-layer ebm-canvas"
        style={{ display: flat ? "none" : "block" }}
      />

      {flat && hasImages && (
        <div
          aria-hidden="true"
          className="ebm-layer"
          style={{
            WebkitMaskImage: flatMask,
            maskImage: flatMask,
            WebkitMaskComposite: "source-in",
            maskComposite: "intersect",
          }}
        >
          {rowLists.map((list, r) => {
            const n = list.length || 1
            const c0 = Math.ceil(size.w / (2 * n * step)) + 1
            const copies = c0 * 2 + 1
            const rc = (r - (rowCount - 1) / 2) * pitch
            const tx = size.w / 2 - cardW / 2 - (mod(posRef.current[r], n) + c0 * n) * step
            const items = []
            for (let c = 0; c < copies; c++)
              list.forEach((p, i) => {
                const j = c * n + i
                items.push(
                  <img
                    key={j}
                    src={p.src}
                    alt=""
                    draggable={false}
                    className="ebm-image"
                    style={{ left: j * step, width: cardW, height: cardH, borderRadius: radius }}
                  />
                )
              })
            return (
              <div
                key={r}
                ref={flatRowRefs[r]}
                className="ebm-row"
                style={{
                  top: size.h / 2 + rc - cardH / 2,
                  height: cardH,
                  width: 1,
                  transform: `translateX(${tx.toFixed(2)}px)`,
                }}
              >
                {items}
              </div>
            )
          })}
        </div>
      )}

      {/* Soft panel behind the text */}
      {backdrop && backdropBlur > 0 && (
        <div
          aria-hidden="true"
          className="ebm-panel"
          style={{
            ...panelBox,
            backdropFilter: `blur(${backdropBlur}px)`,
            WebkitBackdropFilter: `blur(${backdropBlur}px)`,
          }}
        />
      )}
      {backdrop && backdropOpacity > 0 && (
        <div
          aria-hidden="true"
          className="ebm-panel"
          style={{ ...panelBox, background: backdropColor || background, opacity: clamp(backdropOpacity, 0, 100) / 100 }}
        />
      )}

      {/* Headline, subheadline and button, or your own content */}
      {(showText || children) && (
        <div
          className="ebm-layer ebm-overlay"
          style={{ padding: small ? 20 : 32 }}
        >
          <div
            className="ebm-content"
            style={{ maxWidth: contentWidth }}
          >
            {children ? (
              <div className="ebm-custom">{children}</div>
            ) : (
              <>
                {beforeHeadline}
                {headline ? (
                  <HeadTag
                    className="ebm-heading"
                    style={{ fontSize: `var(--ebm-heading-size, ${64 * scale}px)`, color: headlineColor }}
                  >
                    {headlineContent ?? headline}
                  </HeadTag>
                ) : null}
                {subheadline ? (
                  <p
                    className="ebm-description"
                    style={{ fontSize: small ? 16 : 18, color: subheadlineColor }}
                  >
                    {subheadline}
                  </p>
                ) : null}
                {buttonText ? (
                  <a
                    href={buttonHref || "#"}
                    target={buttonHref && buttonNewTab ? "_blank" : undefined}
                    rel={buttonHref && buttonNewTab ? "noopener noreferrer" : undefined}
                    onClick={(event) => {
                      if (buttonOnClick) buttonOnClick(event)
                      else if (!buttonHref) event.preventDefault()
                    }}
                    className={
                      "ebm-button " +
                      (small ? "ebm-small" : "")
                    }
                    style={{ background: buttonColor, color: buttonTextColor }}
                  >
                    {buttonText}
                  </a>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}

      <p id={hintId} className="ebm-sr">
        {hint}
      </p>

      {unique.length > 0 && (
        <ul className="ebm-sr" aria-label="Images in the marquee">
          {unique.map((p, i) => (
            <li key={i}>{p.alt}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default EdgeBlurMarqueeHero
