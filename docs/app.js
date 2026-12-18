const $ = selector => document.querySelector(selector);
const fmt = n => n.toFixed(2).replace('.',decimalMark);
const signed = n => (n >= .005 ? '+' : '') + fmt(Math.abs(n) < .005 ? 0 : n);
const icons = {
  net:'M5 6L12 12 5 18M19 6L12 12 19 18M5 6h14M5 18h14M5 4a2 2 0 1 0 .01 0M5 16a2 2 0 1 0 .01 0M19 4a2 2 0 1 0 .01 0M19 16a2 2 0 1 0 .01 0',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  wave:'M1 12h5l3-8 5 16 3-8h6',
  table:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  db:'M3 6a9 3 0 1 0 18 0a9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
  wallet:'M20 8H4a2 2 0 0 1 0-4h13v4M2 6v13q0 2 2 2h16V8M21 12h-6v5h6z',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.2',
  panel:'M3 4h18v16H3zM10 4v16',
  download:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
  down:'M3 6l7 7 4-4 7 8m-6 0h6v-6',
  flat:'M3 12h18'
};
const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

const compact = matchMedia('(max-width:1150px)');
function menu(open) {
  document.body.classList.toggle('collapsed',!compact.matches && !open);
  document.body.classList.toggle('open',compact.matches && open);
  $('#toggle').setAttribute('aria-expanded',open);
  $('main').inert=compact.matches && open;
  document.querySelectorAll('header a').forEach(a=>a.inert=compact.matches && open);
}
menu(!compact.matches);
compact.onchange = () => menu(!compact.matches);
$('#toggle').onclick = () => {
  const open=$('#toggle').getAttribute('aria-expanded') !== 'true';
  menu(open);
  if(open) $('.tabs [aria-current]').focus();
};
$('.skip').onclick=e=>{e.preventDefault();if(compact.matches)menu(false);$('main').focus();};
document.addEventListener('click', e => {
  if (compact.matches && !e.target.closest('#toggle') &&
      (!e.target.closest('aside') || e.target.closest('a,button'))) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key==='Escape' && document.body.classList.contains('open')) {
    menu(false);
    $('#toggle').focus();
  }
});

function draw(base, chosen) {
  const width = $('#plot').clientWidth;
  const x = i => 49 + i*(width-76)/20;
  const y = v => 81 - (v-100)*11;
  const points = a => [100,...a].map((v,i) => x(i)+','+y(v));
  const [low, mid, high] = chosen.bands;
  let svg = '';
  for (let v=94; v<=106; v+=3) {
    svg += `<path d="M49 ${y(v)}H${width-27}" stroke="#d9e2ea" stroke-dasharray="3 3"/>
      <text x="38" y="${y(v)+4}" text-anchor="end">${v}</text>`;
  }
  for (let i=0; i<=20; i+=5) {
    svg += `<text x="${x(i)}" y="170" text-anchor="middle">D${i}</text>`;
  }
  $('#plot').innerHTML = `<defs><pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill="#eef2ff"/><circle cx="2" cy="2" r=".85" fill="#8aa2f6"/></pattern></defs>
    <g font-size="11" font-family="Consolas,monospace" fill="#596a7e">${svg}</g>
    <polygon points="${points(high).concat(points(low).reverse()).join(' ')}" fill="url(#dots)" stroke="#84a0ff"/>
    <polyline points="${points(base.bands[1]).join(' ')}" fill="none" stroke="#586b81" stroke-width="1.8" stroke-dasharray="5 4"/>
    <polyline points="${points(mid).join(' ')}" fill="none" stroke="#173dce" stroke-width="2.4"/>
    <circle cx="${x(20)}" cy="${y(mid.at(-1))}" r="4" fill="#113ac9" stroke="white"/>`;
}

let expanded = false;
function rows() {
  document.querySelectorAll('#pregoes tbody tr').forEach((row,i) => row.hidden = !expanded && i%5 !== 0);
  $('#expand').textContent = expanded ? translateCopy('Ver resumo de 5 em 5 pregões ↑') : translateCopy('Ver todos os pregões ↓');
  $('#expand').setAttribute('aria-expanded',expanded);
}
$('#expand').onclick = () => {
  expanded = !expanded;
  rows();
  if (!expanded) $('#pregoes').scrollIntoView();
};

