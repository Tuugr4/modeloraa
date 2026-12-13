async function showDataset(id){
    ds.innerHTML='<p>Veri seti yükleniyor…</p>';
    let d;
    try{d=await datasetInfo(id)}catch{
        ds.innerHTML='<a href="?datasets">← Veri setleri</a><p>Veri setine ulaşılamadı. Özel veya izin gerektiren bir depo olabilir.</p>';return;
    }
    document.title=id+' · Modelora';
    ds.innerHTML=`<div class="crumb"><a href="?datasets">Veri setleri</a> / ${publisherLink(d)} / ${esc(id.split('/').pop())}</div>
    <header class="banner"><div class="profile">${avatar(id)}<div>${publisherLink(d)}<h1>${esc(id.split('/').pop())}</h1></div></div>
    <div class="actions">${dataActions(id,true)}<a class="button" target="_blank" rel="noopener" href="${hf}/datasets/${dsPath(id)}">Hugging Face ↗</a></div></header>
    <div class="modelNumbers" id="dsNumbers"></div>
    <div class="dataTabs">${['Önizleme','Şema ve bölümler','README','Dosyalar',...(me.name?['Notlarım']:[])].map((v,i)=>`<button data-pane="${i}">${v}</button>`).join('')}</div>
    <section class="dsPane" id="previewData"><p>Satırlar yükleniyor…</p></section>
    <section class="dsPane" hidden><div class="facts">${factsData(d).map(([k,v])=>`<div><span>${k}</span><strong>${esc(v)}</strong></div>`).join('')}</div><div id="sizes"></div><div id="schema"></div></section>
    <section class="dsPane" hidden id="readme"></section>
    <section class="dsPane" hidden><input id="fileFilter" type="search" placeholder="Dosya ara" aria-label="Dosya ara"><div id="dataFiles"></div><div class="pager" id="filePager"></div></section>
    ${me.name?`<section class="dsPane" hidden><form id="dataNote"><label>Özel not<textarea id="dsNote" maxlength="1000" rows="6" placeholder="Kullanım amacı, lisans veya veri kalitesi…">${esc(me.datasets[id]?.note||'')}</textarea></label><button class="solid">Notu kaydet</button></form></section>`:''}`;
    datasetTray();
    if(me.name)$('dataNote').onsubmit=e=>{e.preventDefault();saveData(id,false,$('dsNote').value)};
    const tabs=ds.querySelectorAll('[data-pane]');
    function select(i){
        tabs.forEach((b,n)=>b.classList.toggle('active',i===n));
        ds.querySelectorAll('.dsPane').forEach((p,n)=>p.hidden=i!==n);
        if(i===2&&!$('readme').childElementCount)readme('datasets/'+dsPath(id));
    }
    tabs.forEach((b,i)=>b.onclick=()=>select(i));
    select(0);
    function files(page=0){
        const rows=(d.siblings||[]).map(f=>f.rfilename).filter(x=>x.toLowerCase().includes($('fileFilter').value.toLowerCase()));
        $('dataFiles').innerHTML=rows.slice(page*25,page*25+25).map(file=>`<a class="dsFile" href="${hf}/datasets/${dsPath(id)}/blob/main/${file.split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noopener"><code>${esc(file)}</code> ↗</a>`).join('')||'<p>Dosya bulunamadı.</p>';
        pager($('filePager'),page,(page+1)*25<rows.length,n=>files(page+n));
    }
    files();$('fileFilter').oninput=()=>files();
    function counters(size={}){
        $('dsNumbers').innerHTML=numbers([['Toplam satır',num(size.num_rows)],['İndirme boyutu',bytes(size.num_bytes_original_files)],['İndirme',num(d.downloads)],['Beğeni',num(d.likes)]]);
    }
    counters();
    viewer('size',{dataset:id}).then(({size})=>{
        counters(size.dataset);
        const splits=size.splits||[];
        if(!splits.length)return;
        const max=Math.max(1,...splits.map(s=>s.num_rows||0));
        $('sizes').innerHTML=`<h3>Bölümler · ${splits.length}</h3><div class="sizeList">${splits.map(s=>`<div><span>${esc(s.config)} / ${esc(s.split)}</span><div class="scale"><i style="width:${100*(+s.num_rows||0)/max}%"></i></div><strong>${num(s.num_rows)} satır</strong></div>`).join('')}</div>`;
    }).catch(()=>{$('sizes').textContent='Boyut bilgisi yayımlanmamış.'});
    try{
        const {splits}=await viewer('splits',{dataset:id});
        if(!splits?.length)throw Error();
        const configs=[...new Set(splits.map(x=>x.config))];
        $('previewData').innerHTML=`<div class="dsControls"><label>Yapılandırma<select id="config">${configs.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
        <label>Bölüm<select id="split"></select></label><label>Satırdan başla<input id="offset" min="1" type="number" value="1"></label><button id="jump">Git</button><button id="exportRows">10 satıra kadar · JSON ↓</button></div>
        <div id="rowStatus"></div><div id="rowsView"></div><div id="rowPager" class="pager"></div>`;
        let version=0;
        function changeConfig(){
            const split=splits.filter(s=>s.config===$('config').value);
            $('split').innerHTML=split.map(s=>`<option>${esc(s.split)}</option>`).join('');
            drawRows(0);
        }
        async function drawRows(offset){
            const v=++version;
            const config=$('config').value,split=$('split').value;
            $('offset').value=offset+1;
            $('rowsView').innerHTML='';$('rowPager').innerHTML='';$('schema').innerHTML='';
            $('rowStatus').textContent='Yükleniyor…';$('exportRows').disabled=true;
            try{
                const data=await viewer('rows',{dataset:id,config,split,offset,length:10});
                if(v!==version)return;
                const fields=data.features||[],rows=data.rows||[];
                $('exportRows').textContent=rows.length+' satır · JSON ↓';
                $('schema').innerHTML=`<h3>${esc(config)} / ${esc(split)} · ${fields.length} sütun</h3>${fields.map(f=>`<div class="dsFile"><strong>${esc(f.name)}</strong><code>${esc(JSON.stringify(f.type))}</code></div>`).join('')}`;
                $('rowStatus').textContent=rows.length?num(offset+1)+'–'+num(offset+rows.length)+' / '+num(data.num_rows_total)+' satır · '+fields.length+' sütun':'Bu aralıkta satır yok.';
                $('rowsView').innerHTML=`<div class="scrollTable"><table><thead><tr><th>Satır</th>${fields.map(f=>`<th>${esc(f.name)}<span>${esc(f.type?.dtype||f.type?._type||'')}</span></th>`).join('')}</tr></thead>
                    <tbody>${rows.map((r,i)=>`<tr><td><button data-index="${i}" title="Satır ayrıntısı">${num(r.row_idx+1)} ↗</button></td>${fields.map(f=>{
                        const value=r.row[f.name];
                        const text=value==null?'—':typeof value==='string'?value:JSON.stringify(value);
                        return `<td><div>${esc(text.slice(0,300))}${text.length>300?'…':''}</div></td>`;
                    }).join('')}</tr>`).join('')}</tbody></table></div>`;
                $('rowsView').onclick=e=>{
                    const row=rows[e.target.dataset.index];if(!row)return;
                    modal(`<h2>Satır ${num(row.row_idx+1)}</h2><pre class="dsRaw">${esc(JSON.stringify(row.row,null,2))}</pre>`);
                };
                $('exportRows').disabled=!rows.length;
                $('exportRows').onclick=()=>{
                    const a=document.createElement('a');
                    a.href=URL.createObjectURL(new Blob([JSON.stringify({id,config,split,offset,rows},null,2)],{type:'application/json'}));
                    a.download='modelora-'+(offset+1)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
                };
                pager($('rowPager'),Math.ceil(offset/10),rows.length>0&&offset+rows.length<data.num_rows_total,n=>drawRows(Math.max(0,offset+n*10)));
                const marker=$('rowPager').querySelector('span');if(marker)marker.textContent=num(offset+1)+'–'+num(offset+rows.length);
            }catch{if(v===version)$('rowStatus').textContent='Bu bölüm için satır önizlemesi alınamadı. Farklı bir bölüm seçebilirsin.'}
        }
        $('jump').onclick=()=>drawRows(Math.max(0,Math.floor(Number($('offset').value)||1)-1));
        $('config').onchange=changeConfig;$('split').onchange=()=>drawRows(0);changeConfig();
    }catch{
        $('previewData').innerHTML='<p>Hugging Face bu veri setinin satırlarını sunmuyor veya bağlantı kurulamadı. README ve dosyalara göz atabilirsin.</p>';
    }
}
