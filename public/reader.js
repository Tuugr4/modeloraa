function memoryPanel(m){
    const panel=$('memory');
    panel.innerHTML=`<div class="memtop"><h3>VRAM</h3><span>Model ağırlıkları</span></div>
        <div class="fields"><label>Parametre sayısı<div><input id="billions" type="number" step="any" min="0" placeholder="Örn. 7" value="${esc(m.b==null?'':+m.b.toPrecision(5))}">milyar</div></label>
        <label>GPU belleği<div><input type="number" id="vram" min="1" step="any" value="${Number(localStorage.vram)||8}">GB</div></label></div>
        <div id="bars" aria-live="polite"></div>
        <p>KV önbelleği, çalışma alanı ve kuantizasyon ek yükü hariçtir.</p>`;
    function draw(){
        const b=Number($('billions').value),gb=Number($('vram').value);
        if(!(b>0&&gb>0&&Number.isFinite(b*4))){
            $('bars').textContent='Hesaplamak için iki değeri de gir.';return;
        }
        localStorage.vram=gb;
        const max=Math.max(gb,b*4);
        $('bars').innerHTML=[4,8,16,32].map(bits=>{
            const need=b*bits/8,ok=need<=gb;
            return `<div class="barline ${ok?'fits':'over'}"><strong>${bits<16?'INT':'FP'}${bits}</strong>
                <div class="track"><i style="width:${need/max*100}%"></i><b style="left:${gb/max*100}%"></b></div>
                <span>${need<.01?'&lt;0,01':num(+need.toFixed(2))} GB</span><small>${ok?'Sığar':'Aşar'}</small></div>`;
        }).join('')+`<div class="legend">│ GPU sınırı · ${num(gb)} GB</div>`;
    }
    panel.oninput=draw;draw();
}
function markdown(raw,path){
    const root=document.createElement('div');
    root.className='markdown';
    const lines=raw.replace(/\r/g,'').replace(/^---\n[\s\S]*?\n---\n/,'')
        .replace(/<img\b[^>]*>/gi,tag=>tag.replace(/\n/g,' ')).split('\n');
    // Dış kaynaklı içeriği metin düğümleriyle oluştur. HTML ve betikler çalıştırılmaz.
    function element(tag,parent=root){
        const el=document.createElement(tag);parent.append(el);return el;
    }
    function address(value,image=false){
        try{
            const url=new URL(value.replace(/&amp;/g,'&'),hf+'/'+path+(image?'/resolve/main/':'/blob/main/'));
            if(!['https:','http:'].includes(url.protocol))return null;
            if(image && url.origin===hf)url.pathname=url.pathname.replace('/blob/','/resolve/');
            return url.href;
        }catch{return null}
    }
    function picture(parent,src,alt,target){
        const href=src && address(src,true);
        if(!href){parent.append(alt);return}
        const link=element('a',parent);
        link.href=(target && address(target))||href;
        link.target='_blank';
        link.rel='noopener noreferrer';
        const img=element('img',link);
        img.alt=alt||'README görseli';
        img.loading='lazy';
        img.referrerPolicy='no-referrer';
        img.onerror=()=>{link.href=href;link.textContent=(alt||'Görsel')+' · Kaynağı aç ↗'};
        img.src=href;
    }
    function inline(el,text){
        const tokens=/\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)|(!?)\[([^\]]*)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\x60([^\x60]+)\x60|<img\b[^>]*>/gi;
        let start=0;
        for(const match of text.matchAll(tokens)){
            el.append(text.slice(start,match.index));
            start=match.index+match[0].length;
            const [token,badge,source,target,image,label,destination,bold,code]=match;
            if(token.startsWith('<')){
                const attrs={};
                for(const [,key,double,single,bare] of token.matchAll(/\s(src|alt)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)){
                    attrs[key.toLowerCase()]=double??single??bare;
                }
                picture(el,attrs.src,attrs.alt||'');
            }else if(source || image){
                const src=(source||destination).trim().replace(/\s+["'][^"']*["']$/,'');
                picture(el,src,badge??label,target);
            }else if(destination){
                const href=address(destination);
                if(!href){el.append(label);continue}
                const a=element('a',el);a.href=href;a.textContent=label||href;a.target='_blank';a.rel='noopener noreferrer';
            }else element(bold?'strong':'code',el).textContent=bold||code;
        }
        el.append(text.slice(start));
    }
    let code=null,table=null,list=null;
    for(const line of lines){
        if(/^\s*\x60{3}/.test(line)){code=code?null:element('code',element('pre'));continue}
        if(code){code.append(line+'\n');continue}
        let text=line.replace(/<(?!img\b)[^>]+>/gi,'').trim();
        if(text.startsWith('>')){
            const note=text.slice(1).trim();
            if(note && !/^\[![A-Za-z]+\]$/.test(note))inline(element('blockquote'),note);
            continue;
        }
        if(!text||text==='---'){table=list=null;continue}
        if(text.startsWith('|')&&text.endsWith('|')){
            if(/^[\s|:-]+$/.test(text))continue;
            const first=!table;
            if(first)table=element('table',element('div'));
            const tr=element('tr',table);
            for(const value of text.slice(1,-1).split('|'))inline(element(first?'th':'td',tr),value.trim());
            continue;
        }
        table=null;
        if(/^[-*+] /.test(text)){
            list??=element('ul');inline(element('li',list),text.slice(2));continue;
        }
        list=null;
        const heading=text.match(/^(#{1,6})\s+(.+)/);
        if(heading)inline(element(heading[1].length===1?'h2':'h3'),heading[2]);
        else inline(element('p'),text);
    }
    return root;
}
async function readme(path){
    const area=$('readme');
    area.innerHTML=`<div class="memtop"><h3>README</h3><a target="_blank" rel="noopener" href="${hf}/${esc(path)}/blob/main/README.md">Kaynak ↗</a></div><p>Yükleniyor…</p>`;
    try{
        const raw=await (await hubGet('/'+path+'/raw/main/README.md')).text();
        if(!raw.trim())throw Error();
        const doc=markdown(raw,path);
        area.lastChild.replaceWith(doc);
        const toggle=document.createElement('button');toggle.textContent='Ham metin';
        const plain=document.createElement('pre');plain.textContent=raw;
        area.firstChild.querySelector('a').before(toggle);
        toggle.onclick=()=>{
            const showing=doc.isConnected;
            area.lastChild.replaceWith(showing?plain:doc);
            toggle.textContent=showing?'Biçimlendirilmiş':'Ham metin';
        };
    }catch{area.lastChild.textContent='README alınamadı. Kaynak bağlantısından kontrol edebilirsin.'}
}
