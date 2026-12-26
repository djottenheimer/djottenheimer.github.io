(()=>{
const plot=document.querySelector('#response svg')
const colors=['#46e3ff','#32bce2','#5799c5','#7e91b9','#b596ab','#eea86b','#ffc836','#ffe45c']
const scale=document.querySelector('#rpe .scale')
if(scale) scale.innerHTML=colors.map(color=>`<i style="background:${color}"></i>`).join('')
const path=points=>'M'+points.join('L')
colors.forEach((color,i)=>{
  const d=path(waves[i*2])
  plot.insertAdjacentHTML('beforeend',`<g fill="${color}">
    <path d="${path(waves[i*2+1])}Z" opacity=".13"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="7" opacity=".12" style="filter:blur(4px)"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.7"/>
  </g>`)
})
})()
