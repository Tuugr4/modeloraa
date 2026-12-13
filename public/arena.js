const arena=$('arena');
const scoreText=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:4});
function modelPicker(ids){
    return `<form id="picker">${[0,1,2].map(i=>`<label><span>Model ${i+1}</span><input name="model" list="candidates" placeholder="${i===2?'İsteğe bağlı':'geliştirici/model'}" value="${esc(ids[i]||'')}" maxlength="180"></label>`).join('')}
    <datalist id="candidates">${[...new Set([...Object.keys(me.saved),...chosen.map(m=>m.id)])].map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>
    <button class="solid">Karşılaştır</button></form>`;
}
function wirePicker(){
    $('picker').onsubmit=e=>{
        e.preventDefault();
        const entries=new FormData(e.target).getAll('model').map(x=>x.trim().replace(/^https?:\/\/huggingface\.co\//,'').replace(/\/$/,'')).filter(Boolean);
        if(new Set(entries).size!==entries.length||entries.length<2)return notify('En az iki farklı model kimliği gir.');
        try{entries.forEach(safePath)}catch{return notify('Model kimliği geçersiz.')}
        navigateComparison(entries,demo);
    };
}
function isGGUF(m){
    return m.lib==='gguf'||m.tags?.includes('gguf')||/gguf/i.test(m.id);
}
async function enrichGGUF(m){
    if(!isGGUF(m))return m;
    try{
        const response=await hubGet('/api/models/'+safePath(m.id)+'?expand=gguf&expand=siblings');
        const {gguf,siblings}=await response.json();
        const files=(siblings||[]).filter(f=>/\.gguf$/i.test(f.rfilename));
        const formats=files.map(f=>f.rfilename.match(/(?:^|[-.])((?:I?Q[0-9]|BF16|F16)[A-Z0-9_]*)(?=[.-])/i)?.[1]).filter(Boolean);
        return {...m,context:gguf?.context_length,
            architecture:gguf?.architecture,formats:[...new Set(formats)].join(', ')};
    }catch{return m}
}
async function openShared(){
    refreshLibrary();
    $('compare').classList.add('active');$('explore').classList.remove('active');
    document.querySelector('main').hidden=true;
    arena.hidden=false;
    document.title='Karşılaştır · Modelora';
    const ids=[...new Set(url.get('compare').split(',').filter(Boolean))].slice(0,3);
    arena.innerHTML=`<div class="arenaTitle"><h1>Model karşılaştırması</h1><div><button id="share">Paylaş</button><button onclick="window.print()">PDF</button></div></div>
    <details id="change" ${ids.length<2?'open':''}><summary>Modelleri değiştir</summary>${modelPicker(ids)}</details>
    <div id="dashboard" aria-live="polite"></div>`;
    wirePicker();
    $('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);notify('Bağlantı kopyalandı')}catch{prompt('Bağlantı',location.href)}};
    $('share').hidden=ids.length<2;
    const panel=$('dashboard');
    if(ids.length<2)return;
    panel.innerHTML='<p>Modeller yükleniyor…</p>';
    try{
        const models=await Promise.all(ids.map(async id=>{
            const data=await api('models',{exact:safePath(id),demo:+demo});
            const m=data.items.find(x=>x.id===id)||chosen.find(x=>x.id===id)||me.saved[id];
            if(!m)throw Error(id+' yüklenemedi. Model kimliğini ve bağlantıyı kontrol et.');
            return enrichGGUF(m);
        }));
        comparisonButton(arena.querySelector('.arenaTitle>div'),'model',ids,demo);
        chosen=models;
        localStorage.selection=JSON.stringify(models.map(({note,folder,labels,rating,...m})=>m));
        panel.innerHTML=`<div id="performance">Benchmark sonuçları alınıyor…</div>
          <div class="arenaTitle"><h2>Teknik özellikler</h2><button id="diff">Yalnızca farklar</button></div>${technical()}
          <p>Bellek değerleri yalnızca ağırlıklar için hesaplanır. İndirme ve beğeni sayıları benchmark puanlarına katılmaz.</p>`;
        $('diff').onclick=()=>{
            const active=$('diff').classList.toggle('on');
            panel.querySelectorAll('.same').forEach(row=>row.hidden=active);
            $('diff').textContent=active?'Tüm özellikler':'Yalnızca farklar';
        };
        const results=await Promise.all(models.map(benchmarkData));
        displayScores(results);
    }catch(e){$('change').open=true;panel.textContent=e.message}
}
function displayScores(results){
    const all=matrix(results);
    const categories=[...new Set(all.map(r=>r.category))];
    const live=all.filter(x=>x.common).length;
    $('performance').innerHTML=`<div class="standings">${chosen.map((m,i)=>`<section style="--team:var(--c${i})"><div>${avatar(m.id)}<a href="${modelHref(m)}">${esc(m.id)}</a></div><div class="number" id="avg${i}"></div><p>${results[i].scores.length} ölçüm · ${params(m.b)||(m.formats?m.formats.split(', ').length+' GGUF biçimi':'Boyut bilinmiyor')}</p>${results[i].errors.length?'<small>'+results[i].errors.join(', ')+' alınamadı</small>':''}</section>`).join('')}</div>
    <div class="arenaTitle"><h2>Benchmarklar</h2><div><button id="common">Ortak testler (${live})</button><select aria-label="Test alanı" id="area">${options({'':'Tüm alanlar',...Object.fromEntries(categories.map(x=>[x,x]))})}</select></div></div>
    <p id="scope"></p><div id="measures"></div>`;
    if(!live)$('common').disabled=true;
    function redraw(){
        const filtered=all.filter(r=>(!$('area').value||r.category===$('area').value)&&(!$('common').classList.contains('on')||r.common));
        $('common').textContent='Ortak testler ('+all.filter(r=>r.common&&(!$('area').value||r.category===$('area').value)).length+')';
        const common=filtered.filter(r=>r.common&&r.comparable);
        const suite=common.some(x=>x.group.startsWith('Meta'))?'Meta · Llama 3.2':'Open LLM Leaderboard v2';
        const rated=common.filter(r=>r.group===suite);
        const means=chosen.map((m,i)=>rated.length?rated.reduce((sum,r)=>sum+r.values[i].score,0)/rated.length:null);
        chosen.forEach((m,i)=>{
            const count=filtered.filter(r=>r.values[i]).length;
            if(!count){
                const reason=demo?'Demo verisi':results[i].scores.length?'Filtreye uyan test yok':
                    results[i].errors.length?'Kaynaklar eksik':isGGUF(m)?'Bu GGUF sürümü için ölçüm bulunamadı':'Bu model için ölçüm bulunamadı';
                $('avg'+i).innerHTML='<span>Veri yok</span><small>'+reason+'</small>';
                return;
            }
            $('avg'+i).innerHTML=rated.length?`${num(+means[i].toFixed(1))}<span> / 100</span><small>${rated.length===1?'Test puanı':'Ortak test ortalaması'}</small>`:
                `${count}<span> test</span><small>Ortalama yok</small>`;
        });
        $('scope').textContent=demo?'Demo modunda benchmark hesaplanmaz.':rated.length?
            suite+' · '+rated.length+' ortak testin eşit ağırlıklı ortalaması. Alan filtresi ortalamayı değiştirir.':
            'Aynı protokolle ölçülmüş ortak bir seri bulunamadı. Puanlar kendi ölçeklerinde gösteriliyor.';
        if(!demo && chosen.some((m,i)=>isGGUF(m)&&!results[i].scores.length)){
            $('scope').textContent+=' GGUF sürümleri ayrı değerlendirilir. Ana modelin puanları bu sütunlara aktarılmaz.';
        }
        const groups=[...new Set(filtered.map(x=>x.group))].sort((a,b)=>Number(b===suite)-Number(a===suite)||Number(a.startsWith('Hugging'))-Number(b.startsWith('Hugging')));
        $('measures').innerHTML=groups.map(g=>{
            const rows=filtered.filter(x=>x.group===g).sort((a,b)=>Number(b.common)-Number(a.common)||a.category.localeCompare(b.category,'tr'));
            return `<h3>${g}</h3>${rows[0].comparable?'':'<p>Aynı veri seti, görev ve belirtilen sürüm bir satırda gösterilir. Ölçek ve koşullar değişebildiği için bu sonuçlar sıralanmaz. Kaynak için puanın altını aç.</p>'}
            <div class="scrollTable"><table class="scoreTable"><thead><tr><th>Test</th>${chosen.map((m,i)=>`<th style="--team:var(--c${i})">${esc(m.id.split('/').pop())}</th>`).join('')}</tr></thead>
            <tbody>${rows.map(scoreRow).join('')}</tbody></table></div>`;
        }).join('')||'<p class="empty">Bu seçim için sonuç yok. Farklı bir alan veya model seçebilirsin.</p>';
    }
    $('area').onchange=redraw;
    $('common').onclick=()=>{$('common').classList.toggle('on');redraw()};
    redraw();
}
function scoreRow(row){
    const best=Math.max(...row.values.filter(Boolean).map(x=>x.score));
    const highlight=row.comparable&&row.common&&row.values.some(x=>x.score<best);
    return `<tr><th>${esc(row.name)}<span>${esc(row.category)}</span></th>${row.values.map((v,i)=>{
        if(!v)return '<td aria-label="Veri yok">—</td>';
        if(!row.comparable)return '<td>'+[v,...v.more].map(item=>`<div class="reported"><strong>${scoreText(item.score)}</strong><details><summary>${esc(item.badge)}</summary><p>${esc(item.notes)}</p><a href="${esc(item.source)}" target="_blank" rel="noopener noreferrer">Kaynak ↗</a></details></div>`).join('')+'</td>';
        return `<td style="--team:var(--c${i})"><strong>${scoreText(v.score)}</strong>${highlight&&v.score===best?'<b>En yüksek</b>':''}
        ${v.comparable?`<div class="scale"><i style="width:${v.score}%"></i></div>`:''}
        <details><summary>${esc(v.badge)}</summary><p>${esc(v.notes)}</p><a href="${esc(v.source)}" target="_blank" rel="noopener noreferrer">Kaynak ↗</a></details></td>`;
    }).join('')}</tr>`;
}
start();
