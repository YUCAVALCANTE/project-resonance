(() => {
  const names = [translateCopy('Entradas'), translateCopy('Camada 1'), translateCopy('Camada 2'), translateCopy('Saída')];
  const groups = [translateCopy('Retornos'), translateCopy('Volatilidade'), translateCopy('Carteira'), translateCopy('Choques'), translateCopy('Parâmetros'), translateCopy('Ondas')];
  const counts = [12, 12, 4, 12, 3, 2];
  let state = activeScenario, trace, step = 3, timer, paused = false;
  const svg = $('#brain');
  const stop = (pause = false) => {
    clearInterval(timer);
    timer = null;
    paused = pause;
    $('#play').textContent = pause ? translateCopy('▶ Continuar') : translateCopy('▶ Ver o percurso');
  };

  function paint() {
    if (!state || !trace) return;
    const {data, shock} = state;
    const sample = trace.cases[shock];
    const mc = trace.reference ? trace.reference[shock] : data.scenarios[shock].var95;
    const active = sample.layers.map(layer => layer.filter(n => n>0).length);
    const narrow = svg.clientWidth < 520;
    const width = Math.max(svg.clientWidth, 280);
    const xs = narrow ? [36,width*.39,width*.65,width-35] : [width*.18,width*.43,width*.69,width*.9];
    const point = (l,i) => {
      if (!l) return [xs[0], 45+i*46];
      if (l===3) return [xs[3],160];
      const offset = l===1 ? (i%2 ? 1 : -1)*(narrow?10:16) : 0;
      return [xs[l]+offset, 25+(l===1?Math.floor(i/2):i)*18+(l===1&&i%2?5:0)];
    };
    svg.setAttribute('viewBox','0 0 '+width+' 320');
    const lines = [], nodes = [];
    sample.links.forEach((layer,l) => {
      const max = Math.max(...layer.map(a=>Math.abs(a[2])));
      for (const [from,to,value] of layer) {
        const [x,y] = point(l,from), [u,v] = point(l+1,to);
        const mid = (x+u)/2;
        const intensity = Math.sqrt(Math.abs(value)/max);
        const color = value>0 ? '#173dce' : '#df5128';
        const path = 'M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+v+' '+u+' '+v;
        const alpha = l>=step ? .07 : (.14+intensity*.66);
        lines.push(`<path d="${path}" opacity="${alpha}" stroke="${color}" stroke-width="${.55+intensity*1.7}"/>`);
        if (l+1===step && intensity>.55 && timer) {
          lines.push(`<path class="signal" pathLength="100" stroke="${color}" stroke-width="3" d="${path}"/>`);
        }
      }
    });
    groups.forEach((name,i) => {
      const [x,y] = point(0,i);
      const label = narrow ? ['Ret.','Vol.',translateCopy('Cart.'),translateCopy('Choq.'),'Par.',translateCopy('Onda')][i] : name;
      nodes.push(`<text x="${x-12}" y="${y+4}" text-anchor="end">${label}</text>
        <circle cx="${x}" cy="${y}" r="5" fill="#173dce" stroke="white" stroke-width="1.5"/>`);
    });
    sample.layers.forEach((layer,l) => {
      const max = Math.max(...layer);
      layer.forEach((value,i) => {
        const [x,y] = point(l+1,i);
        const on = step>l && value>0;
        const r = on ? 5+2.6*Math.sqrt(value/max) : 4.5;
        const color = l ? '#2449bc' : '#1539c5';
        nodes.push(`${translateCopy("<g><title>Camada ")}${l+1}${translateCopy(" · Neurônio ")}${i+1} · ${fmt(value)}</title>
          ${on?'<circle cx="'+x+'" cy="'+y+'" r="'+(r+3)+'" fill="'+color+'" opacity=".12"/>':''}
          <circle cx="${x}" cy="${y}" r="${r}" fill="${on?color:'#fff'}" stroke="${on?'white':'#a4b6c8'}" stroke-width="1.4"/></g>`);
      });
    });
    const x = xs[3], radius = narrow ? 26 : 36;
    nodes.push(`<circle cx="${x}" cy="160" r="${radius+6}" fill="#ecf0ff" stroke="#6580db" stroke-dasharray="2 4"/>
      <circle cx="${x}" cy="160" r="${radius}" fill="${step===3?'#113ac9':'#6b7c90'}"/>
      <text style="fill:white;font-weight:600;font-size:${narrow?12:16}px" x="${x}" y="165" text-anchor="middle">${step===3?fmt(sample.var95)+'%':'?'}</text>
      <text x="${x}${translateCopy("\" y=\"218\" text-anchor=\"middle\">VaR 95%</text>")}`);
    svg.innerHTML = '<g fill="none">'+lines.join('')+'</g>'+nodes.join('');
    document.querySelectorAll('.steps button').forEach((b,i)=>b.setAttribute('aria-pressed',step===i));
    document.querySelectorAll('#net-controls button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.n)===shock));
    const titles = [translateCopy('45 variáveis'),active[0]+translateCopy(' de 32 ativos'),active[1]+translateCopy(' de 16 ativos'),translateCopy('VaR em 20 pregões')];
    const explanations = [
      translateCopy('A rede recebe os valores padronizados pelo treino. A queda de Money entra junto com o histórico e os efeitos da onda.'),
      translateCopy('Cada neurônio soma as entradas multiplicadas pelos pesos e adiciona um viés. A função ReLU zera resultados negativos.'),
      translateCopy('A segunda camada combina os sinais que passaram pela primeira. Os círculos maiores indicam respostas mais intensas dentro da camada.'),
      translateCopy('A saída combina os 16 sinais e volta à escala de perda. A estimativa pode divergir do simulador, inclusive na direção da mudança.')
    ];
    $('#readout').innerHTML = `${translateCopy("<small>Etapa 0")}${step+1} / 04 · ${names[step]}</small>
      <h3>${titles[step]}</h3><p>${explanations[step]}</p>`;
    const pairs = (labels,values) => labels.map((label,i)=>'<div><span>'+label+'</span><b>'+values[i]+'</b></div>').join('');
    if (!step) $('#inspect').innerHTML = pairs(groups,counts);
    else if (step<3) {
      const layer = sample.layers[step-1];
      const top = layer.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,4);
      $('#inspect').innerHTML = translateCopy('<small>Maiores ativações</small>')+pairs(top.map(a=>translateCopy('Neurônio ')+(a[1]+1)),top.map(a=>fmt(a[0])));
    } else {
      $('#inspect').innerHTML = pairs([translateCopy('Rede neural'),'Monte Carlo',translateCopy('Diferença')],[fmt(sample.var95)+'%',fmt(mc)+'%',signed(sample.var95-mc)+translateCopy(' p.p.')])+
        translateCopy('<a href="#modelos">Comparar erros na validação →</a>');
    }
  }

  for (const [i,name] of names.entries()) {
    const b = document.createElement('button');
    b.innerHTML = name+' <b>'+[45,32,16,1][i]+'</b>';
    b.onclick = () => { stop(); step=i; paint(); };
    $('.steps').append(b);
  }
  for (const n of [-10,-5,-2,0,5,10]) {
    const b = document.createElement('button');
    b.dataset.n = n;
    b.textContent = n ? n+'%' : translateCopy('Sem choque');
    b.onclick = () => document.dispatchEvent(new CustomEvent('select-shock',{detail:n}));
    $('#net-controls').append(b);
  }
  $('#play').onclick = () => {
    if (timer) { stop(true); paint(); return; }
    if (!paused) step=0;
    $('#play').textContent = translateCopy('Ⅱ Pausar');
    timer=setInterval(()=>{
      step++;
      paint();
      if (step===3) stop();
    }, 4000);
    paint();
  };
  document.addEventListener('scenario', e => {state=e.detail; paint();});
  new ResizeObserver(paint).observe(svg);
  fetch('trace.json?v=9').then(r=>r.json()).then(t=>{ trace=t; paint(); })
    .catch(()=>$('#readout').textContent=translateCopy('Não foi possível carregar a rede.'));
})();

