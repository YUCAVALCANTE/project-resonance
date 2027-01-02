(() => {
  const pages = {
    projeto: [],
    mesa: inEnglish?['Risk desk · Scenario analysis','What would move my P&L?','Enter your exposure, set a loss limit and replay a recent session or test a hypothetical move. The figures below are editable examples.']:['Mesa de análise · Cenários','O que mais pesa no meu resultado?', 'Informe suas exposições, defina um limite de perda e reproduza um pregão recente ou teste uma hipótese. Os valores iniciais são exemplos editáveis.'],
    analise: [translateCopy('A história　/　1 de 5'), translateCopy('Do movimento dos mercados ao risco de uma carteira'), translateCopy('Seguimos três perguntas. Os exemplos em reais são hipotéticos e servem para mostrar como uma mesma mudança pode ter efeitos diferentes.')],
    gestores: [translateCopy('Pesquisa · Carteiras públicas'),translateCopy('Como as estratégias se comparam hoje?'), translateCopy('Nos EUA, compare dois fundos que seguem posições de gestores com o SPY, que acompanha o S&P 500. No Brasil, compare bolsa e juros. Cada quadro mostra as datas disponíveis na última consulta.')],
    carteiras: [translateCopy('Ações · Estados Unidos'),translateCopy('Oito ações, três formas de distribuir US$ 10 mil'),translateCopy('Escolhemos dois bancos, duas empresas de tecnologia e duas de consumo. Acrescentamos TKO e ORKA, duas posições divulgadas pelo GURU em 11/12/2026, para incluir entretenimento e biotecnologia. Teste o choque financeiro e explore a rede e o treino 3D logo abaixo.')],
    b3: [translateCopy('Ações · Brasil'),translateCopy('Como oito ações se comportam frente ao Ibovespa?'), translateCopy('Partimos dos quatro papéis monitorados pelo projeto e acrescentamos as quatro ações locais da Top 5 do Itaú de dezembro. Excluímos o BDR da XP. Os pesos são nossos. Cada carteira começa com R$ 10 mil virtuais.')],
    metodo: [translateCopy('A história　/　3 de 5'), translateCopy('A queda continua no dia seguinte?'), translateCopy('Comparamos os dias de choque com a frequência de quedas em todo o período. Também separamos o que ocorreu na mesma data do que veio depois e medimos quanto o resultado depende de 2008.')],
    conclusao: [translateCopy('A história　/　5 de 5'), translateCopy('O que aprendemos'), translateCopy('Três conclusões, três limites e o que ainda está sendo testado.')],
    painel: [],
    caixa: [translateCopy('Mercados · Aplicação'), translateCopy('O que muda no caixa de uma empresa?'), translateCopy('Escolha o movimento nos EUA e o prazo. Aplicamos a variação histórica do dólar ou do índice a um valor que você define. Também é possível testar uma hipótese manual.')],
    crise: [translateCopy('Laboratório · Simulador de choques'),translateCopy('Quando o setor financeiro cai, o que se espalha?'), translateCopy('Use um mercado simulado para testar o papel das conexões entre setores. Desligue as ligações e compare o resultado.')],
    cenarios: [translateCopy('Laboratório · Simulação'), translateCopy('Quanto pode perder uma carteira de US$ 100?'), translateCopy('Aqui o choque é aplicado exatamente uma vez ao setor financeiro de uma carteira fictícia americana. Compare o limite de perda com e sem o choque.')],
    rede: [translateCopy('Laboratório · Estudo A'), translateCopy('Como a rede calcula o risco?'), translateCopy('A rede estima a perda que só 5% das simulações ultrapassam, chamada VaR de 95%. Escolha uma variação e acompanhe como a rede combina 45 informações para chegar à estimativa.')],
    treino: [translateCopy('Laboratório · Estudo A'), translateCopy('Superfície de perda em 3D'), translateCopy('Cada época é uma passagem por todos os exemplos de treino. Siga a linha amarela para ver como os ajustes dos pesos mudaram o erro.')],
    modelos: [translateCopy('A história　/　4 de 5 · Estados Unidos'), translateCopy('Quando vale a pena usar a rede?'), translateCopy('No estudo A, procuramos reproduzir um cálculo simulado. No estudo B, tentamos antecipar a volatilidade observada. Compare os métodos dentro de cada estudo e veja se a conclusão muda por ano.')],
    brasil: [translateCopy('A história　/　4 de 5 · Brasil'), translateCopy('Prever o risco do Ibovespa'), translateCopy('Este teste mensal investiga se dólar, juros e inflação acrescentam informação ao histórico do índice. O modelo tenta prever a intensidade das oscilações, sem indicar uma direção de compra ou venda.')],
    dados: [translateCopy('Monitoramento'), translateCopy('Fontes, datas e atualizações'), translateCopy('As consultas são automáticas. A data de cada indicador mostra a última observação disponível, que pode ser anterior à consulta.')]
  };
  const links = [...document.querySelectorAll('.tabs a')];
  // Cada item do menu reúne uma ou mais vistas, mostradas como abas.
  const groups = links.map(link=>link.dataset.views.split(' '));
  const tabNames = {modelos:'Estados Unidos', brasil:'Brasil', cenarios:'Simular uma carteira', crise:'Conexões entre setores',
    rede:'Rede neural', treino:'Treinamento 3D', mesa:'Mesa de análise', caixa:'Impacto no caixa',
    gestores:'Comparativos', carteiras:'Carteiras EUA', b3:'Carteiras da B3'};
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
    const index = groups.findIndex(views=>views.includes(view));
    const tabs = groups[index];
    $('#subnav').hidden = tabs.length<2;
    $('#subnav').setAttribute('aria-label', translateCopy('Partes desta seção'));
    $('#subnav').innerHTML = tabs.length<2 ? '' : tabs.map(v=>'<a href="#'+v+'"'+(v===view?' aria-current="page"':'')+'>'+translateCopy(tabNames[v])+'</a>').join('')
      + (['cenarios','crise','rede','treino'].includes(view) ? translateCopy('<p class="lab-note"><b>Dados sintéticos.</b> Os números do Laboratório vêm de um mercado inventado pelo programa e não descrevem o mercado real.</p>') : '');
    links.forEach((link,i)=>{
      if (i===index) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    $('#pageTitle').textContent=links[index].textContent;
    document.title='Project Resonance · '+links[index].textContent;
    $('#chapter').hidden=!pages[view].length;
    pages[view].forEach((t,i)=>$('#chapter').children[i].textContent=t);
    $('#download').hidden=!['painel','caixa','cenarios','rede'].includes(view);
    const next=links[index+1], prev=index>1?links[index-1]:null;
    $('#next').innerHTML=(prev?'<a href="'+prev.hash+'">← '+prev.textContent+'</a>':'')+
      (next?'<a href="'+next.hash+translateCopy('">Continuar para ')+next.textContent+' →</a>':translateCopy('<a href="#projeto">Voltar à apresentação ↑</a>'));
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

  const clock = new Intl.DateTimeFormat(uiLocale,{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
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
    const label = next.toLocaleDateString(uiLocale,{timeZone:'America/Sao_Paulo',weekday:'short',day:'2-digit',month:'2-digit'});
    for (const el of document.querySelectorAll('.next-time')) el.textContent=translateCopy('Próxima consulta prevista · ')+label+translateCopy(' às ')+clock.format(next);
  }
  schedule();
  setInterval(schedule,60000);

  const pct = v => signed(v)+'%';
  const brl = n => n.toLocaleString(uiLocale,{style:'currency',currency:'BRL'});
  const displayDate = d => d.split('-').reverse().join('/');
  const periods = [translateCopy('no mesmo dia'),translateCopy('no pregão seguinte'),translateCopy('nos 5 pregões seguintes'),translateCopy('nos 20 pregões seguintes')];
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
    $('#first-text').textContent=(i?translateCopy('No pregão seguinte, '):translateCopy('No mesmo dia, '))+
      translateCopy('a bolsa caiu em ')+(100*count/n).toFixed(1).replace('.',decimalMark)+translateCopy('% dos casos. Cada traço preenchido indica uma queda.');
    $('#frequencies').innerHTML=[
      [translateCopy('Todas as datas · mesmo dia'),all.stats[0][3],all.n],
      [translateCopy('Quedas fortes nos EUA · mesmo dia'),filtered.stats[0][3],n],
      [translateCopy('Quedas fortes nos EUA · pregão seguinte'),filtered.stats[2][3],n]
    ].map(([label,x,total])=>'<div><span>'+label+'</span><b>'+x.toLocaleString(uiLocale)+translateCopy(' de ')+total.toLocaleString(uiLocale)+
      ' · '+(100*x/total).toFixed(1).replace('.',decimalMark)+'%</b><progress max="'+total+'" value="'+x+'" aria-label="'+label+'"></progress></div>').join('');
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
      $('#shock-help').textContent=translateCopy('Use −10 a 10, com uma casa decimal. Mantivemos o valor anterior.');
      return;
    }
    select(e.target.valueAsNumber);
  };
  $('#shock').onkeydown = e => {if(e.key==='Enter') e.target.blur();};
  $('#reset').onclick = () => select(0);
  $('#exclude').onchange = render;
  document.querySelectorAll('#horizons button').forEach(b => {
    b.onclick = () => { horizon=[0,1,5,20].indexOf(Number(b.dataset.h)); render(); };
  });

  function cash() {
    exposure=null;
    const mode = $('#exposure').value;
    const stock = mode==='stock', paying = mode==='pay';
    const asset = stock ? 'Ibovespa' : translateCopy('Dólar');
    $('#asset').textContent=asset+' (%)';
    $('#currency').textContent=stock?translateCopy('Valor em R$'):translateCopy('Valor em US$');
    const amount=$('#amount').valueAsNumber;
    const scenario=$('#case').value;
    const manual=scenario==='custom';
    const custom=$('#custom');
    custom.readOnly=!manual;
    const history=sample?.stats?.[2*horizon+(stock?0:1)];
    if(!manual) custom.value=history ? history[Number(scenario)] : '';
    const delta=custom.valueAsNumber;
    $('#rate').textContent=stock?translateCopy('Carteira em reais · réplica integral do índice'):quote?
      translateCopy('Dólar de venda · R$ ')+quote.value.toFixed(4).replace('.',decimalMark)+translateCopy(' em ')+displayDate(quote.date)+' · BCB'+(quote.ok?'':translateCopy(' · último valor válido')):translateCopy('Aguardando cotação do BCB.');
    const result=$('.balance');
    if(!manual && !history) {
      result.textContent=translateCopy('Sem amostra suficiente. Escolha “Definir manualmente” para testar sua própria hipótese.');
      return;
    }
    if(!stock && !quote) {result.textContent=translateCopy('Aguardando o dólar de referência.');return;}
    if(!$('#amount').checkValidity() || !Number.isFinite(amount) || !Number.isFinite(delta) || delta < -100 || delta>1000) {
      result.textContent=translateCopy('Informe um valor positivo de até 1 trilhão e uma variação de −100% a +1.000%.');return;
    }
    const initial=amount*(stock?1:quote.value);
    const change=initial*delta/100;
    exposure={mode,amount,unit:stock?'BRL':'USD',variation_pct:delta,assumption:scenario,
      exchange:stock?null:quote,initial_brl:initial,change_brl:change};
    const verb=stock?translateCopy('no valor da carteira'):paying?translateCopy('no custo da compra'):translateCopy('na receita em reais');
    const context=manual?translateCopy('Variação manual'):(sample.n+translateCopy(' datas · ')+periods[horizon]);
    result.innerHTML=`<small>${context}</small><strong>${change>0?'+':''}${brl(change)}</strong>
      <b>${verb}${translateCopy("</b><div>De ")}${brl(initial)}${translateCopy(" para ")}${brl(initial+change)}</div>
      <p>${stock?translateCopy('A carteira acompanha integralmente o índice neste exemplo.'):paying?
        translateCopy('Se o dólar subir, a mesma fatura exige mais reais. Sem repasse ao preço de venda, a margem diminui.'):
        translateCopy('Se o dólar subir, a mesma venda rende mais reais. Custos em dólar podem reduzir esse ganho.')}</p>`;
  }
  $('#exposure').onchange=cash;
  $('#case').onchange=()=>{cash(); if($('#case').value==='custom'){ $('#custom').focus(); $('#custom').select(); }};
  $('#amount').oninput=cash;
  $('#custom').oninput=cash;
  document.addEventListener('source-update',e=>{
    const {report,when,fallback}=e.detail;
    quote=report.sources['1'];
    $('#last-home').textContent=(fallback?translateCopy('Cópia local de '):translateCopy('Última consulta · '))+when+translateCopy(' (Brasília)');
    $('.live').classList.toggle('partial',fallback || Object.values(report.sources).some(s=>!s.ok));
    $('.live').title=(fallback?translateCopy('Cópia local · '):translateCopy('Última consulta · '))+when+translateCopy(' (Brasília)');
    $('.clockcard b').textContent=Object.values(report.sources).every(s=>s.ok)?translateCopy('Atualização automática ↗'):translateCopy('Atualização parcial · Ver fontes ↗');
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
    $('#domain').textContent=(n>-2?translateCopy('Fora da faixa de treino · '):'')+pct(n);
    $('#sim-explain').textContent=translateCopy('Em cerca de 5% das trajetórias, a carteira perdeu mais de US$ ')+fmt(current.var95)+translateCopy(' a cada US$ 100. Sem choque, o limite foi de US$ ')+fmt(data.scenarios[0].var95)+translateCopy('. Esta carteira não representa o Ibovespa.');
    for(const b of document.querySelectorAll('#horizons button')) b.setAttribute('aria-pressed',[0,1,5,20].indexOf(Number(b.dataset.h))===horizon);
    if(!study) return;
    const cut=$('#exclude').checked;
    const panel=cut?study.outside:study.all;
    sample=panel[n];
    const base=panel[0];
    const rule=n===0?translateCopy('Todas as datas elegíveis'):(n<0?translateCopy('Quedas'):translateCopy('Altas'))+translateCopy(' de pelo menos ')+String(Math.abs(n)).replace('.',decimalMark)+'%';
    $('#count').textContent=rule+' · '+sample.n.toLocaleString(uiLocale)+translateCopy(' datas · ')+sample.years+translateCopy(' anos')+(cut?translateCopy(' · sem 2008'):'');
    $('#cash-rule').textContent=$('#count').textContent;
    const h=periods[horizon];
    const chart=$('#ranges');
    chart.replaceChildren();
    const timeline=$('#timeline');
    timeline.replaceChildren();
    timeline.hidden=!sample.stats;
    $('.keyline').hidden=!sample.stats;
    if(!sample.stats){
      $('#outcome').textContent=translateCopy('Só ')+sample.n+translateCopy(' datas atendem ao filtro. A amostra é pequena demais para resumir a reação brasileira.');
      $('#reading').innerHTML=translateCopy('<p>Um movimento extremo pode ocorrer em circunstâncias muito específicas. Com menos de dez datas, não mostramos medianas nem frequências.</p><p>Reduza a intensidade do choque ou teste uma variação manual no caixa.</p>');
      cash();
      return;
    }
    const [ib,fx]=sample.stats.slice(2*horizon,2*horizon+2);
    const [ref,usd]=base.stats.slice(2*horizon,2*horizon+2);
    const scale=1.13*Math.max(...[ib,fx,ref,usd].flatMap(a=>a.slice(0,3).map(Math.abs)));
    const pos=x=>50+50*x/scale;
    $('#outcome').innerHTML=`${h[0].toUpperCase()+h.slice(1)}${translateCopy(", o Ibovespa caiu em <b>")}${ib[3]}${translateCopy(" de ")}${sample.n}${translateCopy("</b> casos. O dólar subiu em <b>")}${fx[4]}</b>.`;
    timeline.innerHTML=translateCopy('<div><small>Medianas</small><b>Ibovespa</b><b>Dólar</b></div>');
    [translateCopy('Mesmo dia'),translateCopy('+1 pregão'),translateCopy('+5 pregões'),translateCopy('+20 pregões')].forEach((name,i)=>{
      const btn=document.createElement('button');
      btn.setAttribute('aria-pressed',horizon===i);
      btn.innerHTML='<small>'+name+'</small><b>'+pct(sample.stats[2*i][1])+'</b><b>'+pct(sample.stats[2*i+1][1])+'</b>';
      btn.onclick=()=>{horizon=i;render();$('#timeline button[aria-pressed=true]').focus({preventScroll:true});};
      timeline.append(btn);
    });
    for(const [name,v,all] of [['Ibovespa',ib,ref],[translateCopy('Dólar em reais'),fx,usd]]){
      const block=document.createElement('div');
      block.className='distribution';
      block.innerHTML=`<div><b>${name}</b><strong>${pct(v[1])}</strong></div>
        <div class="axis"><i style="left:${pos(v[0])}%;width:${pos(v[2])-pos(v[0])}%"></i><em style="left:${pos(v[1])}${translateCopy("%\"></em></div>\n        <div><span>Faixa central · ")}${pct(v[0])}${translateCopy(" a ")}${pct(v[2])}${translateCopy("</span><span>Mediana de todas as datas · ")}${pct(all[1])}</span></div>`;
      chart.append(block);
    }
    const concentration=cut?translateCopy('Você retirou 2008. Compare com a amostra completa para ver o peso da crise.'):
      sample.in2008+translateCopy(' das ')+sample.n+translateCopy(' datas ocorreram em 2008. Veja se a conclusão muda ao excluir esse ano.');
    const timing=horizon===0?translateCopy('Bolsa e câmbio podem reagir à mesma notícia. Os horários de fechamento diferem, então não dá para dizer qual mercado se moveu primeiro.'):
      translateCopy('O cálculo começa no fechamento da data selecionada e exclui a oscilação daquele dia. Uma recuperação posterior pode coexistir com uma queda inicial.');
    const mechanism=fx[1]>0?translateCopy('O dólar mais caro encarece compras externas em reais e pode pressionar os custos de quem depende de insumos importados.'):
      translateCopy('O dólar mais barato reduz o custo em reais de compras externas e também o valor em reais de receitas em dólar.');
    $('#reading').innerHTML=`<h3>${ib[1]<0?translateCopy('Bolsa em queda'):translateCopy('Bolsa em alta')}${translateCopy(" e dólar ")}${fx[1]>0?translateCopy('mais caro'):translateCopy('mais barato')}${translateCopy(" na mediana</h3>\n      <p>")}${mechanism}</p><p>${timing}</p><p>${concentration}</p>`;
    cash();
  }
  document.addEventListener('scenario',e=>{selected=e.detail;render();});
  fetch('events.json').then(r=>r.json()).then(d=>{study=d;example(0);render();})
    .catch(()=>{
      for(const id of ['#outcome','#first-text','#frequencies']) $(id).textContent=translateCopy('Estudo indisponível. Tente recarregar a página.');
      $('.switch-time').hidden=true;
    });
  render();
})();
