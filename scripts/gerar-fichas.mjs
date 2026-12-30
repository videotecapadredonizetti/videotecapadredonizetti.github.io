// Gera a publicação estática a partir do catálogo atual, sem alterar os arquivos de origem.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out=path.join(root,'_site');
const site='https://videotecapadredonizetti.github.io/';
const categorias={musicas:'Músicas',relatos:'Relatos de quem conviveu com o Padre Donizetti',milagres:'Milagres, graças e testemunhos',reportagens:'Reportagens e entrevistas',missas:'Missas e eventos solenes',filmes:'Filmes e documentários',espetaculos:'Espetáculos',fragmentos:'Recortes e fragmentos',livros:'Livros',noticias:'Notícias impressas',institucional:'Vídeo institucional'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const recordPath=code=>'registro/'+code+'/';
const catalogText=fs.readFileSync(path.join(root,'catalogo.js'),'utf8');
const matched=catalogText.match(/^\s*window\.VPD_CATALOG\s*=\s*(\[[\s\S]*\])\s*;?\s*$/);
if(!matched)throw new Error('Formato inesperado de catalogo.js; publicação interrompida.');
const records=JSON.parse(matched[1]);
if(!Array.isArray(records)||!records.length)throw new Error('Catálogo vazio; publicação interrompida.');
const codes=new Set();
for(const r of records){
  if(!r||typeof r.code!=='string'||!/^VPD\d{6}$/.test(r.code)||codes.has(r.code))throw new Error('Código VPD inválido ou duplicado.');
  if(typeof r.title!=='string'||!r.title.trim()||!Object.hasOwn(categorias,r.category)||!Array.isArray(r.sources))throw new Error('Ficha incompleta: '+r.code);
  codes.add(r.code);
}
const template=fs.readFileSync(path.join(root,'index.html'),'utf8');
const requiredFiles=['index.html','catalogo.js','app.js','style.css','robots.txt'];
for(const file of requiredFiles)if(!fs.statSync(path.join(root,file)).isFile())throw new Error('Arquivo obrigatório ausente: '+file);
if(!fs.statSync(path.join(root,'assets')).isDirectory())throw new Error('Pasta assets ausente.');
const verificationFiles=fs.readdirSync(root).filter(name=>/^google[a-f0-9]+\.html$/i.test(name));
// Preserva arquivos de verificação publicados; não gera nem modifica seus conteúdos.
function replaceOnce(str,pattern,replacement){if(!pattern.test(str))throw new Error('Modelo index.html incompatível: '+pattern);return str.replace(pattern,()=>replacement);}
let html=replaceOnce(template,/<head>/i,'<head>\n<base href="/">\n<meta name="vpd-static-pages" content="1">');
// Versionamento por conteúdo: evita servir catálogo antigo depois de uma atualização.
for(const file of ['app.js','catalogo.js','style.css']){
  const hash=createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,16);
  const pattern=new RegExp('(?:src|href)="'+file.replace('.','\\.')+'(?:\\?[^"\\s]*)?"');
  const attribute=file.endsWith('.css')?'href':'src';
  html=replaceOnce(html,pattern,`${attribute}="${file}?v=${hash}"`);
}
// O JSON inline é inerte e escapado: textos do catálogo não podem fechar a tag script.
function inlineRecord(record){
  const chars={'<':'\\u003c','>':'\\u003e','&':'\\u0026','\u2028':'\\u2028','\u2029':'\\u2029'};
  return JSON.stringify(record).replace(/[<>&\u2028\u2029]/g,c=>chars[c]);
}
function page({title,description,url,body,record}){
  let result=replaceOnce(html,/<title>[\s\S]*?<\/title>/i,'<title>'+esc(title)+'</title>');
  result=replaceOnce(result,/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,'<meta name="description" content="'+esc(description)+'">\n<link rel="canonical" href="'+esc(url)+'">');
  if(record){
    // Cada ficha utiliza apenas seus próprios dados, incluídos no HTML.
    // O catálogo completo continua sendo carregado na página principal.
    result=replaceOnce(result,/<script\s+defer\s+src="catalogo\.js(?:\?[^"\s]*)?"\s*><\/script>/i,'<script type="application/json" id="vpd-record">'+inlineRecord(record)+'</script>');
  }
  return replaceOnce(result,/<main id="app"><\/main>/i,'<main id="app">'+body+'</main>');
}
function sources(r){
  const links=[];
  if(r.category==='institucional')links.push('<li><a href="/assets/video-institucional.mp4">Vídeo institucional no site</a></li>');
  const rank=s=>({original:0,youtube:1,archive:2}[s?.type]??3);
  const ordered=r.category==='institucional'?r.sources:[...r.sources].sort((a,b)=>rank(a)-rank(b));
  for(const s of ordered){
    if(!s||s.pending)continue;
    try{
      const url=new URL(s.url);
      if(url.protocol!=='https:'||url.username||url.password)continue;
      const label=s.type==='youtube'?'YouTube':s.type==='archive'?'Internet Archive':s.type==='original'?'Créditos':'Fonte adicional';
      links.push('<li><a href="'+esc(url.href)+'">'+esc(label)+'</a></li>');
    }catch{}
  }
  return links.length?'<h2>Fontes do registro</h2><ul>'+links.join('')+'</ul>':'';
}
const titleRoot='Catálogo audiovisual | Videoteca Padre Donizetti';
const descriptionRoot='Catálogo audiovisual da Videoteca Padre Donizetti. Memória, história e fé.';
const grouped=Object.entries(categorias).map(([id,name])=>{
  const list=records.filter(r=>r.category===id).sort((a,b)=>(a.position??0)-(b.position??0));
  return list.length?'<section><h2>'+esc(name)+'</h2><ul>'+list.map(r=>'<li><a href="/'+recordPath(r.code)+'">'+esc(r.code+' — '+r.title)+'</a></li>').join('')+'</ul></section>':'';
}).join('');
const home=page({title:titleRoot,description:descriptionRoot,url:site,body:'<div class="shell"><h1>Catálogo do acervo audiovisual</h1><p>'+esc(descriptionRoot)+'</p>'+grouped+'</div>'});
const pages=records.map(r=>{
  const title=r.code+' — '+r.title+' | Videoteca Padre Donizetti';
  const description=r.code+' · '+categorias[r.category]+' · '+r.title;
  const body='<div class="shell"><div class="page-head"><h1>'+esc(r.title)+'</h1><p class="meta">'+esc(r.code+' · '+categorias[r.category])+(r.date?' · '+esc(r.date):'')+'</p></div><article class="panel"><p>Registro do acervo audiovisual da Videoteca Padre Donizetti.</p>'+sources(r)+'<p><a href="/#acervo">Consultar o catálogo</a></p></article></div>';
  return {dir:recordPath(r.code),html:page({title,description,url:site+recordPath(r.code),body,record:r})};
});
const urls=[site,...pages.map(p=>site+p.dir)];
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>'  <url><loc>'+esc(url)+'</loc></url>').join('\n')+'\n</urlset>\n';
// Só escrevemos na pasta de saída. O catálogo de entrada permanece intacto.
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const file of [...requiredFiles.filter(f=>f!=='index.html'),...verificationFiles])fs.copyFileSync(path.join(root,file),path.join(out,file));
fs.cpSync(path.join(root,'assets'),path.join(out,'assets'),{recursive:true});
fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.writeFileSync(path.join(out,'index.html'),home);
for(const p of pages){const dir=path.join(out,p.dir);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),p.html);}
fs.writeFileSync(path.join(out,'sitemap.xml'),sitemap);
console.log(`${records.length} fichas individuais; ${urls.length} URLs no sitemap; ${verificationFiles.length} arquivo(s) de verificação preservado(s).`);
