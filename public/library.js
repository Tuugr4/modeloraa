function refreshLibrary(){
    const tabs=[
        ['Modeller','?library',me.saved],
        ['Veri setleri','?datasets=saved',me.datasets],
        ['Karşılaştırmalar','?library=comparisons',me.comparisons]
    ];
    $('count').textContent=tabs.reduce((sum,[,,items])=>sum+Object.keys(items).length,0);
    const bar=$('libraryTabs');
    if(!bar)return;
    const active=url.has('datasets')?1:url.get('library')==='comparisons'?2:0;
    bar.innerHTML=tabs.map(([title,href,items],i)=>
        `<a href="${href}" ${i===active?'aria-current="page"':''}>${title} <small>${Object.keys(items).length}</small></a>`
    ).join('');
}

function openLibraryTabs(){
    $('explore').classList.remove('active');
    $('library').classList.add('active');
    $('landing').insertAdjacentHTML('afterend','<div id="libraryTabs" role="navigation" aria-label="Koleksiyonum"></div>');
    refreshLibrary();
}

function editNote(title,note,save,comparison=false){
    modal(`<form id="noteEditor"><h2>${esc(title)}</h2>
        ${comparison?'<p>Seçimlerin ve sıraları kaydedilir. Tekrar açtığında sonuçlar güncel verilerle yüklenir.</p>':''}
        <label>Özel not<textarea rows="5" maxlength="1000" placeholder="Neden seçtin? Hangi farklar önemli?"></textarea></label>
        <p role="alert" hidden></p><button class="solid">${comparison?'Karşılaştırmayı kaydet':'Notu kaydet'}</button></form>`);
    const form=$('noteEditor');
    const input=form.querySelector('textarea');
    input.value=note||'';
    input.focus();
    form.onsubmit=async e=>{
        e.preventDefault();
        const button=form.querySelector('button');
        button.disabled=true;
        try{
            await save(input.value);
            refreshLibrary();
            if(form.isConnected)dialog.close();
            notify('Kaydedildi');
        }catch(error){
            const message=form.querySelector('[role=alert]');
            message.hidden=false;
            message.textContent=error.message;
        }finally{button.disabled=false}
    };
}

function editResourceNote(kind,id){
    const model=kind==='model';
    const record=(model?me.saved:me.datasets)[id];
    editNote(id,record.note,async note=>{
        if(model){
            me.saved=await api('save',{id},{note});
            render();
        }else{
            me.datasets=await api('datasetSave',{id},{note});
            savedData();
        }
    });
}

function comparisonButton(parent,kind,ids,isDemo=false){
    if(!me.name)return;
    const key=kind+(isDemo?':demo':'')+':'+ids.join(',');
    const button=document.createElement('button');
    function sync(){
        button.className=me.comparisons[key]?'button':'solid';
        button.textContent=me.comparisons[key]?'Notu düzenle':'Karşılaştırmayı kaydet';
    }
    sync();
    button.onclick=()=>editNote(ids.join(' ↔ '),me.comparisons[key]?.note,async note=>{
        me.comparisons=await api('comparisonSave',{},{kind,ids,demo:isDemo,note});
        sync();
        if(url.get('library')==='comparisons')savedComparisons();
    },true);
    if(kind==='dataset' && parent.id==='dsMatrix')parent.prepend(button);
    else parent.append(button);
}

function savedComparisons(){
    document.querySelector('main').hidden=true;
    document.title='Kayıtlı karşılaştırmalar · Modelora';
    const section=$('resources');
    section.hidden=false;
    section.innerHTML='<h1>Kayıtlı karşılaştırmalar</h1>';
    const records=Object.values(me.comparisons).sort((a,b)=>b.date.localeCompare(a.date));
    if(!records.length)section.insertAdjacentHTML('beforeend','<div class="box empty"><h2>Henüz karşılaştırma yok</h2><p>İki veya üç model ya da veri seti seç. Sonuç ekranında karşılaştırmanı notunla birlikte kaydedebilirsin.</p><a class="button" href="?compare">Model karşılaştır</a> <a class="button" href="?datasets">Veri setlerini seç</a></div>');
    for(const {kind,ids,demo:isDemo,note,date} of records){
        const model=kind==='model';
        const path=model?{compare:ids.join(','),...(isDemo?{demo:1}:{})}:{datasets:'compare',ids:ids.join(',')};
        const card=document.createElement('section');
        card.className='box savedComparison';
        card.innerHTML=`<small>${model?'Model':'Veri seti'}${isDemo?' · Demo':''} · ${dateText(date)}</small>
            <h3><a href="?${new URLSearchParams(path)}">${ids.map(esc).join(' ↔ ')} ↗</a></h3>
            <p>${esc(note)}</p><div class="actions"></div>`;
        const actions=card.querySelector('.actions');
        comparisonButton(actions,kind,ids,isDemo);
        const remove=document.createElement('button');
        remove.textContent='Kaldır';
        remove.onclick=async()=>{
            if(!confirm('Bu karşılaştırma ve notu silinsin mi?'))return;
            me.comparisons=await api('comparisonRemove',{},{kind,ids,demo:isDemo});
            refreshLibrary();
            savedComparisons();
        };
        actions.append(remove);
        section.append(card);
    }
}
