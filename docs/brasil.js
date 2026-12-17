(() => {
  const endpoint = 'https://raw.githubusercontent.com/YUCAVALCANTE/project-resonance/snapshots/brasil.json';
  const models = {BR0:'BR0 · Histórico',BR1:'BR1 · Histórico e macro',EWMA:'Média exponencial',rolling:'Janela móvel'};
  const day = value => value.split('-').reverse().join('/');
  let current;
  function display(report, url) {
    if (current && report.label_end < current.label_end) return;
    const metric = $('#br-metric').value;
    const entries = Object.keys(models).map(key => [key,report.metrics[key][metric]]).sort((a,b)=>a[1]-b[1]);
    const max = entries.at(-1)[1];
    const bars = document.createDocumentFragment();
    for (const [key,value] of entries) {
      const bar = document.createElement('div');
      bar.className = 'score';
      const label = document.createElement('span');
      label.textContent = models[key];
      const line = document.createElement('i');
      line.style.setProperty('--size', (100*value/(max||1))+'%');
      const score = document.createElement('b');
      score.textContent = fmt(value)+' p.p.';
      bar.append(label,line,score);
      bars.append(bar);
    }
    $('#br-bars').replaceChildren(bars);
    const delta = report.metrics.BR1[metric]-report.metrics.BR0[metric];
    $('#br-decision').textContent = report.decision==='review'?'Candidata para revisão':'Candidata não promovida';
    $('#br-summary').textContent = 'Em relação à BR0, a diferença de erro da BR1 foi de '+signed(delta)+' p.p. Valores negativos indicam melhora.';
    const dates = $('#br-dates');
    dates.replaceChildren();
    for (const [label,value] of [
      ['Treino',report.training_rows+' exemplos'],
      ['Último alvo de treino',day(report.cutoff)],
      ['Decisões avaliadas',report.validation_rows],
      ['Período',day(report.start)+' a '+day(report.end)],
      ['Último alvo observado',day(report.label_end)]
    ]) {
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=label;
      dd.textContent=value;
      dates.append(dt,dd);
    }
    $('#br-report').href=url;
    $('#br-report').textContent = url===endpoint?'Consultar métricas ↗':'Consultar cópia local ↗';
    current=report;
  }
  async function load(url) {
    try {
      const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)});
      if (!res.ok) throw Error();
      display(await res.json(),url);
    } catch {
      if(!current) $('#br-bars').textContent='Métricas indisponíveis.';
    }
  }
  $('#br-metric').onchange=()=>{if(current)display(current,$('#br-report').getAttribute('href'));};
  load('brasil.json').then(()=>load(endpoint));
  setInterval(()=>{if (!document.hidden) load(endpoint);},900000);
})();
