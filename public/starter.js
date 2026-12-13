function starter(m,gpu){
    if(!standalone(m))return null;
    const id=JSON.stringify(m.id);
    const device=gpu?'cuda':'cpu';
    if(m.lib==='sentence-transformers' && m.task==='feature-extraction'){
        return ['sentence-transformers',`from sentence_transformers import SentenceTransformer

model = SentenceTransformer(${id}, device="${device}")
vectors = model.encode(["What is AI?", "Artificial intelligence", "Coffee"], normalize_embeddings=True)
print(vectors[1:] @ vectors[0])`];
    }
    if(m.lib==='diffusers' && m.task==='text-to-image'){
        const pipeline=imagePipeline(m);
        if(!pipeline)return null;
        return ['diffusers transformers torch accelerate sentencepiece',`import torch
from diffusers import DiffusionPipeline

pipe = DiffusionPipeline.from_pretrained(${id}, torch_dtype=torch.${gpu?'float16':'float32'}).to("${device}")
pipe("A watercolor painting of Istanbul", width=512, height=512${pipeline==="LatentConsistencyModelPipeline"?", num_inference_steps=4, guidance_scale=8.0":""}).images[0].save("istanbul.png")`];
    }
    if(m.lib!=='transformers'||m.tags?.includes('gguf'))return null;
    if(m.task==='text-generation' && chatCards.has(m.id)){
        return ['"transformers>=4.51,<5" torch',`import torch
from transformers import pipeline

chat = pipeline("text-generation", model=${id}, device=${gpu?'0, torch_dtype=torch.float16':'-1'})
messages = [{"role": "user", "content": "Explain gravity in simple terms."}]
response = chat(messages, max_new_tokens=512)
print(response[0]["generated_text"][-1]["content"])`];
    }
    const examples={
        'text-generation':'"Explain gravity in simple terms.", max_new_tokens=80',
        'text-classification':'"Bu ürün çok güzel!"',
        'image-classification':'"foto.jpg"',
        'object-detection':'"foto.jpg"',
        'automatic-speech-recognition':'"kayit.wav"',
        'translation':'"Bugün hava çok güzel."',
        'summarization':'open("metin.txt", encoding="utf-8").read(), max_length=80, min_length=12'
    };
    if(!Object.hasOwn(examples,m.task))return null;
    return ['"transformers>=4.45,<5" torch pillow sentencepiece sacremoses',`from transformers import pipeline

pipe = pipeline("${m.task}", model=${id}, device=${gpu?'0, torch_dtype="auto"':'-1'})
print(pipe(${examples[m.task]}))`];
}

function addGuideTools(m){
    const button=document.createElement('button');
    button.textContent='Kurulum ve kod';
    button.onclick=()=>showStarter(m);
    $('modelPage').querySelector('.actions').append(button);
    $('memory').insertAdjacentHTML('afterend',glossary);
}

function showStarter(m,device='cpu',hint=''){
    const sample=starter(m,device==='gpu');
    const samples=[];
    if(sample){
        const [packages,code]=sample;
        samples.push(['Python',`python -m pip install ${packages}`,code]);
    }
    if(m.task==='text-generation'){
        samples.push(['API','python -m pip install huggingface_hub',`import os
from huggingface_hub import InferenceClient

client = InferenceClient(api_key=os.environ["HF_TOKEN"])
print(client.text_generation("Hello, my name is", model=${JSON.stringify(m.id)}, max_new_tokens=60))`]);
    }
    if(m.tags?.includes('gguf') && m.task==='text-generation' && /^[\w.-]+\/[\w.-]+$/.test(m.id)){
        samples.push(['Ollama','',`ollama run hf.co/${m.id}`]);
    }
    if(device==='cloud')samples.sort((a,b)=>Number(b[0]==='API')-Number(a[0]==='API'));
    modal(`<section class="starter"><h2>${esc(m.id)}</h2>
        <p>${esc(hint||projects.find(([task])=>task===m.task)?.[4]||'')}</p>
        <div class="guideActions">${samples.map(([label])=>`<button>${label}</button>`).join('')}</div>
        <div id="instructions"></div>
        <a href="${hf}/${esc(m.id)}" target="_blank" rel="noopener noreferrer">Model kartı ve gereksinimler ↗</a></section>`);
    const panel=$('instructions');
    if(!samples.length){
        panel.textContent='Bu model için hazır şablon yok. Model kartındaki kurulum talimatlarını izle.';
        return;
    }
    const buttons=dialog.querySelectorAll('.starter button');
    function select(index){
        const [label,install,code]=samples[index];
        buttons.forEach((b,i)=>b.classList.toggle('solid',i===index));
        const notes={
            API:'HF_TOKEN ortam değişkenini ayarla. Modelin metin üretimi için bir sağlayıcıda sunulduğunu ve ücretleri kontrol et.',
            Ollama:'Ollama kurulu olmalı. Depoda desteklenen bir GGUF dosyası bulunması gerekir.',
            Python:(device==='gpu'?'CUDA destekli PyTorch kullan. ':'Bu örnek işlemcide çalışır. ')+
                (m.task==='automatic-speech-recognition'?'FFmpeg kur ve kayit.wav dosyasını aynı klasöre koy. ':
                code.includes('foto.jpg')?'foto.jpg dosyasını aynı klasöre koy. ':code.includes('metin.txt')?'Kaynak metni metin.txt olarak kaydet. ':'')+
                'İlk çalıştırmada model ağırlıkları indirilir.'
        };
        panel.innerHTML=`<p>${notes[label]} Model kartından sürüm ve erişim koşullarını doğrula.</p>`;
        function block(title,text){
            const section=document.createElement('section');
            section.innerHTML=`<div class="guideActions"><strong>${title}</strong><button>Kopyala</button></div><pre></pre>`;
            section.querySelector('pre').textContent=text;
            section.querySelector('button').onclick=async()=>{
                try{await navigator.clipboard.writeText(text);notify('Kopyalandı')}
                catch{prompt('Kopyala',text)}
            };
            panel.append(section);
        }
        if(install)block('Terminalde kur',install);
        block(install?'ornek.py olarak kaydet':'Terminalde çalıştır',code);
        if(install)panel.insertAdjacentHTML('beforeend','<p>Çalıştırmak için <code>python ornek.py</code></p>');
    }
    buttons.forEach((b,i)=>b.onclick=()=>select(i));
    select(0);
}
