(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const wave = document.getElementById('resonance-mark');
  // The curves are an ornamental signature, independent of the observations.
  for (let i=0; i<21; i++) {
    const f=i/20;
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',
      'M 3 '+(63+17*f)+' C 44 '+(60+70*f)+' '+(54+35*f)+' '+(-69+175*f)+' 114 52 S 178 '+(145-188*f)+' 225 '+(29+13*f));
    path.setAttribute('pathLength','1');
    path.setAttribute('stroke',i===20?'#ffad7e':'#e7f4ff');
    path.setAttribute('stroke-opacity',i===20?1:0.4+f*.45);
    path.setAttribute('stroke-width',i===20?1.8:0.9);
    path.style.setProperty('--order',i);
    wave.append(path);
  }
  const bars=document.getElementById('first-dots');
  function orderBars(){
    Array.from(bars.children).forEach((bar,i)=>bar.style.setProperty('--order',i));
  }
  orderBars();
  new MutationObserver(orderBars).observe(bars,{childList:true});

  const chapter=document.getElementById('chapter');
  const panels=document.createElementNS(ns,'svg');
  panels.setAttribute('viewBox','0 0 180 128');
  panels.setAttribute('aria-hidden','true');
  panels.setAttribute('class','chapter-planes');
  [47,37,28,22,18,17,19,24,30,36,41,44,44,41,35,27].forEach((y,i)=>{
    const panel=document.createElementNS(ns,'path');
    panel.setAttribute('d','M'+(5+i*8)+' '+y+'l50 29v46l-50-29Z');
    panel.style.setProperty('--order',i);
    panels.append(panel);
  });
  chapter.append(panels);

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function enter(){
    if(reduced.matches||chapter.hidden)return;
    chapter.querySelectorAll('small,h1,p').forEach((node,i)=>{
      node.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
        {duration:320,delay:i*42,easing:'cubic-bezier(.2,.75,.3,1)',fill:'backwards'});
    });
    if(panels.getClientRects().length){
      for(const [i,plane] of Array.from(panels.children).entries()){
        plane.animate([{opacity:0,transform:'translate(-12px,8px)'},{opacity:1,transform:'none'}],
          {duration:460,delay:24*i,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
      }
    }
  }
  enter();
  document.addEventListener('viewchange',enter);
})();
