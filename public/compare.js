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
    navigateComparison(chosen.map(x=>x.id),demo);
}
function navigateComparison(ids,example=false){
    location.search=new URLSearchParams({compare:ids.join(','),...(example?{demo:1}:{})});
}
function technical(){
    const rows=[
        ['Görev',m=>tasks[m.task]||m.task],['Kütüphane',m=>m.lib],['Lisans',m=>m.license],
        ['Parametre',m=>params(m.b)||'—'],['İndirme',m=>m.downloads,true],['Beğeni',m=>m.likes,true],
        ['Türkçe etiketi',m=>m.tags.includes('tr')?'Var':'Belirtilmemiş'],
        ['FP16 ağırlık',m=>m.b?num(+(2*m.b).toFixed(3))+' GB':'—'],
        ['INT4 ağırlık',m=>m.b?num(+(m.b/2).toFixed(3))+' GB':'—']
    ];
    if(chosen.some(isGGUF)){
        rows.splice(1,0,
            ['Biçim',m=>isGGUF(m)?'GGUF':m.tags?.includes('safetensors')?'Safetensors':'—'],
            ['GGUF mimarisi',m=>m.architecture||'—'],
            ['GGUF bağlamı',m=>m.context?num(m.context)+' token':'—'],
            ['GGUF dosya türleri',m=>m.formats||'—',false,true]);
    }
    return '<div class="scrollTable">'+`<table><thead><tr><th>Özellik</th>${chosen.map(m=>`<th>${esc(m.id)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label,get,chart,expand])=>{
            const values=chosen.map(get);
            return `<tr class="${new Set(values).size>1?'diff':'same'}"><th>${label}</th>${values.map(v=>`<td>${expand&&v!=='—'?'<details><summary>'+v.split(', ').length+' biçim</summary>'+esc(v)+'</details>':chart&&v!=null?num(v)+`<meter min="0" max="${Math.max(1,...values)}" value="${v}"></meter>`:esc(v)}</td>`).join('')}</tr>`;
        }).join('')}</tbody></table></div>`;
}
