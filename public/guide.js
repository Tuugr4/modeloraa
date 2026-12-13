const projects=[
    ['text-generation','text','Sohbet asistanı','Sık sorulan soruları yanıtla','Bir soru listesi hazırla. Yanıtları doğruluk ve üslup açısından kontrol et.'],
    ['automatic-speech-recognition','sound','Ders kaydını yazıya çevir','Ses dosyasından metin çıkar','Kısa bir ses kaydını elle yazdığın metinle karşılaştır.'],
    ['text-classification','list','Yorum analizi','Olumlu ve olumsuz yorumları ayır','Etiketlerinde duygu sınıfları bulunan bir model seç. Karışık yorumlarla dene.'],
    ['image-classification','image','Fotoğraf sınıflandırma','Fotoğraftaki nesnenin türünü bul','Modelin tanıdığı sınıfları incele. Farklı ışıklarda çekilmiş fotoğraflar dene.'],
    ['translation','lang','Çeviri aracı','Cümleleri başka bir dile çevir','Kaynak ve hedef dil yönünü model kartından doğrula. Özel isimlerle dene.'],
    ['feature-extraction','vector','Belge içinde arama','Benzer anlamlı paragrafları bul','Metni paragraflara ayır. Soru ve paragrafların vektörlerini karşılaştır.'],
    ['text-to-image','image','Görsel tasarım','Metinden afiş ve illüstrasyon üret','Aynı sahneyi farklı komutlarla üret. Kompozisyon ve ayrıntıları karşılaştır.'],
    ['object-detection','scan','Nesne tespiti','Görüntüdeki nesneleri konumlandır','Örnek bir fotoğrafta bulunan kutuları gerçek nesnelerle karşılaştır.'],
    ['summarization','text','Haber özeti','Uzun metni kısa bir özete dönüştür','Özetteki adları, tarihleri ve sayıları kaynak metinden doğrula.']
];
const guide=$('guide');
$('guideNav').onclick=$('guideStart').onclick=()=>goTo({guide:1});
const guideFields={
    language:['İçerik dili',{'':'Fark etmez',tr:'Türkçe',en:'İngilizce',multi:'Çok dilli'}],
    device:['Çalışma ortamı',{cpu:'Sadece işlemci',gpu:'NVIDIA ekran kartı',cloud:'Bulut / API'}],
    ram:['Kullanılabilir RAM (GB)',null],
    vram:['Ekran kartı belleği (GB)',null],
    level:['Deneyimin',{new:'Başlangıç',mid:'Orta',advanced:'İleri'}],
    priority:['Önceliğin',{easy:'Kolay kurulum',small:'Düşük bellek',popular:'Yaygın kullanım'}],
    commercial:['Kullanım amacı',{study:'Öğrenme / kişisel',business:'Ticari proje'}]
};
const glossary=`<details class="terms"><summary>Teknik terimler</summary><dl>${[
    ['RAM / VRAM','İşlemcinin kullandığı sistem belleği ve ekran kartının kendi belleği.'],
    ['Parametre','Modelin öğrendiği sayısal değer. 1B yaklaşık bir milyar parametredir.'],
    ['FP16 / FP32','Her ağırlığın 2 veya 4 baytla saklandığı sayı biçimleri.'],
    ['Kuantizasyon','Ağırlıkları daha az bitle saklayarak bellek ihtiyacını azaltma işlemi.'],
    ['GGUF','Özellikle llama.cpp ile yerel çalıştırmada kullanılan model dosyası biçimi.'],
    ['Token / bağlam','Modelin işlediği metin parçaları ve tek seferde kullanabildiği parça sayısı.'],
    ['Fine-tuning','Hazır bir modeli belirli bir görev için ek örneklerle eğitme.']
].map(([term,meaning])=>`<dt>${term}</dt><dd>${meaning}</dd>`).join('')}</dl></details>`;

