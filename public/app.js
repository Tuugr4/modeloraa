'use strict';
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog');
const esc=v=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n==null?'—':n.toLocaleString('tr-TR');
const compact=n=>n==null?'—':new Intl.NumberFormat('tr',{notation:'compact',maximumFractionDigits:1}).format(n).replace(/\sB$/,' bin');
const params=b=>b==null?'':b<1?num(Math.round(b*1000))+'M':num(+b.toFixed(2))+'B';
const tasks={'object-detection':'Nesne tespiti','summarization':'Özetleme','image-text-to-text':'Görsel ve metin','text-generation':'Metin üretimi','text-to-image':'Görsel üretimi','automatic-speech-recognition':'Konuşmayı yazıya çevirme','feature-extraction':'Vektör çıkarma','translation':'Çeviri','image-classification':'Görsel sınıflandırma','fill-mask':'Boşluk doldurma','text-classification':'Metin sınıflandırma','audio-classification':'Ses sınıflandırma','image-to-text':'Görselden metne'};
const options=(map)=>Object.entries(map).map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
const controls=['q','task','lib','lang','sort','format','size','license'];
const url=new URLSearchParams(location.search),demo=url.get('demo')==='1';
const home=document.body.classList.contains('home');
let me,items=[],source='',library=false,chosen=JSON.parse(localStorage.selection||'[]').filter(x=>!!x.demo===demo),seq=0;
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
    const raw=await response.text();
    if(raw.trim().startsWith('<'))throw Error('Sunucu yanıtı okunamadı.');
    const value=JSON.parse(raw);
    if(!response.ok) throw Error(value.error);
    if(action==='models' && value.retry){
        try{
            const endpoint=new URL(value.retry);
            if(endpoint.origin!=='https://huggingface.co'||endpoint.pathname!=='/api/models' && endpoint.pathname!=='/api/models/'+query.exact)throw Error();
            const res=await fetch(endpoint,{credentials:'omit',signal:AbortSignal.timeout(9000)});
            if(!res.ok)throw Error('HTTP '+res.status);
            const payload=await res.json();
            const rows=Array.isArray(payload)?payload:[payload];
            const page=await api('browser',{}, {rows:rows.map(m=>({...m,tags:m.tags?.slice(0,120),safetensors:{total:m.safetensors?.total}}))});
            page.next=nextCursor(res);return page;
        }catch(error){
            value.offline=true;
        }
    }
    return value;
}
window.addEventListener('unhandledrejection',e=>notify(e.reason.message));
function fillSelect(id,values,label){
    const old=$(id).value;
    $(id).innerHTML=options({'':label,...Object.fromEntries([...new Set(values.filter(Boolean))].map(v=>[v,v]))});
    $(id).value=old; if($(id).selectedIndex<0)$(id).value='';
}
const icons={
  theme:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  view:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 5h18M3 12h18M3 19h18',
  save:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17 6 21Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  heart:'M12 21 4 13C-3 5 7 0 12 7 17 0 27 5 20 13Z',
  plus:'M12 5v14M5 12h14',check:'M4 12l5 5L20 6',
  text:'M4 7V4h16v3M12 4v16M8 20h8',
  image:'M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M16 8h.5',
  sound:'M3 10v4M7 6v12M12 3v18M17 7v10M21 10v4',
  vector:'M5 5h14L12 19zM3 3h4v4H3zM17 3h4v4h-4zM10 17h4v4h-4z',
  lang:'M3 6h12M9 3v3M5 9l6 7M13 6Q12 13 3 17M12 21l5-12 5 12M14 17h6',
  scan:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 12h8',
  dots:'M4 12h1M11 12h1M18 12h1'
};
function icon(key){return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>'}
function avatar(org){
    let seed=17;
    for(const c of org)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
    const hue=seed%360;
    let tiles='';
    for(let y=0;y<7;y++)for(let x=0;x<4;x++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        if(seed%100<43)continue;
        for(const col of new Set([x,6-x]))tiles+='<rect x="'+col+'" y="'+y+'" width="1" height="1" opacity="'+(seed%3===0?.53:1)+'"/>';
    }
    return '<svg class="avatar" aria-hidden="true" viewBox="-2 -2 11 11" style="--tone:'+hue+'">'+tiles+'</svg>';
}
function syncControls(){
    for(const el of $('tasks').children)el.classList.toggle('active',el.dataset.task===$('task').value);
    $('view').innerHTML=icon($('grid').classList.contains('list')?'view':'list');
    $('reset').hidden=!controls.some(k=>$(k).value && k!=='sort')&&!$('folder').value;
}
function card(m){
    const [org,name]=m.id.includes('/')?m.id.split('/'):['Hugging Face',m.id];
    const saved=!!me.saved[m.id],selected=chosen.some(x=>x.id===m.id);
    const task=tasks[m.task]||m.task||'—';
    return '<article data-id="'+esc(m.id)+'">'+avatar(m.id)+
        '<div class="identity">'+publisherLink(m)+'<a class="name" href="'+modelHref(m)+'">'+esc(name)+'</a>'+
        (library?'<button class="editNote" data-action="note">'+(m.note?'Notu düzenle':'Not ekle')+'</button>':'')+
        (library && m.note?'<p>'+esc(m.note.slice(0,110))+'</p>':'')+'</div>'+
        '<div class="metadata"><span>'+esc(task)+'</span><span>'+esc([params(m.b),m.license].filter(Boolean).join(' · ')||'—')+'</span></div>'+
        '<div class="metric" title="İndirme">'+icon('download')+compact(m.downloads)+'</div>'+
        '<div class="metric" title="Beğeni">'+icon('heart')+compact(m.likes)+'</div>'+
        '<div class="tools">'+(me.name?'<button class="star" data-action="star" aria-label="Favorileri değiştir" title="Kaydet" aria-pressed="'+saved+'">'+icon('save')+'</button>':'')+
        '<button data-action="pick" aria-label="Karşılaştırmaya ekle veya çıkar" title="Karşılaştır" aria-pressed="'+selected+'">'+icon(selected?'check':'plus')+'</button></div></article>';
}
function render(){
    if(url.has('model')){showTray();syncProfile();return}
    const list=library?Object.values(me.saved):items;
    $('title').textContent=authorPage?'Yayımlanan modeller':home?'Trendler':library?'Koleksiyonum':'Modeller';
    refreshLibrary();
    $('explore').classList.toggle('active',!library&&!home);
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
    $('source').textContent=(home||!library?'':shown.length+' · ')+(library?(shown.some(m=>m.demo)?'Örnek veri içerir':'Kayıtlı modeller'):source);
    $('grid').innerHTML=(home?shown.slice(0,6):shown).map(card).join('')||`<div class="box empty">${library&&!list.length?'<h2>İlk modelini seç</h2><p>Model kartındaki yer imiyle koleksiyonuna ekle. Ardından not yazabilir, puan verebilir ve modelleri klasörlere ayırabilirsin.</p><a class="button" href="?models">Modelleri keşfet →</a>':'Eşleşme bulunamadı. Filtreleri sıfırlamayı dene.'}</div>`;
    syncControls();showTray();
}
let cursors=[''],pageIndex=0;
async function load(move=0){
    if(typeof move!=='number')move=0;
    const target=move?pageIndex+move:0;
    const cursor=move?cursors[target]:'';
    $('pages').innerHTML='';
    const request=++seq;
    if(library)return render();
    const filters=Object.fromEntries(controls.map(k=>[k,$(k).value]));
    if(!home&&!authorPage&&!url.has('model')&&!url.has('compare')){
        const {q,...preferences}=filters;
        localStorage.filters=JSON.stringify(preferences);
    }
    $('grid').innerHTML='<div class="box empty">Modeller yükleniyor…</div>';
    const result=await api('models',{...filters,cursor,demo:+demo,author:authorPage||''});
    if(request!==seq)return;
    if(!move)cursors=[''];
    pageIndex=target;
    if(result.next)cursors[target+1]=result.next;
    items=result.items;source=result.source;
    if(!home&&!demo){
        pager($('pages'),target,result.next,dir=>{load(dir);$('search').scrollIntoView({block:'start'})});
    }
    render();
    if(result.offline){
        $('grid').innerHTML='<div class="empty">Hugging Face bağlantısı kurulamadı.<br><button id="retry">Tekrar dene</button> <a class="button" href="?demo=1&models">Demo verilerini aç</a></div>';
        $('retry').onclick=load;
    }
}
function clearFilters(){
    for(const k of [...controls,'folder'])$(k).selectedIndex=0;
    $('q').value='';
}
async function start(){
    $('task').innerHTML=options({'':'Tüm görevler',...tasks});
    $('theme').innerHTML=icon('theme');
    const symbols=['view','scan','text','image','text','image','sound','vector','lang','scan','dots','text','sound','image'];
    $('tasks').innerHTML=Object.entries({'':'Tümü',...tasks}).map(([v,label],i)=>'<button data-task="'+v+'">'+icon(symbols[i])+'<span>'+esc(label)+'</span></button>').join('');
    $('tasks').onclick=e=>{
        const button=e.target.closest('button');
        if(button){$('task').value=button.dataset.task;syncControls();load()}
    };
    me=await api('init');
    $('library').hidden=!me.name;
    if(!me.name && (url.has('library') || url.get('datasets')==='saved')){
        location.replace(url.has('library')?'?models'+(demo?'&demo=1':''):'?datasets');
        return;
    }
    const filters=home||authorPage||url.has('model')||url.has('library')||url.has('compare')?{}:url.has('q')?{q:url.get('q')}:JSON.parse(localStorage.filters||'{}');
    library=url.has('library');
    if(!url.has('q'))delete filters.q;
    if(url.has('model'))filters.q=url.get('model');
    for(const k of controls)if(filters[k] && k!=='license')$(k).value=filters[k];
    $('grid').classList.toggle('list',home||localStorage.view!=='cards');

    $('user').textContent=me.name||'Giriş yap';
    $('recent').innerHTML=me.recent.map(v=>`<option value="${esc(v)}"></option>`).join('');
    refreshLibrary();
    if(library||url.get('datasets')==='saved')openLibraryTabs();
    if(url.get('library')==='comparisons')return savedComparisons();
    if(url.has('guide'))return openGuide();
    if(url.has('compare'))return openShared();
    if(url.has('model'))return modelPage(url.get('model'));
    if(url.has('dataset')||url.has('datasets'))return dataApp();
    if(authorPage){
        publisherPage(authorPage);
        if(profileTabs())return;
    }
    await load();
    if(!home && filters.license && [...$('license').options].some(o=>o.value===filters.license)){
        $('license').value=filters.license;localStorage.filters=JSON.stringify(filters);render();
    }


}
$('search').onsubmit=e=>{e.preventDefault();load()};
for(const k of [...controls.slice(1),'folder'])$(k).onchange=load;
$('reset').onclick=()=>{clearFilters();load()};
$('view').onclick=()=>{localStorage.view=$('grid').classList.toggle('list')?'list':'cards';syncControls()};
$('theme').onclick=()=>document.documentElement.dataset.theme=localStorage.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
$('close').onclick=()=>dialog.close();
$('library').onclick=()=>goTo({library:1});
$('explore').onclick=$('all').onclick=()=>goTo({models:1});
document.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='k'&&!dialog.open){e.preventDefault();if($('dsQuery'))$('dsQuery').focus();else if(!home&&document.querySelector('main').hidden)goTo({models:1});else $(home?'query':'q').focus()}};
$('help').onclick=()=>modal(`<h2>Model rehberi</h2><p>Görev, modelin ne yaptığını gösterir. Kütüphane, onu kullanmak için gereken yazılım aracıdır. Lisans için modelin kaynak sayfasını incele.</p><p>M milyon, B milyar parametre demektir. Daha fazla parametre veya indirme daha yüksek kaliteyi garanti etmez.</p><p>Boyut ve lisans filtreleri açık sayfadaki modellere uygulanır. Eksik alanlar çizgiyle gösterilir. Demo istatistikleri ve etiketleri örnek amaçlıdır.</p>`);

function goTo(query){
    if(demo)query.demo=1;
    location.search=new URLSearchParams(query);
}
$('entry').onsubmit=e=>{e.preventDefault();goTo({q:$('query').value.trim()})};
$('quick').innerHTML=['Qwen','Llama','Whisper','Gemma'].map(v=>'<button>'+v+'</button>').join('');
$('quick').onclick=e=>{if(e.target.tagName==='BUTTON')goTo({q:e.target.textContent})};
