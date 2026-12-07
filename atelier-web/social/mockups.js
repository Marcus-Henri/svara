// self-contained lotus drawing (same petal counts as the app)
function petal(r0,r1,w){const a=r0+(r1-r0)*.28,b=r0+(r1-r0)*.72;return `M0,${-r0} C${w},${-a} ${w},${-b} 0,${-r1} C${-w},${-b} ${-w},${-a} 0,${-r0} Z`}
function ring(n,r0,r1,rot,fa){const circ=2*Math.PI*((r0+r1)/2*.62),w=Math.max(2.2,Math.min(10,circ/n*.46)),d=petal(r0,r1,w);let o='';for(let k=0;k<n;k++)o+=`<path d="${d}" transform="rotate(${(rot+360/n*k).toFixed(1)})" fill="currentColor" fill-opacity="${fa}" stroke="currentColor" stroke-width="1.2"/>`;return o}
const tri=(r,down)=>{const s=down?1:-1;return `M0,${s*r} L${(r*.866).toFixed(1)},${(-s*r*.5).toFixed(1)} L${(-r*.866).toFixed(1)},${(-s*r*.5).toFixed(1)} Z`};
document.querySelectorAll('svg[data-lotus]').forEach(s=>{const n=+s.dataset.lotus;let p=n>=24?ring(24,25,48,0,.12)+ring(12,19,39,15,.22):n===2?ring(2,11,47,90,.22):ring(n,19,47,0,.2);
 const st='fill="none" stroke="currentColor" stroke-width="1.2" stroke-opacity=".85"';let i;
 if(n===4)i=`<rect x="-12" y="-12" width="24" height="24" ${st}/><path d="${tri(9,1)}" ${st}/>`;else if(n===12)i=`<path d="${tri(14,0)}" ${st}/><path d="${tri(14,1)}" ${st}/>`;else if(n===10)i=`<path d="${tri(14,1)}" ${st}/>`;else i=`<circle r="14" ${st}/><path d="${tri(9,1)}" ${st}/>`;
 s.innerHTML=p+i});
// sand plates: simple Chladni-like figures drawn with a few lines
document.querySelectorAll('.plate[data-plate]').forEach((p,k)=>{const c=['#d6b25e','#e8893a','#4caf78'][+p.dataset.plate%3];
 let g='';for(let i=1;i<9;i++){g+=`<path d="M${i*14},0 C${i*14+22*Math.sin(i)},40 ${i*14-24*Math.cos(i)},80 ${i*14},120" stroke="${c}" stroke-width="2" fill="none" opacity=".8"/>`;}
 const svg=`<svg viewBox="0 0 120 120" style="width:64%;position:relative;filter:drop-shadow(0 0 6px ${c})"><rect x="1" y="1" width="118" height="118" fill="#131316" stroke="#b48f3e" stroke-width="3"/>${g}<g transform="translate(60 60)"><circle r="26" fill="none" stroke="${c}" stroke-width="2" opacity=".9"/></g></svg>`;
 p.style.background=`radial-gradient(circle at 50% 55%, ${c}33, #07080b 70%)`;p.insertAdjacentHTML('beforeend',svg)});
