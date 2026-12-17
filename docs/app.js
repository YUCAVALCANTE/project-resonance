const $ = s => document.querySelector(s);
const fmt = n => n.toFixed(2).replace('.', ',');
let url;

function show(data, shock) {
  const base = data.scenarios[0], chosen = data.scenarios[shock];
  const diff = chosen.var95 - base.var95;
  for (const button of document.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', Number(button.value) === shock);
  }
  $('#stats').innerHTML = [
    ['VaR sem choque', fmt(base.var95)+'%'],
    ['VaR do cenário', fmt(chosen.var95)+'%'],
    ['Diferença', (diff > 0 ? '+' : '')+fmt(diff)+' p.p.'],
    ['ES do cenário', fmt(chosen.es95)+'%']
  ].map(([name,value]) => '<div><span>'+name+'</span><output>'+value+'</output></div>').join('');
  const [low, mid, high] = chosen.bands.map(a => [100,...a]);
  const ref = [100,...base.bands[1]];
  $('tbody').innerHTML = mid.map((m,i) => '<tr><th scope="row">'+i+'</th>'+
    [ref[i],low[i],m,high[i]].map(n => '<td>'+fmt(n)+'</td>').join('')+'</tr>').join('');
  const width = $('#plot').clientWidth;
  const x = i => 34 + i*(width-54)/20;
  const y = v => 135 - (v-100)*18;
  const points = a => a.map((v,i) => x(i)+','+y(v));
  let svg = '';
  for (let v=94; v<=106; v+=2) {
    svg += `<path d="M34 ${y(v)}H${width-20}" stroke="#395369"/>
      <text x="0" y="${y(v)+4}" fill="#aec2d6">${v}</text>`;
  }
  for (let i=0; i<=20; i+=5) {
    svg += `<text x="${x(i)}" y="274" fill="#aec2d6" text-anchor="middle">D${i}</text>`;
  }
  $('#plot').innerHTML = `<g font-size="12">${svg}</g>
    <polygon points="${points(high).concat(points(low).reverse()).join(' ')}" fill="#88b8ff" opacity=".19"/>
    <polyline points="${points(ref).join(' ')}" fill="none" stroke="#49decd" stroke-width="3"/>
    <polyline points="${points(mid).join(' ')}" fill="none" stroke="#88b8ff" stroke-width="3" stroke-dasharray="7 5"/>`;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(new Blob([JSON.stringify({...data, shock_pct:shock}, null, 2)], {type:'application/json'}));
  $('#download').href = url;
}

fetch('demo.json').then(r => r.json()).then(data => {
  let current = -5;
  for (const n of [0,-2,-5,-10]) {
    const button = document.createElement('button');
    button.value = n;
    button.textContent = n+'%';
    button.onclick = () => show(data, current = n);
    $('#controls').append(button);
  }
  show(data,current);
  window.addEventListener('resize', () => show(data,current));
}).catch(() => $('#stats').textContent = 'Não foi possível carregar os dados. Recarregue a página.');