let url, activeScenario;
$('#download').onclick = () => {
  if (!activeScenario) return;
  const {data,shock}=activeScenario;
  const manifest = {...data, scenarios:{0:data.scenarios[0],[shock]:data.scenarios[shock]}, shock_pct:shock};
  document.dispatchEvent(new CustomEvent('export-study',{detail:manifest}));
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2)], {type:'application/json'}));
  $('#download').href = url;
};
function show(data, shock) {
  document.dispatchEvent(new CustomEvent('scenario', {detail:activeScenario={data,shock}}));
  const base = data.scenarios[0], chosen = data.scenarios[shock];
  for (const button of document.querySelectorAll('button[value]')) {
    button.setAttribute('aria-pressed', Number(button.value) === shock);
  }
  const name = shock ? (shock<0?translateCopy('Queda de '):translateCopy('Alta de '))+String(Math.abs(shock)).replace('.',decimalMark)+'%' : translateCopy('Sem choque');
  $('#active').textContent = name;
  $('#unit').textContent = name + ' · USD';
  $('#var').textContent = fmt(chosen.var95)+'%';
  $('#diff').textContent = signed(chosen.var95-base.var95)+translateCopy(' p.p.');
  $('#stats').innerHTML = [
    [translateCopy('VaR sem choque'),fmt(base.var95)+'%'],
    [translateCopy('ES 95% do cenário'),fmt(chosen.es95)+'%'],
    [translateCopy('Mediana D+20'),'US$ '+fmt(chosen.bands[1].at(-1))]
  ].map(([title,value]) => '<div><span>'+title+'</span><output>'+value+'</output></div>').join('');
  const [low, mid, high] = chosen.bands.map(a => [100,...a]);
  const ref = [100,...base.bands[1]];
  $('#pregoes tbody').innerHTML = mid.map((m,i) => '<tr><th scope="row">D+'+i+'</th>'+
    [ref[i],low[i],m,high[i]].map(n => '<td>'+fmt(n)+'</td>').join('')+
    '<td>'+signed(m-ref[i])+'</td></tr>').join('');
  rows();
  draw(base,chosen);
  $('#download').href = '#';
}

fetch('demo.json?v=8').then(r => r.json()).then(data => {
  const names = [translateCopy('Consumo básico'),translateCopy('Bens duráveis'),translateCopy('Manufatura'),translateCopy('Energia'),translateCopy('Química'),translateCopy('Equipamentos'),
    translateCopy('Telecomunicações'),translateCopy('Serviços públicos'),translateCopy('Comércio'),translateCopy('Saúde'),translateCopy('Financeiro'),translateCopy('Outros')];
  $('#sectors').innerHTML = data.sectors.map((id,i) =>
    `<div class="${id===data.target?'money':''}">${names[i]}<em>${id}</em></div>`).join('');
  let current = -5;
  document.addEventListener('select-shock', e => show(data, current = e.detail));
  const max = Math.max(...Object.values(data.scenarios).map(s => s.var95));
  for (const n of [-10,-5,-2,0,2,5,10]) {
    const value = data.scenarios[n].var95;
    {
      const button = document.createElement('button');
      button.value = n;
      button.innerHTML = `<span>${n?n+'%':translateCopy('Sem choque')}</span><i style="--size:${100*value/max}%"></i><b>${fmt(value)}%</b>`;
      button.onclick = () => {
        show(data, current = n);
      };
      $('#controls').append(button);
    }
  }
  show(data,current);
  new ResizeObserver(() => draw(data.scenarios[0],data.scenarios[current])).observe($('#plot'));
}).catch(() => $('#stats').textContent = translateCopy('Não foi possível carregar os dados. Recarregue a página.'));

function renderScores(report) {
  const study = $('#study').value;
  const year = $('#year').value;
  const results = year ? report[study].annual[year] : report[study].aggregate;
  const names = {
    A:translateCopy('Rede neural · 45 entradas'), linear:translateCopy('Regressão linear'), MC256:translateCopy('Monte Carlo · 256 trajetórias'),
    rolling:translateCopy('Janela móvel · 20 pregões'), EWMA:translateCopy('Média móvel exponencial'),
    M1:translateCopy('M1 · Histórico'), M2:translateCopy('M2 · Histórico + Monte Carlo'),
    M3:translateCopy('M3 · Histórico + ondas'), M4:translateCopy('M4 · Histórico + Monte Carlo + ondas')
  };
  const sorted = Object.entries(results).sort((a,b) => a[1].mae-b[1].mae);
  const max = sorted.at(-1)[1].mae;
  const target = study === 'B'
    ? translateCopy('Previsão da volatilidade anualizada observada nos 20 pregões seguintes.')
    : translateCopy('Estimativa do VaR de uma queda setorial de 5%. A referência usa 4.096 trajetórias simuladas.');
  const best = sorted[0];
  $('#scores').innerHTML = '<p>'+target+translateCopy('</p><div class="conclusion"><b>Menor erro em ')+(year||'2007–2018')+
    ' · '+names[best[0]]+translateCopy('</b> A diferença absoluta média foi de ')+fmt(best[1].mae)+translateCopy(' p.p.</div>')+sorted.map(([key, row]) =>
    '<div class="score"><span>'+names[key]+'</span><i style="--size:'+(100*row.mae/max)+'%"></i><b>'+
    fmt(row.mae)+translateCopy(' p.p.</b></div>')).join('');
}

fetch('validation.json').then(r => r.json()).then(report => {
  for (const year of Object.keys(report.B.annual)) $('#year').add(new Option(year, year));
  $('#study').onchange = $('#year').onchange = () => renderScores(report);
  renderScores(report);
}).catch(() => $('#scores').textContent = translateCopy('Métricas indisponíveis. Recarregue a página.'));
