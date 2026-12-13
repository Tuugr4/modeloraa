<!doctype html>
<html lang="tr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Modelora</title>
<link rel="icon" href="mark.svg?v=2"><link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="identity.css"><link rel="stylesheet" href="profiles.css"><script defer src="identity.js"></script><script>document.documentElement.dataset.theme=localStorage.theme||'dark'</script>
<script defer src="app.js"></script>
<script defer src="library.js"></script>
<script defer src="details.js"></script>
<script defer src="profiles.js"></script>
<link rel="stylesheet" href="hub.css"><script defer src="reader.js"></script><script defer src="hub.js"></script><link rel="stylesheet" href="compare.css"><script defer src="bench.js"></script><script defer src="compare.js"></script><link rel="stylesheet" href="datasets.css"><script defer src="data-viewer.js"></script><script defer src="datasets.js"></script><link rel="stylesheet" href="guide.css"><script defer src="starter.js"></script><script defer src="guide.js"></script><script defer src="arena.js"></script></head>
<body class="<?= count(array_intersect(['guide','datasets','dataset','author','models','compare','model','library','q'],array_keys($_GET)))?'catalog':'home' ?>">
<header><nav>
<a class="brand" href="?<?= isset($_GET['demo'])?'demo=1':'' ?>"><img src="mark.svg?v=2" width="36" alt="">modelora</a>
<div class="tabs"><button id="explore" class="active">Modeller</button><a class="dsNav" href="?datasets">Veri setleri</a><button id="guideNav">Model bul</button><button id="library" hidden>Koleksiyonum <small id="count">0</small></button><button id="compare">Karşılaştır</button></div>
<div class="right"><button id="theme" aria-label="Temayı değiştir"></button><button id="user" class="solid">Giriş yap</button></div>
</nav></header>
<section id="landing">
<div class="stage">
<div class="intro">
<h1>modelora</h1>
<form id="entry"><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
<input id="query" type="search" placeholder="Model veya geliştirici ara" aria-label="Model ara" maxlength="120" list="recent"><button aria-label="Ara">→</button></form>
<div id="quick"></div>
<button class="guideStart" id="guideStart">Projem için model bul <span>→</span></button>
</div>
<canvas id="emblem" width="1080" height="860" aria-hidden="true"></canvas>
</div>
</section>
<section id="publisher" hidden></section>
<section id="modelPage" hidden></section>
<div id="sections" hidden></div>
<section id="resources" hidden></section>
<section id="guide" hidden></section>
<section id="arena" hidden></section>
<main>
<section class="sidebar">
<div class="railhead"><strong>Görev</strong><button id="reset">Sıfırla</button></div>
<div id="tasks"></div>
<h3>Filtreler</h3>
<div class="filters">
<select hidden id="task" aria-label="Görev"></select>
<select id="lib" aria-label="Kütüphane"><option value="">Kütüphane</option><option>transformers</option><option>diffusers</option><option>sentence-transformers</option></select>
<select id="lang" aria-label="Dil"><option value="">Dil</option><option value="tr">Türkçe</option><option value="en">İngilizce</option><option value="de">Almanca</option></select>
<select id="size" aria-label="Parametre"><option value="">Parametre</option><option value="1">1B altı</option><option value="8">1B – 8B</option><option value="9">8B üstü</option></select>
<select id="license" aria-label="Lisans"></select>
<select id="format" aria-label="Format"><option value="">Format</option><option>safetensors</option><option>gguf</option></select>
<select hidden id="folder" aria-label="Koleksiyon"></select>
</div>

<button id="help">Terimler ve veri kaynağı</button>
</section>
<section class="results">
<form id="search"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input id="q" maxlength="120" list="recent" placeholder="Model veya geliştirici ara…" aria-label="Model veya geliştirici"><datalist id="recent"></datalist><kbd>Ctrl K</kbd><button class="solid">Ara</button></form>

<div class="line"><h1 id="title">Modeller</h1><span id="source"></span><button id="all">Tüm modeller ↗</button>
<select id="sort" aria-label="Sıralama"><option value="trend">Trendler</option><option value="downloads">En çok indirilen</option><option value="likes">En beğenilen</option><option value="date">Son güncellenen</option></select>

<button id="view" aria-label="Görünümü değiştir"></button></div>
<div id="grid" aria-live="polite"></div><div id="pages" class="pager"></div>
</section>
</main>
<aside hidden id="tray"></aside>
<dialog><button id="close" aria-label="Kapat">×</button><div id="panel"></div></dialog>
<div id="toast" role="status" hidden></div>
</body></html>
