<!doctype html>
<html lang="tr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Modelora — HF Model Rehberi</title>
<link rel="icon" href="mark.svg"><link rel="stylesheet" href="style.css">
<script>document.documentElement.dataset.theme=localStorage.theme||'light'</script>
<script defer src="app.js"></script>
<script defer src="details.js"></script>
<script defer src="compare.js"></script></head>
<body>
<header><nav>
<a class="brand" href="./"><img src="mark.svg" width="35" alt="">Modelora</a>
<div class="tabs"><button id="explore" class="active">Keşfet</button><button id="library">Koleksiyonum <small id="count">0</small></button><button id="compare">Karşılaştır</button></div>
<div class="right"><button id="theme" aria-label="Temayı değiştir">◐</button><button id="user" class="solid">Giriş yap</button></div>
</nav></header>
<main>
<section id="hero">
<div class="art" aria-hidden="true"><svg viewBox="0 0 600 300">
<?php for($i=0;$i<45;$i++):
    $y=120+$i*3;
    $peak=12+$i*4;
?>
<path d="M0 <?= $y+55 ?> C135 <?= $y+65 ?> 132 <?= $peak-32 ?> 228 <?= $y-30 ?> S340 <?= $peak-160 ?> 455 <?= $peak+50 ?> S550 <?= $y ?> 630 <?= $y-58 ?>"/>
<?php endfor ?>
</svg></div>
<div class="overline"><i></i> HF MODEL REHBERİ</div>
<h1>Modelini <em>keşfet.</em></h1>
<p>Yapay zekâ modellerini ara, karşılaştır ve kendi arşivini oluştur.</p>
<form id="search"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input id="q" maxlength="120" list="recent" placeholder="Model veya geliştirici ara…" aria-label="Model veya geliştirici"><datalist id="recent"></datalist><kbd>Ctrl K</kbd><button class="solid">Ara ↗</button></form>
</section>
<div class="line"><h2 id="title">Model kataloğu</h2><span id="source"></span>
<select id="sort" aria-label="Sıralama"><option value="trend">Trendler</option><option value="downloads">En çok indirilen</option><option value="likes">En beğenilen</option><option value="date">Son güncellenen</option></select>
<button id="view" title="Liste veya kart görünümü" aria-label="Görünümü değiştir">☷</button></div>
<div class="filters">
<select id="task" aria-label="Görev"></select>
<select id="lib" aria-label="Kütüphane"><option value="">Kütüphane</option><option>transformers</option><option>diffusers</option><option>sentence-transformers</option></select>
<select id="lang" aria-label="Dil"><option value="">Dil</option><option value="tr">Türkçe</option><option value="en">İngilizce</option><option value="de">Almanca</option></select>
<select id="size" aria-label="Parametre"><option value="">Parametre</option><option value="1">1B altı</option><option value="8">1B – 8B</option><option value="9">8B üstü</option></select>
<select id="license" aria-label="Lisans"></select>
<select id="format" aria-label="Format"><option value="">Format</option><option>safetensors</option><option>gguf</option></select>
<select hidden id="folder" aria-label="Koleksiyon"></select><button id="reset">Sıfırla</button>
</div>
<div id="grid" aria-live="polite"></div>
<footer>Modelora &nbsp; / &nbsp; HF Model Rehberi <button id="help">Terimler ve veri kaynağı ↗</button></footer>
</main>
<aside hidden id="tray"></aside>
<dialog><button id="close" aria-label="Kapat">×</button><div id="panel"></div></dialog>
<div id="toast" role="status" hidden></div>
</body></html>