function openGuide(){
    document.querySelector('main').hidden=true;
    $('explore').classList.remove('active');
    $('guideNav').classList.add('active');
    document.title='Projem için model bul · Modelora';
    guide.hidden=false;
    const selected=projects.find(([task])=>task===url.get('task'));
    const settings={};
    for(const [key,[,choices]] of Object.entries(guideFields)){
        const value=url.get(key);
        settings[key]=choices ? (Object.hasOwn(choices,value)?value:Object.keys(choices)[0])
            : (Number.isInteger(+value)&&+value>0&&+value<=1024?+value:key==='ram'?16:8);
    }
    const requestedStep=Number(url.get('guide'));
    const step=selected && [2,3].includes(requestedStep)?requestedStep:1;
    const titles=['Ne geliştirmek istiyorsun?','Projen nerede çalışacak?',selected?.[2]];
    guide.innerHTML=`<div class="steps">${['Proje','Gereksinimler','Öneriler'].map((label,i)=>
        `<button data-step="${i+1}" ${i+1>=step?'disabled':''} class="${i+1===step?'current':''}">${label}</button>`).join('')}</div>
        <h1>${titles[step-1]}</h1><div id="guideBody"></div>${glossary}`;
    const body=$('guideBody');
    function backToProjects(){
        const needs=$('needs');
        const current=needs?Object.fromEntries(new FormData(needs)):settings;
        goTo({...settings,...current,guide:1});
    }
    guide.querySelector('[data-step="1"]').onclick=backToProjects;
    if(step===3)guide.querySelector('[data-step="2"]').onclick=()=>goTo({...settings,task:selected[0],guide:2});
    if(step===1){
        body.innerHTML=`<div class="ideas">${projects.map(([task,symbol,name,goal])=>
            `<button data-project="${task}">${icon(symbol)}<strong>${name}</strong><span>${goal}</span></button>`).join('')}</div>`;
        body.querySelectorAll('button').forEach(b=>b.onclick=()=>goTo({...settings,guide:2,task:b.dataset.project}));
        return;
    }
    if(step===3)return recommend(selected,settings);
    body.innerHTML=`<div class="guideLayout"><section class="brief">${icon(selected[1])}<h2>${selected[2]}</h2><p>${selected[4]}</p>
        <a href="?datasets&task=${selected[0]}">İlgili veri setlerini incele ↗</a></section>
        <form id="needs">${Object.entries(guideFields).map(([key,[label,choices]])=>`<label>${label}
        ${choices?`<select name="${key}">${options(choices)}</select>`:`<input type="number" name="${key}" min="1" max="1024" required>`}</label>`).join('')}
        <button type="button" id="backToProjects">← Proje seçimine dön</button>
        <button class="solid">Uygun modelleri bul →</button></form></div>`;
    $('backToProjects').onclick=backToProjects;
    const form=$('needs');
    for(const [key,value] of Object.entries(settings))form.elements[key].value=value;
    function hardware(){
        for(const key of ['ram','vram']){
            const input=form.elements[key];
            input.disabled=form.elements.device.value!==(key==='ram'?'cpu':'gpu');
            input.parentElement.hidden=input.disabled;
        }
    }
    form.elements.device.onchange=hardware;
    hardware();
    form.onsubmit=e=>{
        e.preventDefault();
        goTo({guide:3,task:selected[0],...Object.fromEntries(new FormData(form))});
    };
}

// Yayıncı kartlarındaki çok dilli sohbet desteği yalnızca bu tam kimlikler için geçerli.
const chatCards=new Set([
    'Qwen/Qwen3-1.7B','Qwen/Qwen3-0.6B',
    'Qwen/Qwen2.5-1.5B-Instruct','Qwen/Qwen2.5-0.5B-Instruct'
]);
const languageCodes=new Set('tr en de fr es it pt zh ja ko ru ar hi nl pl vi th id fa uk sv el he bn az'.split(' '));

function standalone(m){
    const test=/(?:^|[/_.-])(?:internal[-_]testing|test(?:ing)?|tiny[-_]?random|random|dummy|mock|fixture|untrained|unit[-_]?test)(?:$|[/_.-])/i;
    const addon=/(?:^|[/_.:-])(?:controlnet|control[-_]net|adapter|ip[-_]adapter|lora|lycoris|textual[-_]inversion|vae|unet|refiner|peft)(?:$|[/_.:-])/i;
    return !test.test(m.id) && !addon.test(m.id) &&
        !m.tags?.some(t=>test.test(t)||addon.test(t));
}
const imageMinimum={StableDiffusionPipeline:8,LatentConsistencyModelPipeline:8,StableDiffusionXLPipeline:12,FluxPipeline:40};
function imagePipeline(m){
    if(!standalone(m)||m.lib!=='diffusers'||!(m.b>=0.1))return null;
    return Object.keys(imageMinimum).find(name=>m.tags?.some(tag=>tag===name||tag==='diffusers:'+name))||null;
}

