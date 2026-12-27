'use strict';
const $ = selector => document.querySelector(selector);
const roles = ['Бизнес-аналитик','Системный аналитик','Технический ассистент','Грантрайтер','Менеджер по закупкам'];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const typed = $('#typed');
$('#professions').textContent = roles.join(', ');
let role = 0, timer;
function typeRoles() {
  clearTimeout(timer);
  typed.textContent = roles[role];
  typed.classList.remove('typing');
  if (motion.matches || document.hidden) return;
  function tick(erasing) {
    const n = typed.textContent.length;
    typed.classList.add('typing');
    if (erasing && n) {
      typed.textContent = roles[role].slice(0, n - 1);
      timer = setTimeout(()=>tick(true), 42);
    } else if (erasing) {
      role = (role + 1) % roles.length;
      timer = setTimeout(()=>tick(false), 160);
    } else if (n < roles[role].length) {
      typed.textContent = roles[role].slice(0,n+1);
      timer = setTimeout(()=>tick(false), 70);
    } else typeRoles();
  }
  timer = setTimeout(()=>tick(true), 2550);
}
motion.addEventListener('change',typeRoles);
document.addEventListener('visibilitychange',typeRoles);
typeRoles();

const items = [...projects,...topics];
const byId = new Map(items.map(item=>[item.id,item]));
const view = $('#view'), world = $('#world'), query = $('#query'), dialog = $('dialog');
const edges = [], buttons = new Map();
const normalize = str => str.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim();
const tokens = str => normalize(str).split(' ').filter(Boolean);
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
function el(tag, text, cls) {
  const part = document.createElement(tag);
  part.textContent = text;
  if (cls) part.className = cls;
  return part;
}
for (const topic of topics) {
  topic.related = projects.filter(p=>p.related.includes(topic.id)).map(p=>p.id);
  topic.words = tokens(topic.name+' '+topic.terms);
}
for (const p of projects) {
  p.words = tokens([p.name,p.role,p.lead,p.result,p.terms,p.summary].join(' '));
  p.allWords = [...p.words,...p.related.flatMap(id=>byId.get(id).words)];
  for (const id of p.related) {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    $('#edges').append(path);
    edges.push({from:p.id,to:id,path});
  }
}
// В одном слое два проекта связаны общим навыком, ролью или инструментом.
// У двух тем общая связь означает, что обе встречаются в одном проекте.
const peers=new Map(items.map(item=>[item.id,[]]));
for(let i=0;i<items.length;i++){
  const a=items[i];
  for(const b of items.slice(i+1)){
    if(a.kind!==b.kind)continue;
    const shared=a.related.filter(id=>b.related.includes(id));
    if(!shared.length)continue;
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    const desc=document.createElementNS(path.namespaceURI,'title');
    desc.textContent=shared.map(id=>byId.get(id).name).join(', ');
    path.append(desc);
    $('#edges').append(path);
    edges.push({from:a.id,to:b.id,path,layer:a.kind,shared});
    peers.get(a.id).push(b.id);
    peers.get(b.id).push(a.id);
  }
}
function highlight(item) {
  for (const [id,b] of buttons) {
    b.classList.toggle('hot',item?.id===id);
    b.classList.toggle('faded',!!item && item.id!==id && !(category==='all'?item.related:peers.get(item.id)).includes(id));
  }
  for(const {from,to,path} of edges) {
    const on = item?.id===from || item?.id===to;
    path.classList.toggle('active',on);
    path.classList.toggle('faded',!!item && !on);
  }
}
function select(item) {
  if (item.kind==='project') return openProject(item);
  category='all';
  query.value = item.name;
  filter();
  bringGraphIntoView();
}
for (const item of items) {
  const b = el('button','','node '+item.kind);
  b.id = 'node-'+item.id;
  b.append(el('span',item.name));
  if(item.kind==='project') b.setAttribute('aria-haspopup','dialog');
  else b.setAttribute('aria-label','Показать проекты по теме «'+item.name+'»');
  b.addEventListener('click',()=>select(item));
  b.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse' && !drag) highlight(item); });
  b.addEventListener('pointerleave',()=>highlight(null));
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible')) highlight(item);});
  b.addEventListener('blur',()=>highlight(null));
  buttons.set(item.id,b);
  $('#nodes').append(b);
}
let category='all',expanded=false,results=[];
const filters=[...document.querySelectorAll('[data-filter]')];
const list=$('#experience-list');
function icon(d) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const line=document.createElementNS(svg.namespaceURI,'path');
  line.setAttribute('d',d);
  svg.append(line);
  return svg;
}
function showContent(box,p){
  box.append(el('p',p.role,'subtitle'),el('p',p.lead),el('p',p.result));
  const tags=el('div','','tags'), links=el('div','','links');
  for(const id of p.related){
    const tag=el('button',byId.get(id).name);
    tag.addEventListener('click',()=>{
      if(dialog.open)dialog.close();
      select(byId.get(id));
    });
    tags.append(tag);
  }
  for(const [label,url] of p.links){
    const a=el('a',label);
    a.href=url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    a.append(icon('M5 19 19 5M6 5h13v13'));
    links.append(a);
  }
  box.append(tags);
  if(p.links.length)box.append(links);
}
function openProject(p){
  const title=el('h2',p.name),info=$('#info');
  title.id='name';
  info.replaceChildren(title);
  showContent(info,p);
  dialog.showModal();
  dialog.scrollTop=0;
}
function bringGraphIntoView(){
  const place=$('#graph').getBoundingClientRect();
  if(place.top < -12 || place.bottom>innerHeight+30){
    $('#graph').scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
  }
}
function drawList(){
  const searching=!!normalize(query.value);
  const hits=workList.filter(p=>results.includes(p));
  list.replaceChildren();
  $('#selection').hidden=!searching;
  $('#selection span').textContent='«'+query.value.trim()+'» · '+(hits.length?'Найдено: '+hits.length:'Нет совпадений');
  const showAll=expanded||searching||category==='project';
  for(const p of showAll?hits:hits.slice(0,3)){
    const row=el('details','');
    row.id='work-'+p.id;
    const summary=el('summary',''), name=el('span','');
    name.append(el('strong',p.name),el('small',p.period));
    summary.append(name,el('span',p.summary,'summary'),el('span','','icon'));
    const body=el('div','','description');
    row.append(summary,body);
    row.addEventListener('toggle',()=>{if(row.open&&!body.childElementCount)showContent(body,p);});
    list.append(row);
  }
  const more=$('#more');
  more.hidden=searching||category==='project'||hits.length<=3;
  more.setAttribute('aria-expanded',String(showAll));
  more.textContent=expanded?'Свернуть список':'Показать ещё '+(hits.length-3)+' проектов';
  more.append(icon('m5 9 7 7 7-7'));
}
$('#more').onclick=()=>{
  expanded=!expanded;
  drawList();
  if(expanded) list.children[3]?.querySelector('summary')?.focus({preventScroll:true});
  else $('#experience').scrollIntoView({block:'start'});
};
$('#reset').onclick=()=>{clearSearch();bringGraphIntoView();};
for(const button of filters){
  button.onclick=()=>{
    category=button.dataset.filter;
    query.value='';
    expanded=false;
    filter();
  };
}
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('close',()=>highlight(null));

