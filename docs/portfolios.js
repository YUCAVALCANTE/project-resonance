(() => {
  const pct = n => signed(n*100)+'%';
  const day = s => /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split('-').reverse().join('/') : '—';
  const colors = ['#1037bd','#00706f','#b05026','#536679','#8653a5','#946509'];
  const labels = [translateCopy('Menor vol. inicial'),translateCopy('Pesos iguais'),translateCopy('Maior vol. inicial')];
  const names = {
    us:['JPMorgan Chase','Bank of America','Microsoft','NVIDIA','Walmart','Coca-Cola','TKO Group','Oruka Therapeutics'],
    br:['Petrobras','Vale','Itaú Unibanco','Bradesco','PRIO','Rede D’Or','Embraer','Sabesp']
  };
  let data, report, market, selected=1, live=true, shock=-5, focus=0;
  const money = n => n.toLocaleString(uiLocale,{style:'currency',currency:market==='br'?'BRL':'USD'});
  function stats(a) {
    const r=a.slice(1).map((v,i)=>v/a[i]-1);
    const mean=r.reduce((x,y)=>x+y,0)/r.length;
    const vol=r.length<2?null:Math.sqrt(r.reduce((s,x)=>s+(x-mean)**2,0)/(r.length-1));
    let peak=0, dd=0;
    for(const v of a){peak=Math.max(peak,v);dd=Math.min(dd,v/peak-1);}
    return {ret:a.at(-1)-1,vol,dd};
  }
  const spread = s => s.vol===null?'—':fmt(s.vol*100)+'%';
  const tile = (title,value,desc) => '<article><small>'+title+'</small><strong>'+value+'</strong>'+desc+'</article>';
  function graph(rows,series,titles) {
    if(rows.length===1)return translateCopy('<p>Base de ')+day(rows[0][0])+translateCopy(' · saldo inicial de ')+money(10000)+translateCopy('. O retorno começa no próximo fechamento.</p>');
    const all=series.flat(), lo=Math.min(...all,1)-.003, hi=Math.max(...all,1)+.003;
    const y=v=>16+184*(hi-v)/(hi-lo);
    const dashes=['none','12 5','3 4','12 4 3 4','5 3','16 4 3 4 3 4'];
    const paths=series.map((a,i)=>'<polyline fill="none" stroke-dasharray="'+dashes[i]+'" stroke="'+colors[i]+'" stroke-width="2.7" points="'+a.map((v,j)=>(65+720*j/(a.length-1))+','+y(v)).join(' ')+'"/>').join('');
    return '<div class="lines">'+titles.map((v,i)=>'<b style="color:'+colors[i]+'"><svg aria-hidden="true" viewBox="0 0 38 8"><path d="M0 4H38" stroke="currentColor" stroke-width="3" stroke-dasharray="'+dashes[i]+'"/></svg>'+v+' '+pct(series[i].at(-1)-1)+'</b>').join('')+'</div>'+
      translateCopy('<svg viewBox="0 0 800 230" role="img" aria-label="Retorno acumulado desde o início do período">')+
      [hi,1,lo].map(v=>'<path d="M62 '+y(v)+'H790" stroke="#ccd7e1" stroke-dasharray="4 4"/><text x="0" y="'+(y(v)+4)+'">'+pct(v-1)+'</text>').join('')+
      paths+'<text x="65" y="223">'+day(rows[0][0])+'</text><text x="785" text-anchor="end" y="223">'+day(rows.at(-1)[0])+'</text></svg>';
  }
  function managers(){
    const rows=data.etfs;
    const curves=[3,2,1].map(i=>rows.map(r=>r[i]));
    const funds=['GVIP','GURU','SPY'];
    const base=curves[2].at(-1);
    $('#managers').innerHTML=translateCopy('<h2>EUA · 2023 a 2025 · USD</h2><h3>O consenso entre gestores compensou o risco?</h3><p>O GVIP reúne posições frequentes entre as maiores apostas de fundos. O GURU seleciona posições de alta convicção. O SPY acompanha o S&P 500. Comparamos fechamentos ajustados dos ETFs em dólares, com distribuições, de dezembro de 2022 ao fim de 2025.</p>')+
      graph(rows,curves,funds)+'<div class="tiles">'+curves.map((a,i)=>{
        const s=stats(a);
        const dec=a[rows.findIndex(r=>r[0]==='2024-12-31')];
        return tile(funds[i]+translateCopy(' · 3 anos'),pct(s.ret),'2025　'+pct(a.at(-1)/dec-1)+translateCopy('<br>Maior queda　')+pct(s.dd)+translateCopy('<br>Vol. diária　')+spread(s)+'<br>'+(i===2?translateCopy('Referência'):signed((a.at(-1)-base)*100)+translateCopy(' p.p. frente ao SPY')));
      }).join('')+translateCopy('</div><p>O GVIP avançou mais, mas também teve a maior queda desde um pico. O GURU terminou perto do SPY e sofreu uma queda maior. Copiar posições divulgadas envolve atraso de até 45 dias após o trimestre nos formulários 13F. Os ETFs têm regras próprias e não reproduzem todas as operações dos gestores.</p>')+
      translateCopy('<div class="folio-link"><a href="https://www.globalxetfs.com/funds/guru">Global X ↗</a><a href="https://am.gs.com/public-assets/documents/57a9788f-24d6-11ef-870d-d1bb0549b63d">Goldman Sachs ↗</a><a href="https://www.sec.gov/rules-regulations/staff-guidance/frequently-asked-questions-about-form-13f">SEC ↗</a><a href="https://finance.yahoo.com/quote/GVIP/history/">Yahoo Finance ↗</a><a href="#carteiras">Examinar ações americanas →</a></div>')+
      translateCopy('<h2>Brasil · 2025 · BRL</h2><h3>Os dividendos mudam a liderança</h3><p>Três primeiras colocadas no levantamento do Grana Capital. O Ibovespa ganhou 33,95% no ano. As diferenças abaixo usam o resultado com dividendos.</p><div class="tiles">')+
      [['Ágora Top 10',56.6,33.37],['Itaú Top 5',56.5,39.76],['BB Fundamentalista',48.35,28.96]].map(([title,v,p])=>tile(title,pct(v/100),translateCopy('Com dividendos<br>')+signed(v-33.95)+translateCopy(' p.p. frente ao índice<br>Sem dividendos　')+pct(p/100))).join('')+
      translateCopy('</div><p>Ágora e Itaú terminaram separadas por apenas 0,10 ponto percentual. Na simulação mensal sem dividendos, o Itaú liderou e o BB ficou em terceiro nos dois critérios. São resultados publicados pelo levantamento. Sem a série diária de posições, não estimamos as quedas nem atribuímos esse resultado às ações de hoje.</p>')+
      translateCopy('<div class="folio-link"><a href="https://blog.grana.capital/notas-de-mercado/ranking-de-carteiras-recomendadas-2025/">Grana Capital ↗</a><a href="https://www.itau.com.br/investimentos/carteiras-recomendadas/carteira-top-5-dezembro-2026/">Itaú · dez/26 ↗</a><a href="#b3">Examinar ações brasileiras →</a></div>');
  }
  function stress(w){
    $('#stress').innerHTML=w.map((a,i)=>tile(labels[i],money(100*shock*(a[0]+a[1])),fmt(100*(a[0]+a[1]))+translateCopy('% em bancos · choque de ')+signed(shock)+'%')).join('');
  }
  let weights, income, raw=false, common=false;
  function risk(rows,w,symbols,basket){
    if(rows.length<3)return translateCopy('<p>A decomposição de risco exige pelo menos três fechamentos.</p>');
    const daily=basket.slice(1).map((x,i)=>x/basket[i]-1);
    const mean=daily.reduce((s,x)=>s+x,0)/daily.length;
    const den=daily.reduce((s,x)=>s+(x-mean)**2,0);
    if(!den)return translateCopy('<p>Sem variação para distribuir.</p>');
    const groups=market==='us'?[translateCopy('Bancos'),translateCopy('Bancos'),translateCopy('Tecnologia'),translateCopy('Tecnologia'),translateCopy('Varejo'),translateCopy('Bebidas'),translateCopy('Entretenimento'),translateCopy('Saúde')]:[translateCopy('Petróleo'),translateCopy('Mineração'),translateCopy('Bancos'),translateCopy('Bancos'),translateCopy('Petróleo'),translateCopy('Saúde'),translateCopy('Aviação'),translateCopy('Saneamento')];
    const sectors={};
    const parts=w.map((p,j)=>{
      const share=daily.reduce((s,x,i)=>s+(x-mean)*p*(rows[i+1][j+1]-rows[i][j+1])/basket[i],0)/den;
      const a=sectors[groups[j]]??={p:0,r:0};
      a.p+=p;a.r+=share;
      return '<p><b>'+symbols[j]+'</b>　'+pct(share)+'</p>';
    });
    const months=new Map();
    rows.slice(1).forEach(([d],i)=>{
      const k=d.slice(0,7);
      months.set(k,(months.get(k)||1)*(1+daily[i]));
    });
    return translateCopy('<details><summary>Risco por setor e por ação</summary><p>Parte da variância diária atribuída a cada posição pela covariância da sua contribuição com a carteira. Valores negativos indicam compensação. Estimativas instáveis em períodos curtos.</p>')+
      Object.entries(sectors).map(([k,a])=>'<p><b>'+k+'</b> · '+fmt(a.p*100)+translateCopy('% do capital inicial · ')+pct(a.r)+translateCopy(' do risco</p>')).join('')+parts.join('')+'</details>'+
      translateCopy('<details><summary>Retornos mensais até o último fechamento</summary>')+[...months].map(([k,v])=>'<p>'+day(k+'-01').slice(3)+' · '+pct(v-1)+'</p>').join('')+'</details>';
  }
  function render(){
    if(!data || !market)return;
    const br=market==='br', set=data[market], symbols=set.symbols, pilot=set.rows;
    const rank=Array.from({length:8},(_,i)=>({i,vol:stats(pilot.map(r=>r[i+1])).vol})).sort((a,b)=>a.vol-b.vol);
    weights=[0,1,2].map(k=>symbols.slice(0,8).map((s,i)=>{
      const j=rank.findIndex(x=>x.i===i);
      return k===1?.125:((k===0?j:7-j)<4?.2:.05);
    }));
    if(!br)stress(weights);
    const feed=report?.[market], ready=feed?.rows?.length>0;
    const active=live&&ready, adjusted=active?(feed.verified?feed.adjusted:null):income?.rows;
    const compare=!br||(!raw&&!!adjusted);
    const cutoff=active&&common&&report.common;
    const rows=(br&&compare?adjusted:active?feed.rows:pilot).filter(r=>!cutoff||r[0]<=cutoff);
    const stocks=symbols.map((s,i)=>rows.map(r=>r[i+1]));
    const basket=weights.map(w=>rows.map(r=>w.reduce((v,p,i)=>v+p*r[i+1],0)));
    const totals=basket.map(stats);
    const items=rank.map(({i})=>({i,...stats(stocks[i]),part:weights[selected][i]*(stocks[i].at(-1)-1)}));
    const sorted=[...items].sort((a,b)=>b.part-a.part);
    const status=!feed?translateCopy('Sem confirmação da consulta automática'):!feed.ok?translateCopy('Consulta incompleta · última série válida'):!ready?translateCopy('Base prevista na consulta de 19/12 às 09h37'):feed.state==='closed'?translateCopy('Período encerrado'):translateCopy('Último fechamento em ')+day(feed.rows.at(-1)[0]);
    $('#holdings').innerHTML='<div class="folio-link"><b>18/12/2026 → '+(br?'18':'17')+'/06/2027</b><span>'+status+translateCopy('</span><a href="#dados">Horários automáticos →</a></div>')+
      translateCopy('<p>Ordenamos os papéis pela volatilidade diária nos 20 pregões até 16/12/2026. A estratégia de menor volatilidade inicial concentra 80% nos quatro menos voláteis. A de maior volatilidade inicial inverte os pesos. A equilibrada divide o capital igualmente. Os rótulos descrevem a estratégia e podem divergir do risco observado.</p>')+
      '<div class="switches"><button id="formation" aria-pressed="'+!active+translateCopy('">Formação · 20 pregões</button><button id="forward" aria-pressed="')+!!active+'" '+(ready?'':'disabled')+translateCopy('>Acompanhamento · 6 meses</button></div>')+
      (active&&report.common?'<div class="switches"><button id="common" aria-pressed="'+common+translateCopy('">Até a última data comum · ')+day(report.common)+'</button></div>':'')+
      (br?'<div class="switches"><button id="total" aria-pressed="'+compare+'" '+(adjusted?'':'disabled')+translateCopy('>Com proventos</button><button id="raw" aria-pressed="')+!compare+translateCopy('">Preço bruto</button></div>')+
        (compare?translateCopy('<details><summary>Eventos considerados · Yahoo Finance</summary>')+((active?feed.events:income.events).filter(x=>x.date<=rows.at(-1)[0]&&symbols.includes(x.symbol)).map(x=>'<p>'+day(x.date)+' · '+x.symbol+' · R$ '+Number(x.cash).toFixed(6)+translateCopy(' por ação · fator ')+Number(x.ratio)+'</p>').join('')||translateCopy('<p>Nenhum evento identificado.</p>'))+'</details>':'<p>'+(adjusted?'':translateCopy('Conferência pendente. '))+translateCopy('Comparação com o Ibovespa suspensa na série de preços.</p>')):'')+
      (active&&feed.revision?translateCopy('<p>Houve revisão de cotações anteriores nesta consulta.</p>'):'')+
      '<h3>'+(active?translateCopy('Resultado desde a montagem'):translateCopy('Como esses pesos teriam se comportado?'))+'</h3>'+
      (!active?translateCopy('<p>Reconstituição com cotações reais da própria janela de seleção. O desempenho abaixo não conta no teste de seis meses.</p>'):'')+
      graph(rows,compare?[...basket,...stocks.slice(8)]:basket,compare?[...labels,...symbols.slice(8)]:labels)+
      '<div class="tiles">'+totals.map((s,i)=>'<button data-basket="'+i+'" aria-pressed="'+(selected===i)+'">'+tile(labels[i],money(10000*(1+s.ret)),pct(s.ret)+translateCopy(' acumulados<br>Vol. diária　')+spread(s)+translateCopy('<br>Maior queda　')+pct(s.dd))+'</button>').join('')+'</div>'+
      risk(rows,weights[selected],symbols,basket[selected])+
      '<h3>'+labels[selected]+translateCopy(' · contribuição individual</h3><p>Selecione uma carteira acima para recalcular o peso e a contribuição de cada ação. A contribuição em pontos percentuais é o peso inicial multiplicado pelo retorno do papel.</p>')+
      translateCopy('<div class="positions"><div><small>Ação</small><small>Peso</small><small>Retorno</small><small>Vol. diária</small><small>Maior queda</small><small>Contribuição</small></div>')+
      items.map(({i,ret,vol,dd,part},j)=>'<div><b>'+symbols[i]+'<em>'+names[market][i]+' · '+(j<4?translateCopy('menor'):translateCopy('maior'))+translateCopy(' vol. inicial</em></b><span>')+fmt(100*weights[selected][i])+'%</span><span>'+pct(ret)+'</span><span>'+spread({vol})+'</span><span>'+pct(dd)+'</span><b style="color:'+(part<0?'#ab4724':'#113ac9')+'">'+signed(100*part)+translateCopy(' p.p.</b></div>')).join('')+'</div>'+
      '<p><b>'+symbols[sorted[0].i]+translateCopy('</b> teve a maior contribuição (')+signed(sorted[0].part*100)+translateCopy(' p.p.) e <b>')+symbols[sorted.at(-1).i]+translateCopy('</b> a menor (')+signed(sorted.at(-1).part*100)+translateCopy(' p.p.).')+(compare?translateCopy(' A diferença da carteira para o ')+symbols[8]+translateCopy(' foi de ')+signed((totals[selected].ret-stats(stocks[8]).ret)*100)+translateCopy(' p.p.'):'')+'</p>'+
      '<p>'+(br?translateCopy('A B3 fornece preços brutos no COTAHIST. Na série ajustada, conferimos os fechamentos e reinvestimos o caixa informado pelo Yahoo Finance na data ex. Eventos omitidos ou revisados pelo fornecedor podem mudar o resultado. O Ibovespa inclui proventos. <a href="https://b3.com.br/pt_br/market-data-e-indices/servicos-de-dados/market-data/historico/mercado-a-vista/cotacoes-historicas/">Fonte B3 ↗</a>'):translateCopy('Fechamentos ajustados em USD do Yahoo Finance. SPY acompanha o S&P 500. GURU e GVIP são referências adicionais. <a href="#gestores">Comparar estratégias →</a>'))+'</p>'+
      translateCopy('<details><summary>Como calculamos os resultados</summary><p>Capital virtual, frações teóricas, sem aportes, rebalanceamento, taxas de negociação ou impostos. A volatilidade é o desvio padrão amostral dos retornos diários. A maior queda mede o pior recuo desde um pico anterior. Cada mercado usa seu calendário e só incorpora dias encerrados. A seleção curta pode concentrar risco em um único setor. Estudo educacional sem recomendação de compra.</p></details>');
    const viewer=document.createElement('div');
    viewer.innerHTML=translateCopy('<h3>Desempenho individual</h3><div class="switches">')+symbols.slice(0,8).map((s,i)=>'<button data-security="'+i+'">'+s+'</button>').join('')+'</div><div id="detail-chart"></div>';
    $('.positions').after(viewer);
    const inspect=i=>{
      focus=i;
      viewer.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.security===i));
      $('#detail-chart').innerHTML=graph(rows,[stocks[i],basket[selected],stocks[8]].slice(0,compare?3:2),[symbols[i],labels[selected],symbols[8]].slice(0,compare?3:2))+
        '<p>'+names[market][i]+' · '+money(10000*weights[selected][i])+translateCopy(' iniciais → ')+money(10000*weights[selected][i]*stocks[i].at(-1))+
        translateCopy(' ao final do período exibido.')+(compare?translateCopy(' Diferença de ')+signed((stocks[i].at(-1)-stocks[8].at(-1))*100)+translateCopy(' p.p. frente ao ')+symbols[8]+'.':'')+'</p>';
    };
    viewer.querySelectorAll('button').forEach(b=>b.onclick=()=>inspect(+b.dataset.security));
    inspect(focus);
    document.querySelectorAll('[data-basket]').forEach(b=>b.onclick=()=>{selected=+b.dataset.basket;render();$('[data-basket="'+selected+'"]').focus({preventScroll:true});});
    $('#formation').onclick=()=>{live=false;render();};
    $('#forward').onclick=()=>{live=true;render();};
    if($('#common'))$('#common').onclick=()=>{common=!common;render();$('#common').focus({preventScroll:true});};
    if(br){
      for(const key of ['total','raw'])$('#'+key).onclick=()=>{raw=key==='raw';render();$('#'+key).focus({preventScroll:true});};
      const rows=report?.portfolios?.rows||[];
      const mix=[.1,.45,.8].map(w=>rows.map(([,ib,fx,sel])=>w*ib+.1*fx+(.9-w)*sel));
      $('#mixed').innerHTML=translateCopy('<h2>Controle · Brasil</h2><h3>E se trocássemos juros por bolsa?</h3><p>Três combinações com 10% em dólar e o restante em Ibovespa e Selic diária. Mesmas datas e capital inicial. Dados da B3 e do Banco Central. ')+(report?.portfolios?.ok===false?translateCopy('Consulta incompleta. '):'')+'</p>'+
        (rows.length>1?graph(rows,mix,[translateCopy('10% bolsa'),translateCopy('45% bolsa'),translateCopy('80% bolsa')]):translateCopy('<p>Aguardando dois fechamentos comuns do período de seis meses.</p>'))+
        '<div class="tiles">'+[10,45,80].map((v,i)=>tile(v+'% Ibovespa',money(10000*(mix[i].at(-1)??1)),(90-v)+translateCopy('% Selic · 10% dólar'))).join('')+'</div>';
    }
  }
  function page(){
    market=({b3:'br',carteiras:'us'})[document.body.dataset.view];
    render();
  }
  document.addEventListener('viewchange',page);
  document.addEventListener('source-update',e=>{report=e.detail.report;render();});
  document.addEventListener('scenario',e=>{shock=e.detail.shock;if(market==='us'&&weights)stress(weights);});
  Promise.all(['portfolios','income'].map(k=>fetch(k+'.json').then(r=>r.json()).catch(()=>null))).then(([d,a])=>{data=d;income=a;managers();page();}).catch(e=>{
    $('#holdings').textContent=$('#managers').textContent=translateCopy('Não foi possível abrir o comparativo.');console.error(e);
  });
})();
