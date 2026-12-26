const sections = [...document.querySelectorAll('section')]
const next = document.querySelector('#next')
let current = -1
function update() {
  const i = sections.findLastIndex(s => s.getBoundingClientRect().top <= innerHeight/2)
  if (i < 0 || current === i) return
  current = i
  next.href = '#' + sections[(i+1)%sections.length].id
  const last = i === sections.length-1
  next.textContent = last ? '↑' : '↓'
  next.setAttribute('aria-label', last ? 'Back to top' : 'Next figure')
}
addEventListener('scroll',update)
document.querySelector('main').addEventListener('scroll',update)
const rotation = .78
// Positive coordinate vectors from the left plot in eLife Fig. 2E.
const axes = document.querySelector('#directions g')
for(const [name,dx,dy] of [['DV',0,-478.689],['AP',97.9326,-163.7213],['ML',269.0674,59.5897]]) {
  const angle = Math.atan2(dy,dx) + rotation
  const x = Math.cos(angle), y = Math.sin(angle)
  const line = `<line x1="117" y1="70" x2="${117-72*x}" y2="${70+72*y}"/>`
  // Blend the AP shaft and tip into a softer, dimmer layer toward the left.
  axes.insertAdjacentHTML('beforeend', name === 'AP'
    ? `<g mask="url(#apSharp)">${line}</g><g mask="url(#apSoft)" filter="url(#apBlur)">${line}</g>`
    : line)
  axes.insertAdjacentHTML('afterend', '<text text-anchor="middle" x="'+(117-96*x)+'" y="'+(75+74*y)+'">'+name+'</text>')
}
const palette = ['255,204,0','204,204,153','230,128,51','157,157,37','186,64,186','144,115,203','255,153,255','102,102,255','55,77,229','77,179,128','26,204,204','77,230,0','22,153,62']
const key = document.querySelector('#key')
'ALM MOs ACA FRP PL ILA ORB CP ACB DP TTd AON OLF'.split(' ').forEach((name,i)=>{
  const label = document.createElement('span')
  label.style.setProperty('--color','rgb('+palette[i]+')')
  label.textContent = name
  key.append(label)
})
const mode = document.querySelector('#mode')
const coding = document.querySelector('#coding')
const anatomy = document.querySelector('#anatomy')
let regional = sections[0].classList.contains('regional')
function toggleProbes() {
  regional = !regional
  sections[0].classList.toggle('regional',regional)
  mode.textContent = regional ? 'Neural codes →' : '← Brain regions'
  coding.setAttribute('aria-hidden',regional)
  anatomy.setAttribute('aria-hidden',!regional)
}
mode.onclick = toggleProbes
const button = document.querySelector('#imaging button')
let field = 0
function changeField(step) {
  field = (field+step+5)%5
  document.querySelector('#imaging img').src = 'gallery/cell'+field+'.webp'
  button.textContent = 'Next view   0'+(field+1)+' / 05 →'
}
button.onclick = () => changeField(1)

// Leave scrolling and pinch zoom to the browser. Reject drags that start vertically.
function enableSwipe(scene, changeView) {
  let start
  scene.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null
  }, {passive:true})
  scene.addEventListener('touchmove', event => {
    if (!start) return
    const touch = event.touches[0]
    const dx = Math.abs(touch.clientX-start.clientX)
    const dy = Math.abs(touch.clientY-start.clientY)
    if (dy > 12 && dy >= dx) start = null
  }, {passive:true})
  scene.addEventListener('touchcancel', () => { start = null })
  scene.addEventListener('touchend', event => {
    if (!start) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX-start.clientX
    const dy = touch.clientY-start.clientY
    start = null
    if (Math.abs(dx) >= 44 && Math.abs(dx) > 2*Math.abs(dy)) {
      changeView(dx < 0 ? 1 : -1)
    }
  }, {passive:true})
}
enableSwipe(document.querySelector('#probes'), toggleProbes)
enableSwipe(document.querySelector('#imaging'), changeField)

