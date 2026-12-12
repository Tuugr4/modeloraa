<?php
declare(strict_types=1);

$dir = getenv('MODELORA_DATA') ?: dirname(__DIR__).'/storage';
if (!is_dir($dir)) mkdir($dir, 0700, true);
$db = new PDO("sqlite:$dir/local.sqlite");
$db->exec('PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, hash TEXT);
 CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, body TEXT, stamp INTEGER);
 CREATE TABLE IF NOT EXISTS history(owner TEXT, query TEXT, stamp INTEGER, PRIMARY KEY(owner,query));
 CREATE TABLE IF NOT EXISTS stats(model TEXT, day TEXT, downloads INTEGER, likes INTEGER, PRIMARY KEY(model,day));');

function sql(string $query, array $params=[]): PDOStatement {
    global $db;
    $statement = $db->prepare($query);
    $statement->execute($params);
    return $statement;
}

function checkInput(bool $ok, string $message='Geçersiz değer.'): void {
    if (!$ok) throw new InvalidArgumentException($message);
}

function account(string $action, string $name, string $password): void {
    checkInput((bool)preg_match('/^[a-zA-Z0-9_.-]{3,32}$/D',$name), 'Ad 3–32 karakter olmalı. İngilizce harf, rakam, nokta, tire ve alt çizgi kullan.');
    checkInput(strlen($password)>=8 && strlen($password)<=72,'Parola 8–72 bayt olmalı.');
    if ($action==='register') {
        $result=sql('INSERT OR IGNORE INTO users(name,hash) VALUES (?,?)',[$name,password_hash($password,PASSWORD_DEFAULT)]);
        checkInput($result->rowCount()===1,'Bu ad kullanımda.');
    }
    $user=sql('SELECT * FROM users WHERE name=?',[$name])->fetch(PDO::FETCH_ASSOC);
    checkInput($user && password_verify($password,$user['hash']),'Ad veya parola hatalı.');
    session_regenerate_id(true);
    $_SESSION['uid']=$user['id'];
    $_SESSION['name']=$user['name'];
}

// Kilit, okuma ve güncellemeyi birlikte korur. Yarım yazılan dosya yayımlanmaz.
function collection(string $owner, ?callable $edit=null): array {
    global $dir;
    $file=$dir.'/'.hash('sha256',$owner).'.json';
    $lock=fopen($file.'.lock','c');
    try {
        if (!flock($lock,$edit ? LOCK_EX : LOCK_SH)) throw new RuntimeException();
        $items=is_file($file) ? json_decode(file_get_contents($file),true,512,JSON_THROW_ON_ERROR) : [];
        if ($edit) {
            $items=$edit($items);
            $body=json_encode($items,JSON_THROW_ON_ERROR|JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE);
            if (file_put_contents($file.'.tmp',$body)!==strlen($body) || !rename($file.'.tmp',$file)) throw new RuntimeException();
        }
        return $items;
    } finally { fclose($lock); }
}
