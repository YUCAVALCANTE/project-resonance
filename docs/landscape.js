(() => {
  const canvas = $('#surface');
  const ctx = canvas.getContext('2d');
  const background = document.createElement('canvas');
  let data, width, height, zoom=1, angle=.55, tilt=.44, plan=false, epoch=100;
  let trace, animation, pending, drag, ratio, lossMin, lossRange;
  const heightOf = v => (Math.log(v)-lossMin)/lossRange;
  const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const num = v=>v.toLocaleString(uiLocale,{minimumFractionDigits:3,maximumFractionDigits:3});

  function stroke(c, points, color, thickness=1, fill=false) {
    c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(fill) {c.closePath(); c.fillStyle=color; c.fill();}
    c.strokeStyle=color;
    c.lineWidth=thickness;
    c.stroke();
  }

  const ramp = [[14,42,164],[26,64,210],[55,96,239],[97,142,255],[166,199,255],[245,249,255]];
  function pigment(t) {
    const u = clamp(t,0,.99999)*(ramp.length-1);
    const i = Math.floor(u);
    return 'rgb('+ramp[i].map((v,j)=>Math.round(v+(ramp[i+1][j]-v)*(u-i))).join(',')+')';
  }

  function buildScene() {
    pending=null;
    if (!data || !canvas.clientWidth) return;
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=background.width=Math.round(width*ratio);
    canvas.height=background.height=Math.round(height*ratio);
    const c=background.getContext('2d');
    c.scale(ratio,ratio);
    ctx.scale(ratio,ratio);
    const n=data.grid.length-1;
    const a=plan?0:angle;
    const ca=Math.cos(a),sa=Math.sin(a);
    const vertical=plan?1:Math.sin(tilt);
    const relief=plan?0:.87*Math.cos(tilt);
    function project(i,j,z) {
      const x=1.6*(i/n-.5), y=j/n-.5;
      const depth=sa*x+ca*y;
      return [ca*x-sa*y,depth*vertical-z*relief,depth,z];
    }
    const vertices=data.grid.map((row,j)=>row.map((v,i)=>project(i,j,heightOf(v))));
    const flat=vertices.flat();
    const floor=(i,j)=>project(i,j,-.13);
    const corners=[floor(0,0),floor(n,0),floor(n,n),floor(0,n)];
    const all=flat.concat(corners);
    const extent=k=>[Math.min(...all.map(p=>p[k])),Math.max(...all.map(p=>p[k]))];
    const [left,right]=extent(0),[top,bottom]=extent(1);
    const sx=(width-(width<480?36:96))/(right-left)*zoom;
    const sy=(height-52)/(bottom-top)*zoom;
    const screen=([x,y,d,z])=>[width/2+(x-(left+right)/2)*sx,height/2+(y-(top+bottom)/2)*sy,d,z];
    const ground=(i,j)=>screen(floor(i,j));
    c.lineJoin='round';
    if (!plan) {
      for(let i=0;i<=n;i+=5) {
        stroke(c,[ground(i,0),ground(i,n)],'#638fb445',.8);
        stroke(c,[ground(0,i),ground(n,i)],'#638fb445',.8);
      }
      for(const [i,j] of [[0,0],[0,n],[n,n],[n,0]]) {
        c.setLineDash([3,4]);
        stroke(c,[ground(i,j),screen(vertices[j][i])],'#99bada80');
        c.setLineDash([]);
      }
    }
    const mesh=vertices.map(row=>row.map(screen));
    const cells=[];
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const p=[mesh[j][i],mesh[j][i+1],mesh[j+1][i+1],mesh[j+1][i]];
      cells.push({p,i,j,d:(p[0][2]+p[2][2])/2});
    }
    cells.sort((a,b)=>a.d-b.d);
    for(const {p,i,j} of cells) {
      const level=p.reduce((s,v)=>s+v[3],0)/4;
      stroke(c,p,pigment(level),.9,true);
      if(i%2===0) stroke(c,[p[0],p[3]],'#ecffff48',.65);
      if(j%2===0) stroke(c,[p[0],p[1]],'#d1f5ff48',.65);
      const low=Math.min(...p.map(v=>v[3])), high=Math.max(...p.map(v=>v[3]));
      for(let h=Math.ceil(low*12);h<high*12;h++) {
        const crossings=[];
        p.forEach((v,k)=>{
          const b=p[(k+1)%4];
          if((v[3]>h/12)===(b[3]>h/12)) return;
          const t=(h/12-v[3])/(b[3]-v[3]);
          crossings.push([v[0]+t*(b[0]-v[0]),v[1]+t*(b[1]-v[1])]);
        });
        if(crossings.length===2) stroke(c,crossings,'#05274580',1.05);
      }
    }
    if(width>520) {
      c.font='11px Consolas,monospace';
      c.fillStyle='#a5c4d9';
      c.textAlign='center';
      const label=(txt,i,j)=>{
        const [x,y]=ground(i,j);
        c.fillText(txt,clamp(x,55,width-55),clamp(y+16,15,height-5));
      };
      label(translateCopy('Direção 1'),n/2,ca>=0?n:0);
      label(translateCopy('Direção 2'),sa>=0?n:0,n/2);
    }
    const axis=(val,k)=>n*(val-data.lower[k])/(data.upper[k]-data.lower[k]);
    trace=data.path.map(([x,y,v])=>screen(project(axis(x,0),axis(y,1),heightOf(v))));
    draw();
  }
  function draw() {
    if(!trace) return;
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(background,0,0,width,height);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.setLineDash([3,6]);
    stroke(ctx,trace,'#fffa',1.6);
    ctx.setLineDash([]);
    const path=trace.slice(0,epoch+1);
    stroke(ctx,path,'#141932b0',6);
    stroke(ctx,path,'#ff875b',3);
    const dot=(i,r,color)=>{
      const [x,y]=trace[i];
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle=color;ctx.fill();
    };
    for(let i=0;i<=epoch;i+=10) dot(i,2.7,'#fff7d2');
    dot(epoch,14,'#ff875b55');
    dot(epoch,8,'#15253c');
    dot(epoch,5.5,'#ff875b');
    ctx.font='bold 12px Segoe UI, sans-serif';
    ctx.textAlign='center';
    for(const [i,text] of [[0,translateCopy('Início')],[epoch,translateCopy('Época ')+epoch]]) {
      if(i===0 && epoch<6)continue;
      const x=clamp(trace[i][0],42,width-42),y=clamp(trace[i][1]-26,13,height-14);
      ctx.fillStyle='#081b33ed';
      ctx.beginPath();ctx.roundRect(x-37,y-12,74,23,6);ctx.fill();
      ctx.fillStyle=i===epoch?'#ffa388':'#fff';
      ctx.fillText(text,x,y+4);
    }
  }

  function refresh() {
    if (!pending) pending=requestAnimationFrame(buildScene);
  }
  function update(i) {
    epoch=i;
    $('#epoch').value=i;
    $('#frame').textContent=i+' / 100';
    $('#epoch-title').textContent=i?translateCopy('Época ')+i+translateCopy(' de 100'):translateCopy('Antes do primeiro ajuste');
    const [, , , loss, validation]=data.path[i];
    $('#loss').textContent=num(loss);
    $('#val').textContent=fmt(validation)+translateCopy(' p.p.');
    $('#phase').textContent=i===0?translateCopy('Pesos iniciais'):i<10?translateCopy('Primeiros ajustes'):i<50?translateCopy('Refinamento'):translateCopy('Ajustes finais');
    const reduction=100*(1-loss/data.path[0][3]);
    $('#lesson').textContent=i===0?translateCopy('A rede começa com pesos aleatórios. A cada época, ela compara suas estimativas com as perdas simuladas e corrige os pesos.'):
      translateCopy('Desde o início, a perda de treino caiu ')+fmt(reduction)+translateCopy('%. Para saber se o ajuste ajuda em casos novos, compare o erro de validação.');
    const points=data.path.map((p,j)=>[4+2.72*j,6+52*(1-p[3]/data.path[0][3])]);
    $('#learning').setAttribute('viewBox','0 0 280 78');
    $('#learning').innerHTML=`<path d="M4 58H276" stroke="#c8d7df"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="#adc7d0" stroke-width="2"/>
      <polyline points="${points.slice(0,i+1).join(' ')}" fill="none" stroke="#113ac9" stroke-width="2.5"/>
      <circle cx="${points[i][0]}" cy="${points[i][1]}${translateCopy("\" r=\"3.8\" fill=\"#113ac9\"/>\n      <g fill=\"#54667a\" font-size=\"10\"><text x=\"3\" y=\"74\">Início</text><text x=\"276\" y=\"74\" text-anchor=\"end\">100 épocas</text></g>")}`;
    draw();
  }
  function pause() {
    clearInterval(animation);animation=null;
    $('#animate').textContent=epoch===100?translateCopy('▶ Reproduzir'):translateCopy('▶ Continuar');
  }
  $('#animate').onclick=()=>{
    if(animation) return pause();
    if(epoch===100) update(0);
    $('#animate').textContent=translateCopy('Ⅱ Pausar');
    animation=setInterval(()=>{update(epoch+1);if(epoch===100)pause();},130);
  };
  $('#epoch').oninput=e=>{if(data){update(+e.target.value);pause();}};
  function view(value) {
    plan=value;
    $('#view2d').textContent=plan?translateCopy('Ver em 3D'):translateCopy('Vista superior');
    refresh();
  }
  $('#view2d').onclick=()=>view(!plan);
  $('#restore').onclick=()=>{angle=.55;tilt=.44;zoom=1;view(false);};
  $('#rotate').onclick=()=>{angle-=Math.PI/8;view(false);};
  $('#turn-right').onclick=()=>{angle+=Math.PI/8;view(false);};
  $('#tilt-up').onclick=()=>{tilt=clamp(tilt+.08,.15,1.35);view(false);};
  $('#tilt-down').onclick=()=>{tilt=clamp(tilt-.08,.15,1.35);view(false);};
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,angle,tilt];
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointermove=e=>{
    if(!drag) return;
    angle=drag[2]+(e.clientX-drag[0])*.009;
    tilt=clamp(drag[3]+(e.clientY-drag[1])*.006,.15,1.35);
    view(false);
  };
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    angle+=e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0;
    tilt=clamp(tilt+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0),.15,1.35);
    view(false);
  };
  new ResizeObserver(refresh).observe(canvas);
  document.addEventListener('viewchange',()=>{pause();refresh();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  fetch('landscape.json').then(r=>r.json()).then(d=>{
    data=d;
    const values=d.grid.flat();
    lossMin=Math.log(Math.min(...values));
    lossRange=Math.log(Math.max(...values))-lossMin;
    $('#animate').disabled=false;
    update(100);
    refresh();
  }).catch(()=>$('#phase').textContent=translateCopy('Não foi possível carregar a superfície. Recarregue a página.'));
})();
