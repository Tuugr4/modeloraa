$('user').onclick=()=>{
    if(me.name){
        modal(`<h2>${esc(me.name)}</h2><p>${Object.keys(me.saved).length} kayıtlı model</p><button id="logout">Çıkış yap</button>`);
        $('logout').onclick=async()=>{await api('logout',{},{});location.reload()};
        return;
    }
    modal(`<h2>Modelora hesabı</h2><p>Yerel hesabın ve misafir koleksiyonun ayrı tutulur. Çıkış yaptığında misafir kayıtlarına dönersin.</p>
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
    dialog.close();render();notify(remove?'Koleksiyondan kaldırıldı':'Koleksiyona kaydedildi');
}
$('grid').onclick=e=>{
    const action=e.target.closest('button')?.dataset.action;
    if(!action)return;
    const id=e.target.closest('article').dataset.id;
    const m=library?me.saved[id]:items.find(x=>x.id===id);
    if(action==='pick')pick(m);
    if(action==='detail')detail(m);
    if(action==='star'){
        if(me.saved[id]&&!confirm('Kayıt ve varsa notu silinsin mi?'))return;
        update(m,{},!!me.saved[id]);
    }
};
function detail(m){
    const saved=me.saved[m.id]||{};
    const link=new URL(location.href);
    link.search=new URLSearchParams(m.demo?{model:m.id,demo:1}:{model:m.id});
    if(!url.has('model'))history.replaceState(null,'',link);
    document.title=m.id+' · Modelora';
    dialog.onclose=()=>{
        dialog.onclose=null;document.title='Modelora';
        if(url.has('model')){clearFilters();history.replaceState(null,'',demo?'?models&demo=1':'?models');url.delete('model');load()}
        else history.replaceState(null,'',location.pathname+(url.size?'?'+url:''));
    };
    const folders=new Set(Object.values(me.saved).map(x=>x.folder).filter(Boolean));
    modal(`${m.demo?'<p>Örnek veri</p>':''}<section class="profile">${avatar(m.id)}<div><span>${esc(m.id.split('/')[0])}</span><h2>${esc(m.id.split('/').pop())}</h2></div></section>
        <div class="repoid"><code>${esc(m.id)}</code><button id="copyId">Kimliği kopyala</button><button id="shareModel">Bağlantı</button></div>
        <p>${esc(tasks[m.task]||m.task)} · ${esc(m.lib)} · ${esc(m.license)} · ${params(m.b)||'Boyut bilinmiyor'}</p>
        <div class="row">↓ ${num(m.downloads)} indirme · ♡ ${num(m.likes)} beğeni · ${esc(m.date?.slice(0,10))}</div>
        <div class="actions"><a class="button" target="_blank" rel="noopener" href="https://huggingface.co/${esc(m.id)}">Model sayfası ↗</a>
        <button id="toggle">${chosen.some(x=>x.id===m.id)?'Karşılaştırmadan çıkar':'Karşılaştırmaya ekle'}</button></div>
        <div class="meta">${m.tags.slice(0,10).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
        <div id="stats"></div>
        <h3>VRAM hesaplayıcı</h3>
        <div class="box"><div class="row"><label>Parametre (milyar)<input type="number" id="billions" min="0" step="any" value="${m.b??''}"></label>
        <label>Hassasiyet<select id="bits">${options({4:'INT4',8:'INT8',16:'FP16',32:'FP32'})}</select></label>
        <label>VRAM (GB)<input id="vram" type="number" min="1" value="8"></label></div>
        <strong id="estimate"></strong><p>Yalnızca ağırlıklar için teorik alt sınır. Önbellek, çalışma alanı ve format ek bellek gerektirir.</p></div>
        <h3>Koleksiyon notum</h3><form id="edit">
        <label>Koleksiyon<input list="folders" name="folder" maxlength="45" placeholder="Örn. Türkçe modeller" value="${esc(saved.folder||'')}"></label>
        <datalist id="folders">${[...folders].map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist>
        <label>Not<textarea name="note" rows="3" maxlength="1000" placeholder="Bu modeli neden seçtin?">${esc(saved.note||'')}</textarea></label>
        <label>Etiketler<input name="labels" maxlength="80" value="${esc(saved.labels||'')}"></label>
        <label>Puan<select name="rating" id="rating">${options(['Puansız','★','★★','★★★','★★★★','★★★★★'])}</select></label>
        <button class="solid">Kaydet</button></form>`);
    for(const [key,value] of [['copyId',m.id],['shareModel',link.href]])$(key).onclick=async()=>{
        try{await navigator.clipboard.writeText(value);notify('Kopyalandı')}catch{prompt('Kopyala',value)}
    };
    $('rating').value=saved.rating||0;
    $('edit').onsubmit=e=>{e.preventDefault();update(m,Object.fromEntries(new FormData(e.target)))};
    $('toggle').onclick=()=>{dialog.close();pick(m)};
    function calculate(){
        const min=$('billions').value*$('bits').value/8;
        $('estimate').textContent=min>0 && +$('vram').value>0?num(+min.toFixed(3))+' GB · '+(min>+$('vram').value?'Ağırlıklar sığmıyor':'Ağırlıklar sınır içinde'):'Parametre ve VRAM değerini gir.';
    }
    $('bits').value=16;
    for(const k of ['bits','billions','vram'])$(k).oninput=calculate;
    calculate();
    const box=$('stats');
    if(!m.demo)api('stats',{id:m.id}).then(rows=>{
        if(!rows.length)return;
        box.innerHTML='<h3>Günlük gözlemler</h3>'+rows.map(r=>`<div>${esc(r.day)} · ↓ ${num(r.downloads)} · ♡ ${num(r.likes)}<meter min="0" max="${Math.max(1,...rows.map(x=>x.downloads))}" value="${r.downloads}"></meter></div>`).join('');
    });
}
