const hf='https://huggingface.co';
function nextCursor(response){
    const link=response.headers.get('link')?.match(/<([^>]+)>;\s*rel="?next/i);
    return link?new URL(link[1],hf).searchParams.get('cursor'):null;
}
function pager(box,index,next,select){
    box.innerHTML='';
    if(!index&&!next)return;
    box.innerHTML=`<button ${index?'':'disabled'}>← Önceki</button><span>Sayfa ${index+1}</span><button ${next?'':'disabled'}>Sonraki →</button>`;
    box.firstElementChild.onclick=()=>select(-1);
    box.lastElementChild.onclick=()=>select(1);
}
async function hubGet(path){
    const res=await fetch(hf+path,{credentials:'omit',signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error(String(res.status));
    return res;
}
function profileTabs(){
    if(demo)return false;
    const tab=url.get('tab')||'models';
    $('sections').hidden=false;
    $('sections').innerHTML=Object.entries({models:'Modeller',datasets:'Veri setleri',collections:'Koleksiyonlar'}).map(([key,label])=>
        `<a href="?author=${encodeURIComponent(authorPage)}&tab=${key}" class="${key===tab?'selected':''}">${label}</a>`).join('');
    if(!['datasets','collections'].includes(tab))return false;
    document.querySelector('main').hidden=true;
    $('resources').hidden=false;
    $('count').textContent=Object.keys(me.saved).length;
    showTray();
    if(tab==='collections' && url.has('collection'))collectionPage(url.get('collection'));
    else resourceList(tab);
    return true;
}
function resourceRow(type,id,description='',extra=''){
    const target=type==='model'?'?model='+encodeURIComponent(id):type==='dataset'?'?dataset='+encodeURIComponent(id):
        type==='paper'?hf+'/papers/'+encodeURIComponent(id):type==='collection'?'?'+new URLSearchParams({author:authorPage,tab:'collections',collection:id}):hf+'/spaces/'+encodeURI(id);
    const label={model:'Model',dataset:'Veri seti',collection:'Koleksiyon',space:'Space',paper:'Makale'}[type]||type;
    return `<a class="resourceRow" href="${esc(target)}">${avatar(id)}<div><span>${esc(label)}</span><strong>${esc(description||id)}</strong></div><small>${esc(extra)}</small><b>↗</b></a>`;
}
async function resourceList(type,index=0,cursors=['']){
    const panel=$('resources'),sets=type==='datasets';
    panel.innerHTML='<p>Yükleniyor…</p>';
    try{
        const query=new URLSearchParams(sets?{author:authorPage,limit:24,sort:'downloads',direction:-1}:{owner:authorPage,limit:24});
        if(index)query.set('cursor',cursors[index]);
        const res=await hubGet('/api/'+type+'?'+query);
        const rows=await res.json();
        panel.innerHTML=rows.map(row=>sets?resourceRow('dataset',row.id,'','↓ '+num(row.downloads)+'  ·  ♡ '+num(row.likes)):
            resourceRow('collection',row.slug,row.title,row.description||'')).join('')||
            '<p>Bu profilde herkese açık '+(sets?'veri seti':'koleksiyon')+' bulunamadı.</p>';
        const pages=document.createElement('div');
        panel.append(pages);pages.className='pager';
        cursors[index+1]=nextCursor(res);
        pager(pages,index,cursors[index+1],d=>{resourceList(type,index+d,cursors);$('sections').scrollIntoView()});
    }catch{panel.innerHTML='<p>Liste yüklenemedi. <button onclick="location.reload()">Tekrar dene</button></p>'}
}
function safePath(id){
    if(!id||id.includes('..')||!/^[-\w.]+(?:\/[-\w.]+)?$/.test(id))throw Error();
    return id;
}
async function collectionPage(slug){
    const panel=$('resources');
    panel.innerHTML='<p>Koleksiyon yükleniyor…</p>';
    try{
        const data=await (await hubGet('/api/collections/'+safePath(slug))).json();
        panel.innerHTML=`<h2>${esc(data.title)}</h2><p>${esc(data.description||'')}</p>`+
            data.items.map(x=>resourceRow(x.type,x.id||x.itemId,'',x.note?.text||'')).join('');
    }catch{panel.innerHTML='<p>Koleksiyon yüklenemedi.</p>'}
}
async function datasetPage(id){
    document.querySelector('main').hidden=true;
    const panel=$('resources');
    panel.hidden=false;
    panel.innerHTML='<p>Veri seti yükleniyor…</p>';
    $('count').textContent=Object.keys(me.saved).length;
    try{
        const d=await (await hubGet('/api/datasets/'+safePath(id))).json();
        document.title=id+' · Modelora';
        panel.innerHTML=`<header class="banner"><div class="profile">${avatar(id)}<div>${publisherLink({id})}<h1>${esc(id.split('/').pop())}</h1></div></div>
        <a class="button" href="${hf}/datasets/${esc(id)}" target="_blank" rel="noopener">Hugging Face ↗</a></header>
        <div class="modelNumbers">${numbers([['İndirme',num(d.downloads)],['Beğeni',num(d.likes)],['Güncellendi',dateText(d.lastModified)]])}</div>
        <section id="readme"></section>`;
        readme('datasets/'+id);
    }catch{panel.innerHTML='<p>Veri seti yüklenemedi.</p>'}
}
