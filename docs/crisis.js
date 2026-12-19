(async()=>{
  const d=await fetch('crisis.json').then(r=>r.json());
  const tile=(k,x,desc)=>'<article><small>'+k+'</small><strong>'+x+'</strong>'+desc+'</article>';
  const tiles=(...a)=>'<div class="tiles">'+a.join('')+'</div>';
  const id=k=>$('#'+k).selectedIndex;
  const fine=n=>n.toFixed(4).replace('.',decimalMark);
  const h=d.history;
  $('#years').textContent=translateCopy('37 quedas de pelo menos 5% no setor financeiro americano. ')+Object.entries(h.years).map(([y,n])=>n+translateCopy(' em ')+y).join(' · ')+'.';
  $('#matching').textContent=translateCopy('Para separar episódios, mantemos o primeiro choque e pulamos 20 pregões da B3. No pareamento, buscamos o dia sem choque mais próximo em retorno do mercado americano no mesmo ano, com diferença de até 0,5 ponto percentual. Os 15 pares usam ')+h.unique+translateCopy(' controles distintos. Há reutilização de datas.');
  function observe(){
    const {n,stats}=h.groups[id('sample')], j=id('horizon')*2;
    $('#observations').innerHTML=stats?tiles(tile(translateCopy('Amostra'),n,translateCopy('datas elegíveis')),
      tile(translateCopy('Ibovespa · mediana'),signed(stats[j][1])+'%',stats[j][3]+translateCopy(' quedas em ')+n+translateCopy(' datas')),
      tile(translateCopy('Dólar · mediana'),signed(stats[j+1][1])+'%',stats[j+1][4]+translateCopy(' altas em ')+n+translateCopy(' datas'))):
      '<p>'+n+translateCopy(' datas. Só mostramos taxas e medianas a partir de dez observações.</p>');
  }
  const names=[translateCopy('Consumo não durável'),translateCopy('Bens duráveis'),translateCopy('Indústria'),translateCopy('Energia'),translateCopy('Química'),translateCopy('Equipamentos'),translateCopy('Telecomunicações'),translateCopy('Serviços públicos'),translateCopy('Comércio'),translateCopy('Saúde'),translateCopy('Financeiro'),translateCopy('Outros')];
  const codes=d.names;
  names.forEach((n,i)=>$('#sector').add(new Option(n+' · '+codes[i],i)));
  $('#sector').value='10';
  $('#matrix').innerHTML=translateCopy('<table><thead><tr><th scope="col">Setor</th>')+codes.map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+
    d.corr.map((r,i)=>'<tr><th scope="row">'+codes[i]+'</th>'+r.map(x=>'<td style="background:rgba('+(x<0?'235,94,37':'34,89,245')+','+(.07+.32*Math.abs(x))+')">'+fmt(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const pos=codes.map((_,i)=>[240+170*Math.sin((i-10)*Math.PI/6),224-170*Math.cos((i-10)*Math.PI/6)]);
  const tr=(a,b)=>inEnglish?b:a;
  const slider=$('#step'),orbit=$('#orbit');
  let timer=0,speed=650;
  slider.insertAdjacentHTML('beforebegin','<div id="transport"><button id="goFlow"></button><button id="restartFlow">↺ '+tr('Reiniciar','Reset')+'</button><button id="rateFlow" title="'+tr('Velocidade','Speed')+'">'+tr('Velocidade','Speed')+' 1×</button></div>');
  $('#wave').insertAdjacentHTML('beforebegin','<div id="delta"></div><div id="trend"></div><div id="keysFlow"></div>');
  const go=$('#goFlow');
  function stopFlow(){
   clearInterval(timer);timer=0;orbit.classList.remove('playing');
   go.textContent=+slider.value===20?tr('▶ Repetir','▶ Replay'):tr('▶ Simular','▶ Play');
   $('#wave').setAttribute('aria-live','polite')
  }
  function seekFlow(n){slider.value=n;render();if(n===20||!timer)stopFlow()}
  function runFlow(){
   if(timer)return stopFlow();
   if(+slider.value===20)seekFlow(1);
   $('#wave').setAttribute('aria-live','off');
   orbit.classList.add('playing');go.textContent=tr('Ⅱ Pausar','Ⅱ Pause');
   timer=setInterval(()=>seekFlow(+slider.value+1),speed)
  }
  go.onclick=runFlow;
  $('#restartFlow').onclick=()=>{stopFlow();seekFlow(1)};
  $('#rateFlow').onclick=e=>{
   speed=speed===650?325:speed===325?1300:650;
   e.currentTarget.textContent=tr('Velocidade ','Speed ')+(650/speed).toLocaleString(uiLocale)+'×';
   if(timer){stopFlow();runFlow()}
  };
  slider.value=1;stopFlow();
  slider.addEventListener('input',stopFlow);
  document.addEventListener('viewchange',stopFlow);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlow()});
  $('#trend').onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect();
   stopFlow();seekFlow(1+Math.max(0,Math.min(19,Math.round(((e.clientX-r.left)/r.width*420-14)/20.6))))
  };
  function enhanceFlow(g,j,k,cases,path,v,w,peak){
   const alt=g===1?0:1,other=cases[alt].effect.map(r=>r[j]);
   const all=[...path,...other,0],low=Math.min(...all),high=Math.max(...all);
   const x=i=>14+i*20.6,y=n=>12+87*(high-n)/(high-low||1);
   const curve=(p,c,dash)=>'<polyline fill="none" stroke="'+c+'" stroke-linejoin="round" stroke-width="2.6" stroke-dasharray="'+dash+'" points="'+p.map((n,i)=>x(i)+','+y(n)).join(' ')+'"/><circle cx="'+x(k)+'" cy="'+y(p[k])+'" r="5" fill="'+c+'" stroke="white" stroke-width="1.5"/>';
   $('#trend').innerHTML='<svg viewBox="0 0 420 122" aria-hidden="true"><path stroke="#c3cee8" d="M14 '+y(0)+'H406"/><path stroke="#788cb7" stroke-dasharray="3 3" d="M'+x(k)+' 4V105"/>'+curve(other,'#eb622f','5 4')+curve(path,'#1446db','none')+[0,4,9,14,19].map(i=>'<text x="'+x(i)+'" y="119" text-anchor="middle" fill="#425379" font-size="11">'+(i+1)+'</text>').join('')+'</svg>';
   const key=(idx,n)=>'<span>'+$('#topology').options[idx].text+' <b>'+signed(n)+'%</b></span>';
   $('#keysFlow').innerHTML=key(g,path[k])+key(alt,other[k]);
   $('#delta').innerHTML='<span>'+names[j]+'</span><strong>'+signed(v[j])+'%</strong>';
   $('#wave h3').remove();
   const neighbors=$('#wave').querySelectorAll('p')[1];
   neighbors.textContent=tr('Vizinhos diretos ','Direct neighbours ');
   codes.forEach((s,i)=>{if(w[j][i]){
   const b=document.createElement('button');b.textContent=s;b.title=names[i];b.onclick=()=>{$('#sector').selectedIndex=i;render()};neighbors.appendChild(b)
   }});
   if(!w[j].some(Boolean))neighbors.append(tr('· nenhum','· none'));
   const svg=orbit.querySelector('svg');
   svg.querySelectorAll('g').forEach((node,i)=>{
   const title=document.createElementNS(svg.namespaceURI,'title');
   title.textContent=names[i]+' · '+signed(v[i])+'%';node.prepend(title);
   node.classList.toggle('picked',i===j);
   node.classList.toggle('dimmed',i!==j&&!w[j][i]&&g!==1)
   });
   svg.querySelectorAll('line').forEach(l=>{
   if(l.getAttribute('stroke')==='#83e4ff'){
   l.setAttribute('stroke-width','2');l.classList.add('connected')
   }else l.setAttribute('opacity','.48')
   });
   svg.insertAdjacentHTML('beforeend','<g pointer-events="none" class="hub"><circle cx="240" cy="224" r="52" fill="#071840" stroke="#597fe2"/><text x="240" y="212">'+codes[j]+'</text><text x="240" y="237" style="font-size:19px;fill:'+(v[j]<0?'#ffa381':'#97eaff')+'">'+signed(v[j])+'%</text></g>');
  }
  function render(){
    const pct=parseInt($('#impulse').value), g=id('topology'), j=id('sector'), k=+$('#step').value-1;
    const cases=d.cases[pct], a=cases[g], v=a.effect[k], w=d.graphs[g];
    $('#counter').textContent=(k+1)+' / 20';
    let edges='',nodes='';
    pos.forEach(([x,y],i)=>{
      for(let b=0;b<i;b++)if(w[i][b])edges+='<line x1="'+x+'" x2="'+pos[b][0]+'" y1="'+y+'" y2="'+pos[b][1]+'" stroke="'+([i,b].includes(j)?'#83e4ff':'#618ddd')+'" stroke-width="'+(w[i][b]*3)+'"/>';
      nodes+='<g data-node="'+i+'" transform="translate('+x+' '+y+')"><circle r="'+(18+Math.min(18,Math.sqrt(Math.abs(v[i]))*7))+'" fill="'+(v[i]<0?'#ff9366':v[i]>0?'#76eef0':'#c6d7ff')+'" opacity=".35"/><circle r="17" fill="#071c61" stroke="'+(j===i?'#ffcc64':'white')+'" stroke-width="'+(j===i?3:1)+'"/><text y="5">'+(Math.abs(v[i])<.005?'0':Math.abs(v[i])<.05?(v[i]<0?'−':'＋'):v[i].toFixed(1).replace('.',decimalMark))+'</text><text y="38">'+codes[i]+'</text></g>';
    });
    $('#orbit').innerHTML='<svg role="img" aria-label="'+translateCopy('Efeito percentual por setor no passo ')+(k+1)+'. '+codes.map((n,i)=>n+' '+signed(v[i])).join(', ')+'" viewBox="0 0 480 450"><circle cx="240" cy="224" r="170" fill="none" stroke="#7295e2" stroke-dasharray="2 5"/>'+edges+nodes+'</svg>';
    const path=a.effect.map(r=>r[j]), peak=path.reduce((p,x,i)=>Math.abs(x)>Math.abs(path[p])?i:p,0);
    $('#wave').innerHTML='<h3>'+names[j]+'　'+signed(v[j])+translateCopy('%</h3><p>Efeito acumulado em relação ao mesmo setor sem choque. ')+(path[peak]?translateCopy('Maior desvio de ')+signed(path[peak])+translateCopy('% no passo ')+(peak+1)+'.':translateCopy('Sem desvio.'))+translateCopy('</p><p>Vizinhos diretos · ')+(codes.filter((_,i)=>w[j][i]).join(', ')||'nenhum')+translateCopy('</p><p>Laranja indica queda e azul-claro indica alta. Um sinal isolado indica menos de 0,05% em módulo. Selecione um setor no desenho ou no menu.</p>');
    enhanceFlow(g,j,k,cases,path,v,w,peak);
    const get=c=>c.risk[id('noise')][id('mix')];
    const [q,es]=get(a), off=get(cases[1])[0], base=get(d.cases[0][g])[0];
    $('#contrast').innerHTML=tiles(tile(translateCopy('Limite de perda · VaR'),fmt(q)+'%',translateCopy('Sem choque · ')+fmt(base)+'%'),tile(translateCopy('Perda média · ES'),fmt(es)+'%',translateCopy('Piores 5% dos casos')),tile(translateCopy('Efeito das conexões'),fine(q-off)+translateCopy(' p.p.'),translateCopy('VaR menos o valor sem conexões')));
  }
  $('#orbit').onclick=e=>{const node=e.target.closest('[data-node]');if(node){$('#sector').value=node.dataset.node;render();}};
  $('#seeds').textContent=translateCopy('Com pesos iguais e sorteios normais, variamos a semente de 42 a 71. Diferença do VaR original menos o desconectado, em pontos percentuais. ')+Object.entries(d.paired).map(([p,[m,a,b]])=>p+translateCopy('% → média ')+fine(m)+translateCopy(' (de ')+fine(a)+translateCopy(' a ')+fine(b)+').').join(' ')+translateCopy(' A dispersão mede apenas o efeito do sorteio.');
  function stability(){
    const s=d.selection[({b3:'br',carteiras:'us'})[document.body.dataset.view]];
    if(!s)return;
    $('#stability').innerHTML=translateCopy('<h2>Robustez da seleção · 16/12/2026</h2><h3>Quem entraria no grupo menos volátil?</h3><p>Ao retirar um retorno de cada vez, o grupo muda em ')+s.changed+translateCopy(' dos 20 testes. Ampliar a janela também pode alterar a classificação. Mantemos os pesos originais dos 20 pregões.</p>')+
      tiles(...Object.entries(s.windows).map(([n,ids])=>tile(n+translateCopy(' pregões'),ids.filter(i=>s.windows[20].includes(i)).length+translateCopy(' de 4'),ids.map(i=>s.symbols[i]).join(' · '))))+
      translateCopy('<p>Quantidade de nomes em comum com a janela original. Preços brutos na B3 e ajustados nos EUA.</p>');
  }
  document.addEventListener('viewchange',stability);
  $('#sample').onchange=$('#horizon').onchange=observe;
  for(const key of ['impulse','topology','sector','mix','noise','step'])$('#'+key).oninput=render;
  observe();render();stability();
})().catch(e=>{console.error(e);$('#crisis').textContent=translateCopy('Falha ao abrir o estudo. Recarregue a página.');});
