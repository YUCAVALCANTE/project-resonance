(() => {
  const names = {M1:translateCopy('Histórico'),M2:translateCopy('Histórico + simulação'),M3:translateCopy('Histórico + ondas'),M4:translateCopy('Rede completa'),
    M5:translateCopy('Pré-treino sintético'),HAR:translateCopy('Regressão de variância'),GARCH:translateCopy('GARCH fixo'),rolling:translateCopy('Janela móvel'),
    EWMA:translateCopy('Média exponencial'),MC256:translateCopy('Monte Carlo curto'),linear:translateCopy('Regressão linear'),A:translateCopy('Rede simuladora')};
  fetch('final.json').then(r=>r.json()).then(data=>{
    function update(){
      const key=$('#task-final').value, study=data[key];
      const select=$('#period-final');
      if(key==='A'&&['high','low'].includes(select.value))select.value='aggregate';
      for(const opt of select.options)if(['high','low'].includes(opt.value))opt.disabled=key==='A';
      const id=select.value, part=study.annual[id];
      const results=part?.metrics||study.regimes?.[id]||study[id];
      const sorted=Object.entries(results).sort((a,b)=>a[1].mae-b[1].mae);
      $('#final-results').innerHTML='<div class="conclusion"><b>'+names[sorted[0][0]]+translateCopy(' teve o menor erro médio neste recorte.</b>')+
        (part?translateCopy('Último alvo de treino em ')+part.last_label.toString().replace(/(....)(..)(..)/,'$3/$2/$1')+' · '+part.n+translateCopy(' datas avaliadas.'):study.n+translateCopy(' datas no teste completo.'))+'</div>'+
        translateCopy('<div class="scroll" tabindex="0" role="region" aria-label="Erros do teste final"><table><thead><tr><th>Modelo</th><th>MAE</th><th>RMSE</th><th>P95</th></tr></thead><tbody>')+
        sorted.map(([k,v])=>'<tr><th scope="row">'+k+' · '+names[k]+'</th><td>'+fmt(v.mae)+'</td><td>'+fmt(v.rmse)+'</td><td>'+fmt(v.p95)+'</td></tr>').join('')+'</tbody></table></div>';
    }
    for(const yr of Object.keys(data.B.annual))$('#period-final').add(new Option(yr,yr));
    $('#task-final').onchange=$('#period-final').onchange=update;
    const b=data.B;
    $('#verdict').textContent=translateCopy('No estudo B completo, a rede com ondas e simulações ')+(b.passed?translateCopy('passou'):translateCopy('não passou'))+
      translateCopy(' no critério de superioridade. Diferença de erro médio da M4 em relação a cada referência, em pontos percentuais. Valores positivos favorecem a referência.');
    $('#intervals').innerHTML=Object.entries(b.paired).map(([k,v])=>'<p><b>'+k+'　'+signed(v.delta)+translateCopy(' p.p.</b> · Intervalo de 95% com blocos de 20 pregões [')+v.ci20.map(fmt).join(translateCopy(' a '))+translateCopy('] e de 60 [')+v.ci60.map(fmt).join(translateCopy(' a '))+'].</p>').join('');
    update();
  }).catch(()=>$('#final-results').textContent=translateCopy('Não foi possível carregar o teste final.'));
})();