(() => {
  const remote='https://raw.githubusercontent.com/YUCAVALCANTE/project-resonance/snapshots/sources.json';
  let last = '';
  function render(report, fallback) {
    if (report.checked < last) return;
    const grid = document.createDocumentFragment();
    for (const [id,title,unit,precision] of [
      ['us',translateCopy('Setores e fatores · EUA'),'',0],['11',translateCopy('Selic diária'),translateCopy('% a.d.'),6],
      ['1',translateCopy('Dólar de venda'),' BRL',4],['433',translateCopy('IPCA mensal'),'%',2]]) {
      const row = report.sources[id];
      const card = document.createElement('div');
      const date = row.date.split('-').reverse();
      const monthly = id==='433';
      const day = date.slice(monthly?1:0).join('/');
      const value = id==='us' ? day : row.value.toFixed(precision).replace('.',decimalMark)+unit;
      for (const [tag,text] of [['small',title],['strong',value],['span',
        (row.ok?(row.fresh===false?translateCopy('Defasado · '):''):translateCopy('Consulta falhou · '))+(id==='us'?translateCopy('Último pregão comum'):day)]]) {
        const el=document.createElement(tag);
        el.textContent=text;
        card.append(el);
      }
      grid.append(card);
    }
    $('#sources').replaceChildren(grid);
    const b3 = report.sources.b3;
    $('#br-coverage').textContent = b3?.date
      ? 'B3 · '+b3.date.split('-').reverse().join('/')+' · '+b3.count+translateCopy('/4 ativos conferidos · PETR4, VALE3, ITUB4 e BBDC4 · Preços sem ajuste')+(b3.ok?'':translateCopy(' · Última consulta falhou'))
      : translateCopy('B3 · Aguardando arquivo diário validado');
    last=report.checked;
    const when = new Date(last).toLocaleString(uiLocale,{timeZone:'America/Sao_Paulo'});
    $('#checked').textContent=(fallback?translateCopy('Cópia local · '):'')+translateCopy('Consulta em ')+when+translateCopy(' (Brasília) · Kenneth French e BCB/SGS');
    if (Date.now()-Date.parse(last)>54*3600000) $('#checked').textContent+=translateCopy(' · Consulta atrasada');
    document.dispatchEvent(new CustomEvent('source-update',{detail:{report,when,fallback}}));
  }
  async function update() {
    try {
      const res = await fetch(remote,{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if (!res.ok) throw Error();
      render(await res.json(),false);
    } catch {
      if (!last) $('#checked').textContent=translateCopy('Consulta indisponível.');
    }
  }
  fetch('sources.json').then(r=>r.json()).then(data=>render(data,true)).catch(()=>{}).finally(update);
  setInterval(()=>{if (!document.hidden) update();},900000);
})();
