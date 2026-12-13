const ds=$('resources');
const dataUrl=id=>'?dataset='+encodeURIComponent(id);
const dsHome='?datasets';
const dataNames={'feature-extraction':'Vektör çıkarma','text-generation':'Metin üretimi','text-classification':'Metin sınıflandırma','question-answering':'Soru cevap','translation':'Çeviri','summarization':'Özetleme','automatic-speech-recognition':'Konuşma tanıma','image-classification':'Görsel sınıflandırma','text-to-image':'Görsel üretimi','visual-question-answering':'Görsel soru cevap','object-detection':'Nesne algılama'};
const dsLanguages={tr:'Türkçe',en:'İngilizce',de:'Almanca',fr:'Fransızca',es:'İspanyolca',zh:'Çince',ar:'Arapça',ja:'Japonca',ru:'Rusça'};
const dsTags=(d,prefix)=>(d.tags||[]).filter(t=>t.startsWith(prefix+':')).map(t=>t.slice(prefix.length+1));
const dsLabel=(d,key,dict={})=>dsTags(d,key).map(v=>dict[v]||v).join(', ')||'—';
const dsLink=(params={})=>'?'+new URLSearchParams({datasets:'',...params});
const dsPath=id=>safePath(id).split('/').map(encodeURIComponent).join('/');
function bytes(n){
    if(!Number.isFinite(n))return '—';
    const i=Math.min(5,Math.floor(Math.log10(Math.max(1,n))/3));
    return num(+(n/1000**i).toFixed(2))+' '+['B','KB','MB','GB','TB','PB'][i];
}
const dsInfo=new Map();
async function datasetInfo(id){
    if(!dsInfo.has(id)){
        const d=await (await hubGet('/api/datasets/'+dsPath(id))).json();
        if(!d.id)throw Error();
        dsInfo.set(id,d);
    }
    return dsInfo.get(id);
}
async function viewer(endpoint,args){
    const r=await fetch('https://datasets-server.huggingface.co/'+endpoint+'?'+new URLSearchParams(args),{credentials:'omit',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
}
let dataPicks=JSON.parse(sessionStorage.dataPicks||'[]');
function dsPick(id){
    if(dataPicks.includes(id))dataPicks=dataPicks.filter(x=>x!==id);
    else if(dataPicks.length<3)dataPicks.push(id);
    else return notify('En fazla üç veri seti seçebilirsin.');
    sessionStorage.dataPicks=JSON.stringify(dataPicks);
    datasetTray();
}
function datasetTray(){
    ds.querySelectorAll('[data-choose]').forEach(b=>{
        const picked=dataPicks.includes(b.dataset.choose);
        b.setAttribute('aria-pressed',picked);
        b.innerHTML=icon(picked?'check':'plus')+(b.classList.contains('wide')?(picked?'Seçildi':'Karşılaştır'):'');
    });
    const bar=$('tray');
    bar.hidden=!dataPicks.length;
    bar.innerHTML=dataPicks.map((v,i)=>`<button data-index="${i}" title="${esc(v)}">${esc(v.split('/').pop().slice(0,22))} ×</button>`).join('')+
        `<button id="dsCompare" class="accent" ${dataPicks.length<2?'disabled':''}>Karşılaştır (${dataPicks.length}/3)</button>`;
    bar.onclick=e=>{
        if(e.target.hasAttribute('data-index'))dsPick(dataPicks[e.target.dataset.index]);
        if(e.target.id==='dsCompare')location.search=dsLink({datasets:'compare',ids:dataPicks.join(',')});
    };
}
async function saveData(id,remove=false,note){
    if(remove&&!confirm('Veri seti ve varsa notu kaldırılsın mı?'))return;
    me.datasets=await api(remove?'datasetRemove':'datasetSave',{id},{note});
    refreshLibrary();
    if($('savedTotal'))$('savedTotal').textContent=Object.keys(me.datasets).length;
    if(url.get('datasets')==='saved')savedData();
    if(remove&&$('dsNote'))$('dsNote').value='';
    ds.querySelectorAll('[data-store]').forEach(el=>{
        if(el.dataset.store!==id)return;
        el.setAttribute('aria-pressed',!remove);
        if(el.classList.contains('wide'))el.innerHTML=icon('save')+(remove?'Kaydet':'Kaydedildi');
    });
    notify(remove?'Kayıt kaldırıldı':'Veri seti kaydedildi');
}
function dataActions(id,wide=false){
    return `<div class="dsActions">${me.name?`<button class="${wide?'wide':''}" data-store="${esc(id)}" title="Veri setini kaydet veya kaldır" aria-pressed="${!!me.datasets[id]}">${icon('save')}${wide?(me.datasets[id]?'Kaydedildi':'Kaydet'):''}</button>`:''}<button title="Karşılaştırma seçimini değiştir" data-choose="${esc(id)}" class="${wide?'wide':''}"></button></div>`;
}
function dataApp(){
    document.querySelector('main').hidden=true;ds.hidden=false;ds.className='dataApp';
    refreshLibrary();
    $('explore').classList.remove('active');
    document.querySelector('.dsNav').classList.toggle('active',url.get('datasets')!=='saved');
    document.title='Veri setleri · Modelora';
    ds.addEventListener('click',e=>{
        const btn=e.target.closest('button');if(!btn)return;
        if(btn.dataset.note)return editResourceNote('dataset',btn.dataset.note);
        if(btn.dataset.choose)dsPick(btn.dataset.choose);
        if(btn.dataset.store)saveData(btn.dataset.store,!!me.datasets[btn.dataset.store]);
    });
    datasetTray();
    if(url.has('dataset'))return showDataset(url.get('dataset'));
    if(url.get('datasets')==='compare')return compareData();
    ds.innerHTML=`<div class="dsHeading"><h1>Veri setleri</h1>${me.name?`<a href="?datasets=saved" class="button">Kayıtlı <span id="savedTotal">${Object.keys(me.datasets).length}</span></a>`:''}</div>
    <form id="dsForm"><div class="dsSearch">${icon('list')}<input id="dsQuery" name="search" type="search" maxlength="150" placeholder="Veri seti veya yayıncı ara" aria-label="Veri seti ara"><kbd>Ctrl K</kbd><button class="solid">Ara</button></div>
    <div class="dsFilters">
    ${Object.entries({task:{'':'Tüm görevler',...dataNames},language:{'':'Tüm diller',...dsLanguages},format:{'':'Dosya türü',parquet:'Parquet',json:'JSON',csv:'CSV',text:'TXT',imagefolder:'ImageFolder',webdataset:'WebDataset'},license:{'':'Lisans',mit:'MIT','apache-2.0':'Apache 2.0','cc-by-4.0':'CC BY 4.0','cc0-1.0':'CC0'},sort:{trendingScore:'Trendler',downloads:'En çok indirilen',likes:'En çok beğenilen',lastModified:'Son güncellenen',createdAt:'Yeni eklenen'}}).map(([key,opts])=>`<select name="${key}" aria-label="${Object.values(opts)[0]}">${options(opts)}</select>`).join('')}
    <a href="?datasets">Sıfırla</a></div></form>
    <div id="dataRows"></div><div class="pager" id="dataPages"></div>`;
    const form=$('dsForm');
    for(const field of form.elements)if(field.name&&url.has(field.name))field.value=url.get(field.name);
    form.onsubmit=e=>{
        e.preventDefault();
        location.search=dsLink(Object.fromEntries([...new FormData(form)].filter(([,v])=>v)));
    };
    form.onchange=e=>{if(e.target.tagName==='SELECT')form.requestSubmit()};
    if(url.get('datasets')==='saved')return savedData();
    dataList();
}
function savedData(){
    ds.querySelector('.dsHeading').hidden=true;
    $('dsForm').hidden=true;
    $('dataRows').innerHTML='<a class="owner" href="?datasets">← Kataloğa dön</a><h2>Kayıtlı veri setleri</h2>'+
        (Object.values(me.datasets).reverse().map(d=>`<div class="dataRow">${avatar(d.id)}<div class="dataTitle"><a href="${dataUrl(d.id)}">${esc(d.id)}</a><p class="recordNote">${esc(d.note)}</p><button class="editNote" data-note="${esc(d.id)}">${d.note?"Notu düzenle":"Not ekle"}</button></div>${dataActions(d.id)}</div>`).join('')||'<div class="box empty"><h2>İlk veri setini seç</h2><p>Satırları inceleyip yer imiyle kaydet. Özel notlarına buradan ulaşabilirsin.</p><a class="button" href="?dataset=openai%2Fgsm8k">GSM8K örneğini incele →</a></div>');
    datasetTray();
}
async function dataList(index=0,cursors=['']){
    const box=$('dataRows'),pages=$('dataPages');
    box.innerHTML='<p class="empty">Veri setleri yükleniyor…</p>';pages.innerHTML='';
    const f=Object.fromEntries(new FormData($('dsForm')));
    const query=new URLSearchParams({limit:24,sort:f.sort||'trendingScore',direction:-1});
    if(f.search.trim())query.set('search',f.search.trim());
    for(const [key,prefix] of Object.entries({task:'task_categories',language:'language',format:'format',license:'license'})){
        if(f[key])query.append('filter',prefix+':'+f[key]);
    }
    if(index)query.set('cursor',cursors[index]);
    try{
        const res=await hubGet('/api/datasets?'+query);
        const rows=await res.json();
        box.innerHTML=rows.map(d=>{
            const tags=['task_categories','language','format','license'].map((k,i)=>{
                const values=dsTags(d,k),filter=[f.task,f.language,f.format,f.license][i];
                if(!values.length)return '';
                const v=values.includes(filter)?filter:values[0];
                return ([dataNames,dsLanguages,{},{}][i][v]||v)+(values.length>1?' +'+(values.length-1):'');
            }).filter(Boolean);
            return `<div class="dataRow">${avatar(d.id)}
            <div class="dataTitle">${publisherLink(d)}<a class="datasetName" href="${dataUrl(d.id)}">${esc(d.id.split('/').pop())}</a>
            <div class="dsMeta">${esc(tags.join('  ·  '))}</div></div>
            <span class="metric" title="İndirme">${icon('download')}${compact(d.downloads)}</span>
            <span class="metric" title="Beğeni">${icon('heart')}${compact(d.likes)}</span>
            ${dataActions(d.id)}</div>`;
        }).join('')||'<p class="empty">Eşleşme bulunamadı. Filtreleri sıfırlamayı dene.</p>';
        datasetTray();
        cursors[index+1]=nextCursor(res);
        pager(pages,index,cursors[index+1],n=>{dataList(index+n,cursors);$('dsForm').scrollIntoView()});
    }catch{box.innerHTML='<p class="empty">Katalog yüklenemedi. <button onclick="location.reload()">Yeniden dene</button></p>'}
}
function factsData(d){
    return [['Görev',dsLabel(d,'task_categories',dataNames)],['Dil',dsLabel(d,'language',dsLanguages)],['Format',dsLabel(d,'format')],['Lisans',dsLabel(d,'license')],['Dosya sayısı',num(d.siblings?.length)],['Erişim',d.gated?'İzin gerekli':'Açık'],['Oluşturuldu',dateText(d.createdAt)],['Güncellendi',dateText(d.lastModified)]];
}
async function compareData(){
    const ids=[...new Set((url.get('ids')||'').split(',').filter(Boolean))].slice(0,3);
    $('tray').hidden=true;
    ds.innerHTML='<a class="owner" href="?datasets">← Veri setleri</a><h1>Veri seti karşılaştırması</h1><div id="dsMatrix">Yükleniyor…</div>';
    try{
        if(ids.length<2)throw Error();
        const sets=await Promise.all(ids.map(datasetInfo));
        const sizes=await Promise.all(sets.map(d=>viewer('size',{dataset:d.id}).then(r=>r.size.dataset).catch(()=>({}))));
        const rows=sets.map((d,i)=>[['Toplam satır',num(sizes[i].num_rows)],['İndirme boyutu',bytes(sizes[i].num_bytes_original_files)],['İndirme',num(d.downloads)],['Beğeni',num(d.likes)],...factsData(d)]);
        $('dsMatrix').innerHTML=`<button id="onlyDiff">Yalnızca farklar</button><div class="scrollTable"><table><thead><tr><th>Özellik</th>${sets.map(d=>`<th><a href="${dataUrl(d.id)}">${esc(d.id)} ↗</a></th>`).join('')}</tr></thead><tbody>${rows[0].map(([key],i)=>`<tr class="${new Set(rows.map(r=>r[i][1])).size===1?'equal':''}"><th>${key}</th>${rows.map(r=>`<td>${esc(r[i][1])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        comparisonButton($('dsMatrix'),'dataset',ids);
        $('onlyDiff').onclick=()=>{const hidden=$('onlyDiff').classList.toggle('on');ds.querySelectorAll('.equal').forEach(x=>x.hidden=hidden);$('onlyDiff').textContent=hidden?'Tüm özellikler':'Yalnızca farklar'};
    }catch{$('dsMatrix').textContent='Seçilen veri setleri yüklenemedi.'}
}
