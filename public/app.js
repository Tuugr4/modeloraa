'use strict';
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog');
const esc=v=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n==null?'—':n.toLocaleString('tr-TR');
const compact=n=>n==null?'—':new Intl.NumberFormat('tr',{notation:'compact',maximumFractionDigits:1}).format(n).replace(/\sB$/,' bin');
const params=b=>b==null?'':b<1?num(Math.round(b*1000))+'M':num(+b.toFixed(2))+'B';
const tasks={'text-generation':'Metin üretimi','text-to-image':'Görsel üretimi','automatic-speech-recognition':'Konuşmayı yazıya çevirme','feature-extraction':'Vektör çıkarma','translation':'Çeviri','image-classification':'Görsel sınıflandırma','fill-mask':'Boşluk doldurma','text-classification':'Metin sınıflandırma','audio-classification':'Ses sınıflandırma','image-to-text':'Görselden metne'};
const options=(map)=>Object.entries(map).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
const controls=['q','task','lib','lang','sort','format','size','license'];
const url=new URLSearchParams(location.search),demo=url.get('demo')==='1';
let me,items=[],source='',library=false,chosen=JSON.parse(localStorage.selection||'[]'),seq=0;
let timer;
function notify(text){
    const box=$('toast');
    (dialog.open?dialog:document.body).append(box);
    box.textContent=text; box.hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,3200);
}
function modal(html){$('panel').innerHTML=html;dialog.showModal();dialog.scrollTop=0}
async function api(action,query={},body){
    const response=await fetch('api.php?'+new URLSearchParams({action,...query}),body?{
        method:'POST',headers:{'Content-Type':'application/json','X-Token':me.token},body:JSON.stringify(body)
    }:{});
    const value=await response.json();
    if(!response.ok) throw Error(value.error);
    return value;
}
window.addEventListener('unhandledrejection',e=>notify(e.reason.message));
function fillSelect(id,values,label){
    const old=$(id).value;
    $(id).innerHTML=options({'':label,...Object.fromEntries([...new Set(values.filter(Boolean))].map(v=>[v,v]))});
    $(id).value=old; if($(id).selectedIndex<0)$(id).value='';
}
function card(m){
    const [org,name]=m.id.includes('/')?m.id.split('/'):['Hugging Face',m.id];
    const saved=!!me.saved[m.id],selected=chosen.some(x=>x.id===m.id);
    const tags=[tasks[m.task]||m.task,params(m.b),m.license].filter(Boolean);
    return `<article data-id="${esc(m.id)}">
        <div class="row"><span class="avatar" style="--tone:${org.charCodeAt(0)*17%360}">${esc(org[0].toUpperCase())}</span>${esc(org)}
        <button class="push star ${saved?'on':''}" data-action="star" aria-label="Favorileri değiştir" aria-pressed="${saved}">${saved?'★':'☆'}</button></div>
        <button class="name" data-action="detail">${esc(name)}</button>
        <div class="meta">${tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
        ${library && m.note?`<p>${esc(m.note.slice(0,110))}</p>`:''}
        <div class="row bottom"><span title="İndirme">↓ ${compact(m.downloads)}</span><span title="Beğeni">♡ ${compact(m.likes)}</span>
        <button class="push ${selected?'on':''}" data-action="pick">${selected?'✓ Seçildi':'+ Karşılaştır'}</button></div></article>`;
}
function render(){
    const list=library?Object.values(me.saved):items;
    $('title').textContent=library?'Koleksiyonum':'Model kataloğu';
    $('count').textContent=Object.keys(me.saved).length;
    $('explore').classList.toggle('active',!library);
    $('library').classList.toggle('active',library);
    $('folder').hidden=!library;
    fillSelect('folder',list.map(m=>m.folder),'Tüm koleksiyonlar');
    fillSelect('license',list.map(m=>m.license),'Lisans');
    const size=$('size').value;
    const shown=list.filter(m=>{
        if(size && (m.b==null || !(size==='1'?m.b<1:size==='8'?m.b>=1&&m.b<=8:m.b>8)))return false;
        if($('license').value && m.license!==$('license').value)return false;
        if(!library)return true;
        return ['folder','task','lib'].every(k=>!$(k).value||m[k]===$(k).value) &&
            ['lang','format'].every(k=>!$(k).value||m.tags.includes($(k).value)) &&
            [m.id,m.note,m.labels,m.folder].join(' ').toLowerCase().includes($('q').value.toLowerCase());
    });
    if(library){
        const key=({trend:'rank',date:'date'})[$('sort').value]||$('sort').value;
        shown.sort((a,b)=>a[key]<b[key]?1:a[key]>b[key]?-1:0);
    }
    $('source').textContent=shown.length+' model · '+(library?(shown.some(m=>m.demo)?'Örnek veri içerir':'Kayıtlı modeller'):source);
    $('grid').innerHTML=shown.map(card).join('')||`<div class="box empty">${library&&!list.length?'Bir modelin yıldızına dokunarak koleksiyonunu oluştur.':'Eşleşme bulunamadı. Filtreleri sıfırlamayı dene.'}</div>`;
    showTray();
}
async function load(){
    const request=++seq;
    if(library)return render();
    const filters=Object.fromEntries(controls.map(k=>[k,$(k).value]));
    localStorage.filters=JSON.stringify(filters);
    $('grid').innerHTML='<div class="box empty">Modeller yükleniyor…</div>';
    const result=await api('models',{...filters,demo:+demo});
    if(request!==seq)return;
    items=result.items;source=result.source;
    render();
}
function clearFilters(){
    for(const k of [...controls,'folder'])$(k).selectedIndex=0;
    $('q').value='';
}
async function start(){
    $('task').innerHTML=options({'':'Tüm görevler',...tasks});
    const filters=JSON.parse(localStorage.filters||'{}');
    for(const k of controls)if(filters[k] && k!=='license')$(k).value=filters[k];
    $('grid').classList.toggle('list',localStorage.view==='list');
    me=await api('init');
    $('user').textContent=me.name||'Giriş yap';
    $('recent').innerHTML=me.recent.map(v=>`<option value="${esc(v)}"></option>`).join('');
    await load();
    if(filters.license && [...$('license').options].some(o=>o.value===filters.license)){
        $('license').value=filters.license;localStorage.filters=JSON.stringify(filters);render();
    }
    if(url.has('compare'))await openShared();
}
$('search').onsubmit=e=>{e.preventDefault();load()};
for(const k of [...controls.slice(1),'folder'])$(k).onchange=load;
$('reset').onclick=()=>{clearFilters();load()};
$('view').onclick=()=>localStorage.view=$('grid').classList.toggle('list')?'list':'cards';
$('theme').onclick=()=>document.documentElement.dataset.theme=localStorage.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
$('close').onclick=()=>dialog.close();
$('library').onclick=()=>{library=true;clearFilters();load()};
$('explore').onclick=()=>{library=false;clearFilters();load()};
document.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='k'&&!dialog.open){e.preventDefault();$('q').focus()}};
$('help').onclick=()=>modal(`<h2>Model rehberi</h2><p>Görev, modelin ne yaptığını gösterir. Kütüphane, onu kullanmak için gereken yazılım aracıdır. Lisans için modelin kaynak sayfasını incele.</p><p>M milyon, B milyar parametre demektir. Daha fazla parametre veya indirme daha yüksek kaliteyi garanti etmez.</p><p>Arama en fazla 48 sonuç getirir. Boyut ve lisans bu grup içinde süzülür. Eksik alanlar çizgiyle gösterilir. Demo istatistikleri ve etiketleri örnek amaçlıdır.</p>`);
