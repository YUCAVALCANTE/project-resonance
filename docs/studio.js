(async()=>{
let report;
document.addEventListener('source-update',e=>{report=e.detail.report;markets(report)});
const t=(a,b)=>inEnglish?b:a, all=q=>[...document.querySelectorAll(q)],pct=n=>n.toLocaleString(uiLocale,{signDisplay:'exceptZero',minimumFractionDigits:2,maximumFractionDigits:2})+'%',money=n=>n.toLocaleString(uiLocale,{style:'currency',currency:'BRL',maximumFractionDigits:0});
if(inEnglish)all('[data-en]').forEach(a=>a.textContent=a.dataset.en);
const active=()=>all('#primary a').forEach((a,i)=>a.classList.toggle('current',$('.tabs [aria-current]').closest('.navset')===all('.navset')[i+1]));
active();document.addEventListener('viewchange',active);
function press(q,b){all(q).forEach(a=>a.setAttribute('aria-pressed',a===b))}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
$('#explore').onclick=()=>{
 const section=$('#research-home');
 section.focus({preventScroll:true});
 section.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
};
const files=['events.json','portfolios.json','income.json','crisis.json','landscape.json','sources.json','markets.json'];
const studioData=Object.fromEntries(await Promise.all(files.map(async file=>{
 const response=await fetch(file);
 if(!response.ok)throw new Error(file);
 return [file,await response.json()];
})));
let horizon=0;
function readWindow(b){
 press('[data-window]',b);
 horizon=Number(b.dataset.window);
 const events=studioData['events.json'].all, shock=events['-5'], stats=shock.stats, ib=stats[horizon*2];
 const base=events['0'].stats[horizon*2], share=Math.round(100*base[3]/(base[3]+base[4]));
 $('#home-price').textContent='Ibovespa '+pct(ib[1]);
 $('#home-detail').replaceChildren(t('Caiu em ','Fell on ')+ib[3]+t(' de ',' of ')+shock.n+t(' choques',' shocks')+' · '+t('dólar ','USD ')+pct(stats[horizon*2+1][1]),document.createElement('br'),t('Em dias comuns, caiu em ','On ordinary days: ')+share+'%');
}
all('[data-window]').forEach(b=>b.onclick=()=>readWindow(b));readWindow($('[data-window]'));
$('.reading').onclick=()=>{
 document.querySelector('#exclude').checked=false; document.dispatchEvent(new CustomEvent('select-shock',{detail:-5}));
 $('[data-h="'+[0,1,5][horizon]+'"]').click();
};
function markets(r){
 const {br,us}=r.markets||{},q=r.sources?.[1];
 if(!br?.periods?.YTD||!us?.periods?.YTD||!q?.value)return;
 const date=d=>new Date(d+'T12:00:00').toLocaleDateString(uiLocale);
 const label=t(' no ano',' YTD');
 $('#ribbon').innerHTML=[['Ibovespa'+label,br.end,pct(100*br.periods.YTD.values[0][0])],['SPY'+label,us.end,pct(100*us.periods.YTD.values[0][0])],['Selic'+label,br.end,pct(100*br.periods.YTD.values[1][0])],['USD/BRL',q.date,'R$ '+q.value.toLocaleString(uiLocale,{minimumFractionDigits:4})]].map(([name,d,v],i)=>'<a href="#'+(i===3?'dados':'gestores')+'"><small>'+name+' · '+date(d)+'</small><strong>'+v+'</strong></a>').join('');
 $('#stamp').textContent=t('Consulta automática · ','Auto check · ')+new Date(r.checked).toLocaleString(uiLocale,{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})+' BRT';
}
markets({...studioData['sources.json'],markets:studioData['markets.json']});if(report)markets(report);

const sliders=all('.quick-row input');
function exposure(){
 const [stocks,fx,cover]=sliders.map(a=>+a.value);
 return {stocks,fx,cover,rate:5,equity:500000,usd:-50000,limit:30000}
}
function calculate(){
 sliders.forEach(a=>a.nextElementSibling.textContent=(+a.value).toLocaleString(uiLocale)+'%');
 const r=deskImpact(exposure());
 $('#sum').textContent=money(r.result);
 $('#subtotal').textContent=t('Bolsa ','Stocks ')+money(r.stockPL)+t(' · Câmbio ',' · FX ')+money(r.fxPL);
}
sliders.forEach(a=>a.oninput=calculate);calculate();
$('#carry').onclick=()=>{
 for(const [k,v] of Object.entries(exposure())){const el=$('#desk-'+k);el.value=v;el.dispatchEvent(new Event('input'))}
 location.hash='mesa';
};
const svg=(s,w=340,h=210)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>';
const line=(p,c,w=1,alpha=1)=>'<polyline fill="none" opacity="'+alpha+'" stroke="'+c+'" stroke-width="'+w+'" points="'+p.join(' ')+'"/>';
function chart(b){
 press('[data-market]',b);
 const br=b.dataset.market==='br',rows=br?studioData['income.json'].rows:studioData['portfolios.json'].us.rows;
 const paths=[rows.map(r=>r.slice(1,9).reduce((a,v)=>a+v,0)/8),rows.map(r=>r[9])];
 const lo=Math.min(...paths.flat()),hi=Math.max(...paths.flat()),y=v=>12+142*(hi-v)/(hi-lo);
 let s='';
 for(let i=0;i<5;i++)s+=line([[2,12+35.5*i],[498,12+35.5*i]],'#e5e9f6');
 s+=line([[2,y(1)],[498,y(1)]],'#97a5bf');
 paths.forEach((p,i)=>s+=line(p.map((v,j)=>[2+496*j/(p.length-1),y(v)]),i?'#cb451d':'#113ac9',3).replace('<polyline ',i?'<polyline stroke-dasharray="6 4" ':'<polyline '));
 $('#twin').innerHTML=svg(s,500,165);
 $('#lines-legend').innerHTML=[t('8 ações · pesos iguais','8 stocks · equal weights'),br?'Ibovespa':'SPY'].map((l,i)=>'<span>'+l+' <b>'+pct((paths[i].at(-1)-1)*100)+'</b></span>').join('');
 $('#stocks-link').href=br?'#b3':'#carteiras';
}
all('[data-market]').forEach(b=>b.onclick=()=>chart(b));chart($('[data-market]'));
const {sin,cos,PI}=Math,tau=2*PI, seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const dot=([x,y],r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const points=seq(12,i=>[170+115*cos(i*tau/12),104+80*sin(i*tau/12)]);
let graph='',net='';
studioData['crisis.json'].graphs[0].forEach((r,i)=>r.forEach((v,j)=>{if(j<i&&v)graph+=line([points[i],points[j]],'#abcaff',v*4,.84)}));
const layers=[9,6,4,1].map((n,i)=>seq(n,j=>[48+81*i,105+(j-(n-1)/2)*19]));
layers.slice(1).forEach((l,i)=>l.forEach(p=>layers[i].forEach(q=>net+=line([p,q],'#b7d6ff',.8,.48))));
function nodes(ps){return ps.map((p,i)=>dot(p,10,'#ffffff19')+dot(p,4,i===ps.length-1?'#ff713e':'#e2f5ff')).join('')}
$('#mini-net').innerHTML=svg(net+nodes(layers.flat()));
$('#mini-graph').innerHTML=svg(graph+nodes(points));
const surface=studioData['landscape.json'];
const grid=surface.grid, heights=grid.flat().map(v=>Math.log(v+.000001)),min=Math.min(...heights),max=Math.max(...heights);
const graphMatrix=studioData['crisis.json'].graphs[0];
const depth=points.map(()=>Infinity),queue=[11],edges=[];
depth[11]=0;
for(const i of queue)graphMatrix[i].forEach((w,j)=>{
 if(!w)return;
 if(!Number.isFinite(depth[j])){depth[j]=depth[i]+1;queue.push(j)}
 if(depth[j]>depth[i])edges.push([points[i],points[j],depth[i]]);
});
const wires=[];
layers.slice(1).forEach((layer,i)=>layer.forEach((b,j)=>layers[i].forEach((a,k)=>{
 if(i===2||k%layer.length===j||(k+3)%layer.length===j)wires.push([a,b,i]);
})));
const minis=all('#gallery .mini');
const contexts=minis.map(m=>{
 const c=document.createElement('canvas');
 c.setAttribute('aria-hidden','true');m.appendChild(c);
 return c.getContext('2d');
});
const amber='#ff7846',ice='#eefaff';
function circle(c,p,r,color){
 c.beginPath();c.arc(...p,r,0,tau);c.fillStyle=color;c.fill()
}
function stroke(c,ps,color,width){
 c.beginPath();c.moveTo(...ps[0]);for(let i=1;i<ps.length;i++)c.lineTo(...ps[i]);
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
const mix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
function pulse(c,p,u,color){
 if(u<0||u>1)return;
 c.globalAlpha=1-u;
 circle(c,p,7+u*12,color+'55');circle(c,p,4.5,color);
 c.strokeStyle=color;c.lineWidth=1;c.stroke();c.globalAlpha=1
}
function flow(c,links,time,color){
 for(const [a,b,i] of links){
  const f=time-i;
  if(f<0||f>=1)continue;
  const p=mix(a,b,f),q=mix(a,b,Math.max(0,f-.42));
  const g=c.createLinearGradient(...q,...p);g.addColorStop(0,color+'00');g.addColorStop(1,color);
  stroke(c,[q,p],g,2);circle(c,p,4,color+'44');circle(c,p,1.9,ice)
 }
}
const height=v=>91*(Math.log(v+.000001)-min)/(max-min);
const mesh=grid.map((row,j)=>row.map((v,i)=>[i-40,j-40,height(v)]));
const axis=(x,k)=>80*(x-surface.lower[k])/(surface.upper[k]-surface.lower[k])-40;
const trace=surface.path.map(([x,y,v])=>[axis(x,0),axis(y,1),height(v)]);
function terrain(c,time){
 const angle=.78+.34*sin(time*tau/12),cs=cos(angle),sn=sin(angle);
 const project=([x,y,z])=>[170+2.67*(x*cs-y*sn),151+.76*(x*sn+y*cs)-z];
 const rows=seq(41,j=>seq(41,i=>project(mesh[2*j][2*i])));
 for(let i=0;i<41;i++){
  stroke(c,rows[i],'#c0dcffb8',.85);stroke(c,rows.map(r=>r[i]),'#96bfffaa',.72)
 }
 const u=time%6,f=Math.min(1,u/5),step=(trace.length-1)*f**2.1;
 const i=Math.floor(step),path=trace.slice(0,i+1).map(project);
 const head=mix(path.at(-1),project(trace[Math.min(i+1,trace.length-1)]),step-i);
 path.push(head);
 c.globalAlpha=Math.min(1,(6-u)*3);
 stroke(c,path,'#03163fbb',4.5);stroke(c,path,amber,2.3);
 circle(c,head,9+sin(time*5)*2,'#ff703f65');circle(c,head,4,amber);circle(c,head,2,ice);c.globalAlpha=1
}
let galleryPaused=reduce.matches,elapsed=0,previous=0,request;
const visible=new Set(),pauseGallery=$('#gallery-motion');
function paintMini(i){
 const c=contexts[i],w=c.canvas.width/340;
 c.setTransform(w,0,0,w,0,0);c.clearRect(0,0,340,211);c.lineJoin='round';
 if(i===0){
  const u=(elapsed+.45)%(Math.max(...depth.filter(Number.isFinite))+1.6);
  flow(c,edges,u,amber);points.forEach((p,j)=>pulse(c,p,u-depth[j],amber))
 }else if(i===1){
  const u=(elapsed*.85+1.35)%4.3;
  flow(c,wires,u,ice);layers.forEach((l,k)=>l.forEach(p=>pulse(c,p,u-k,k===3?amber:'#84dfff')))
 }else terrain(c,elapsed+2.7)
}
function animateGallery(now){
 if(now-previous>=33){
  if(previous)elapsed+=Math.min(.08,(now-previous)/1000);
  previous=now;visible.forEach(paintMini)
 }
 request=requestAnimationFrame(animateGallery)
}
function syncGallery(){
 cancelAnimationFrame(request);previous=0;
 pauseGallery.textContent=galleryPaused?t('▷  Animar','▷  Play'):t('Ⅱ  Pausar','Ⅱ  Pause');
 if(!galleryPaused&&visible.size&&!document.hidden)request=requestAnimationFrame(animateGallery)
}
const miniObserver=new IntersectionObserver(entries=>{
 for(const e of entries){
  const i=minis.indexOf(e.target);
  if(e.isIntersecting){visible.add(i);paintMini(i)}else visible.delete(i)
 }
 syncGallery()
});
const miniResize=new ResizeObserver(entries=>entries.forEach(e=>{
 const i=minis.indexOf(e.target),c=contexts[i].canvas;
 if(!e.contentRect.width)return;
 c.width=Math.round(e.contentRect.width*Math.min(devicePixelRatio,2));c.height=Math.ceil(c.width*210/340);paintMini(i)
}));
minis.forEach(m=>{miniObserver.observe(m);miniResize.observe(m)});
pauseGallery.onclick=()=>{galleryPaused=!galleryPaused;syncGallery()};
reduce.addEventListener('change',()=>{galleryPaused=reduce.matches;syncGallery()});
document.addEventListener('visibilitychange',syncGallery);syncGallery();
const canvas=$('#sculpture'),ctx=canvas.getContext('2d'),btn=$('#still');
let paused=reduce.matches,seen=false,frame,time=0,last=0;
function resize(){
 const scale=Math.min(devicePixelRatio,1.5);
 canvas.width=canvas.clientWidth*scale;canvas.height=canvas.clientHeight*scale;
 draw()
}
function draw(){
 const W=canvas.width,H=canvas.height,scale=Math.min(W*.46,H*.52);
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
 ctx.setTransform(scale,0,0,scale,W/2,H/2);ctx.rotate(-.42);
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<185;i++){
  const a=i*tau/185,u=a*3+time,r=.68+.082*cos(u),x=r*cos(a),y=.8*r*sin(a)+.09*sin(2*a-time);
  const radius=.33+.09*sin(u),tilt=a+.5*sin(2*a+time),depth=(1+cos(a*2+time))/2;
  ctx.beginPath();ctx.ellipse(x,y,radius,radius*(.19+.53*depth),tilt,0,tau);
  ctx.lineWidth=(i%17===0?1.5:.95)*canvas.width/canvas.clientWidth/scale;
  ctx.strokeStyle='rgba('+(65+110*depth)+','+(120+93*depth)+',255,'+(.24+.43*depth)+')';ctx.stroke()
 }
 for(let i=0;i<6;i++){
  const a=i*tau/6-time/3;
  ctx.beginPath();ctx.arc(.68*cos(a),.54*sin(a)+.09*sin(2*a-time),.009,0,tau);ctx.fillStyle='#ffd2a6';ctx.fill()
 }
}
function tick(now){
 if(now-last>42){time+=.014;last=now;draw()}
 frame=requestAnimationFrame(tick)
}
function motion(){
 cancelAnimationFrame(frame);btn.textContent=paused?'▶':'Ⅱ';btn.setAttribute('aria-label',paused?t('Animar','Play'):t('Pausar','Pause'));
 if(!paused&&seen&&!document.hidden)frame=requestAnimationFrame(tick);
}
btn.onclick=()=>{paused=!paused;motion()};
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([e])=>{seen=e.isIntersecting;motion()}).observe(canvas);
document.addEventListener('visibilitychange',motion);
reduce.onchange=()=>{paused=reduce.matches;motion()};
})().catch(error=>{
 console.error(error);
 document.querySelector('#home-price').textContent=inEnglish?'Open market analysis':'Abrir análise de mercado';
 document.querySelector('#stamp').textContent=inEnglish?'Check data availability':'Verificar disponibilidade dos dados';
});
