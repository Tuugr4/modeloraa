// Kaynak ve test ayrıntılarını atmayarak farklı ölçümleri ayrı tut.
const metaIds=['meta-llama/Llama-3.2-1B-Instruct','meta-llama/Llama-3.2-3B-Instruct','meta-llama/Llama-3.1-8B-Instruct'];
const metaSource='https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct#quantized-models';
const metaTests=[
    ['MMLU','Genel bilgi','5-shot · macro accuracy',49.3,63.4,69.4],
    ['IFEval','Talimat takibi','0-shot · ortalama doğruluk',59.5,77.4,80.4],
    ['GSM8K','Matematik','8-shot · CoT · em_maj1@1',44.4,77.7,84.5],
    ['MATH','Matematik','0-shot · CoT · final_em',30.6,48,51.9],
    ['ARC-C','Akıl yürütme','0-shot · accuracy',59.4,78.6,83.4],
    ['GPQA','Bilim','0-shot · accuracy',27.2,32.8,32.8],
    ['HellaSwag','Akıl yürütme','0-shot · accuracy',41.2,69.8,78.7],
    ['BFCL V2','Araç kullanımı','0-shot · accuracy',25.7,67,67.1],
    ['InfiniteBench EN.MC','Uzun bağlam','0-shot · choice accuracy',38,63.3,72.2],
    ['MGSM','Çok dilli','0-shot · CoT · exact match',24.5,58.2,68.9]
];
function official(id){
    const index=metaIds.indexOf(id);
    if(index<0)return [];
    return metaTests.map(([name,category,notes,...scores])=>({
        key:'meta:'+name,group:'Meta · Llama 3.2',name,category,notes,score:scores[index],
        source:metaSource,badge:'Yayıncı',comparable:true
    }));
}
const board='open-llm-leaderboard/contents';
async function leaderboard(id){
    if(!/^[\w.-]+\/[\w.-]+$/.test(id))return [];
    const filter=new URLSearchParams({dataset:board,config:'default',split:'train',where:`"fullname"='${id}'`,length:20});
    const endpoint='https://datasets-server.huggingface.co/filter?'+filter;
    const response=await fetch(endpoint,{credentials:'omit',signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw Error('Arşiv yanıt vermedi');
    const rows=(await response.json()).rows.map(x=>x.row).filter(r=>r.fullname===id&&!r.Flagged&&r.Precision==='bfloat16');
    if(rows.length!==1)return [];
    const row=rows[0];
    return Object.entries({'IFEval':'Talimat takibi','BBH':'Akıl yürütme','MATH Lvl 5':'Matematik','GPQA':'Bilim','MUSR':'Akıl yürütme','MMLU-PRO':'Genel bilgi'})
        .filter(([name])=>Number.isFinite(row[name+' Raw'])&&row[name+' Raw']>=0&&row[name+' Raw']<=1)
        .map(([name,category])=>({name,category,key:'oll:'+name,score:100*row[name+' Raw'],group:'Open LLM Leaderboard v2',badge:'Arşiv',
            notes:'BF16 · ham skor × 100 · '+String(row['Model sha']||'').slice(0,8),source:endpoint,comparable:true}));
}
function categoryOf(name){
    for(const [pattern,label] of [[/math|aime|gsm|imo|olymp/i,'Matematik'],[/code|swe|human.?eval|mbpp|terminal/i,'Kodlama'],[/gpqa|science|scicode/i,'Bilim'],[/mmlu|trivia|simpleqa/i,'Genel bilgi'],[/ifeval|instruction/i,'Talimat takibi'],[/long|needle|context/i,'Uzun bağlam'],[/vision|mmmu|ocr|image/i,'Görsel'],[/reason|arc|hle|bbh/i,'Akıl yürütme']]){
        if(pattern.test(name))return label;
    }
    return 'Diğer';
}
function evalRows(id,results){
    const out=[];
    for(const r of results||[]){
        const d=r.data,ds=d?.dataset;
        if(!ds?.id||!Number.isFinite(d.value))continue;
        const task=ds.task_id||'default';
        const name=ds.id.split('/').pop()+(task!=='default'?' · '+task:'');
        const origin=r.pullRequest?'Topluluk':'Depo';
        const key=JSON.stringify([ds.id,task,ds.revision||'',d.notes||'',d.source?.name||'',origin]);
        const source=/^https:\/\//i.test(d.source?.url)?d.source.url:hf+'/'+id+(r.pullRequest?'/discussions/'+encodeURIComponent(r.pullRequest):'/blob/main/'+r.filename);
        out.push({key,name,category:categoryOf(name),group:'Hugging Face · raporlanan değerler',score:d.value,
            badge:r.verified?'HF doğruladı':origin+' · doğrulanmadı',source,
            notes:[ds.id,d.notes,d.source?.name,ds.revision,d.date?.slice(0,10)].filter(Boolean).join(' · '),comparable:false});
    }
    return out;
}
async function benchmarkData(m){
    if(m.demo)return {scores:[],errors:[]};
    const id=safePath(m.id);
    const [live,archive]=await Promise.allSettled([
        hubGet('/api/models/'+id+'?expand=evalResults').then(r=>r.json()).then(r=>evalRows(id,r.evalResults)),
        leaderboard(id)
    ]);
    return {scores:[...official(id),...live.value||[],...archive.value||[]],
        errors:[live.status==='rejected'?'HF':'',archive.status==='rejected'?'Open LLM':''].filter(Boolean)};
}
function matrix(results){
    const rows=new Map();
    results.forEach(({scores},index)=>{
        for(const score of scores){
            let key=score.key,i=0;
            while(rows.get(key)?.values[index])key=score.key+'#'+(++i);
            if(!rows.has(key))rows.set(key,{...score,values:Array(results.length).fill(null)});
            rows.get(key).values[index]=score;
        }
    });
    return Array.from(rows.values()).map(row=>({...row,common:row.values.every(Boolean)&&!row.key.includes('#')&&!rows.has(row.key+'#1')}));
}
