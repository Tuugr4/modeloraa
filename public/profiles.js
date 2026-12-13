const authorPage=url.get('author');
let currentModel;
function modelHref(m){
    return '?'+new URLSearchParams(m.demo?{model:m.id,demo:1}:{model:m.id});
}
function publisherLink(m){
    if(!m.id.includes('/'))return '<span>Hugging Face</span>';
    const owner=m.id.split('/')[0];
    return `<a class="owner" href="?author=${encodeURIComponent(owner)}${m.demo?'&demo=1':''}">${esc(owner)}</a>`;
}
function profileHeader(m){
    return `<div class="crumb"><a href="?models${m.demo?'&demo=1':''}">Modeller</a> / ${publisherLink(m)} / ${esc(m.id.split('/').pop())}</div>
        <header class="banner">
            <div class="profile">${avatar(m.id)}<div>${publisherLink(m)}<h1>${esc(m.id.split('/').pop())}</h1></div></div>
            <div class="actions">${me.name?'<button id="favorite"></button>':''}<button id="toggle"></button><a class="button" target="_blank" rel="noopener" href="https://huggingface.co/${esc(m.id)}">Hugging Face ↗</a></div>
        </header>
        <div class="repoid"><code>${esc(m.id)}</code><button id="copyId">Kimliği kopyala</button><button id="shareModel">Bağlantıyı kopyala</button></div>
        <div class="modelNumbers">${numbers([['İndirme',num(m.downloads)],['Beğeni',num(m.likes)],['Parametre',params(m.b)||'—'],['Güncellendi',dateText(m.date)]])}</div>
        ${m.demo?'<p>Demo · örnek veriler</p>':''}`;
}
function dateText(value){
    const date=new Date(value||'');
    return isNaN(date)?'—':date.toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'});
}
function numbers(pairs){
    return pairs.map(([label,value])=>`<div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
}
function facts(m){
    return [['Görev',tasks[m.task]||m.task],['Kütüphane',m.lib],['Lisans',m.license],['Oluşturuldu',dateText(m.created)],['Sürüm',m.sha?.slice(0,10)]]
        .map(([key,value])=>`<div><span>${key}</span><strong>${esc(value)}</strong></div>`).join('');
}
function syncProfile(){
    if(!currentModel||!$('toggle'))return;
    const selected=chosen.some(x=>x.id===currentModel.id);
    $('toggle').textContent=selected?'Karşılaştırmadan çıkar':'+ Karşılaştır';
    if(!me.name)return;
    $('favorite').textContent=me.saved[currentModel.id]?'Kaydedildi ✓':'Kaydet';
    $('favorite').className=me.saved[currentModel.id]?'on':'solid';
    refreshLibrary();
}
async function modelPage(id){
    document.querySelector('main').hidden=true;
    const page=$('modelPage');
    page.hidden=false;
    page.innerHTML='<p>Model yükleniyor…</p>';
    try{
        const result=await api('models',{exact:id,demo:+demo});
        currentModel=result.items.find(m=>m.id===id)||me.saved[id];
        if(!currentModel)throw Error();
        detail(currentModel);
        if(!result.items.length)page.insertAdjacentHTML('afterbegin','<p>Çevrimdışı kayıt</p>');
        showTray();
    }catch{
        page.innerHTML='<p>Model bulunamadı veya bağlantı kurulamadı.</p><a class="button" href="?models">Modellere dön</a>';
    }
}
async function publisherPage(name){
    const container=$('publisher');
    container.hidden=false;
    document.title=name+' · Modelora';
    $('q').placeholder='Bu profilde model ara';
    function display(info={},kind=''){
        const picture=typeof info.avatarUrl==='string' && /^https:\/\/(?:[\w-]+\.)*(?:huggingface\.co|hf\.co)\//.test(info.avatarUrl)?info.avatarUrl:null;
        const metrics=[['Model',info.numModels],['Takipçi',info.numFollowers],['Veri seti',info.numDatasets],['Space',info.numSpaces]].filter(([,v])=>Number.isFinite(v));
        container.innerHTML=`<header class="banner">
            <div class="profile">${avatar(name)}<div><span>${esc(kind)}</span><h1>${esc(info.fullname||info.fullName||name)}</h1><p>@${esc(name)}</p></div></div>
            <a class="button" href="https://huggingface.co/${encodeURIComponent(name)}" target="_blank" rel="noopener">Hugging Face ↗</a></header>
            ${info.bio?'<p class="bio">'+esc(info.bio)+'</p>':''}
            ${metrics.length?'<div class="modelNumbers">'+numbers(metrics.map(([k,v])=>[k,num(v)]))+'</div>':''}`;
        if(picture){
            const image=new Image();
            image.className='avatar';image.alt='';image.referrerPolicy='no-referrer';
            image.onload=()=>container.querySelector('.avatar').replaceWith(image);
            image.src=picture;
        }
    }
    display();
    if(!demo)container.classList.add('pending');
    if(demo||!/^[-\w.]+$/.test(name)||name.includes('..'))return;
    for(const [path,kind] of [['organizations','Kuruluş'],['users','Kişi']]){
        try{
            const response=await fetch('https://huggingface.co/api/'+path+'/'+encodeURIComponent(name)+'/overview',{credentials:'omit',signal:AbortSignal.timeout(4500)});
            if(!response.ok)continue;
            const info=await response.json();
            if(!info.name&&!info.fullname&&!info.fullName&&!info.user)continue;
            container.classList.remove('pending');
            display(info,kind);
            return;
        }catch{}
    }
    container.classList.remove('pending');
}
