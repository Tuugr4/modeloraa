function pick(m){
    if(chosen.some(x=>x.id===m.id))chosen=chosen.filter(x=>x.id!==m.id);
    else if(chosen.length===3)return notify('En fazla üç model seçebilirsin.');
    else {
        const {note,labels,folder,rating,...model}=m;
        chosen.push(model);
    }
    render();
}
function showTray(){
    localStorage.selection=JSON.stringify(chosen);
    $('tray').hidden=!chosen.length;
    $('tray').innerHTML=chosen.map((m,i)=>`<button data-index="${i}" title="${esc(m.id)}">${esc(m.id.split('/').pop().slice(0,16))} ×</button>`).join('')+
        `<button class="accent" id="go" ${chosen.length<2?'disabled':''}>Karşılaştır (${chosen.length}/3)</button>`;
    $('go').onclick=compare;
}
$('tray').onclick=e=>{if(e.target.hasAttribute('data-index'))pick(chosen[e.target.dataset.index])};
$('compare').onclick=compare;
function compare(){
    if(chosen.length<2)return notify('Kartlardan iki veya üç model seç.');
    const rows=[
        ['Görev',m=>tasks[m.task]||m.task],['Kütüphane',m=>m.lib],['Lisans',m=>m.license],
        ['Parametre',m=>params(m.b)||'—'],['İndirme',m=>m.downloads,true],['Beğeni',m=>m.likes,true],
        ['Türkçe etiketi',m=>m.tags.includes('tr')?'Var':'Belirtilmemiş'],
        ['FP16 ağırlık',m=>m.b?num(+(2*m.b).toFixed(3))+' GB':'—'],
        ['INT4 ağırlık',m=>m.b?num(+(m.b/2).toFixed(3))+' GB':'—']
    ];
    modal(`<h2>Model karşılaştırması</h2><p>${chosen.some(m=>m.demo)?'Örnek veri içerir. ':''}Bellek tahminleri yalnızca ağırlıkları kapsar.</p>
        <div class="actions"><button id="diff">Yalnızca farklar</button><button id="copy">Bağlantıyı kopyala</button><button onclick="window.print()">Yazdır / PDF</button></div>
        <div style="overflow:auto"><table><thead><tr><th>Özellik</th>${chosen.map(m=>`<th>${esc(m.id)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label,get,chart])=>{
            const values=chosen.map(get);
            return `<tr class="${new Set(values).size>1?'diff':'same'}"><th>${label}</th>${values.map(v=>`<td>${chart&&v!=null?num(v)+`<meter min="0" max="${Math.max(1,...values)}" value="${v}"></meter>`:esc(v)}</td>`).join('')}</tr>`;
        }).join('')}</tbody></table></div>`);
    $('diff').onclick=()=>{
        const active=$('diff').classList.toggle('on');
        document.querySelectorAll('.same').forEach(row=>row.hidden=active);
        $('diff').textContent=active?'Tüm özellikler':'Yalnızca farklar';
    };
    $('copy').onclick=async()=>{
        const link=new URL(location.href);
        link.search=new URLSearchParams({compare:chosen.map(m=>m.id).join(','),demo:+chosen.every(m=>m.demo)});
        try{await navigator.clipboard.writeText(link.href);notify('Bağlantı kopyalandı')}
        catch{prompt('Bağlantıyı kopyala',link.href)}
    };
}
async function openShared(){
    const ids=[...new Set(url.get('compare').split(','))];
    if(ids.length<2||ids.length>3)return;
    const found=[];
    for(const id of ids){
        const m=items.find(m=>m.id===id)||(await api('models',{q:id,demo:+demo})).items.find(m=>m.id===id);
        if(!m)return notify('Paylaşılan model bulunamadı.');
        found.push(m);
    }
    chosen=found;render();compare();
}
start();
