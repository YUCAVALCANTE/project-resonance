// All position inputs remain in this page. Only public reference data is fetched.
function deskImpact({equity,usd,rate,cover,stocks,fx,limit}){
  const stockPL=equity*stocks/100;
  const open=usd*rate*(1-cover/100);
  const fxPL=open*fx/100;
  const result=stockPL+fxPL;
  const distance=Math.abs(limit+result)<1e-8?0:limit+result;
  const boundary=open?(-limit-stockPL)*100/open:null;
  return {stockPL,fxPL,result,distance,open,boundary,uncovered:stockPL+usd*rate*fx/100};
}
if(typeof module!=='undefined')module.exports={deskImpact};
if(typeof document!=='undefined')(()=>{
  const t=(pt,en)=>inEnglish?en:pt;
  const brl=x=>x.toLocaleString(uiLocale,{style:'currency',currency:'BRL'});
  const pct=x=>x.toLocaleString(uiLocale,{maximumFractionDigits:4})+'%';
  const date=d=>new Date(d+'T12:00:00Z').toLocaleDateString(uiLocale);
  const root=$('#desk');
  let source, recent, local=true, customRate=false, selected=null, memo='';
  const fields=[
    ['equity',t('Posição no Ibovespa · R$','Ibovespa exposure · BRL'),500000,0,1e12],
    ['usd',t('Saldo líquido · US$','Net exposure · USD'),-50000,-1e12,1e12],
    ['cover',t('Câmbio protegido · %','FX hedge · %'),0,0,100],
    ['limit',t('Limite de perda · R$','Loss limit · BRL'),30000,0.01,1e12],
    ['rate',t('Dólar base · R$/US$','Base rate · BRL/USD'),'',0.0001,1e4],
    ['stocks',t('Ibovespa · %','Ibovespa · %'),-5,-100,1000],
    ['fx',t('Dólar · %','USD/BRL · %'),3,-100,1000]
  ];
  const field=([key,label,value,min,max])=>'<label>'+label+'<input id="desk-'+key+'" type="number" required step="any" min="'+min+'" max="'+max+'" value="'+value+'"></label>';
  root.innerHTML='<div class="desk-grid"><div><h2>'+t('01　/　Posições e limite','01　/　Positions and limit')+'</h2><div class="desk-fields">'+fields.slice(0,4).map(field).join('')+'</div><p>'+t('Em dólar, informe recebimentos menos pagamentos antes da proteção. Use negativo para dívida e positivo para saldo a receber. Para testar apenas câmbio, zere a posição em bolsa.','Enter USD receivables minus payables before hedging. Use a negative amount for debt and a positive one for receivables. Set stocks to zero to isolate currency risk.')+'</p>'+
    '<h2>'+t('02　/　Movimento em um dia','02　/　One-day moves')+'</h2><div class="desk-fields">'+field(fields[4])+'<button id="desk-bcb">↺ '+t('Usar dólar do BCB','Use BCB rate')+'</button>'+fields.slice(5).map(field).join('')+'</div><p id="desk-source"></p>'+
    '<div id="replays" class="switches"></div><p id="desk-context"></p></div>'+
    '<div><div id="net-result" aria-live="polite"></div><div id="cutoff"></div>'+
    '<div class="switches"><button id="download-note">'+t('Baixar nota de risco ↓','Download risk note ↓')+'</button><button id="desk-reset">'+t('Restaurar exemplo','Reset example')+'</button></div></div></div>'+
    '<h2>'+t('03　/　Onde o limite é atingido?','03　/　Where is the limit reached?')+'</h2>'+
    '<p>'+t('Linhas mostram a bolsa e colunas mostram o dólar. Clique em um resultado para aplicar o par. O símbolo ! marca uma perda igual ou superior ao limite.','Rows show stocks and columns show USD/BRL. Select a result to apply both moves. An exclamation mark indicates a loss at or above your limit.')+'</p>'+
    '<div id="desk-map" tabindex="0" role="region" aria-label="'+t('Resultados em reais','Results in BRL')+'"></div>'+
    '<details><summary>'+t('Método e premissas','Method and assumptions')+'</summary><p id="desk-method">'+
    t('Resultado = posição em bolsa × retorno do Ibovespa + saldo em dólar × cotação base × parcela sem proteção × variação cambial. Usamos retornos em forma decimal, réplica integral do índice e proteção perfeita sem custo. Os horários da B3 e do BCB diferem. As datas de estresse são extremos dos últimos 252 pregões da B3, com as duas variações observadas na mesma data e aplicadas às posições informadas. Não estimamos probabilidades, impostos, liquidez, risco de base ou custos. Os valores digitados ficam apenas nesta página.','P&L = equity exposure × index return + USD balance × base exchange rate × unhedged fraction × FX return. Returns are decimals. We assume full index replication and a perfect costless hedge. B3 and BCB observation times differ. Stress events use extreme moves over the last 252 B3 sessions, pairing both observed changes on the same date with the exposures you entered. This omits probabilities, taxes, liquidity, basis risk and costs. Position inputs stay on this page.')+'</p></details>'+
    '<div class="folio-link"><a href="#gestores">'+t('Comparar retornos →','Compare returns →')+'</a><a href="#painel">'+t('Investigar choques nos EUA →','Explore US shocks →')+'</a></div>';
  const input=k=>$('#desk-'+k);
  function moves(a,b,day=null){
    input('stocks').value=a;input('fx').value=b;selected=day;render();
  }
  function useRate(){
    if(source?.value){input('rate').value=source.value;customRate=false;}
    render();
  }
  function scenarios(){
    const el=$('#replays');el.replaceChildren();
    const days=new Map();
    const labels=[t('Pior dia da bolsa','Worst Ibovespa day'),t('Maior alta do dólar','Largest USD rise'),t('Maior queda do dólar','Largest USD fall')];
    recent?.stress?.forEach((r,i)=>{
      if(days.has(r.day))days.get(r.day).labels.push(labels[i]);
      else days.set(r.day,{...r,labels:[labels[i]]});
    });
    days.forEach(r=>{
      const btn=document.createElement('button');
      btn.textContent=r.labels.join(' / ')+' · '+date(r.day);
      btn.onclick=()=>moves(r.equity,r.dollar,r.day);
      el.append(btn);
    });
    render();
  }
  function render(){
    const quote=customRate?t('Cotação manual','Manual rate'):source?'BCB · '+date(source.date)+(local?t(' · cópia local',' · local copy'):'')+(!source.ok||source.fresh===false?t(' · pendente',' · pending'):''):t('Digite a cotação base','Enter the base rate');
    $('#desk-source').textContent=quote;
    const context=selected?t('Reprodução de ','Replay of ')+date(selected):t('Cenário manual','Manual scenario');
    $('#desk-context').textContent=context+(recent?.stress?' · '+t('Extremos em 252 pregões até ','Extremes across 252 sessions through ')+date(recent.end)+(recent.ok?'':t(' · atualização pendente',' · update pending')):t(' · histórico indisponível',' · history unavailable'));
    const invalid=fields.find(([k])=>!input(k).validity.valid);
    $('#download-note').disabled=!!invalid;
    if(invalid){
      $('#net-result').textContent=invalid[1]+' · '+t('Digite um valor entre ','Enter a value between ')+invalid[3]+t(' e ',' and ')+invalid[4]+'.';
      $('#cutoff').textContent='';$('#desk-map').replaceChildren();memo='';return;
    }
    const x=Object.fromEntries(fields.map(([k])=>[k,input(k).valueAsNumber]));
    const r=deskImpact(x),hit=r.distance<=0;
    const status=hit?t('Limite atingido','Limit reached'):t('Dentro do limite','Within limit');
    const gap=(hit?t('Excesso de perda','Loss over limit'):t('Margem até o limite','Remaining buffer'))+' · '+brl(Math.abs(r.distance));
    const parts=[['Ibovespa',r.stockPL],[t('Câmbio líquido','Net FX'),r.fxPL],[t('Resultado sem proteção','Unhedged P&L'),r.uncovered]];
    $('#net-result').innerHTML='<div class="pnl '+(hit?'hit':'')+'"><small>'+status+'</small><strong>'+brl(r.result)+'</strong><span>'+gap+'</span></div>'+parts.map(([k,v])=>'<div class="breakdown"><span>'+k+'</span><b>'+brl(v)+'</b></div>').join('');
    const possible=r.boundary!==null&&r.boundary>=-100;
    const what=possible?t('Com a bolsa em ','With stocks at ')+pct(x.stocks)+t(', a perda alcança o limite se a variação do dólar for ', ', the loss reaches your limit if USD/BRL moves ')+pct(r.boundary)+' (R$ '+(x.rate*(1+r.boundary/100)).toLocaleString(uiLocale,{minimumFractionDigits:4,maximumFractionDigits:4})+')'+(r.open<0?t(' ou mais.',' or higher.'):t(' ou menos.',' or lower.')):
      r.open===0?t('Sem exposição cambial líquida, apenas a posição em bolsa afeta o resultado.','With no net FX exposure, only the stock position affects P&L.'):
      t('Com essa variação da bolsa, nenhuma cotação positiva cruza o limite pela mudança do câmbio.','With this equity move, no positive exchange rate crosses the limit through FX alone.');
    $('#cutoff').innerHTML='<h3>'+t('Teste inverso','Reverse stress test')+'</h3><p>'+what+'</p>';
    const shocks=v=>[...new Set([-10,-5,0,5,10,v])].sort((a,b)=>a-b);
    const cols=shocks(x.fx);
    $('#desk-map').innerHTML='<table><thead><tr><th scope="col">IBOV / USD</th>'+cols.map(v=>'<th scope="col">'+pct(v)+'</th>').join('')+'</tr></thead><tbody>'+
      shocks(x.stocks).map(stocks=>'<tr><th scope="row">'+pct(stocks)+'</th>'+cols.map(fx=>{
        const a=deskImpact({...x,stocks,fx});
        return '<td><button data-moves="'+stocks+','+fx+'" aria-pressed="'+(stocks===x.stocks&&fx===x.fx)+'" class="'+(a.distance<=0?'breach':a.result<0?'loss':'gain')+'">'+(a.distance<=0?'! ':'')+brl(a.result)+'</button></td>';
      }).join('')+'</tr>').join('')+'</tbody></table>';
    memo=['Project Resonance · '+new Date().toISOString(),$('#desk-context').textContent,quote,...fields.map(([k,label])=>label+' = '+x[k]),status+' · '+brl(r.result),gap,...parts.map(([k,v])=>k+' · '+brl(v)),what,$('#desk-method').innerText,'https://yucavalcante.com/project-resonance/#mesa'].join('\n');
  }
  $('#desk-map').onclick=e=>{
    if(!e.target.dataset.moves)return;
    const key=e.target.dataset.moves;
    moves(...key.split(',').map(Number));
    $('#desk-map [data-moves="'+key+'"]').focus({preventScroll:true});
  };
  fields.forEach(([k])=>input(k).oninput=()=>{
    if(k==='rate')customRate=true;
    if(['stocks','fx'].includes(k))selected=null;
    render();
  });
  $('#desk-bcb').onclick=useRate;
  $('#desk-reset').onclick=()=>{
    for(const [k,,v] of fields)input(k).value=v;
    customRate=false;selected=null;useRate();
  };
  $('#download-note').onclick=()=>{
    if(!memo)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([memo],{type:'text/plain;charset=utf-8'}));
    a.download='resonance-'+language+'-'+new Date().toISOString().slice(0,10)+'.txt';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  document.addEventListener('source-update',({detail:{report,fallback}})=>{
    source=report.sources?.['1'];local=fallback;
    if(report.markets?.br?.stress)recent=report.markets.br;
    if(!customRate&&source?.value)input('rate').value=source.value;
    scenarios();
  });
  fetch('markets.json').then(r=>r.json()).then(d=>{if(!recent){recent=d.br;scenarios();}}).catch(render);
  render();
})();