let visible = items, matched = [], scale=1, dx=0, dy=0, drag;
function filter() {
  const text=normalize(query.value), words=tokens(text);
  $('#clear').hidden=!query.value;
  $('kbd').hidden=!!query.value;
  const matches=(tokens,w)=>tokens.some(t=>t.startsWith(w));
  const exact=topics.find(t=>normalize(t.name)===text);
  const hits=projects.filter(p=>exact?p.related.includes(exact.id):words.every(w=>matches(p.allWords,w)));
  matched=exact?[exact]:topics.filter(t=>words.some(w=>(words.length===1||w.length>2||w==='ии'||w==='ai') && matches(t.words,w)) && hits.some(p=>p.related.includes(t.id)));
  const relevant=matched.length ? matched : topics.filter(t=>hits.some(p=>p.related.includes(t.id)));
  results=hits;
  if(category==='all'){
    visible=text?[...hits,...relevant]:items;
  }else if(category==='project'){
    visible=hits;
  }else{
    const options=topics.filter(t=>t.kind===category && hits.some(p=>p.related.includes(t.id)));
    const direct=options.filter(t=>matched.includes(t));
    visible=direct.length?direct:options;
    results=hits.filter(p=>visible.some(t=>p.related.includes(t.id)));
  }
  for(const btn of filters)btn.setAttribute('aria-pressed',String(btn.dataset.filter===category));
  $('#graph').classList.toggle('short',visible.length<=17);
  $('#graph').classList.toggle('layer',category!=='all');
  drawList();
  for(const item of items){
    const b=buttons.get(item.id);
    b.hidden=!visible.includes(item);
    const counted=category!=='all' && item.kind!=='project';
    b.classList.toggle('counted',counted);
    if(counted){
      const count=item.related.filter(id=>results.some(p=>p.id===id)).length;
      b.firstChild.dataset.count=count;
      b.title='Связанных проектов: '+count;
    }else b.removeAttribute('title');
    b.classList.toggle('match',matched.includes(item));
  }
  $('#empty').hidden=visible.length!==0;
  $('#empty').textContent=hits.length&&!visible.length?'В этом разделе совпадений нет. Выберите «Все».':'Ничего не нашлось. Попробуйте «ИИ» или «гранты».';
  $('#status').textContent=results.length?'Найдено проектов: '+results.length:'Совпадений нет';
  highlight(null);
  fit();
  layout();
}
query.addEventListener('input',()=>{category='all';expanded=false;filter();});
function clearSearch() {
  category='all';expanded=false;
  query.value='';
  filter();
  query.focus({preventScroll:true});
}
$('#clear').onclick=clearSearch;
document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='/' && document.activeElement!==query){e.preventDefault();query.focus();query.select();}
  if(e.key==='Escape' && (query.value||category!=='all')){e.preventDefault();clearSearch();}
  if(e.key==='Enter' && document.activeElement===query){
    const hits=visible.filter(n=>n.kind==='project');
    if(hits.length===1)openProject(hits[0]);
    else if(hits.length)buttons.get(hits[0].id).focus();
  }
});

