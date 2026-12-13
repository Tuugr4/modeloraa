<?php
function validId($id): bool {
    return is_string($id) && strlen($id)<=180 && !str_contains($id,'..') &&
        preg_match('~^[\w-][\w.-]*(/[\w-][\w.-]*)?$~D',$id);
}

function demoModels(): array {
    $rows=[
        ['Qwen/Qwen3-1.7B','text-generation',1.72,'apache-2.0',1200000,4000,'en multilingual conversational'],
        ['Qwen/Qwen2.5-1.5B-Instruct','text-generation',1.54,'apache-2.0',1100000,3500,'en multilingual conversational'],
        ['distilbert/distilbert-base-uncased-finetuned-sst-2-english','text-classification',0.067,'apache-2.0',320000,2700,'en sentiment'],
        ['facebook/detr-resnet-50','object-detection',0.042,'apache-2.0',450000,3100,'en'],
        ['facebook/bart-large-cnn','summarization',0.406,'mit',610000,4300,'en'],
        ['Qwen/Qwen2.5-7B-Instruct','text-generation',7.62,'apache-2.0',940000,5210,'en zh'],
        ['meta-llama/Llama-3.2-3B-Instruct','text-generation',3.21,'llama3.2',830000,4810,'en de'],
        ['openai/whisper-large-v3','automatic-speech-recognition',1.55,'apache-2.0',1260000,6020,'tr en'],
        ['mistralai/Mistral-7B-Instruct-v0.3','text-generation',7.25,'apache-2.0',690000,3500,'en'],
        ['SimianLuo/LCM_Dreamshaper_v7','text-to-image',0.86,'mit',93000,1000,'en diffusers:LatentConsistencyModelPipeline'],
        ['black-forest-labs/FLUX.1-schnell','text-to-image',12,'apache-2.0',820000,7300,'en diffusers:FluxPipeline'],
        ['sentence-transformers/all-MiniLM-L6-v2','feature-extraction',0.023,'apache-2.0',2400000,4120,'en'],
        ['google/gemma-2-2b-it','text-generation',2.61,'gemma',540000,2540,'en'],
        ['openai/whisper-small','automatic-speech-recognition',0.244,'apache-2.0',930000,1320,'tr en'],
        ['dbmdz/bert-base-turkish-cased','fill-mask',0.111,'mit',61000,412,'tr'],
        ['Helsinki-NLP/opus-mt-tr-en','translation',0.075,'apache-2.0',32200,143,'tr en'],
        ['stabilityai/stable-diffusion-xl-base-1.0','text-to-image',null,'openrail++',510000,6500,'en'],
        ['google/vit-base-patch16-224','image-classification',0.087,'apache-2.0',210000,1230,'en']
    ];
    $out=[];
    foreach ($rows as $i=>[$id,$task,$b,$license,$downloads,$likes,$languages]) {
        $lib=match($task){'text-to-image'=>'diffusers','feature-extraction'=>'sentence-transformers',default=>'transformers'};
        $tags=explode(' ',$languages);
        $out[]=compact('id','task','b','license','downloads','likes','lib','tags')+['demo'=>true,'rank'=>100-$i,'date'=>'2025-09-'.(10+$i)];
    }
    return $out;
}

function normalizeModel(array $m): array {
    $tags=$m['tags']??[];
    $license=$m['cardData']['license']??null;
    foreach ($tags as $t) if (!$license && str_starts_with($t,'license:')) $license=substr($t,8);
    return ['id'=>$m['id'],'task'=>$m['pipeline_tag']??null,'lib'=>$m['library_name']??null,
        'b'=>isset($m['safetensors']['total']) ? $m['safetensors']['total']/1e9 : null,
        'sha'=>is_string($m['sha']??null)?$m['sha']:null,'created'=>$m['createdAt']??null,
        'date'=>$m['lastModified']??null,'tags'=>$tags,'license'=>is_array($license)?implode(', ',$license):$license,
        'downloads'=>$m['downloads']??null,'likes'=>$m['likes']??null,'rank'=>$m['trendingScore']??0];
}

