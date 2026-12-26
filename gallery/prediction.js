(()=>{
const plot=document.querySelector('#response svg')
const colors=['#46e3ff','#32bce2','#5799c5','#7e91b9','#b596ab','#eea86b','#ffc836','#ffe45c']
const scale=document.querySelector('#rpe .scale')
if(scale){
  const stops=colors.map((color,i)=>
    `${color} ${100*i/colors.length}%, ${color} ${100*(i+1)/colors.length}%`)
  scale.style.backgroundImage=`linear-gradient(to right, ${stops.join(', ')})`
}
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