function rankModel(m,p){
    if(!standalone(m))return null;
    const image=m.task==='text-to-image';
    const pipeline=image && imagePipeline(m);
    if(image && !pipeline)return null;
    const tags=m.tags||[];
    const chat=m.task==='text-generation';
    const documented=chatCards.has(m.id);
    const name=m.id.split('/').pop();
    if(chat && !documented && !tags.includes('conversational') && !/(?:^|[-_.])(instruct|chat|assistant|it)(?:[-_.]|$)/i.test(name))return null;
    if(chat && /(?:^|[-_.])(base|reward|guard|moderation|embed|reranker|adapter|lora|coder|math|gguf|awq|gptq)(?:[-_.]|$)/i.test(name))return null;
    if(m.task==='text-classification' && !/sentiment|duygu/i.test([name,...tags].join(' ')))return null;
    const languages=new Set(tags.filter(t=>languageCodes.has(t)));
    const multi=languages.size>=2 || tags.includes('multilingual') || documented;
    if(p.language==='multi' ? !multi : p.language && !languages.has(p.language) && !(documented && p.language==='en'))return null;
    const permissive=['mit','apache-2.0','bsd-3-clause','cc0-1.0','cc-by-4.0'].includes(m.license);
    if(p.commercial==='business'&&!permissive)return null;
    const gpu=p.device==='gpu',cloud=p.device==='cloud';
    const capacity=gpu?p.vram:p.ram;
    if(image && !cloud && capacity<imageMinimum[pipeline]*(gpu?1:2))return null;
    const size=m.b>0?m.b*(gpu?2:4):null;
    if(!cloud && (!size || size>capacity*.75))return null;
    const easy=!!starter(m,gpu);
    if(p.level==='new' && !cloud && !easy)return null;
    const reasons=[],warnings=[];
    if(chat)reasons.push(documented?'Yayıncı kartında sohbet örneği var':'Sohbet veya talimat modeli');
    if(p.language)reasons.push(p.language==='multi'?'Çok dilli destek':guideFields.language[1][p.language]+' desteği');
    if(image){
        reasons.push('Metinden görsel üretimi · '+pipeline);
        warnings.push('Toplam bellek kullanımı bilinmiyor. Önce 512 × 512 çözünürlükte tek görsel dene');
        if(p.commercial==='business')warnings.push('Temel modelin ticari kullanım koşullarını da incele');
    }else if(!cloud){
        reasons.push((size<0.01?'<0,01':num(+size.toFixed(2)))+' GB tahmini ağırlık ('+(gpu?'FP16':'FP32')+')');
    }else warnings.push('Sağlayıcı desteğini kontrol et');
    if(easy)reasons.push('Python örneği hazır');
    if(!permissive)warnings.push('Lisans koşullarını incele');
    const popularity=Math.min(1,Math.log10(1+(m.downloads||0))/7);
    const headroom=cloud||image?0:1-size/capacity;
    const score=(documented?10:0)+(easy?(p.priority==='easy'?25:10):0)
        +popularity*(p.priority==='popular'?60:15)
        +headroom*(p.priority==='small'?65:10)
        +(chat && p.priority!=='small'?Math.min(m.b||0,3)*6:0);
    return {m,score,reasons,warnings};
}

async function recommend(project,p){
    const [task,,,,hint]=project;
    const body=$('guideBody');
    const query={task,sort:'downloads',demo:+demo,guide:1};
    const lang=['tr','en'].includes(p.language)?p.language:'';
    const queries=[query];
    if(!demo && lang)queries.push({...query,lang});
    if(!demo && task==='text-generation')queries.push({...query,q:'Instruct',lib:'transformers',lang});
    if(!demo && task==='text-classification')queries.push({...query,q:'sentiment',lang});
    const streams=queries.map(filters=>({filters,seen:new Set(),cursor:''}));
    const pool=new Map();
    const sources=new Set();
    async function scan(){
        body.innerHTML='<p role="status" id="progress">Modeller değerlendiriliyor…</p>';
        let incomplete=false;
        for(const stream of streams)stream.failed=false;
        for(let round=0;round<4;round++){
            const active=streams.filter(s=>s.cursor!==null && !s.failed);
            if(!active.length)break;
            await Promise.all(active.map(async stream=>{
                try{
                    const page=await api('models',{...stream.filters,cursor:stream.cursor});
                    if(page.offline)throw Error();
                    sources.add(page.source);
                    for(const m of page.items)if(m.task===task)pool.set(m.id,m);
                    stream.seen.add(stream.cursor);
                    stream.cursor=page.next&&!stream.seen.has(page.next)?page.next:null;
                    $('progress').textContent=num(pool.size)+' farklı model incelendi…';
                }catch{
                    incomplete=true;
                    stream.failed=true;
                }
            }));
        }
        showRecommendations(project,p,pool,sources,incomplete,streams.some(s=>s.cursor!==null)?scan:null);
    }
    await scan();
}

