(() => {
  const names = {M1:'Histórico',M2:'Histórico + simulação',M3:'Histórico + ondas',M4:'Rede completa',
    M5:'Pré-treino sintético',HAR:'Regressão de variância',GARCH:'GARCH fixo',rolling:'Janela móvel',
    EWMA:'Média exponencial',MC256:'Monte Carlo curto',linear:'Regressão linear',A:'Rede simuladora'};
  fetch('final.json').then(r=>r.json()).then(data=>{
    function update(){
      const key=$('#task-final').value, study=data[key];
      const select=$('#period-final');
      if(key==='A'&&['high','low'].includes(select.value))select.value='aggregate';
      for(const opt of select.options)if(['high','low'].includes(opt.value))opt.disabled=key==='A';
      const id=select.value, part=study.annual[id];
      const results=part?.metrics||study.regimes?.[id]||study[id];
      const sorted=Object.entries(results).sort((a,b)=>a[1].mae-b[1].mae);
      $('#final-results').innerHTML='<div class="conclusion"><b>'+names[sorted[0][0]]+' teve o menor erro médio neste recorte.</b>'+
        (part?'Último alvo de treino em '+part.last_label.toString().replace(/(....)(..)(..)/,'$3/$2/$1')+' · '+part.n+' datas avaliadas.':study.n+' datas no teste completo.')+'</div>'+
        '<div class="scroll" tabindex="0" role="region" aria-label="Erros do teste final"><table><thead><tr><th>Modelo</th><th>MAE</th><th>RMSE</th><th>P95</th></tr></thead><tbody>'+
        sorted.map(([k,v])=>'<tr><th scope="row">'+k+' · '+names[k]+'</th><td>'+fmt(v.mae)+'</td><td>'+fmt(v.rmse)+'</td><td>'+fmt(v.p95)+'</td></tr>').join('')+'</tbody></table></div>';
    }
    for(const yr of Object.keys(data.B.annual))$('#period-final').add(new Option(yr,yr));
    $('#task-final').onchange=$('#period-final').onchange=update;
    const b=data.B;
    $('#verdict').textContent='No estudo B completo, a rede com ondas e simulações '+(b.passed?'passou':'não passou')+
      ' no critério de superioridade. Diferença de erro médio da M4 em relação a cada referência, em pontos percentuais. Valores positivos favorecem a referência.';
    $('#intervals').innerHTML=Object.entries(b.paired).map(([k,v])=>'<p><b>'+k+'　'+signed(v.delta)+' p.p.</b> · Intervalo de 95% com blocos de 20 pregões ['+v.ci20.map(fmt).join(' a ')+'] e de 60 ['+v.ci60.map(fmt).join(' a ')+'].</p>').join('');
    update();
  }).catch(()=>$('#final-results').textContent='Não foi possível carregar o teste final.');
})();
