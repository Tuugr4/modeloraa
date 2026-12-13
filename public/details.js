$('user').onclick=()=>{
    if(me.name){
        modal(`<div class="accountHead"><img src="mark.svg" alt=""><h2>${esc(me.name)}</h2></div>
        <div class="accountLinks"><a href="?library"><strong>${Object.keys(me.saved).length}</strong> Kayıtlı model ↗</a>
        <a href="?datasets=saved"><strong>${Object.keys(me.datasets).length}</strong> Kayıtlı veri seti ↗</a><a href="?library=comparisons"><strong>${Object.keys(me.comparisons).length}</strong> Karşılaştırma ↗</a></div><button id="logout">Çıkış yap</button>`);
        $('logout').onclick=async()=>{await api('logout',{},{});location.reload()};
        return;
    }
    modal(`<div class="accountHead"><img src="mark.svg" alt=""><h2>Modelora hesabı</h2></div><p>Modellerini ve veri setlerini kaydetmek, notlarına tekrar ulaşmak için giriş yap.</p>
        <form id="account"><label>Kullanıcı adı<input required name="name" minlength="3" maxlength="32" autocomplete="username"></label>
        <label>Parola<input required type="password" name="password" minlength="8" autocomplete="current-password"></label>
        <button class="solid" value="login">Giriş yap</button> <button value="register">Kayıt ol</button></form>`);
    $('account').onsubmit=async e=>{
        e.preventDefault();
        await api(e.submitter.value,{},Object.fromEntries(new FormData(e.target)));
        location.reload();
    };
};
async function update(m,body,remove=false){
    me.saved=await api(remove?'remove':'save',{id:m.id},body);
    dialog.close();if(url.has('model'))detail(m);render();notify(remove?'Koleksiyondan kaldırıldı':'Koleksiyona kaydedildi');
}
$('grid').onclick=e=>{
    const action=e.target.closest('button')?.dataset.action;
    if(!action)return;
    const id=e.target.closest('article').dataset.id;
    const m=library?me.saved[id]:items.find(x=>x.id===id);
    if(action==='note')return editResourceNote('model',id);
    if(action==='pick')pick(m);

    if(action==='star'){
        if(me.saved[id]&&!confirm('Kayıt ve varsa notu silinsin mi?'))return;
        update(m,{},!!me.saved[id]);
    }
};
function detail(m){
    const saved=me.saved[m.id]||{};
    const link=new URL(location.href);
    link.search=new URLSearchParams(m.demo?{model:m.id,demo:1}:{model:m.id});
    document.title=m.id+' · Modelora';
    const folders=new Set(Object.values(me.saved).map(x=>x.folder).filter(Boolean));
    $('modelPage').innerHTML=profileHeader(m)+`<div class="profileColumns"><div>
        <section class="facts">
        ${facts(m)}
        </section>
        <div id="stats"></div>
        <h3>Etiketler</h3>
        <div class="meta">${m.tags.slice(0,18).map(t=>`<span class="tag">${esc(t)}</span>`).join('')||'—'}</div>
        <section id="memory"></section>
        <section id="readme"></section>
        </div>${me.name?`<section class="notepad"><h3>Koleksiyon notum</h3><form id="edit">
        <label>Koleksiyon<input list="folders" name="folder" maxlength="45" placeholder="Örn. Türkçe modeller" value="${esc(saved.folder||'')}"></label>
        <datalist id="folders">${[...folders].map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>
        <label>Not<textarea name="note" rows="3" maxlength="1000" placeholder="Bu modeli neden seçtin?">${esc(saved.note||'')}</textarea></label>
        <label>Etiketler<input name="labels" maxlength="80" value="${esc(saved.labels||'')}"></label>
        <label>Puan<select name="rating" id="rating">${options(['Puansız','★','★★','★★★','★★★★','★★★★★'])}</select></label>
        <button class="solid">Kaydet</button></form></section>`:`<section class="modelAside"><h3>Bu modeli incele</h3><a href="?author=${encodeURIComponent(m.id.split('/')[0])}">Yayıncının diğer modelleri ↗</a><a href="?compare=${encodeURIComponent(m.id)}">Başka bir modelle karşılaştır →</a><div id="guestMemory"></div></section>`}</div>`;
    for(const [key,value] of [['copyId',m.id],['shareModel',link.href]])$(key).onclick=async()=>{
        try{await navigator.clipboard.writeText(value);notify('Kopyalandı')}catch{prompt('Kopyala',value)}
    };
    if(!me.name)$('guestMemory').replaceWith($('memory'));
    if(me.name)$('rating').value=saved.rating||0;
    if(me.name)$('edit').onsubmit=e=>{e.preventDefault();update(m,Object.fromEntries(new FormData(e.target)))};
    $('toggle').onclick=()=>pick(m);
    if(me.name)$('favorite').onclick=()=>{
        if(me.saved[m.id]){if(confirm('Modeli ve notunu koleksiyonundan kaldırmak istiyor musun?'))update(m,{},true)}
        else $('edit').requestSubmit();
    };
    addGuideTools(m);
    syncProfile();
    memoryPanel(m);
    if(!m.demo)readme(m.id);
    const box=$('stats');
    if(!m.demo)api('stats',{id:m.id}).then(rows=>{
        if(!rows.length)return;
        box.innerHTML='<h3>Günlük gözlemler</h3>'+rows.map(r=>`<div>${esc(r.day)} · ↓ ${num(r.downloads)} · ♡ ${num(r.likes)}<meter min="0" max="${Math.max(1,...rows.map(x=>x.downloads))}" value="${r.downloads}"></meter></div>`).join('');
    });
}