function models(array $filters, bool $demo): array {
    $author=$filters['author']??'';
    $exact=$filters['exact']??'';
    checkInput($author==='' || (validId($author) && !str_contains($author,'/')));
    checkInput($exact==='' || validId($exact));
    $q=trim($filters['q']??'');
    checkInput(strlen($q)<=150);
    $sort=['trend'=>'trendingScore','downloads'=>'downloads','likes'=>'likes','date'=>'lastModified'][$filters['sort']??'']??'trendingScore';
    $params=['limit'=>($filters['guide']??'')==='1'?48:24,'sort'=>$sort,'direction'=>-1];
    $cursor=$filters['cursor']??'';
    checkInput(is_string($cursor) && strlen($cursor)<4096);
    if ($cursor!=='') $params['cursor']=$cursor;
    if ($author!=='') $params['author']=$author;
    if ($q!=='') $params['search']=$q;
    if (!empty($filters['task'])) $params['pipeline_tag']=$filters['task'];
    $tags=array_values(array_filter([$filters['lib']??'', $filters['lang']??'', $filters['format']??'']));
    $url='https://huggingface.co/api/models?'.http_build_query($params);
    foreach ($tags as $tag) $url.='&filter='.rawurlencode($tag);
    foreach (['downloads','likes','pipeline_tag','library_name','safetensors','tags','lastModified','trendingScore'] as $field) $url.='&expand='.$field;
    if ($exact!=='') $url='https://huggingface.co/api/models/'.$exact.'?expand=downloads&expand=likes&expand=pipeline_tag&expand=library_name&expand=safetensors&expand=tags&expand=lastModified&expand=createdAt&expand=sha';
    $key=hash('sha256','pages:'.$url);
    $cache=sql('SELECT * FROM cache WHERE key=?',[$key])->fetch();
    if (!$demo && (!$cache || time()-$cache['stamp']>900)) {
        $ch=curl_init($url);
        if (PHP_OS_FAMILY==='Windows' && defined('CURLSSLOPT_NATIVE_CA')) {
            curl_setopt($ch,CURLOPT_SSL_OPTIONS,CURLSSLOPT_NATIVE_CA);
        }
        curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>7,CURLOPT_USERAGENT=>'Modelora/1.0']);
        $next=null;
        curl_setopt($ch,CURLOPT_HEADERFUNCTION,function($ch,$line) use (&$next){
            if (stripos($line,'link:')===0 && preg_match('~<([^>]+)>; *rel="?next~i',$line,$match)) {
                parse_str(parse_url($match[1],PHP_URL_QUERY)??'', $query);
                $next=$query['cursor']??null;
            }
            return strlen($line);
        });
        $raw=curl_exec($ch);
        $rows=json_decode($raw?:'null',true);
        if ($exact && isset($rows['id'])) $rows=[$rows];
        if (curl_getinfo($ch,CURLINFO_HTTP_CODE)===200 && is_array($rows) && array_is_list($rows)) {
            $items=[];
            foreach ($rows as $row) {
                if (!validId($row['id']??null)) continue;
                $m=normalizeModel($row);
                $items[]=$m;
                sql('INSERT OR REPLACE INTO stats VALUES (?,?,?,?)',[$m['id'],date('Y-m-d'),$m['downloads'],$m['likes']]);
            }
            sql('INSERT OR REPLACE INTO cache VALUES (?,?,?)',[$key,json_encode(['items'=>$items,'next'=>$next]),time()]);
            return ['source'=>'Hugging Face','items'=>$items,'next'=>$next];
        }
    }
    if (!$demo && $cache) return ['source'=>'Önbellek · '.date('d.m H:i',$cache['stamp']),...json_decode($cache['body'],true)];
    if (!$demo) return ['source'=>'Bağlantı kurulamadı','retry'=>$url,'items'=>[]];
    $items=array_filter(demoModels(),fn($m)=> (!$author || strcasecmp(explode('/',$m['id'])[0],$author)===0) &&
        (!$exact || $exact===$m['id']) && stripos($m['id'],$q)!==false &&
        (empty($filters['task']) || $filters['task']===$m['task']) &&
        !array_diff($tags,[$m['lib'],'safetensors',...$m['tags']]));
    $field=['lastModified'=>'date','trendingScore'=>'rank'][$sort]??$sort;
    usort($items,fn($a,$b)=>$b[$field]<=>$a[$field]);
    return ['source'=>'Demo','items'=>$items];
}
