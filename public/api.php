<?php
declare(strict_types=1);
ini_set('display_errors','0');
date_default_timezone_set('Europe/Istanbul');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    require '../app/store.php';
    $sessions=$dir.'/sessions';
    if (!is_dir($sessions)) mkdir($sessions,0700,true);
    session_save_path($sessions);
    session_name('MODELORA');
    if (!session_start(['cookie_httponly'=>true,'cookie_samesite'=>'Strict','use_strict_mode'=>true])) throw new RuntimeException();
    require '../app/hub.php';
    $_SESSION['token']??=bin2hex(random_bytes(24));
    $action=$_GET['action']??'init';
    $owner=isset($_SESSION['uid'])?'u'.$_SESSION['uid']:null;
    $id=$_GET['id']??'';
    if (!in_array($action,['init','models','stats'],true)) {
        checkInput($_SERVER['REQUEST_METHOD']==='POST' && hash_equals($_SESSION['token'],$_SERVER['HTTP_X_TOKEN']??''),'Sayfayı yenileyip tekrar dene.');
        $data=json_decode(file_get_contents('php://input'),true);
        checkInput(is_array($data));
    }
    if ($owner===null && in_array($action,['save','remove','datasetSave','datasetRemove','comparisonSave','comparisonRemove'],true)) {
        http_response_code(401);
        echo json_encode(['error'=>'Kaydetmek için giriş yap.']);
        exit;
    }
    $result=[];
    switch ($action) {
        case 'browser':
            checkInput(is_array($data['rows']??null) && count($data['rows'])<=48);
            $items=[];
            foreach ($data['rows'] as $row) {
                if (!validId($row['id']??null)) continue;
                $m=normalizeModel($row);
                foreach (['likes','downloads','rank','b'] as $field) checkInput($m[$field]===null || is_numeric($m[$field]));
                foreach (['task','lib','date','license'] as $field) checkInput($m[$field]===null || is_string($m[$field]));
                checkInput(is_array($m['tags']) && count($m['tags'])===count(array_filter($m['tags'],'is_string')));
                $items[]=$m;
            }
            $result=['source'=>'Hugging Face','items'=>$items];
            // Tarayıcıdan gelen yanıt yalnızca bu oturumda kullanılır.
        case 'models':
            if ($action==='models') $result=models($_GET,($_GET['demo']??'')==='1');
            foreach ($result['items'] as $item) $_SESSION['seen'][$item['id']]=$item;
            $_SESSION['seen']=array_slice($_SESSION['seen']??[],-300,null,true);
            if ($owner!==null && trim($_GET['q']??'')!=='') sql('INSERT OR REPLACE INTO history VALUES (?,?,?)',[$owner,$_GET['q'],time()]);
            break;
        case 'stats':
            checkInput(validId($id));
            $result=sql('SELECT * FROM stats WHERE model=? ORDER BY day DESC LIMIT 30',[$id])->fetchAll(PDO::FETCH_ASSOC);
            break;
        case 'login': case 'register':
            account($action,trim($data['name']),$data['password']);
            break;
        case 'logout':
            $_SESSION=[];
            session_regenerate_id(true);
            break;
        case 'save': case 'remove':
            checkInput(validId($id));
            $result=collection($owner,function($items) use($id,$action,$data) {
                if ($action==='remove') unset($items[$id]);
                else {
                    $item=$_SESSION['seen'][$id]??$items[$id]??null;
                    checkInput((bool)$item,'Modeli tekrar ara.');
                    foreach (['note'=>4000,'folder'=>100,'labels'=>200] as $field=>$max) {
                        $v=$data[$field]??$items[$id][$field]??'';
                        checkInput(is_string($v) && strlen($v)<=$max,'Metin çok uzun.');
                        $item[$field]=trim($v);
                    }
                    $item['rating']=(int)($data['rating']??$items[$id]['rating']??0);
                    checkInput($item['rating']>=0 && $item['rating']<=5);
                    $items[$id]=$item;
                }
                return $items;
            });
            break;
        case 'datasetSave': case 'datasetRemove':
            checkInput(validId($id));
            $result=collection('datasets:'.$owner,function($items) use($action,$id,$data){
                if ($action==='datasetRemove') {
                    unset($items[$id]);
                } else {
                    $note=$data['note']??$items[$id]['note']??'';
                    checkInput(is_string($note) && strlen($note)<=4000,'Not çok uzun.');
                    $items[$id]=['id'=>$id,'note'=>trim($note),'date'=>date(DATE_ATOM)];
                }
                return $items;
            });
            break;
        case 'comparisonSave': case 'comparisonRemove':
            $kind=$data['kind']??null;
            $ids=$data['ids']??null;
            $demo=$data['demo']??false;
            checkInput(in_array($kind,['model','dataset'],true) && is_bool($demo) && (!$demo || $kind==='model'));
            checkInput(is_array($ids) && array_is_list($ids) && count($ids)>=2 && count($ids)<=3);
            foreach ($ids as $resource) checkInput(validId($resource));
            checkInput(count(array_unique($ids))===count($ids));
            $key=$kind.($demo?':demo':'').':'.implode(',',$ids);
            $result=collection('comparisons:'.$owner,function($items) use($key,$kind,$ids,$demo,$data,$action){
                if ($action==='comparisonRemove') {
                    unset($items[$key]);
                } else {
                    $note=$data['note']??$items[$key]['note']??'';
                    checkInput(is_string($note) && strlen($note)<=4000,'Not çok uzun.');
                    $items[$key]=compact('kind','ids','demo')+['note'=>trim($note),'date'=>date(DATE_ATOM)];
                }
                return $items;
            });
            break;
        case 'init':
            $result=['token'=>$_SESSION['token'],'name'=>$_SESSION['name']??null,'saved'=>$owner ? collection($owner) : [],'datasets'=>$owner ? collection('datasets:'.$owner) : [],
                'comparisons'=>$owner ? collection('comparisons:'.$owner) : [],
                'recent'=>$owner===null ? [] : sql('SELECT query FROM history WHERE owner=? ORDER BY stamp DESC LIMIT 6',[$owner])->fetchAll(PDO::FETCH_COLUMN)];
            break;
        default: checkInput(false);
    }
    echo json_encode($result,JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    http_response_code($e instanceof InvalidArgumentException?400:500);
    echo json_encode(['error'=>$e instanceof InvalidArgumentException?$e->getMessage():'İşlem tamamlanamadı.']);
}