// Стабильные позиции сохраняют расположение проектов после очистки поиска.
function layout(){
  const w=view.clientWidth,h=view.clientHeight,phone=w<=720;
  const center=$('#center').offsetTop;
  const positions=new Map();
  function place(item,x,y){
    positions.set(item.id,{x,y});

  }
  const compact=visible!==items && visible.length<=17 && visible.filter(i=>i.kind==='project').length<=9 && visible.filter(i=>i.kind!=='project').length<=9;
  if(category!=='all'){
    // У одного типа все связи строятся по общим записям.
    const n=visible.length;
    const count=Math.ceil(n/2);
    function spread(group,side){
      const maxCols=phone?3:Math.min(6,Math.floor(w/162));
      const rows=Math.ceil(group.length/maxCols);
      const cols=Math.ceil(group.length/rows);
      group.forEach((item,i)=>{
        const col=i%cols,row=Math.floor(i/cols);
        const size=Math.min(cols,group.length-row*cols);
        const step=Math.min((w-10)/size,270);
        const x=w/2+step*(col-(size-1)/2)+Math.sin(i*2.7)*step*(phone ? .04 :.15);
        const level=rows===1 ? .56 : (row+.5)/rows;
        const span=side<0?center-142:h-center-132;
        const y=center+side*((side<0?86:62)+level*span+(Math.cos(i*2.7)*(phone?5:rows===1?40:23)));
        place(item,x,y);
      });
    }
    spread(visible.slice(0,count),-1);
    spread(visible.slice(count),1);
  }else if(compact){
    const matches=visible.filter(t=>t.kind==='project'),others=visible.filter(t=>t.kind!=='project');
    function rows(group,dir) {
      const cols=phone?3:Math.min(6,Math.floor(w/164));
      const count=Math.ceil(group.length/cols);
      const step=Math.min(85,(h*.43-110)/Math.max(count-1,1));
      group.forEach((item,i)=>{
        const row=Math.floor(i/cols),col=i%cols;
        const size=Math.min(cols,group.length-row*cols);
        const gap=Math.min(w/(size+.08),phone?184:290);
        const x=w/2+gap*(col-(size-1)/2);
        const y=center+dir*((phone?94:126)+row*step+(col%2?7:0));
        place(item,x,y);
      });
    }
    rows(others,-1);
    rows(matches,1);
  }else if(phone){
    const xs=[.17,.50,.83];
    const slots=['bpmn','sat','data','tenders','analysis','analyst','ai','atlas','meet',
      'product','auto','automation','mail','bpd','tg','sbis','my','crm',
      'bel','fpgi','buddy','researcher','pm','assist','research','manage','helper',
      'walk','triumph','clean','maps','grant','it','tour','author','vector',
      'portal','web','green','dev','alta','ops','tilda'];
    for(const item of visible){
      const i=slots.indexOf(item.id);
      const row=Math.floor(i/3),col=i%3;
      const x=w*(xs[col]+Math.sin((i+1)*1.75)*.048);
      const y=row<6?72+row*(center-143)/5:center+64+(row-6)*(h-center-146)/8;
      place(item,x,y+[0,-7,4][(i+row)%3]);
    }
  }else{
    const width=Math.min(w*.85,1360),height=Math.min(h-120,700);
    for(const item of visible)place(item,w/2+(item.x-600)*width/1200,h/2+6+(item.y-280)*height/560);
  }
  separateLabels(positions,w,h);
  for (const [id,point] of positions) {
    const b=buttons.get(id);
    b.style.left=point.x+'px';
    b.style.top=point.y+'px';
  }
  // В слое оставляем заметными ближайшие связи, а при наведении показываем все.
  const strong=new Set();
  if(category!=='all'){
    for(const node of visible){
      const neighbors=edges.filter(e=>e.layer===category &&
        (e.from===node.id||e.to===node.id) && positions.has(e.from) && positions.has(e.to));
      const weight=e=>{
        const a=positions.get(e.from),b=positions.get(e.to);
        return e.shared.length*150-Math.hypot(a.x-b.x,a.y-b.y);
      };
      neighbors.sort((a,b)=>weight(b)-weight(a)).slice(0,2).forEach(e=>strong.add(e.path));
    }
  }
  for(const {from,to,path,layer='all',shared} of edges) {
    path.classList.toggle('light',layer!=='all' && !strong.has(path));
    const a=positions.get(from),b=positions.get(to);
    if(!a||!b||layer!==category||(shared&&category!=='project'&&!shared.some(id=>results.some(p=>p.id===id)))){path.setAttribute('display','none');continue;}
    path.removeAttribute('display');
    const bend=((from.charCodeAt(0)+to.charCodeAt(0))%2 ? 1 : -1)*(phone ? .098 : .035);
    const mx=(a.x+b.x)/2+(b.y-a.y)*bend, my=(a.y+b.y)/2-(b.x-a.x)*bend;
    path.setAttribute('d','M'+a.x+' '+a.y+' Q'+mx+' '+my+' '+b.x+' '+b.y);
  }
}
// Подписи могут перенестись при смене шрифта, размера окна или фильтра.
function separateLabels(points,w,h){
  const area=view.getBoundingClientRect();
  const fixed=['.bar','.controls','.search'].map(selector=>{
    const r=$(selector).getBoundingClientRect();
    return {x:r.x-area.x+r.width/2,y:r.y-area.y+r.height/2,rx:r.width/2+6,ry:r.height/2+5,fixed:true};
  });
  const boxes=Array.from(points,([id,p])=>{
    const b=buttons.get(id), half=b.offsetHeight/2;
    return {p,x:p.x,y:p.y+half-16,rx:b.offsetWidth/2,ry:half};
  });
  const all=boxes.concat(fixed);
  for(let n=0;n<44;n++){
    let moved=false;
    boxes.forEach((a,i)=>{
      for(let j=i+1;j<all.length;j++){
        const b=all[j], dx=a.x-b.x,dy=a.y-b.y;
        const xOverlap=a.rx+b.rx+(w>720?6:1)-Math.abs(dx);
        const yOverlap=a.ry+b.ry+3-Math.abs(dy);
        if(xOverlap<=0||yOverlap<=0)continue;
        const across=xOverlap<yOverlap && !b.fixed;
        const k=across?'x':'y';
        const move=(Math.sign(across?dx:dy)||1)*((across?xOverlap:yOverlap)+.1);
        a[k]+=b.fixed?move:move/2;
        if(!b.fixed)b[k]-=move/2;
        moved=true;
      }
    });
    for(const a of boxes){
      a.x=clamp(a.x,a.rx+3,w-a.rx-3);
      a.y=clamp(a.y,a.ry+4,h-a.ry-4);
    }
    if(!moved)break;
  }
  for(const a of boxes){a.p.x=a.x;a.p.y=a.y-a.ry+16;}
}
function transform(){
  dx=clamp(dx,-view.clientWidth*scale*.42,view.clientWidth*scale*.42);
  dy=clamp(dy,-view.clientHeight*scale*.42,view.clientHeight*scale*.42);
  world.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  $('#plus').disabled=scale>=2.2;
  $('#minus').disabled=scale<=.85;
  view.classList.toggle('zoom',scale>1);
}
function fit(){scale=1;dx=0;dy=0;transform();}
function zoom(by){scale=clamp(scale+by,.85,2.2);transform();}
$('#plus').onclick=()=>zoom(.2);
$('#minus').onclick=()=>zoom(-.2);
$('#fit').onclick=fit;
view.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || e.target.closest('button'))return;
  if(e.pointerType==='touch' && scale<=1)return;
  view.setPointerCapture(e.pointerId);
  drag={x:e.clientX-dx,y:e.clientY-dy};
  view.classList.add('drag');
});
view.addEventListener('pointermove',e=>{
  if(!drag||!view.hasPointerCapture(e.pointerId))return;
  dx=e.clientX-drag.x;dy=e.clientY-drag.y;transform();
});
view.addEventListener('lostpointercapture',()=>{drag=null;view.classList.remove('drag');});
document.fonts.ready.then(layout);
new ResizeObserver(()=>{fit();layout();}).observe(view);
filter();