function showRecommendations(project,p,pool,sources,incomplete,more){
    const [task,,,,hint]=project;
    const body=$('guideBody');
    const matches=[...pool.values()].map(m=>rankModel(m,p)).filter(Boolean).sort((a,b)=>b.score-a.score);
    const ranked=matches.slice(0,5);
    const summary=Object.entries(guideFields).filter(([key])=>key!=='language'||p.language).map(([key,[,choices]])=>
        choices?choices[p[key]]:p.device===(key==='ram'?'cpu':'gpu')?p[key]+' GB':'').filter(Boolean).join(' · ');
    body.innerHTML=`<p>${summary}</p><div class="guideActions"><button id="revise">Tercihleri düzenle</button>
        <a href="?datasets&task=${task}">Veri setlerini bul ↗</a>
        ${ranked.length>1?'<button class="solid" id="compareBest">İlk '+Math.min(3,ranked.length)+' modeli karşılaştır →</button>':''}</div>
        <div class="guideActions"><span role="status">${esc([...sources].join(' / '))} · ${num(pool.size)} farklı model incelendi · ${num(matches.length)} eşleşme${matches.length>5?' · İlk 5 gösteriliyor':''}</span>
        ${more?'<button class="button" id="scanMore">Daha fazla model tara</button>':''}</div>
        ${incomplete?'<p>Bazı sayfalara ulaşılamadı. Taramaya kaldığın yerden devam edebilirsin.</p>':''}
        <details class="terms"><summary>Uygunluk nasıl hesaplandı?</summary>
        <p>Görev ve seçilen dil zorunlu. Yerelde ağırlıkları bilinmeyen veya belleğin %75’ini aşan modeller elenir. Başlangıç seviyesinde yerel kurulum örneği gerekir. Sohbette yayıncı örnekleri ve düşük bellek seçilmediyse kapasiteye sığan daha büyük modeller öne çıkar. Önceliğin kurulum, indirme veya boş bellek ağırlığını artırır.</p>
        <p>Bellek yalnızca ağırlıkları kapsar. Çalışma sırasında ek alan gerekir. Görsel üretiminde bileşen boyutu toplam belleği göstermez. Modelora ön elemede SD ve LCM için 8, SDXL için 12, Flux için 40 GB ekran belleği eşiği kullanır. Bunlar tahmini eşiklerdir. Ticari filtre MIT, Apache 2.0, BSD 3-Clause, CC0 ve CC BY 4.0 etiketlerini kabul eder. Lisans koşullarını model kartından doğrula.</p></details>
        <div id="recommendations"></div>`;
    $('revise').onclick=()=>goTo({...p,guide:2,task});
    if(more)$('scanMore').onclick=more;
    if($('compareBest'))$('compareBest').onclick=()=>navigateComparison(ranked.slice(0,3).map(r=>r.m.id),demo);
    const results=$('recommendations');
    if(!ranked.length){
        results.innerHTML=`<div class="brief"><h2>${sources.size?'Taranan modeller arasında eşleşme yok':'Kataloğa bağlanılamadı'}</h2>
        <p>${demo?'Demo kataloğu sınırlı. Canlı katalogda tekrar deneyebilirsin.':'Dil, lisans ve donanım şartlarını birlikte doğrulayamadık. Tercihlerini gözden geçir.'}</p>
        <button class="solid" id="retryGuide">${demo?'Canlı katalogda ara':'Tekrar dene'}</button></div>`;
        $('retryGuide').onclick=()=>demo?location.search=new URLSearchParams({...p,guide:3,task}):location.reload();
        return;
    }
    ranked.forEach(({m,reasons,warnings},index)=>{
        const card=document.createElement('article');
        card.className='matchCard';
        card.innerHTML=`<div class="matchHead">${avatar(m.id)}<div><a href="${modelHref(m)}">${esc(m.id)}</a>
        <p>${esc(m.lib)} · ${task==='text-to-image'?'Metinden görsele':params(m.b)||'Boyut bilinmiyor'} · ${compact(m.downloads)} indirme · ${esc(m.license)}</p></div>
        <strong>${task==='text-to-image'?'Aday':index===0?'İlk tercih':'Alternatif'}</strong></div>
        <p class="reasons">${reasons.map(esc).join(' · ')}</p>
        ${warnings.length?`<p>Kontrol et · ${warnings.map(esc).join(' · ')}</p>`:''}
        <div class="guideActions"><a class="button" href="${modelHref(m)}">Modeli incele →</a><button>Kurulum ve kod</button></div>`;
        card.querySelector('button').onclick=()=>showStarter(m,p.device,hint);
        results.append(card);
    });
}
