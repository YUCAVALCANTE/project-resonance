(()=>{
  const text=(pt,en)=>inEnglish?en:pt;
  let data,remote=false,period='YTD';
  const showDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString(uiLocale,{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
  const percent=x=>signed(100*x)+'%';
  const root=document.querySelector('#recent');
  const periods={YTD:text('No ano','Year to date'),21:'21',63:'63',252:'252'};
  root.innerHTML='<h2>'+text('Comparação atual · retornos acumulados','Current comparison · cumulative returns')+'</h2>'+
    '<div class="switches">'+['YTD','21','63','252'].map(p=>'<button data-period="'+p+'">'+periods[p]+(p==='YTD'?'':text(' pregões',' sessions'))+'</button>').join('')+'</div>'+
    '<div class="my-return"><label>'+text('Minha referência','My benchmark')+'<select id="my-index"><option value="br0">Ibovespa · BRL</option><option value="br1">Selic · BRL</option><option value="us0">SPY · USD</option><option value="us1">GVIP · USD</option><option value="us2">GURU · USD</option></select></label>'+
    '<label>'+text('Meu retorno no período (%)','My return for this period (%)')+'<input id="my-pct" type="number" min="-100" step="any" placeholder="'+text('Ex. 4,2','e.g. 4.2')+'"></label></div><p id="my-gap" aria-live="polite"></p>'+
    '<div id="recent-results"  aria-live="polite"></div>'+
    '<details><summary>'+text('Fontes e critérios da comparação','Comparison rules and sources')+'</summary><p>'+
    text('No ano usa o último fechamento do ano anterior. Cada janela usa o calendário da própria bolsa. A maior queda mede a perda desde um pico dentro do período. Nos EUA usamos fechamentos ajustados em dólar. No Brasil, o Ibovespa inclui proventos. Acumulamos a Selic diária bruta desde a base até a véspera do fechamento. O dólar mostra apenas a variação da cotação de venda em reais, sem juros. Os resultados são nominais.','Year to date starts at the previous year’s last close. Each market follows its own calendar. Drawdown measures the loss from an earlier peak within the window. US prices are adjusted USD closes. The Ibovespa includes distributions. We compound gross daily Selic rates from the base through the day before the close. USD/BRL tracks the dollar selling rate without interest. Returns are nominal.')+
    '</p><div class="folio-link"><a href="https://finance.yahoo.com/quote/SPY/history/">Yahoo Finance ↗</a><a href="https://www.b3.com.br/pt_br/market-data-e-indices/indices/indices-amplos/ibovespa.htm">B3 ↗</a><a href="https://dadosabertos.bcb.gov.br/pt_BR/dataset/11-taxa-de-juros---selic">BCB · Selic ↗</a><a href="https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/3?formato=json">BCB · USD ↗</a></div></details>';
  const index=document.querySelector('#my-index'), personal=document.querySelector('#my-pct');
  let lastWindow;
  function difference(){
    const market=data?.[index.value.slice(0,2)], r=market?.periods?.[period];
    const output=document.querySelector('#my-gap');
    if(!r){output.textContent=text('Aguardando referência.','Waiting for benchmark.');return;}
    const windowKey=[r.start,market.end,index.value.slice(0,2)].join('/');
    if(windowKey!==lastWindow)personal.value='';
    lastWindow=windowKey;
    const key=Number(index.value.slice(-1)), name=index.selectedOptions[0].textContent;
    const caption=showDate(r.start)+' → '+showDate(market.end)+' · '+name+' '+percent(r.values[key][0])+'. ';
    const invalid=!personal.validity.valid;
    output.textContent=caption+(invalid?text('O mínimo é −100%.','The minimum is −100%.'):personal.value===''?
      text('Use o retorno total na mesma moeda e nas mesmas datas, sem contar aportes como ganho.','Enter a total return in the same currency over these dates. Exclude deposits from gains.'):
      text('Diferença da sua carteira ','Your portfolio difference ')+signed(personal.valueAsNumber-100*r.values[key][0])+text(' p.p. antes de ajustar pelo risco.',' pp before adjusting for risk.'));
  }
  personal.oninput=difference;
  index.onchange=difference;
  function render(){
    difference();
    root.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.period===period));
    const html=['us','br'].map(m=>{
      const market=data?.[m], r=market?.periods?.[period], us=m==='us';
      const title=us?text('EUA · USD','US · USD'):text('Brasil · BRL','Brazil · BRL');
      if(!r)return '<p>'+title+' · '+text('Dados indisponíveis','Data unavailable')+'</p>';
      const names=us?['SPY','GVIP','GURU']:['Ibovespa','Selic','USD/BRL'];
      const [a,b,c]=r.values.map(x=>x[0]);
      const difference=(x,y)=>signed((x-y)*100)+text(' p.p.',' pp');
      const note=us?'GVIP '+difference(b,a)+' · GURU '+difference(c,a)+text(' em relação ao SPY.',' relative to SPY.'):
        'Ibovespa '+difference(a,b)+text(' em relação à Selic. O dólar é uma referência cambial.',' relative to Selic. USD/BRL is a currency reference.');
      const stale=!market.ok||Date.now()-Date.parse(market.end)>6*86400000;
      return '<h3>'+title+'</h3><p>'+showDate(r.start)+' → '+showDate(market.end)+' · '+Number(r.n)+text(' pregões',' sessions')+
        (stale?text(' · Atualização pendente',' · Update pending'):!remote?text(' · Cópia local',' · Local copy'):'')+'</p>'+
        '<div class="tiles">'+r.values.map(([ret,dd],i)=>'<article><small>'+names[i]+'</small><strong>'+percent(ret)+'</strong>'+text('Maior queda','Max drawdown')+'　'+percent(dd)+'</article>').join('')+'</div><p>'+note+'</p>';
    }).join('');
    document.querySelector('#recent-results').innerHTML=html;
  }
  root.querySelectorAll('button').forEach(b=>b.onclick=()=>{period=b.dataset.period;render();});
  document.addEventListener('source-update',e=>{
    if(e.detail.report?.markets&&!e.detail.fallback){data=e.detail.report.markets;remote=true;render();}
  });
  fetch('markets.json').then(r=>r.json()).then(x=>{if(!remote){data=x;render();}}).catch(render);
})();
