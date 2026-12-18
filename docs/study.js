(() => {
  const pages = {
    projeto: [],
    analise: ['O que analisamos　/　02 de 03', 'Do movimento dos mercados ao risco de uma carteira', 'Seguimos três perguntas. Os exemplos em reais são hipotéticos e servem para mostrar como uma mesma mudança pode ter efeitos diferentes.'],
    gestores: ['Pesquisa · Carteiras públicas','Vale a pena copiar uma carteira?', 'Compare o retorno com o índice e confira o risco assumido. As amostras têm moedas, prazos e métodos próprios. A seleção é retrospectiva e não representa todos os gestores.'],
    carteiras: ['Ações · Estados Unidos','Oito ações, três formas de distribuir US$ 10 mil','Escolhemos dois bancos, duas empresas de tecnologia e duas de consumo. Acrescentamos TKO e ORKA, duas posições divulgadas pelo GURU em 11/12/2026, para incluir entretenimento e biotecnologia. Teste o choque financeiro e explore a rede e o treino 3D logo abaixo.'],
    b3: ['Ações · Brasil','Como oito ações se comportam frente ao Ibovespa?', 'Partimos dos quatro papéis monitorados pelo projeto e acrescentamos as quatro ações locais da Top 5 do Itaú de dezembro. Excluímos o BDR da XP. Os pesos são nossos. Cada carteira começa com R$ 10 mil virtuais.'],
    metodo: ['Como analisamos　/　03 de 03', 'Como chegamos ao resultado da abertura?', 'Comparamos os dias de choque com a frequência de quedas em todo o período. Também separamos o que ocorreu na mesma data do que veio depois.'],
    painel: [],
    caixa: ['Mercados · Aplicação', 'O que muda no caixa de uma empresa?', 'Escolha o movimento nos EUA e o prazo. Aplicamos a variação histórica do dólar ou do índice a um valor que você define. Também é possível testar uma hipótese manual.'],
    crise: ['Laboratório · Anatomia de uma crise','Quando o setor financeiro cai, o que se espalha?', 'Primeiro, verifique como o Brasil se comportou em dias de estresse nos EUA. Depois, use um mercado simulado para testar o papel das conexões entre setores.'],
    cenarios: ['Laboratório · Simulação', 'Quanto pode perder uma carteira de US$ 100?', 'Aqui o choque é aplicado exatamente uma vez ao setor financeiro de uma carteira fictícia americana. Compare o limite de perda com e sem o choque.'],
    rede: ['Laboratório · Estudo A', 'Como a rede calcula o risco?', 'A rede estima a perda que só 5% das simulações ultrapassam, chamada VaR de 95%. Escolha uma variação e acompanhe como a rede combina 45 informações para chegar à estimativa.'],
    treino: ['Laboratório · Estudo A', 'Superfície de perda em 3D', 'Cada época é uma passagem por todos os exemplos de treino. Siga a linha amarela para ver como os ajustes dos pesos mudaram o erro.'],
    modelos: ['Resultados · Estados Unidos', 'Quando vale a pena usar a rede?', 'No estudo A, procuramos reproduzir um cálculo simulado. No estudo B, tentamos antecipar a volatilidade observada. Compare os métodos dentro de cada estudo e veja se a conclusão muda por ano.'],
    brasil: ['Resultados · Brasil', 'Prever o risco do Ibovespa', 'Este teste mensal investiga se dólar, juros e inflação acrescentam informação ao histórico do índice. O modelo tenta prever a intensidade das oscilações, sem indicar uma direção de compra ou venda.'],
    dados: ['Monitoramento', 'Fontes, datas e atualizações', 'As consultas são automáticas. A data de cada indicador mostra a última observação disponível, que pode ser anterior à consulta.']
  };
  const links = [...document.querySelectorAll('.tabs a')];
  function route() {
    const key = location.hash.slice(1);
    const view = new Map([['historico','metodo'],['pregoes','cenarios'],['observado','painel']]).get(key)
      || (Object.hasOwn(pages,key) ? key : 'projeto');
    document.body.dataset.view = view;
    if(view==='carteiras') $('#rede').after($('#terrain'));
    else $('#chapter').after($('#terrain'));
    for (const el of document.querySelectorAll('[data-page]')) {
      el.hidden = !el.dataset.page.split(' ').includes(view);
    }
    const index = links.findIndex(link=>link.hash==='#'+view);
    links.forEach((link,i)=>{
      if (i===index) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    $('#pageTitle').textContent=links[index].textContent;
    document.title='Project Resonance · '+links[index].textContent;
    $('#chapter').hidden=!pages[view].length;
    pages[view].forEach((t,i)=>$('#chapter').children[i].textContent=t);
    $('#download').hidden=!['painel','caixa','cenarios','rede'].includes(view);
    const next=links[index+1], prev=links[index-1];
    $('#next').innerHTML=(prev?'<a href="'+prev.hash+'">← '+prev.textContent+'</a>':'')+
      (next?'<a href="'+next.hash+'">Continuar para '+next.textContent+' →</a>':'<a href="#projeto">Voltar à apresentação ↑</a>');
    if (compact.matches) menu(false);
    if(key==='historico') $('.deeper').open=true;
    const heading=[...document.querySelectorAll('main h1')].find(el=>el.getClientRects().length);
    if(heading && key){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    window.scrollTo(0,0);
    if (['historico','pregoes','observado'].includes(key)) $('#'+key).scrollIntoView();
    document.dispatchEvent(new CustomEvent('viewchange',{detail:view}));
  }
  window.addEventListener('hashchange',route);
  const choose = n => {
    document.querySelectorAll('[data-part]').forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
    document.querySelectorAll('.protocol article').forEach((a,i)=>a.hidden=n!==i);
  };
  choose(0);
  document.querySelectorAll('[data-part]').forEach((b,i)=>b.onclick=()=>choose(i));
  $('#compare').onclick=()=>{$('#study').value='A'; $('#study').dispatchEvent(new Event('change'));};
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
  function example(i) {
    const all=study.all[0], filtered=study.all[-5];
    const n=filtered.n, count=filtered.stats[2*i][3];
    document.querySelectorAll('[data-when]').forEach(b=>{
      b.setAttribute('aria-pressed',+b.dataset.when===i);
      b.onclick=()=>example(+b.dataset.when);
    });
    $('#first-total').innerHTML=count+'<span> / '+n+'</span>';
    $('#first-dots').innerHTML='<b></b>'.repeat(count)+'<i></i>'.repeat(n-count);
    $('#first-text').textContent=(i?'No pregão seguinte, ':'No mesmo dia, ')+
      'a bolsa caiu em '+(100*count/n).toFixed(1).replace('.',',')+'% dos casos. Cada traço preenchido indica uma queda.';
    $('#frequencies').innerHTML=[
      ['Todas as datas · mesmo dia',all.stats[0][3],all.n],
      ['Quedas fortes nos EUA · mesmo dia',filtered.stats[0][3],n],
      ['Quedas fortes nos EUA · pregão seguinte',filtered.stats[2][3],n]
    ].map(([label,x,total])=>'<div><span>'+label+'</span><b>'+x.toLocaleString('pt-BR')+' de '+total.toLocaleString('pt-BR')+
      ' · '+(100*x/total).toFixed(1).replace('.',',')+'%</b><progress max="'+total+'" value="'+x+'" aria-label="'+label+'"></progress></div>').join('');
  }
  $('#repeat').onclick=()=>{horizon=0;$('#exclude').checked=false;select(-5);};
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
  $('#shock').onchange = e => {
    if(!e.target.validity.valid) {
      e.target.value=selected?.shock ?? -5;
      $('#shock-help').textContent='Use −10 a 10, com uma casa decimal. Mantivemos o valor anterior.';
      return;
    }
    select(e.target.valueAsNumber);
  };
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
    $('.live').classList.toggle('partial',fallback || Object.values(report.sources).some(s=>!s.ok));
    $('.live').title=(fallback?'Cópia local · ':'Última consulta · ')+when+' (Brasília)';
    $('.clockcard b').textContent=Object.values(report.sources).every(s=>s.ok)?'Atualização automática ↗':'Atualização parcial · Ver fontes ↗';
    cash();
  });

  function render() {
    if(!selected) return;
    const {data,shock:n}=selected;
    const current=data.scenarios[n];
    $('#shock-help').textContent='';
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
  fetch('events.json').then(r=>r.json()).then(d=>{study=d;example(0);render();})
    .catch(()=>{
      for(const id of ['#outcome','#first-text','#frequencies']) $(id).textContent='Estudo indisponível. Tente recarregar a página.';
      $('.switch-time').hidden=true;
    });
  render();
})();
