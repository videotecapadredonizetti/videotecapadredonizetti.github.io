'use strict';
const categories=[
['musicas','Músicas'],['relatos','Relatos de quem conviveu com o Padre Donizetti'],['milagres','Milagres, graças e testemunhos'],['reportagens','Reportagens e entrevistas'],['missas','Missas e eventos solenes'],['filmes','Filmes e documentários'],['espetaculos','Espetáculos'],['fragmentos','Recortes e fragmentos'],['livros','Livros'],['noticias','Notícias impressas']
].map(([id,name])=>({id,name:name.toLocaleUpperCase('pt-BR'),cover:'assets/'+id+(['livros','noticias'].includes(id)?'.png':'.webp')}));
const cat=id=>categories.find(c=>c.id===id)||(id==='institucional'?{name:'VÍDEO INSTITUCIONAL',cover:'assets/logo.webp'}:{name:'Sem categoria',cover:'assets/logo.webp'});
// As fichas estáticas já trazem seu próprio registro: não dependem do catálogo completo.
const embeddedRecord=(()=>{try{const element=document.getElementById('vpd-record');if(!element)return null;const r=JSON.parse(element.textContent);return r&&/^VPD\d{6}$/.test(r.code)&&typeof r.title==='string'&&Array.isArray(r.sources)?r:null;}catch{return null;}})();
const base=embeddedRecord?[embeddedRecord]:Array.isArray(window.VPD_CATALOG)?window.VPD_CATALOG:[];
const institutionalFile='assets/video-institucional.mp4';
function records(){return base.map(r=>{if(r.category!=='institucional')return r;const sources=[{type:'local',url:institutionalFile,label:'Vídeo no site'},...r.sources];if(!sources.some(s=>s.type==='archive'&&archiveId(s.url)))sources.push({type:'archive',pending:true,url:'',label:'Internet Archive'});return {...r,sources}});}
const institutional=()=>records().find(r=>r.category==='institucional');
const contactEmail='videotecapadredonizetti@gmail.com';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}};
const youtubeId=s=>{try{if(/^[\w-]{11}$/.test(s))return s;const u=new URL(s);if(u.hostname==='youtu.be')return /^[\w-]{11}$/.test(u.pathname.slice(1))?u.pathname.slice(1):'';if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(u.hostname)){const id=u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1];return /^[\w-]{11}$/.test(id||'')?id:''}}catch{}return ''};
const archiveId=s=>{try{const u=new URL(s);if(['archive.org','www.archive.org'].includes(u.hostname)){const id=u.pathname.match(/^\/(?:details|embed)\/([\w.-]+)/)?.[1];return id||''}}catch{}return ''};
const label=s=>s.type==='local'?'Videoteca Padre Donizetti — Neste site':s.type==='youtube'?'Videoteca Padre Donizetti — YouTube':s.type==='archive'?'Videoteca Padre Donizetti — Internet Archive':s.type==='original'?'Créditos':(s.label||'Outra fonte');
const sourceRank=s=>({local:-1,original:0,youtube:1,archive:2,other:3}[s.type]??4);
function orderedSources(r){return r.sources.map((s,i)=>({s,i})).sort((a,b)=>sourceRank(a.s)-sourceRank(b.s)||a.i-b.i);}
function sourceButtonContent(s){
  const brand=['local','youtube','archive'].includes(s.type);
  const platform=s.type==='local'?'Neste site':s.type==='youtube'?'YouTube':'Internet Archive';
  return '<span class="source-icon" aria-hidden="true">'+(s.type==='archive'?'▤':'▶')+'</span><span class="source-title">'+esc(brand?'Videoteca Padre Donizetti':label(s))+'</span>'+(brand?'<span class="source-platform">'+platform+'</span>':'');
}
const sourceUrl=s=>s.type==='local'&&s.url===institutionalFile?institutionalFile:safeUrl(s.url);
const externalLabel=s=>s.type==='local'?'Abrir vídeo diretamente':s.type==='youtube'?'Abrir vídeo no YouTube':s.type==='archive'?'Abrir vídeo no Archive':s.type==='original'?'Abrir créditos no site externo':'Abrir em nova aba';
// Incorporação somente em reprodutores de plataformas conhecidas. O endereço de
// crédito permanece intacto no link externo; não baixamos nem extraímos a mídia.
function creditEmbed(value){
  const safe=safeUrl(value);
  if(!safe)return null;
  const u=new URL(safe);
  if(u.username||u.password)return null;
  if(['instagram.com','www.instagram.com'].includes(u.hostname)){
    const m=u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)\/?$/);
    if(m){
      const kind=m[1]==='reels'?'reel':m[1];
      return {url:'https://www.instagram.com/'+kind+'/'+m[2]+'/embed/',portrait:true};
    }
  }
  if(['facebook.com','www.facebook.com','web.facebook.com','m.facebook.com'].includes(u.hostname)){
    const video=/^\/reel\/\d+\/?$/.test(u.pathname)||(/^\/watch\/?$/.test(u.pathname)&&/^\d+$/.test(u.searchParams.get('v')||''))||/\/videos\/\d+\/?$/.test(u.pathname);
    if(video)return {url:'https://www.facebook.com/plugins/video.php?'+new URLSearchParams({href:u.href,show_text:'false'}),portrait:false};
  }
  // Outros sites ou links de compartilhamento sem um reprodutor identificado:
  // mantenha a referência externa, sem tentar contornar restrições de incorporação.
  return null;
}
const sourceType=s=>({local:'local',youtube:'yt',archive:'archive',original:'original'}[s.type]||'other');
const demoNote=()=>!base.length?'<div class="notice">Não foi possível carregar os dados do acervo.</div>':'';
const adorn='<div class="ornament" aria-hidden="true"><span class="ornament-art"></span></div>';
const route=(path,params={})=>'#'+path+(Object.keys(params).length?'?'+new URLSearchParams(params):'');
const hasStaticPages=!!document.querySelector('meta[name="vpd-static-pages"]');
const recordHref=code=>hasStaticPages?'/registro/'+encodeURIComponent(code)+'/':'#registro/'+encodeURIComponent(code);
const readRoute=()=>{const direct=location.pathname.match(/^\/registro\/(VPD\d{6})\/?$/i);const raw=location.hash.slice(1)||(direct?'registro/'+direct[1].toUpperCase():'inicio');const at=raw.indexOf('?');return {path:at<0?raw:raw.slice(0,at),params:new URLSearchParams(at<0?'':raw.slice(at+1))}};
function recordList(arr){return arr.length?'<div class="list">'+arr.map(r=>'<a class="record" href="'+esc(recordHref(r.code))+'"><img loading="lazy" alt="" src="'+esc(cat(r.category).cover)+'"><div><div class="code">'+esc(r.code)+(r.demo?' · DEMONSTRAÇÃO':'')+'</div><h3>'+esc(r.title)+'</h3><div class="meta">'+esc(cat(r.category).name)+(r.date?' · '+esc(r.date)+(r.demo?' (exemplo)':''):'')+'</div></div><span class="open">Consultar registro</span></a>').join('')+'</div>':'<div class="empty"><h3>Nenhum registro encontrado</h3><p>Tente outras palavras ou altere os filtros.</p><a class="small-link" href="#acervo">Ver todo o acervo</a></div>'}
function crumbs(items){return '<div class="breadcrumbs"><a href="#inicio">Início</a>'+items.map(x=>'<span aria-hidden="true">/</span>'+(x.href?'<a href="'+esc(x.href)+'">'+esc(x.name)+'</a>':'<span>'+esc(x.name)+'</span>')).join('')+'</div>'}
function institutionalSection(){const r=institutional();return r?'<div class="detail institution"><section aria-label="Vídeo institucional">'+player(r)+'</section><article class="panel"><span class="code">'+esc(r.code)+'</span><h2 style="margin-top:10px">'+esc(r.title)+'</h2><p>Conheça o propósito do acervo e a importância de preservar a memória audiovisual do Padre Donizetti.</p><a class="btn secondary" href="'+esc(recordHref(r.code))+'">Consultar ficha do vídeo</a></article></div>':''}
function codeQuery(q){
  const match=norm(q).trim().match(/^vpd\s*(\d+)$/);
  if(!match)return null;
  const digits=match[1];
  return {prefix:'VPD'+digits,exact:'VPD'+digits.padStart(6,'0'),abbreviated:digits.length<6};
}
// O acervo geral segue os códigos permanentes; cada categoria segue sua playlist.
const defaultOrder=category=>category?'original':'codigo';
function findRecords(q='',category='',sort=defaultOrder(category)){
  const code=codeQuery(q);
  const words=norm(q).trim().split(/\s+/).filter(Boolean);
  const list=records().filter(r=>{
    if(category&&r.category!==category)return false;
    if(code)return r.code===code.exact||(code.abbreviated&&r.code.startsWith(code.prefix));
    const haystack=norm([r.code,r.title,r.description,r.date,cat(r.category).name].join(' '));
    return words.every(w=>haystack.includes(w));
  });
  const categoryOrder=r=>r.category==='institucional'?categories.length:categories.findIndex(c=>c.id===r.category);
  if(sort==='titulo')list.sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'));
  else if(sort==='codigo')list.sort((a,b)=>a.code.localeCompare(b.code));
  else list.sort((a,b)=>categoryOrder(a)-categoryOrder(b)||(a.position??0)-(b.position??0));
  if(code?.abbreviated){
    const exactIndex=list.findIndex(r=>r.code===code.exact);
    if(exactIndex>0)list.unshift(list.splice(exactIndex,1)[0]);
  }
  return list;
}
function searchResults(list,q,limit=Infinity){
  const code=codeQuery(q);
  if(!code?.abbreviated)return recordList(list.slice(0,limit));
  const exact=list.find(r=>r.code===code.exact);
  const similar=list.filter(r=>r.code!==code.exact);
  if(!list.length)return recordList([]);
  let html=exact?'<div class="code-match"><h3>Você quis dizer '+esc(code.exact)+'?</h3><p>Código correspondente, completado com zeros à esquerda.</p>'+recordList([exact])+'</div>':'<p class="code-not-found">Nenhum registro encontrado com o código '+esc(code.exact)+'.</p>';
  if(similar.length&&limit>(exact?1:0))html+='<div class="similar-codes"><h3>Outros códigos que começam com '+esc(code.prefix)+'</h3>'+recordList(similar.slice(0,limit-(exact?1:0)))+'</div>';
  return html;
}
const countText=n=>n+' '+(n===1?'registro encontrado':'registros encontrados');
function homeSearch(){
  const q=$('#q').value.trim(),el=$('#home-results');
  el.hidden=!q;
  if(!q){el.innerHTML='';return;}
  const list=findRecords(q);
  el.innerHTML='<div class="results-head"><p role="status">'+countText(list.length)+'</p>'+(list.length>6?'<a class="small-link" href="'+esc(route('acervo',{q}))+'">Ver todos os resultados</a>':'')+'</div>'+searchResults(list,q,6);
}
function updateCatalogSearch(){
  const q=$('#q').value.trim(),categoria=$('#cat').value,ordem=$('#sort').value;
  const list=findRecords(q,categoria,ordem);
  $('#result-count').textContent=countText(list.length);
  $('#catalog-results').innerHTML=searchResults(list,q);
  try{history.replaceState(history.state,'',route('acervo',{q,categoria,ordem}));}catch{}
}
function go(href){if(location.hash===href)render();else location.hash=href;}
function institutionalShortcut(){
  const r=institutional();
  if(!r)return '';
  const links=orderedSources(r).map(({s})=>{const url=sourceUrl(s);return url?'<a class="external" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.type==='local'?'Abrir vídeo no site':s.type==='youtube'?'Assistir no YouTube':externalLabel(s))+'</a>':s.pending?'<span class="external pending-link">Internet Archive: em preparação</span>':''}).join('');
  return '<div class="institution-shortcut"><a class="btn intro-video" id="institution-jump" href="'+esc(route('inicio',{secao:'institucional'}))+'"><span class="intro-video-icon" aria-hidden="true">▶</span><span><strong>Conheça a Videoteca</strong><small>Assista ao vídeo institucional</small></span></a><div class="institution-links">'+links+'</div></div>';
}
function home(){return '<div class="hero-banner"><img src="assets/banner.webp" alt="Videoteca Padre Donizetti — Memória, História, Fé"></div><div class="shell"><section class="intro"><h1>Catálogo do acervo audiovisual</h1>'+adorn+'<p class="lead">Registros da vida, da obra e da história do Padre Donizetti Tavares de Lima, reunidos e organizados para facilitar a consulta e a pesquisa.</p>'+institutionalShortcut()+'</section>'+demoNote()+'<form id="home-search" class="search-box"><label for="q">Pesquisar no acervo</label><div class="search-row"><div class="search-input-wrap"><input type="search" id="q" placeholder="Título, palavra da descrição, data ou código VPD..." autocomplete="off"></div><button class="btn" type="submit">Pesquisar</button></div></form><section class="section" id="home-results" aria-label="Resultados da pesquisa" hidden></section><section class="section" id="categorias"><div class="section-head"><h2>Explore por categoria</h2><a href="#acervo">Ver catálogo completo</a></div><div class="category-grid">'+categories.map(c=>'<a class="category" href="'+route('acervo',{categoria:c.id})+'"><img src="'+c.cover+'" alt="" loading="lazy"><div class="catbody"><h3>'+esc(c.name)+'</h3><small>'+records().filter(r=>r.category===c.id).length+' '+(records().filter(r=>r.category===c.id).length===1?'registro':'registros')+'</small></div></a>').join('')+'</div></section><section class="section" id="institucional"><div class="section-head"><h2>Conheça a Videoteca</h2></div>'+institutionalSection()+'</section></div>'}
function catalog(params){const q=params.get('q')||'',category=params.get('categoria')||'',sort=params.get('ordem')||defaultOrder(category);const list=findRecords(q,category,sort),backHref=route('inicio',{secao:'categorias'});return '<div class="shell"><div class="page-head"><div class="detail-nav">'+crumbs(category?[{name:'Acervo',href:'#acervo'},{name:cat(category).name}]:[{name:'Acervo'}])+'<a class="back-top" href="'+esc(backHref)+'">Voltar às categorias</a></div><h1>'+esc(category?cat(category).name:'Catálogo geral')+'</h1><p class="meta" style="margin-top:10px">Consulte os registros por categoria, título, descrição, data original ou código.</p></div>'+demoNote()+'<form class="search-box filters" id="filters"><div class="filter-field"><label for="q">Pesquisar</label><div class="search-input-wrap"><input id="q" type="search" placeholder="Título, descrição, data ou código" value="'+esc(q)+'"></div></div><div class="filter-field"><label for="cat">Categoria</label><select id="cat"><option value="">Todas as categorias</option>'+categories.map(c=>'<option value="'+c.id+'" '+(category===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></div><div class="filter-field"><label for="sort">Ordenação</label><select id="sort"><option value="original" '+(sort==='original'?'selected':'')+'>Ordem das playlists</option><option value="titulo" '+(sort==='titulo'?'selected':'')+'>Título (A–Z)</option><option value="codigo" '+(sort==='codigo'?'selected':'')+'>Código VPD</option></select></div><button class="btn" type="submit">Filtrar</button></form><div class="results-head"><p id="result-count" role="status">'+countText(list.length)+'</p><a class="small-link" href="#acervo">Limpar filtros</a></div><section class="section" id="catalog-results" aria-label="Resultados da pesquisa">'+searchResults(list,q)+'</section><div class="section"><a class="btn secondary" href="'+esc(backHref)+'">Voltar às categorias</a></div></div>'}
function descriptionHtml(desc){return esc(desc||'Descrição não informada.').replace(/https:\/\/[^\s<>"']+/g,match=>{const linked=match.replace(/\*{2,}[.,;]?$/,'');const suffix=match.slice(linked.length);const raw=linked.replace(/&amp;/g,'&');const u=safeUrl(raw);return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+linked+'</a>'+suffix:match})}
function player(r){
  const institutional=r.category==='institucional';
  if(!r.sources.length)return '<p class="notice">Nenhuma fonte de reprodução disponível no momento. A documentação continua acessível.</p>';
  const options=orderedSources(r).map(({s,i})=>'<div class="source"><button class="'+sourceType(s)+'" data-source="'+i+'" aria-controls="player-frame" aria-label="'+esc(label(s)+(s.pending?' — em preparação':''))+'" aria-pressed="false"'+(s.pending?' disabled':'')+'>'+sourceButtonContent(s)+'</button>'+(sourceUrl(s)?'<a class="external" href="'+esc(sourceUrl(s))+'" target="_blank" rel="noopener noreferrer">'+esc(externalLabel(s))+'</a>':'<span class="external">'+(s.pending?'Em preparação':'Link externo indisponível')+'</span>')+'</div>').join('');
  return '<h2 class="source-heading">Escolha onde deseja assistir ao vídeo</h2><div class="sources'+(!institutional&&r.sources.length===3?' credits-three':!institutional&&r.sources.length===2?' credits-two':'')+'">'+options+'</div><div id="player-frame" class="player-frame" hidden><div id="screen" class="screen" aria-live="polite"></div><div id="player-tools" class="player-tools" hidden><span id="fullscreen-status" class="fullscreen-status" role="status"></span><button id="fullscreen-toggle" type="button" class="fullscreen-toggle" aria-pressed="false"><span aria-hidden="true">⛶</span> <span id="fullscreen-text">Tela cheia</span></button></div></div><p class="source-note" id="player-note" role="status">'+(institutional?'O vídeo institucional está disponível diretamente no site. As fontes externas dependem da disponibilidade de cada plataforma.':'A reprodução depende das permissões de cada plataforma. Os créditos remetem ao material indicado na descrição; quando a incorporação não estiver disponível, use o link externo.')+'</p>';
}
function detail(r){const inst=r.category==='institucional',backHref=inst?'#inicio':route('acervo',{categoria:r.category}),backText=inst?'Voltar ao início':'Voltar à categoria';return '<div class="shell"><div class="page-head"><div class="detail-nav">'+crumbs([{name:'Acervo',href:'#acervo'}, {name:cat(r.category).name,href:backHref},{name:r.code}])+'<a class="back-top" href="'+esc(backHref)+'">'+backText+'</a></div><h1>'+esc(r.title)+'</h1><div class="code-row"><span class="code">'+esc(r.code)+'</span><span class="pill">'+esc(cat(r.category).name)+'</span><button class="copy" id="copy-code">Copiar código</button><button class="copy" id="copy-link">Copiar link</button></div></div>'+demoNote()+'<div class="detail"><section aria-label="Reprodução do vídeo">'+player(r)+'</section><article class="panel"><h2>Descrição do registro</h2><div class="description">'+descriptionHtml(r.description)+'</div><hr><div class="meta">Código de referência: <strong>'+esc(r.code)+'</strong></div><div class="meta" style="margin-top:8px">Categoria: '+esc(cat(r.category).name)+'</div></article></div><div class="section"><a class="btn secondary" href="'+(inst?'#inicio':route('acervo',{categoria:r.category}))+'">'+(inst?'Voltar ao início':'Voltar à categoria')+'</a></div></div>'}
function about(){return '<div class="shell"><div class="page-head">'+crumbs([{name:'Sobre'}])+'<h1>Sobre a Videoteca</h1></div><article class="panel about"><h2>Memória • História • Fé</h2>'+adorn+'<p>A Videoteca Padre Donizetti nasceu em 16 de outubro de 2026, com a publicação de seu primeiro vídeo no YouTube, intitulado <em>Documentário "O PODER DA FÉ" (Padre Donizetti Tavares de Lima - Tambaú - 1955)</em>. Sua origem está profundamente ligada à história pessoal de seu idealizador, R. M. V., que viveu seus primeiros 18 anos em Tambaú, onde cresceu em meio à devoção familiar ao Padre Donizetti. As visitas ao Santuário e à casa do sacerdote, a presença de inúmeros romeiros e os testemunhos de graças e milagres marcaram sua juventude e despertaram o desejo de levar essa história ao conhecimento de outras pessoas.</p><p>Inicialmente concebida como uma forma de reunir materiais audiovisuais de interesse pessoal e facilitar o seu compartilhamento, a iniciativa logo revelou um propósito maior. À medida que os primeiros vídeos eram reunidos, tornou-se evidente que aqueles registros possuíam um valor histórico, cultural e religioso que ultrapassava o interesse individual. A dificuldade de reencontrar determinadas produções e o risco de seu desaparecimento ao longo do tempo motivaram a transformação daquele conjunto de vídeos em um acervo histórico organizado e permanentemente dedicado à preservação dessa memória.</p><p>A Videoteca Padre Donizetti tem como missão reunir, organizar, preservar e difundir os registros audiovisuais relacionados à vida, à obra, à história e à devoção ao Padre Donizetti Tavares de Lima, sacerdote que marcou profundamente a história religiosa de Tambaú, no interior do Estado de São Paulo, e cuja memória permanece viva na devoção de milhares de fiéis.</p><p>O acervo reúne documentários, reportagens, entrevistas, testemunhos, músicas, celebrações religiosas, apresentações artísticas, livros, notícias impressas e outros registros produzidos ao longo das décadas por diferentes pessoas, emissoras e instituições. Das grandes produções audiovisuais às mais singelas filmagens particulares, cada registro possui seu valor, podendo revelar acontecimentos, experiências e detalhes que, de outra forma, poderiam cair no esquecimento.</p><p>Inspirada também nos 20 anos de experiência de seu idealizador no meio acadêmico, a Videoteca dedica especial atenção à documentação de seu acervo. Os registros recebem códigos permanentes de identificação (no formato VPD000000) e são organizados por categorias temáticas (“MÚSICAS”, “REPORTAGENS E ENTREVISTAS”, “ESPETÁCULOS”, “NOTÍCIAS IMPRESSAS”, etc.), valorizando suas datas originais de produção, transmissão ou publicação, seus contextos históricos e a identificação de suas respectivas fontes e créditos.</p><p>O projeto está estruturado em três plataformas complementares: o site oficial, dedicado à catalogação, à documentação e à pesquisa histórica; o YouTube, voltado à divulgação e ao acesso aos conteúdos audiovisuais; e o Internet Archive, destinado a contribuir para a preservação digital do acervo a longo prazo.</p><p>De caráter histórico, cultural e religioso, a Videoteca Padre Donizetti é uma iniciativa independente e sem fins lucrativos. Movido pela devoção e inspirado no chamado cristão à evangelização, o idealizador da Videoteca busca, por meio da internet, ultrapassar fronteiras geográficas e levar ao maior número possível de pessoas o conhecimento da vida, das obras e dos relatos de milagres do Padre Donizetti.</p><p>A Videoteca também convida todos aqueles que possuem links da internet, entrevistas, filmagens, fotografias, livros, jornais ou outros documentos relacionados ao sacerdote a colaborar com essa missão. Cada contribuição poderá ajudar a resgatar uma parte da história e a preservar documentos de grande valor para pesquisadores, historiadores, devotos e futuras gerações. Os interessados em colaborar poderão entrar em contato com a Videoteca por meio da página <a href="#contato" style="color:var(--gold-dark)"><strong>Contato</strong></a>.</p><p>Mais do que reunir registros do passado, a Videoteca Padre Donizetti busca construir uma ponte entre gerações, mantendo viva uma história de fé, devoção e esperança. Seu propósito é contribuir para que esse patrimônio histórico e religioso permaneça acessível, conhecido, compartilhado e jamais esquecido.</p><p style="text-align:center;color:var(--gold-dark);margin:28px 0 4px"><strong>O tempo passou. A fé permanece.</strong></p><p style="text-align:center;color:var(--gold-dark);margin-top:0"><em>Preservando o passado para as futuras gerações.</em></p><div class="about-actions"><a class="btn platform-youtube" href="https://www.youtube.com/@VideotecaPadreDonizetti" target="_blank" rel="noopener noreferrer"><span class="youtube-symbol" aria-hidden="true">▶</span>Visitar a Videoteca no YouTube</a><a class="btn platform-archive" href="https://archive.org/details/@videoteca_padre_donizetti/lists" target="_blank" rel="noopener noreferrer"><span class="archive-symbol" aria-hidden="true">▤</span>Visitar a Videoteca no Internet Archive</a></div></article></div>'}
function contact(){
  return '<div class="shell"><div class="page-head">'+crumbs([{name:'Contato'}])+'<h1>Entre em contato</h1></div><article class="panel about contact-panel"><h2>Contribua com a preservação desta história</h2>'+adorn+'<p>Se você conhece ou possui algum dos materiais abaixo relacionados ao Padre Donizetti Tavares de Lima, entre em contato com a Videoteca:</p><ul style="font-size:17px"><li>Links para materiais disponíveis na internet;</li><li>Vídeos e filmagens;</li><li>Fotografias;</li><li>Gravações de áudio;</li><li>Entrevistas, relatos e testemunhos;</li><li>Livros, jornais, revistas e outros documentos;</li><li>Outros registros históricos.</li></ul><p>Sua colaboração poderá contribuir para a ampliação do acervo e para a preservação de sua memória audiovisual para as futuras gerações.</p><p>Se possível, informe a origem, a data e o contexto do material.</p><div class="contact-box"><span class="contact-label"><span aria-hidden="true">✉</span> E-mail institucional</span><span class="contact-email">'+contactEmail+'</span><div class="contact-actions"><button class="btn" id="copy-email" type="button">Copiar endereço</button></div><p class="meta">Copie o endereço e utilize o serviço de e-mail de sua preferência.</p></div></article></div>';
}
function showPlayerTools(show){const tools=$('#player-tools');if(tools)tools.hidden=!show;}
function syncExpansion(){
  const frame=$('#player-frame'),toggle=$('#fullscreen-toggle'),status=$('#fullscreen-status'),label=$('#fullscreen-text');
  if(!frame||!toggle||!label)return;
  const expanded=frame.classList.contains('is-expanded'),full=document.fullscreenElement===frame||document.webkitFullscreenElement===frame;
  toggle.setAttribute('aria-pressed',String(expanded||full));
  label.textContent=expanded?'Sair da ampliação':full?'Sair da tela cheia':'Tela cheia';
  if(status)status.textContent=expanded?'Modo ampliado nesta janela':'';
}
function resetExpansion(){
  const frame=$('#player-frame');
  if(frame?.classList.contains('is-expanded'))frame.classList.remove('is-expanded');
  document.body?.classList.remove('player-expanded');
  if(frame&&(document.fullscreenElement===frame||document.webkitFullscreenElement===frame)){
    try{const exit=document.exitFullscreen||document.webkitExitFullscreen;Promise.resolve(exit?.call(document)).catch(()=>{});}catch{}
  }
  syncExpansion();
}
async function togglePlayerFullscreen(){
  const frame=$('#player-frame');
  if(!frame||!$('#screen')?.querySelector('video,iframe'))return;
  if(frame.classList.contains('is-expanded')||document.fullscreenElement===frame||document.webkitFullscreenElement===frame){resetExpansion();return;}
  const request=frame.requestFullscreen||frame.webkitRequestFullscreen;
  if(request&&document.fullscreenEnabled!==false){
    try{await Promise.resolve(request.call(frame));syncExpansion();return;}catch{}
  }
  // An embedded preview or browser policy may deny the Fullscreen API.
  // Keep the same media element and enlarge it within the visible viewport.
  frame.classList.add('is-expanded');document.body.classList.add('player-expanded');syncExpansion();
}
document.addEventListener('fullscreenchange',syncExpansion);
document.addEventListener('webkitfullscreenchange',syncExpansion);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#player-frame')?.classList.contains('is-expanded')){e.preventDefault();resetExpansion();$('#fullscreen-toggle')?.focus();}});
let selectedRecord=null;
function render(){resetExpansion();const {path,params}=readRoute();
// Se um recurso estiver indisponível, preserve o HTML que já foi publicado.
if(hasStaticPages&&!base.length&&$('#app')?.children.length){
  const legacy=location.hash.match(/^#registro\/(VPD\d{6})$/i);
  if(legacy&&location.pathname==='/')location.replace(recordHref(legacy[1].toUpperCase()));
  return;
}
selectedRecord=null;let html;let nav=path;if(path.startsWith('registro/')){selectedRecord=records().find(r=>r.code===decodeURIComponent(path.slice(9)));html=selectedRecord?detail(selectedRecord):'<div class="shell"><div class="page-head"><h1>Registro não encontrado</h1></div><section class="empty"><a href="#acervo">Ver catálogo</a></section></div>';nav='acervo'}else html=path==='acervo'?catalog(params):path==='sobre'?about():path==='contato'?contact():home();$('#app').innerHTML=html;document.querySelectorAll('[data-nav]').forEach(a=>{a.classList.toggle('active',a.dataset.nav===nav);if(a.dataset.nav===nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});document.title=(selectedRecord?selectedRecord.code+' — '+selectedRecord.title:path==='acervo'?'Catálogo geral':path==='sobre'?'Sobre':path==='contato'?'Contato':'Catálogo audiovisual')+' | Videoteca Padre Donizetti';window.scrollTo(0,0);bind();if(path==='inicio'&&['categorias','institucional'].includes(params.get('secao')))requestAnimationFrame(()=>document.getElementById(params.get('secao'))?.scrollIntoView({block:'start'}))}
// Só revela o reprodutor após uma escolha; em telas pequenas, torna a área visível
// quando os controles já estão longe da parte inferior da janela.
function revealPlayer(frame){
  frame.hidden=false;
  requestAnimationFrame(()=>{
    if(frame.isConnected&&!frame.hidden&&frame.getBoundingClientRect().top>window.innerHeight-140){
      frame.scrollIntoView({block:'start',behavior:'auto'});
    }
  });
}
function playerMessage(screen,s,message){
  const url=sourceUrl(s);
  screen.classList.remove('credit-portrait');
  screen.classList.add('player-message');
  screen.innerHTML='<p>'+esc(message)+'</p>'+(url?'<a class="small-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(externalLabel(s))+'</a>':'');
}
function playSource(r,i){
  const s=r.sources[i];
  if(!s||s.pending)return;
  const playerFrame=$('#player-frame'),screen=$('#screen'),note=$('#player-note');
  if(!playerFrame||!screen||!note)return;
  document.querySelectorAll('[data-source]').forEach(b=>{const on=Number(b.dataset.source)===i;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
  resetExpansion();showPlayerTools(false);
  screen.classList.remove('credit-portrait','player-message');
  screen.innerHTML='';
  revealPlayer(playerFrame);
  if(s.type==='local'&&sourceUrl(s)){
    const v=document.createElement('video');
    v.src=institutionalFile;v.controls=true;v.playsInline=true;v.preload='metadata';v.autoplay=true;
    v.setAttribute('aria-label','Vídeo institucional da Videoteca Padre Donizetti');
    v.addEventListener('error',()=>{
      if(!screen.isConnected||!screen.contains(v))return;
      showPlayerTools(false);resetExpansion();
      playerMessage(screen,s,'Não foi possível carregar o vídeo nesta conexão. Abra o arquivo diretamente ou escolha outra fonte.');
      note.textContent='Não foi possível reproduzir a cópia do site.';
    });
    screen.append(v);showPlayerTools(true);v.play().catch(()=>{});
    note.textContent='Fonte selecionada: cópia do vídeo institucional hospedada no próprio site, independente do YouTube.';
    return;
  }
  if(s.demo){
    const v=document.createElement('video');
    v.src='assets/demo.mp4';v.controls=true;v.playsInline=true;v.autoplay=true;v.setAttribute('aria-label','Vídeo de demonstração');
    screen.append(v);showPlayerTools(true);v.play().catch(()=>{});
    note.textContent='Demonstração: '+label(s)+' selecionado. O vídeo de teste não provém desta plataforma.';
    return;
  }
  let embed='';
  if(s.type==='youtube'||s.type==='original'){
    const id=youtubeId(s.url||s.youtubeId||'');
    if(id)embed='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
  }
  if(s.type==='archive'||s.type==='original'){
    const id=archiveId(s.url||'');
    if(id)embed='https://archive.org/embed/'+encodeURIComponent(id);
  }
  if(!embed&&s.type==='original'){
    const credit=creditEmbed(s.url||'');
    if(credit){embed=credit.url;if(credit.portrait)screen.classList.add('credit-portrait')}
  }
  if(embed){
    const frame=document.createElement('iframe');
    frame.src=embed;frame.title='Reprodutor '+label(s);
    frame.allow='accelerometer; encrypted-media; picture-in-picture; fullscreen; autoplay';frame.allowFullscreen=true;frame.setAttribute('allowfullscreen','');frame.referrerPolicy='strict-origin-when-cross-origin';
    screen.append(frame);showPlayerTools(true);
    note.textContent='Fonte selecionada: '+label(s)+'. A reprodução depende da disponibilidade e das permissões de incorporação.'+(s.type==='original'?' Se não carregar, use o link externo abaixo do botão Créditos.':'');
  }else{
    playerMessage(screen,s,sourceUrl(s)?'Esta fonte não dispõe de reprodução incorporada no site. Acesse o material pelo link externo.':'Não há um endereço de reprodução disponível para esta fonte.');
    note.textContent='Fonte selecionada: '+label(s)+'.';
  }
}
let timer;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2800)}
async function copy(value){try{await navigator.clipboard.writeText(value);toast('Copiado.')}catch{toast('Não foi possível copiar automaticamente. Copie manualmente: '+value)}}
function bind(){if($('#fullscreen-toggle'))$('#fullscreen-toggle').onclick=togglePlayerFullscreen;if($('#copy-email'))$('#copy-email').onclick=()=>copy(contactEmail);if($('#institution-jump'))$('#institution-jump').onclick=e=>{if(location.hash===e.currentTarget.getAttribute('href')){e.preventDefault();$('#institucional')?.scrollIntoView({block:'start'})}};if($('#home-search')){$('#q').addEventListener('input',homeSearch);$('#home-search').onsubmit=e=>{e.preventDefault();go(route('acervo',{q:$('#q').value.trim()}))}}if($('#filters')){const filter=()=>{go(route('acervo',{q:$('#q').value.trim(),categoria:$('#cat').value,ordem:$('#sort').value}))};$('#q').addEventListener('input',updateCatalogSearch);$('#filters').onsubmit=e=>{e.preventDefault();filter()};$('#cat').onchange=()=>go(route('acervo',{q:$('#q').value.trim(),categoria:$('#cat').value}));$('#sort').onchange=filter}const active=selectedRecord||(readRoute().path==='inicio'?institutional():null);if(active){document.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>playSource(active,Number(b.dataset.source)));if($('#copy-code'))$('#copy-code').onclick=()=>copy(active.code);if($('#copy-link'))$('#copy-link').onclick=()=>copy(new URL(recordHref(active.code),location.origin+'/').href)}}
window.addEventListener('hashchange',render);render();
