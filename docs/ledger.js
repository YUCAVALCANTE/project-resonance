document.addEventListener('source-update',({detail:{report:r,fallback}})=>{
  const f=r.forecasts;
  const date=s=>/^\d{4}-\d\d-\d\d$/.test(s)?s.split('-').reverse().join('/'):'—';
  const last=Object.keys(f?.issues||{}).sort().reverse();
  const list=Object.entries(f?.months||{}).reverse();
  const target=$('#ledger');
  target.innerHTML='<h3>Quanto o Ibovespa pode oscilar?</h3><p>A cada fechamento, registramos duas estimativas da volatilidade anualizada dos próximos 20 pregões. A EWMA dá mais peso aos dias recentes. A janela móvel usa os últimos 20 retornos com o mesmo peso. Nenhuma indica a direção da bolsa.</p>';
  if(fallback||!f){target.insertAdjacentHTML('beforeend','<p>Sem confirmação do registro online.</p>');return;}
  const n=v=>fmt(+v);
  target.insertAdjacentHTML('beforeend',
    '<p>'+(f.ok?'':'Atualização pendente · ')+last.length+(last.length===1?' emissão':' emissões')+' · avaliações concluídas: '+Object.keys(f.outcomes).length+' · '+f.missed.length+' sem emissão.</p>'+
    (last.length?'<div class="tiles">'+['EWMA','rolling'].map((k,i)=>'<article><small>'+(i?'Janela móvel':k)+'</small><strong>'+n(f.issues[last[0]].predictions[k])+'%</strong>Base de '+date(last[0])+'</article>').join('')+'</div>':'')+
    '<h3>Erro por mês de vencimento</h3><p>Erro absoluto médio em pontos percentuais. Janelas consecutivas compartilham 19 retornos. O mês corrente pode estar incompleto.</p>'+
    (list.length?list.map(([k,v])=>'<p>'+date(k+'-01').slice(3)+' · '+Number(v.n)+' avaliações · EWMA '+n(v.mae.EWMA)+' · móvel '+n(v.mae.rolling)+'</p>').join(''):'<p>A primeira avaliação exige mais 20 fechamentos após a emissão.</p>')+
    '<details><summary>Erro por regime de volatilidade</summary><p>Separamos os períodos pela volatilidade móvel conhecida na emissão. O corte exploratório de 25% ao ano fica fixo. Mostramos o erro médio, em pontos percentuais, a partir de dez avaliações por grupo.</p>'+
    ['higher','lower'].map(k=>{
      const a=Object.values(f.regimes?.[k]||{}), count=a.reduce((s,x)=>s+x.n,0);
      const avg=m=>n(a.reduce((s,x)=>s+x.n*x.mae[m],0)/count);
      return '<p>'+(k==='higher'?'25% ou mais':'Abaixo de 25%')+' · '+count+' avaliações'+(count>=10?' · EWMA '+avg('EWMA')+' · móvel '+avg('rolling'):'')+'</p>';
    }).join('')+'</details>'+
    '<details><summary>Emissões e resultados</summary>'+last.map(k=>'<p>'+date(k)+' · EWMA '+n(f.issues[k].predictions.EWMA)+'% · móvel '+n(f.issues[k].predictions.rolling)+'% · '+(f.outcomes[k]?'realizado '+n(f.outcomes[k].actual)+'% até '+date(f.outcomes[k].end):'aguardando vencimento')+'</p>').join('')+
    '<p>'+(f.missed.length?'Sem emissão em '+f.missed.map(date).join(', '):'Todas as datas cobertas.')+'</p></details><p><a href="https://github.com/YUCAVALCANTE/project-resonance/commits/snapshots/">Histórico de publicações ↗</a></p>');
});
