(() => {
  const pages = ['painel','caixa','cenarios','rede','modelos','brasil','dados','metodo'];
  function route() {
    const key = location.hash.slice(1);
    const view = ({historico:'metodo',pregoes:'cenarios',observado:'painel'})[key] ||
      (pages.includes(key) ? key : 'painel');
    document.body.dataset.view = view;
    for (const el of document.querySelectorAll('[data-page]')) {
      el.hidden = !el.dataset.page.split(' ').includes(view);
    }
    const tab = $('.tabs a[href="#'+view+'"]');
    tab.setAttribute('aria-current','page');
    $('.tabs').scrollLeft = tab.offsetLeft-$('.tabs').offsetLeft-12;
    window.scrollTo(0,0);
    if (['historico','pregoes','observado'].includes(key)) $('#'+key).scrollIntoView();
  }
  window.addEventListener('hashchange',route);
  route();

  const clock = new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
  function schedule() {
    const now = new Date();
    const slots = [];
    for(let i=0;i<8;i++){
      const day = new Date(now.getTime()-3*3600000+i*86400000);
      const wd = day.getUTCDay();
      const times = wd===6 ? [[9,37]] : wd ? [[8,17],[19,17],[22,47]] : [];
      for(const [h,m] of times){
        const t = new Date(day);
        t.setUTCHours(h+3,m,0,0);
        if(t>now) slots.push(t);
      }
    }
    const next = slots[0];
    const label = next.toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',weekday:'short',day:'2-digit',month:'2-digit'});
    for (const el of document.querySelectorAll('.next-time')) el.textContent='Próxima consulta prevista · '+label+' às '+clock.format(next);
  }
  schedule();
  setInterval(schedule,60000);

  const pct = v => signed(v)+'%';
  const brl = n => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const displayDate = d => d.split('-').reverse().join('/');
  const periods = ['no mesmo dia','no pregão seguinte','nos 5 pregões seguintes','nos 20 pregões seguintes'];
  let study, selected = activeScenario, horizon=0, quote, sample, exposure;
  document.addEventListener('export-study', e=>{
    e.detail.history={period:'2003–2018', exclude_event_year_2008:$('#exclude').checked,
      horizon_sessions:study?.horizons[horizon], threshold_pct:selected.shock,
      rule:selected.shock<0?'at_or_below':selected.shock>0?'at_or_above':'all',
      n:sample?.n, columns:['q25_pct','median_pct','q75_pct','negative_count','positive_count'],
      ibovespa:sample?.stats?.[2*horizon], usd_brl:sample?.stats?.[2*horizon+1]};
    e.detail.hypothetical_cashflow=exposure;
  });
  function select(v) {
    if (!selected || !Number.isFinite(v)) return;
    const n = Math.min(100,Math.max(-100,Math.round(v*10)))/10;
    document.dispatchEvent(new CustomEvent('select-shock',{detail:n}));
  }
  $('#slide').oninput = e => select(Number(e.target.value)/10);
  $('#shock').onchange = e => select(e.target.valueAsNumber || 0);
  $('#shock').onkeydown = e => {if(e.key==='Enter') e.target.blur();};
  $('#reset').onclick = () => select(0);
  $('#exclude').onchange = render;
  document.querySelectorAll('#horizons button').forEach(b => {
    b.onclick = () => { horizon=Number(b.dataset.h); render(); };
  });

  function cash() {
    exposure=null;
    const mode = $('#exposure').value;
    const stock = mode==='stock', paying = mode==='pay';
    const asset = stock ? 'Ibovespa' : 'Dólar';
    $('#asset').textContent=asset+' (%)';
    $('#currency').textContent=stock?'Valor em R$':'Valor em US$';
    const amount=$('#amount').valueAsNumber;
    const scenario=$('#case').value;
    const manual=scenario==='custom';
    const custom=$('#custom');
    custom.readOnly=!manual;
    const history=sample?.stats?.[2*horizon+(stock?0:1)];
    if(!manual) custom.value=history ? history[Number(scenario)] : '';
    const delta=custom.valueAsNumber;
    $('#rate').textContent=stock?'Carteira em reais · réplica integral do índice':quote?
      'Dólar de venda · R$ '+quote.value.toFixed(4).replace('.',',')+' em '+displayDate(quote.date)+' · BCB'+(quote.ok?'':' · último valor válido'):'Aguardando cotação do BCB.';
    const result=$('.balance');
    if(!manual && !history) {
      result.textContent='Sem amostra suficiente. Escolha “Definir manualmente” para testar sua própria hipótese.';
      return;
    }
    if(!stock && !quote) {result.textContent='Aguardando o dólar de referência.';return;}
    if(!$('#amount').checkValidity() || !Number.isFinite(amount) || !Number.isFinite(delta) || delta < -100 || delta>1000) {
      result.textContent='Informe um valor positivo de até 1 trilhão e uma variação de −100% a +1.000%.';return;
    }
    const initial=amount*(stock?1:quote.value);
    const change=initial*delta/100;
    exposure={mode,amount,unit:stock?'BRL':'USD',variation_pct:delta,assumption:scenario,
      exchange:stock?null:quote,initial_brl:initial,change_brl:change};
    const verb=stock?'no valor da carteira':paying?'no custo da compra':'na receita em reais';
    const context=manual?'Variação manual':(sample.n+' datas · '+periods[horizon]);
    result.innerHTML=`<small>${context}</small><strong>${change>0?'+':''}${brl(change)}</strong>
      <b>${verb}</b><div>De ${brl(initial)} para ${brl(initial+change)}</div>
      <p>${stock?'A carteira acompanha integralmente o índice neste exemplo.':paying?
        'Se o dólar subir, a mesma fatura exige mais reais. Sem repasse ao preço de venda, a margem diminui.':
        'Se o dólar subir, a mesma venda rende mais reais. Custos em dólar podem reduzir esse ganho.'}</p>`;
  }
  $('#exposure').onchange=cash;
  $('#case').onchange=()=>{cash(); if($('#case').value==='custom'){ $('#custom').focus(); $('#custom').select(); }};
  $('#amount').oninput=cash;
  $('#custom').oninput=cash;
  document.addEventListener('source-update',e=>{
    const {report,when,fallback}=e.detail;
    quote=report.sources['1'];
    $('#last-home').textContent=(fallback?'Cópia local de ':'Última consulta · ')+when+' (Brasília)';
    $('.clockcard b').textContent=Object.values(report.sources).every(s=>s.ok)?'Atualização automática ↗':'Atualização parcial · Ver fontes ↗';
    cash();
  });

  function render() {
    if(!selected) return;
    const {data,shock:n}=selected;
    const current=data.scenarios[n];
    $('#shock').value=n;
    $('#slide').value=n*10;
    $('#slide').setAttribute('aria-valuetext',pct(n));
    $('#slide').style.setProperty('--pos',(n+10)*5+'%');
    $('#domain').textContent=(n>-2?'Fora da faixa de treino · ':'')+pct(n);
    $('#sim-explain').textContent='Em cerca de 5% das trajetórias, a carteira perdeu mais de US$ '+fmt(current.var95)+' a cada US$ 100. Sem choque, o limite foi de US$ '+fmt(data.scenarios[0].var95)+'. Esta carteira não representa o Ibovespa.';
    for(const b of document.querySelectorAll('#horizons button')) b.setAttribute('aria-pressed',Number(b.dataset.h)===horizon);
    if(!study) return;
    const cut=$('#exclude').checked;
    const panel=cut?study.outside:study.all;
    sample=panel[n];
    const base=panel[0];
    const rule=n===0?'Todas as datas elegíveis':(n<0?'Quedas':'Altas')+' de pelo menos '+String(Math.abs(n)).replace('.',',')+'%';
    $('#count').textContent=rule+' · '+sample.n.toLocaleString('pt-BR')+' datas · '+sample.years+' anos'+(cut?' · sem 2008':'');
    $('#cash-rule').textContent=$('#count').textContent;
    const h=periods[horizon];
    const chart=$('#ranges');
    chart.replaceChildren();
    const timeline=$('#timeline');
    timeline.replaceChildren();
    timeline.hidden=!sample.stats;
    $('.keyline').hidden=!sample.stats;
    if(!sample.stats){
      $('#outcome').textContent='Só '+sample.n+' datas atendem ao filtro. A amostra é pequena demais para resumir a reação brasileira.';
      $('#reading').innerHTML='<p>Um movimento extremo pode ocorrer em circunstâncias muito específicas. Com menos de dez datas, não mostramos medianas nem frequências.</p><p>Reduza a intensidade do choque ou teste uma variação manual no caixa.</p>';
      cash();
      return;
    }
    const [ib,fx]=sample.stats.slice(2*horizon,2*horizon+2);
    const [ref,usd]=base.stats.slice(2*horizon,2*horizon+2);
    const scale=1.13*Math.max(...[ib,fx,ref,usd].flatMap(a=>a.slice(0,3).map(Math.abs)));
    const pos=x=>50+50*x/scale;
    $('#outcome').innerHTML=`${h[0].toUpperCase()+h.slice(1)}, o Ibovespa caiu em <b>${ib[3]} de ${sample.n}</b> casos. O dólar subiu em <b>${fx[4]}</b>.`;
    timeline.innerHTML='<div><small>Medianas</small><b>Ibovespa</b><b>Dólar</b></div>';
    ['Mesmo dia','+1 pregão','+5 pregões','+20 pregões'].forEach((name,i)=>{
      const btn=document.createElement('button');
      btn.setAttribute('aria-pressed',horizon===i);
      btn.innerHTML='<small>'+name+'</small><b>'+pct(sample.stats[2*i][1])+'</b><b>'+pct(sample.stats[2*i+1][1])+'</b>';
      btn.onclick=()=>{horizon=i;render();$('#timeline button[aria-pressed=true]').focus({preventScroll:true});};
      timeline.append(btn);
    });
    for(const [name,v,all] of [['Ibovespa',ib,ref],['Dólar em reais',fx,usd]]){
      const block=document.createElement('div');
      block.className='distribution';
      block.innerHTML=`<div><b>${name}</b><strong>${pct(v[1])}</strong></div>
        <div class="axis"><i style="left:${pos(v[0])}%;width:${pos(v[2])-pos(v[0])}%"></i><em style="left:${pos(v[1])}%"></em></div>
        <div><span>Faixa central · ${pct(v[0])} a ${pct(v[2])}</span><span>Mediana de todas as datas · ${pct(all[1])}</span></div>`;
      chart.append(block);
    }
    const concentration=cut?'Você retirou 2008. Compare com a amostra completa para ver o peso da crise.':
      sample.in2008+' das '+sample.n+' datas ocorreram em 2008. Veja se a conclusão muda ao excluir esse ano.';
    const timing=horizon===0?'Bolsa e câmbio podem reagir à mesma notícia. Os horários de fechamento diferem, então não dá para dizer qual mercado se moveu primeiro.':
      'O cálculo começa no fechamento da data selecionada e exclui a oscilação daquele dia. Uma recuperação posterior pode coexistir com uma queda inicial.';
    const mechanism=fx[1]>0?'O dólar mais caro encarece compras externas em reais e pode pressionar os custos de quem depende de insumos importados.':
      'O dólar mais barato reduz o custo em reais de compras externas e também o valor em reais de receitas em dólar.';
    $('#reading').innerHTML=`<h3>${ib[1]<0?'Bolsa em queda':'Bolsa em alta'} e dólar ${fx[1]>0?'mais caro':'mais barato'} na mediana</h3>
      <p>${mechanism}</p><p>${timing}</p><p>${concentration}</p>`;
    cash();
  }
  document.addEventListener('scenario',e=>{selected=e.detail;render();});
  fetch('events.json').then(r=>r.json()).then(d=>{study=d;render();})
    .catch(()=>$('#outcome').textContent='Estudo indisponível. Tente recarregar a página.');
  render();
})();