function draw(canvas,index) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const scale = Math.min(devicePixelRatio,2)
  canvas.width = w*scale
  canvas.height = h*scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale,scale)
  const portrait = w/h < .8
  function dot(x,y,r,color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  if (index === 0) {
    const byRegion = canvas === anatomy
    // Rotate the published projection in the image plane.
    ctx.translate(w*(portrait?.54:.44),h*(portrait?.54:.5))
    ctx.scale(-1,1)
    const sin = Math.sin(rotation), cos = Math.cos(rotation)
    const unit = portrait ? Math.min(w/310,h/430) : Math.min(w/370,h/205)
    ctx.scale(unit,unit)
    const radius = byRegion ? 1.24 : 1.72
    for (const [x,y,group] of byRegion ? regions : neurons) {
      // Fit the projected tracks in Fig. 2A to Fig. 2E as a whole, without pairing cells.
      const px = byRegion ? 1.020395*x-.029067*y+.53743 : x
      const py = byRegion ? -.029635*x+1.051584*y-3.8403 : y
      let u = (px-413)*cos - (py-280)*sin
      let v = (px-413)*sin + (py-280)*cos
      if (byRegion) {
        // Align the tip of the upper track, easing out before the central tracks.
        const t = Math.min(1,Math.max(0, -v/94))
        const angle = -.07*t*t*(3-2*t)
        const c = Math.cos(angle), s = Math.sin(angle)
        const dx = u-87
        u = 87 + dx*c - v*s
        v = dx*s + v*c
      }
      const rgb = byRegion ? palette[group] : group ? '76,242,240' : '130,51,255'
      // A simulated focal plane shared by both projections.
      const depth = .5+.5*Math.cos(px*.046+py*.013)
      const r = radius*(.93+.16*depth)
      const pigment = ctx.createRadialGradient(u,v,0,u,v,r*(1.39-.37*depth))
      const color = 'rgba('+rgb+','+(.65+.35*depth)+')'
      pigment.addColorStop(0,color)
      pigment.addColorStop(.43+.52*depth,color)
      pigment.addColorStop(1,'rgba('+rgb+',0)')
      dot(u,v,r*1.39,pigment)
    }
  } else if(index === 1) {
    const style = getComputedStyle(canvas)
    const colors = ['--sucrose','--water','--preference'].map(name => style.getPropertyValue(name).trim())
    // Original PDF panels share a 210-unit time axis and 47 trials spaced 12.75 units apart.
    const width = w*parseFloat(style.getPropertyValue('--panel'))/100
    const tick = Math.max(1/scale, .85)
    function spike(panel,time,trial,count) {
      const spacing = h/count
      ctx.fillStyle = colors[panel]
      ctx.fillRect((1-panel)*(w-width)+time*(width-tick),(trial+.08)*spacing,tick,spacing*.84)
    }
    for(const [x,y] of spikes) {
      const panel = x >= 358 ? 1 : 0
      spike(panel,(x - [82,358][panel])/210,Math.round((y-64.9)/12.75),47)
    }
    // Fig. 1C with water on the left. Its trial count is independent of the rasters.
    const centerWidth = w-2*width
    const inset = centerWidth*.09
    const span = centerWidth-2*inset
    const left = width+inset
    const sessionY = i => (i+.5)*h/preference.length
    ctx.strokeStyle = colors[2]
    ctx.lineWidth = Math.max(2,w*.007/3)
    ctx.lineJoin = 'round'
    ctx.beginPath()
    preference.forEach((value,i)=>ctx.lineTo(left+value*span,sessionY(i)))
    ctx.stroke()
  } else {
    const layoutSize = .81*Math.min(w*.51,h*.88)
    const size = layoutSize*.9
    const offset = layoutSize*.52
    canvas.parentElement.style.setProperty("--offset",offset+"px")
    tracks.forEach((points,i)=>{
      const color = i ? '#37fbc3' : '#d5dbff'
      const unit = size/110
      const X = x => w/2+(i ? offset : -offset)+(x-(i?198:75))*unit
      const Y = y => h*.5+(316-y)*unit
      for(const [x,y] of points) dot(X(x),Y(y),size*.005,color+'29')

      // The original port is open on the side facing the arena.
      const right = i ? 245.494 : 122.497
      const top = i ? 324.276 : 324.044
      ctx.strokeStyle = color
      ctx.lineWidth = Math.max(1.25,size*.0028)
      ctx.beginPath()
      ctx.moveTo(X(right-14.913),Y(top))
      ctx.lineTo(X(right),Y(top))
      ctx.lineTo(X(right),Y(top-14.345))
      ctx.lineTo(X(right-14.881),Y(top-14.345))
      ctx.stroke()
    })
  }
}
function render(){
  draw(coding,0)
  draw(anatomy,0)
  draw(document.querySelector('#raster canvas'),1)
  draw(document.querySelector('#opto canvas'),2)
  update()
}
// All four canvases fill a scene. Ignore window resizes that leave it unchanged.
const sceneResize = new ResizeObserver(render)
sceneResize.observe(sections[0])

// Fig. 2 supplement 1B uses the same region order and proportions as Fig. 2A.
// Zoom the published image strips together, without inferring single-cell values.
const maps = document.querySelector('#maps')
const bands = document.querySelector('#bands')
const resetHeat = document.querySelector('#resetHeat')
const counts = palette.map(()=>0)
for(const [,,region] of regions) counts[region]++
const total = regions.length
let start = 0
function focusRegion(button,offset,count) {
  document.querySelectorAll('#population button').forEach(b=>b.setAttribute('aria-pressed',b===button))
  const visible = Math.max(500,count)
  const first = Math.max(0,Math.min(total-visible,offset-(visible-count)/2))
  maps.style.setProperty('--shift',(-100*first/visible)+'%')
  maps.style.setProperty('--zoom',total/visible)
  Array.from(bands.children).forEach((band,i)=>{
    band.style.opacity = button===resetHeat || button===heatButtons[i] ? 1 : .35
  })
}
resetHeat.onclick = ()=>focusRegion(resetHeat,0,total)
const heatButtons = Array.from(key.children,(label,i)=>{
  const offset = start
  const count = counts[i]
  start += count
  const tint = 'rgb('+palette[i]+')'
  const band = document.createElement('div')
  band.style.cssText = 'flex:'+count+';background:'+tint
  bands.append(band)
  const button = document.createElement('button')
  button.style.setProperty('--tint',tint)
  button.style.setProperty('--length',100*count/Math.max(...counts)+'%')
  button.innerHTML = '<b>'+label.textContent+'</b><i></i><span>'+count.toLocaleString('en-US')+'</span>'
  button.setAttribute('aria-pressed','false')
  button.onclick = ()=>button.getAttribute('aria-pressed')==='true' ? resetHeat.click() : focusRegion(button,offset,count)
  return document.querySelector('#regionList').appendChild(button)
})
