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
  p.words = tokens([p.name,p.role,p.lead,p.result,p.terms].join(' '));
  p.allWords = [...p.words,...p.related.flatMap(id=>byId.get(id).words)];
  for (const id of p.related) {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    $('#edges').append(path);
    edges.push({from:p.id,to:id,path});
  }
}
function highlight(item) {
  for (const [id,b] of buttons) {
    b.classList.toggle('hot',item?.id===id);
    b.classList.toggle('faded',!!item && item.id!==id && !item.related.includes(id));
  }
  for(const {from,to,path} of edges) {
    const on = item?.id===from || item?.id===to;
    path.classList.toggle('active',on);
    path.classList.toggle('faded',!!item && !on);
  }
}
function select(item) {
  if (item.kind==='project') return openProject(item);
  query.value = item.name;
  filter();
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
function openProject(p) {
  const info=$('#info'), tags=el('div','','tags'), links=el('div','','links');
  const title=el('h2',p.name);
  title.id='name';
  info.replaceChildren(title,el('p',p.role,'subtitle'),el('p',p.lead),el('p',p.result));
  for (const id of p.related) {
    const tag=el('button',byId.get(id).name);
    tag.addEventListener('click',()=>{dialog.close();select(byId.get(id));});
    tags.append(tag);
  }
  for (const [label,url] of p.links) {
    const a=el('a',label);
    a.href=url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    links.append(a);
  }
  info.append(tags);
  if(p.links.length) info.append(links);
  dialog.showModal();
  dialog.scrollTop=0;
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
  visible = text ? [...hits,...relevant] : items;
  for(const item of items){
    const b=buttons.get(item.id);
    b.hidden=!visible.includes(item);
    b.classList.toggle('match',matched.includes(item));
  }
  $('#empty').hidden=hits.length!==0;
  $('#status').textContent=hits.length?'Найдено проектов: '+hits.length:'Совпадений нет';
  highlight(null);
  fit();
  layout();
}
query.addEventListener('input',filter);
function clearSearch() {
  query.value='';
  filter();
  query.focus({preventScroll:true});
}
$('#clear').onclick=clearSearch;
document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='/' && document.activeElement!==query){e.preventDefault();query.focus();query.select();}
  if(e.key==='Escape' && query.value){e.preventDefault();clearSearch();}
  if(e.key==='Enter' && document.activeElement===query){
    const hits=visible.filter(n=>n.kind==='project');
    if(hits.length===1)openProject(hits[0]);
    else if(hits.length)buttons.get(hits[0].id).focus();
  }
});

// Стабильные позиции сохраняют расположение проектов после очистки поиска.
function layout(){
  const w=view.clientWidth,h=view.clientHeight,phone=w<=720;
  const center=phone?h*.41:h*.5;
  const positions=new Map();
  function place(item,x,y){
    positions.set(item.id,{x,y});

  }
  const compact=visible!==items && visible.length<=17 && visible.filter(i=>i.kind==='project').length<=9 && visible.filter(i=>i.kind!=='project').length<=9;
  if(compact){
    const matches=visible.filter(t=>t.kind==='project'),others=visible.filter(t=>t.kind!=='project');
    function rows(group,dir) {
      const cols=phone?3:Math.min(6,Math.floor(w/164));
      const count=Math.ceil(group.length/cols);
      const step=Math.min(88,(h*.4-125)/Math.max(count-1,1));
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
    const offsets=[.036,-.006,-.07, -.043,-.055,.028, .05,.065,-.024, -.03,-.05,-.08, .069,.041,.018,
      .009,-.04,-.05, -.018,.012,.01, .046,.041,-.028, -.045,-.024,-.085, .01,-.01,.021, .034,.04,.016];
    for (const item of visible){
      const row=Math.floor(item.slot/3),col=item.slot%3;
      const x=w*(row===11 ? .222 : xs[col]+offsets[item.slot]);
      const y=row<5?68+row*(center-149)/4:center+68+(row-5)*(h-center-130)/6;
      place(item,x,y+[0,-8,6][(item.slot+row)%3]);
    }
  }else{
    const width=Math.min(w-152,1450),height=Math.min(h-148,740);
    for(const item of visible)place(item,w/2+(item.x-600)*width/1200,h/2+(item.y-280)*height/560);
  }
  separateLabels(positions,w,h);
  for (const [id,point] of positions) {
    const b=buttons.get(id);
    b.style.left=point.x+'px';
    b.style.top=point.y+'px';
  }
  for(const {from,to,path} of edges) {
    const a=positions.get(from),b=positions.get(to);
    if(!a||!b){path.setAttribute('display','none');continue;}
    path.removeAttribute('display');
    const bend=((from.charCodeAt(0)+to.charCodeAt(0))%2 ? 1 : -1)*(phone ? .098 : .035);
    const mx=(a.x+b.x)/2+(b.y-a.y)*bend, my=(a.y+b.y)/2-(b.x-a.x)*bend;
    path.setAttribute('d','M'+a.x+' '+a.y+' Q'+mx+' '+my+' '+b.x+' '+b.y);
  }
}
// Подписи могут перенестись при смене шрифта, размера окна или фильтра.
function separateLabels(points,w,h){
  const area=view.getBoundingClientRect();
  const fixed=['.legend','.controls','.search'].map(selector=>{
    const r=$(selector).getBoundingClientRect();
    return {x:r.x-area.x+r.width/2,y:r.y-area.y+r.height/2,rx:r.width/2+6,ry:r.height/2+5,fixed:true};
  });
  const boxes=Array.from(points,([id,p])=>{
    const b=buttons.get(id), half=b.offsetHeight/2;
    return {p,x:p.x,y:p.y+half-20,rx:b.offsetWidth/2,ry:half};
  });
  const all=boxes.concat(fixed);
  for(let n=0;n<44;n++){
    let moved=false;
    boxes.forEach((a,i)=>{
      for(let j=i+1;j<all.length;j++){
        const b=all[j], dx=a.x-b.x,dy=a.y-b.y;
        const xOverlap=a.rx+b.rx+(w>720?6:1)-Math.abs(dx);
        const yOverlap=a.ry+b.ry+2-Math.abs(dy);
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
  for(const a of boxes){a.p.x=a.x;a.p.y=a.y-a.ry+20;}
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
