'use strict';
(() => {
// Проекты и их связи хранятся в карточках раздела #projects.
const topics = [
  ["bpmn","BPMN","tool",194,12,"бпмн схемы процессов диаграммы моделирование"],
  ["data","DataLens","tool",33,155,"данные дашборды отчётность bi аналитика"],
  ["crm","amoCRM","tool",1087,210,"амо срм амосрм crm amo crm"],
  ["tg","Telegram","tool",834,38,"телеграм телеграмм боты бот чат"],
  ["mail","Почта","tool",1178,92,"aruba email письма электронная почта"],
  ["tilda","Tilda","tool",9,555,"тильда сайты сайт"],
  ["maps","Карты","tool",217,345,"карта маршрут маршруты картография"],
  ["sbis","СБИС","tool",932,239,"счета оплаты saby сбис"],
  ["codex","Codex","tool",232,555,"кодекс openai codex разработка программирование"],
  ["claude","Claude Code","tool",350,237,"клод клауд код cloude code anthropic программирование"],
  ["tenders","Тендеры","skill",35,38,"закупки закупкам менеджер по закупкам лоты коммерческие предложения"],
  ["analysis","Бизнес-анализ","skill",335,64,"аналитик аналитика системный аналитик бизнес аналитик требования процессы процессов процессами"],
  ["ai","ИИ","skill",501,178,"ai искусственный интеллект нейросети llm языковые модели"],
  ["auto","Автоматизация","skill",762,143,"автоматизировать процессы интеграции процессов рабочую среду"],
  ["assist","Работа с руководителями","skill",1149,386,"ассистент бизнес ассистент технический ассистент помощник руководителя"],
  ["grant","Гранты","skill",881,403,"нко грантрайтер грантовые заявки финансирование смета бюджет"],
  ["manage","Управление проектами","skill",522,456,"менеджер проектов проектный менеджер координация команды"],
  ["research","Исследования","skill",175,194,"архивы краеведение исследование спроса источники"],
  ["web","Разработка сайтов","skill",95,469,"сайты веб сайт вайбкодинг"],
  ["tour","Туризм","skill",430,557,"экскурсии путешествия туристический маршрут"],
  ["meet","Совещания","skill",664,24,"встречи поручения протоколы задач"],
  ["analyst","Бизнес-аналитик","function",330,179,"анализ требований системный аналитик"],
  ["pm","Менеджер проектов","function",551,371,"руководитель проектов координация"],
  ["product","Менеджер продукта","function",381,11,"продакт product"],
  ["automation","Специалист по автоматизации","function",950,3,"интеграции автоматизация процессов"],
  ["helper","Ассистент","function",1175,493,"бизнес ассистент технический ассистент личный помощник"],
  ["author","Грантрайтер","function",805,464,"заявки грантрайтинг"],
  ["ops","Операционный менеджер","function",66,434,"операционная работа"],
  ["researcher","Исследователь","function",54,202,"аналитик исследователь"]
].map(([id,name,kind,x,y,terms])=>({id,name,kind,x,y,terms}));
const projects = [...document.querySelectorAll('#cases .case')].map(card=>{
  const [lead, result] = card.querySelectorAll('details p');
  const {x,y,related,terms,cat}=card.dataset;
  return {
    id:card.id.slice(5),name:card.dataset.node,title:card.querySelector('h3').textContent,kind:'project',
    org:card.querySelector('.case-kind').textContent,
    role:card.querySelector('.case-role').textContent,
    summary:card.querySelector('.brief').textContent,
    lead:lead.textContent,result:result.textContent,terms,
    x:Number(x),y:Number(y),related:related.split(' '),direction:cat,
    links:[...card.querySelectorAll('.links a')].map(a=>[a.textContent,a.href]),card
  };
});

const $ = selector => document.querySelector(selector);
const roles = ['Бизнес-аналитик','Системный аналитик','Технический помощник','Грантрайтер'];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const typed = $('#typed');
$('#professions').textContent = roles.join(', ');
// Слеш живёт рядом с текстом и остаётся на месте, когда строка пуста.
let role = 0, timer, onscreen = true;
function typeRoles() {
  clearTimeout(timer);
  const title = roles[role];
  typed.textContent = title;
  typed.classList.remove('typing');
  if (document.hidden || !onscreen) return;

  function erase() {
    typed.classList.add('typing');
    typed.textContent = typed.textContent.slice(0, -1);
    if (typed.textContent.length) {
      timer = setTimeout(erase, 48);
    } else {
      role = (role + 1) % roles.length;
      timer = setTimeout(writeLetter, 330);
    }
  }
  function writeLetter() {
    const next = roles[role];
    const n = typed.textContent.length + 1;
    typed.textContent = next.slice(0, n);
    if (n === next.length) typeRoles();
    else timer = setTimeout(writeLetter, next[n - 1] === ' ' ? 123 : 79);
  }
  // При уменьшении движения оставляем больше времени на чтение и не мигаем курсором.
  timer = setTimeout(erase, motion.matches ? 2500 : 1960);
}
motion.addEventListener('change',typeRoles);
document.addEventListener('visibilitychange',typeRoles);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (onscreen === entry.isIntersecting) return;
    onscreen = entry.isIntersecting;
    if (onscreen) typeRoles();
    else clearTimeout(timer);
  }).observe(typed.parentElement);
}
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
  p.words = tokens([p.name,p.title,p.org,p.role,p.lead,p.result,p.terms,p.summary].join(' '));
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
  $('#edges').setAttribute('class',item?.kind || '');
}
function select(item) {
  if (item.kind==='project') return openProject(item);
  category='all';direction='all';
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
  b.addEventListener('click',e=>{
    if(e.detail && ignoredClick===b){ignoredClick=null;return;}
    select(item);
  });
  b.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse' && !drag && !held && !releasedAt)highlight(item);
  });
  b.addEventListener('pointerleave',()=>{if(!held)highlight(null);});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible')) highlight(item);});
  b.addEventListener('blur',()=>highlight(null));
  buttons.set(item.id,b);
  $('#nodes').append(b);
}
let category='all',expanded=false,results=[];
const narrow=matchMedia('(max-width:720px)');
let showWhole=false;
const graph=$('#graph'), whole=$('#whole-graph');
const filters=[...document.querySelectorAll('[data-filter]')];
let direction='all';
const chips=[...document.querySelectorAll('.chip')];
for (const chip of chips) {
  chip.addEventListener('click',()=>{
    const anchor=narrow.matches?$('#direction'):chip;const top=anchor.getBoundingClientRect().top;
    direction=chip.dataset.f;
    expanded=direction==='all';
    category='all';
    filter();
    // При сбросе поиска граф над списком может вырасти на целый экран.
    const shift=anchor.getBoundingClientRect().top-top;
    if(Math.abs(shift)>1) window.scrollBy({top:shift,behavior:'instant'});
  });
}
$('#direction').onchange=()=>chips.find(c=>c.dataset.f===$('#direction').value).click();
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
  box.append(el('p',p.org+' · '+p.role,'subtitle'),el('p',p.lead),el('p',p.result));
  const image=p.card.querySelector('.sample');
  if(image){
    const sample=image.cloneNode(true);
    sample.querySelector('img')?.setAttribute('loading','eager');
    box.append(sample);
  }
  const facts=p.card.querySelector('.facts');
  if(facts)box.append(facts.cloneNode(true));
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
  const other=p.card.querySelector('.other-work');
  if(other)box.append(other.cloneNode(true));
}
function jobScroll(){
  const body=el('div','','job-scroll');
  body.tabIndex=0;
  body.setAttribute('role','region');
  body.setAttribute('aria-labelledby','name');
  return body;
}
function openProject(p,job){
  const title=el('h2',p.title),info=$('#info');
  title.id='name';
  dialog.classList.toggle('job-dialog',!!job);
  if(job){
    const back=el('button','К описанию работы','return-job');
    back.prepend(icon('M20 12H4m7-7-7 7 7 7'));
    const scroll=info.querySelector('.job-scroll').scrollTop;
    back.onclick=()=>openJob(job,scroll);
    const body=jobScroll();
    body.append(title);
    showContent(body,p);
    info.replaceChildren(back,body);
    back.focus({preventScroll:true});
  }else{
    const chosen=byId.get(p.id);
    const constellation=el('div','','constellation');
    const page=jobScroll();
    page.append(title);showContent(page,p);
    info.replaceChildren(constellation,page);
    dialog.classList.add('map-dialog');
    dialog.showModal();
    showNetwork(chosen,constellation);
  }
  dialog.scrollTop=0;
}
function openJob(card,restoreScroll=null){
  const project=byId.get(card.querySelector('.open-job').dataset.work);
  const title=el('h2',card.querySelector('h3').textContent);
  title.id='name';
  const body=jobScroll();
  body.append(title,card.querySelector('.job-role').cloneNode(true),card.querySelector('template').content.cloneNode(true));
  const actions=body.querySelector('.job-actions')||el('div','','job-actions');
  const link=el('button','Смотреть проект','open-work');
  link.dataset.work=project.id;
  link.setAttribute('aria-label','Смотреть проект. '+project.title);
  link.append(icon('M4 12h16m-7-7 7 7-7 7'));
  link.onclick=()=>openProject(project,card);
  actions.prepend(link);
  dialog.classList.remove('map-dialog');
  dialog.classList.add('job-dialog');
  $('#info').replaceChildren(card.querySelector('.period').cloneNode(true),body,actions);
  if(!dialog.open)dialog.showModal();
  if(restoreScroll!==null){
    body.scrollTop=restoreScroll;
    link.focus({preventScroll:true});
  }
}
for(const card of document.querySelectorAll('#jobs .job')){
  card.addEventListener('click',e=>{
    if(e.target.closest('a'))return;
    if(!e.target.closest('button') && !window.getSelection().isCollapsed)return;
    card.querySelector('.open-job').focus({preventScroll:true});
    openJob(card);
  });
}
function bringGraphIntoView(){
  const place=$('#graph').getBoundingClientRect();
  if(place.top < 60 || place.bottom>innerHeight+30){
    $('#graph').scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
  }
}
function drawList(){
  $('#direction').value=direction;
  const searching=!!normalize(query.value);
  const hits=results.filter(p=>direction==='all'||p.direction===direction);
  for (const chip of chips) chip.setAttribute('aria-pressed',String(direction===chip.dataset.f));
  $('#selection').hidden=!searching && !!hits.length;
  const n=hits.length;
  const unit=n===1?'проект':(n>1 && n<5)?'проекта':'проектов';
  $('#selection span').textContent='«'+query.value.trim()+'» · '+(n?n+' '+unit:'Нет совпадений');
  if(!hits.length)$('#selection span').textContent=(searching?'«'+query.value.trim()+'» · ':'')+'Нет проектов по выбранным условиям';
  const showAll=expanded||searching||category==='project'||direction!=='all';
  const display=showAll?hits:hits.slice(0,4);
  for (const p of projects) {
    p.card.hidden=!display.includes(p);
    if(p.card.hidden) p.card.querySelector('details').open=false;
  }
  const more=$('#more');
  more.hidden=searching||category==='project'||direction!=='all'||hits.length<=4;
  more.setAttribute('aria-expanded',String(showAll));
  more.textContent=expanded?'Свернуть список':'Все проекты ('+hits.length+')';
  more.append(icon('m5 9 7 7 7-7'));
}
$('#more').onclick=()=>{
  expanded=!expanded;
  drawList();
  if(expanded) results[4]?.card.querySelector('summary')?.focus({preventScroll:true});
  else $('#projects').scrollIntoView({block:'start'});
};
$('#reset').onclick=()=>{clearSearch();bringGraphIntoView();};
for(const button of filters){
  button.onclick=()=>{
    direction='all';
    category=button.dataset.filter;
    expanded=false;
    filter();
  };
}
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target!==dialog && e.target!==$('#info'))return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{dialog.classList.remove('map-dialog');highlight(null);});

let visible = items, matched = [], scale=1, dx=0, dy=0, drag;
let rest=new Map(), lines=[], held=null, ignoredClick=null, releasedAt=null, movingFrame=0, rebound=null;
function filter() {
  const text=normalize(query.value), words=tokens(text);
  $('#clear').hidden=!query.value;
  $('kbd').hidden=!!query.value;
  const matches=(tokens,w)=>tokens.some(t=>t.startsWith(w));
  const exact=topics.find(t=>normalize(t.name)===(text==='внедрение ии'?'ии':text));
  const hits=projects.filter(p=>(direction==='all'||p.direction===direction) &&
    (exact?p.related.includes(exact.id):words.every(w=>matches(p.allWords,w))));
  matched=exact?[exact]:topics.filter(t=>words.some(w=>(words.length===1||w.length>2||w==='ии'||w==='ai') && matches(t.words,w)) && hits.some(p=>p.related.includes(t.id)));
  const relevant=matched.length ? matched : topics.filter(t=>hits.some(p=>p.related.includes(t.id)));
  results=hits;
  if(category==='all'){
    visible=(text||direction!=='all')?[...hits,...relevant]:items;
  }else if(category==='project'){
    visible=hits;
  }else{
    const options=topics.filter(t=>t.kind===category && hits.some(p=>p.related.includes(t.id)));
    const direct=options.filter(t=>matched.includes(t));
    visible=direct.length?direct:options;
    results=hits.filter(p=>visible.some(t=>p.related.includes(t.id)));
  }

  const startView=visible===items && narrow.matches;
  whole.hidden=!startView;
  whole.textContent=showWhole?'Свернуть граф':'Весь граф · '+items.length;
  whole.setAttribute('aria-expanded',String(showWhole));
  graph.classList.toggle('overview', startView && !showWhole);
  graph.classList.toggle('unfolded',startView && showWhole);
  if(startView && !showWhole){
    visible=['bpmn','sat','analysis','atlas','ai','fpgi','tg','bpd','mail','my','auto','crm','walk','maps','bel'].map(k=>byId.get(k));
  }
  for(const btn of filters)btn.setAttribute('aria-pressed',String(btn.dataset.filter===category));
  const count=visible.filter(i=>i.kind==='project').length;
  const short=category!=='all'||(!startView && visible.length<=17 && count<=9 && visible.length-count<=9);
  graph.classList.toggle('short',short);
  graph.classList.toggle('no-hits',!visible.length);
  const number=results.length,label=number===1?'проект':number>=2&&number<=4?'проекта':'проектов';
  const active=!!text||category!=='all'||direction!=='all';
  $('#matches').hidden=!active||!number;
  $('#matches').textContent=number+' '+label+' ↓';
  $('.suggestions').hidden=active;
  graph.classList.toggle('has-query',active);
  $('#query').placeholder=direction==='all'?'Какой опыт вы ищете?':'Поиск в направлении';
  const columns=narrow.matches?3:Math.max(3,Math.floor(view.clientWidth/164));
  const rowsA=Math.ceil((visible.length-count)/columns), rowsB=Math.ceil(count/columns);
  if(category==='all' && active){
    const rowGap=narrow.matches?74:86;
    const top=120+Math.max(1,rowsA)*rowGap;
    const bottom=120+Math.max(1,rowsB)*rowGap;
    graph.style.setProperty('--query-height',Math.max(narrow.matches?440:490,top+bottom)+'px');
    graph.style.setProperty('--query-center',top/(top+bottom)*100+'%');
  }
  $('#graph').classList.toggle('layer',category!=='all');
  $('#graph').classList.toggle('many-projects',category==='project'&&visible.length>15);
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
  $('#to-list').firstChild.textContent=number?'К проектам ('+number+')':'К списку проектов';
  if(!number)$('#empty').textContent='Совпадений нет. Измените запрос или сбросьте фильтры.';
  if(!number){
    const reset=el('button','Сбросить фильтры');
    reset.onclick=clearSearch;
    $('#empty').append(reset);
  }
  $('#status').textContent=results.length?'Найдено проектов: '+results.length:'Совпадений нет';
  highlight(null);
  fit();
  layout();
}
query.addEventListener('input',()=>{expanded=false;filter();});
narrow.addEventListener('change',filter);
whole.onclick=()=>{showWhole=!showWhole;filter();if(!showWhole)bringGraphIntoView()};
for(const suggestion of document.querySelectorAll('[data-term]')){
  suggestion.onclick=()=>{query.value=suggestion.dataset.term;expanded=false;filter();bringGraphIntoView()};
}
function clearSearch() {
  category='all';direction='all';expanded=false;
  query.value='';
  filter();
  query.focus({preventScroll:true});
}
$('#clear').onclick=clearSearch;
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='/' && document.activeElement!==query){e.preventDefault();query.focus();query.select();}
  if(e.key==='Escape' && (query.value||category!=='all'||direction!=='all')){e.preventDefault();clearSearch();}
  if(e.key==='Enter' && document.activeElement===query){
    e.preventDefault();
    const hits=visible.filter(n=>n.kind==='project');
    if(hits.length===1)openProject(hits[0]);
    else if(hits.length)buttons.get(hits[0].id).focus();
  }
});

// Стабильные позиции сохраняют расположение проектов после очистки поиска.
function layout(){
  resetMovement();
  const w=view.clientWidth,h=view.clientHeight,phone=w<=720;
  const center=$('#center').offsetTop;
  const positions=new Map();
  function place(item,x,y){
    const b=buttons.get(item.id);
    positions.set(item.id,{x,y,rx:b.offsetWidth/2,ry:b.offsetHeight/2});
  }
  const compact=$('#graph').classList.contains('short');
  if(category!=='all'){
    // У одного типа все связи строятся по общим записям.
    const n=visible.length;
    const count=phone&&n>18?9:Math.ceil(n/2);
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
        if(phone && rows>1){
          const yMin=side<0?81:center+69;
          const yMax=side<0?center-85:h-95;
          place(item,x,yMin+row*(yMax-yMin)/(rows-1)+Math.cos(i*2.7)*5);
          return;
        }
        const span=side<0?center-142:h-center-132;
        const y=center+side*((side<0?86:62)+level*span+(Math.cos(i*2.7)*(phone?5:rows===1?40:23)));
        place(item,x,y);
      });
    }
    spread(visible.slice(0,count),-1);
    spread(visible.slice(count),1);
  }else if(graph.classList.contains('overview')){
    const rows=[78,148,346,420,498];
    visible.forEach((item,i)=>{
      const x=w*([.166,.5,.834][i%3]+Math.sin((i+2)*1.6)*.038);
      const y=rows[Math.floor(i/3)]+[4,-5,2,6,0,-6][i%6];
      place(item,x,y);
    });
  }else if(compact || graph.classList.contains('has-query')){
    const matches=visible.filter(t=>t.kind==='project'),others=visible.filter(t=>t.kind!=='project');
    function rows(group,dir) {
      const cols=phone?3:Math.min(6,Math.floor(w/164));
      const count=Math.ceil(group.length/cols);
      const step=Math.min(85,((dir<0?center:h-center)-175)/Math.max(count-1,1));
      group.forEach((item,i)=>{
        const row=Math.floor(i/cols),col=i%cols;
        const size=Math.min(cols,group.length-row*cols);
        const gap=Math.min(w/(size+.08),phone?184:290);
        const x=w/2+gap*(col-(size-1)/2);
        const y=center+dir*((phone?94:109)+row*step+(col%2?7:0));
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
      'walk','triumph','clean','maps','grant','it','tour','author','green',
      'portal','web','claude','codex','alta','ops','tilda','org','market','cv'];
    for(const item of visible){
      const i=visible===items?slots.indexOf(item.id):Math.floor(visible.indexOf(item)*slots.length/visible.length);
      const row=Math.floor(i/3),col=i%3;
      const x=w*(xs[col]+Math.sin((i+1)*1.75)*.048);
      const y=row<4?74+row*(center-150)/3:center+63+(row-4)*(h-center-146)/(Math.ceil(slots.length/3)-5);
      place(item,x,y+[0,-7,4][(i+row)%3]);
    }
  }else{
    const width=Math.min(w*.84,1300),height=Math.min(h-141,700);
    for(const item of visible)place(item,w/2+(item.x-600)*width/1200,h/2+13+(item.y-280)*height/560);
  }
  separateLabels(positions,w,h);
  rest=positions;
  lines=[];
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
    lines.push({from,to,path,bend});
  }
  drawLines(positions);
}
function drawLines(points){
  for(const {path,from,to,bend} of lines){
    const a=points.get(from),b=points.get(to);
    const mx=(a.x+b.x)/2+(b.y-a.y)*bend, my=(a.y+b.y)/2-(b.x-a.x)*bend;
    path.setAttribute('d','M'+a.x+' '+a.y+' Q'+mx+' '+my+' '+b.x+' '+b.y);
  }
}
function obstacles(){
  const area=world.getBoundingClientRect();
  return ['.bar','.controls','#center','#to-list','#whole-graph'].filter(s=>!$(s).hidden).map(selector=>{
    const r=$(selector).getBoundingClientRect();
    return {x:(r.x-area.x+r.width/2)/scale,y:(r.y-area.y+r.height/2)/scale,rx:(r.width/2+6)/scale,ry:(r.height/2+5)/scale,fixed:true};
  });
}
// Подписи могут перенестись при смене шрифта, размера окна или фильтра.
function separateLabels(points,w,h,fixed=obstacles()){
  const pushing=fixed.some(b=>b.pin);
  const boxes=Array.from(points.values(),p=>({p,x:p.x,y:p.y+p.ry-16,rx:p.rx,ry:p.ry}));
  const all=boxes.concat(fixed);
  for(let n=0;n<44;n++){
    let moved=false;
    boxes.forEach((a,i)=>{
      for(let j=i+1;j<all.length;j++){
        const b=all[j], dx=a.x-b.x,dy=a.y-b.y;
        const xOverlap=a.rx+b.rx+(pushing?1:w>720?6:1)-Math.abs(dx);
        const yOverlap=a.ry+b.ry+(pushing?1:3)-Math.abs(dy);
        if(xOverlap<=0||yOverlap<=0)continue;
        // Если подпись зажата у боковой границы, освобождаем место по вертикали.
        const room=dx<0 ? a.x-a.rx-3 : w-a.x-a.rx-3;
        const across=xOverlap<yOverlap && (!b.fixed||pushing||boxes.length===1)
          && (!b.pin || room>=xOverlap+1);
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
  // Полный поиск свободного места годится только для начальной раскладки.
  // Во время перетаскивания он может переставить подпись на другой конец графа.
  if(pushing){
    for(const a of boxes){a.p.x=a.x;a.p.y=a.y-a.ry+16;}
    return;
  }
  const pad=w>720?5:1;
  for (const a of boxes){
    const others=all.filter(b=>a!==b);
    const free=(x,y)=>others.every(b=>Math.abs(x-b.x)>=a.rx+b.rx+pad || Math.abs(y-b.y)>=a.ry+b.ry+2);
    if(free(a.x,a.y)) continue;
    const xs=[a.x],ys=[a.y];
    for(const b of others){
      const offsetX=b.rx+a.rx+pad+1,offsetY=b.ry+a.ry+3;
      xs.push(b.x-offsetX,b.x+offsetX);
      ys.push(b.y-offsetY,b.y+offsetY);
    }
    let distance=Infinity, nx=a.x, ny=a.y;
    for(const x of xs){
      if(x<a.rx+2 || x>w-a.rx-2)continue;
      for(const y of ys){
        if(y<a.ry+2 || y>h-a.ry-2)continue;
        const d=(a.x-x)**2+(a.y-y)**2;
        if(d<distance && free(x,y)){distance=d;nx=x;ny=y;}
      }
    }
    a.x=nx;a.y=ny;
  }
  for(const a of boxes){a.p.x=a.x;a.p.y=a.y-a.ry+16;}
}

// Двигаем только выбранный узел и его окружение. В покое кадры не запрашиваем.
function showPositions(points){
  for(const [id,p] of points){
    const home=rest.get(id);
    const shift=p.x===home.x&&p.y===home.y ? '' : (p.x-home.x)+'px '+(p.y-home.y)+'px';
    const style=buttons.get(id).style;
    if(shift||style.translate)style.translate=shift;
  }
  drawLines(points);
}
function pushApart(){
  movingFrame=0;
  const {id,x,y,w,h,fixed}=held, start=rest.get(id);
  const pin={...start,x,y};
  // Поле поиска, панель управления и границы графа остаются свободными.
  separateLabels(new Map([[id,pin]]),w,h,fixed);
  const points=new Map(), radius=w<=720?138:230;
  const power=Math.min(1,Math.hypot(pin.x-start.x,pin.y-start.y)/55);
  for(const [key,p] of rest){
    if(key===id)continue;
    const prev=held.points?.get(key)||p;
    const vx=prev.x-pin.x,vy=prev.y-pin.y,d=Math.hypot(vx,vy)||1;
    const push=power*radius*.45*Math.max(0,1-d/radius)**2;
    const pullX=p.x+push*vx/d-prev.x,pullY=p.y+push*vy/d-prev.y;
    const step=Math.min(1,8/(Math.hypot(pullX,pullY)||1));
    const compact=w<=720 && buttons.get(key).classList.contains('faded');
    points.set(key,{rx:compact?13:p.rx,ry:compact?16:p.ry,x:prev.x+pullX*step,y:prev.y+pullY*step});
  }
  separateLabels(points,w,h,[...fixed,{...pin,y:pin.y+pin.ry-16,fixed:true,pin:true}]);
  points.set(id,pin);
  held.points=points;
  showPositions(points);
}
function resetMovement(){
  view.classList.remove('pulling');
  cancelAnimationFrame(movingFrame);
  movingFrame=0;
  if(held){
    const {button,pointerId,active}=held;
    held=null;
    if(active)ignoredClick=button;
    if(button.hasPointerCapture(pointerId))button.releasePointerCapture(pointerId);
    button.classList.remove('moving');
    highlight(null);
  }
  if(rebound)rebound.cancel();
  rebound=null;
  for(const button of buttons.values())button.style.removeProperty('translate');
  drawLines(rest);
}
function finishMove(e){
  if(!held || held.pointerId!==e.pointerId)return;
  const {button,active,points}=held;
  held=null;
  if(!active)return;
  ignoredClick=button;
  if(e.pointerType==='mouse')releasedAt={x:e.clientX,y:e.clientY};
  cancelAnimationFrame(movingFrame);
  movingFrame=0;
  button.classList.remove('moving');
  view.classList.remove('pulling');
  highlight(null);
  if(!points || motion.matches || e.type!=='pointerup'){showPositions(rest);return;}
  // Единая временная шкала для подписей, точек и обоих концов каждой линии.
  rebound=world.animate([],{duration:250,easing:'cubic-bezier(0.23,1,0.32,1)',fill:'both'});
  const frame=new Map();
  function settle(){
    const t=rebound.effect.getComputedTiming().progress;
    if(t>=1 || motion.matches){resetMovement();return;}
    for(const [id,p] of points){
      const end=rest.get(id);
      frame.set(id,{x:p.x+(end.x-p.x)*t,y:p.y+(end.y-p.y)*t});
    }
    showPositions(frame);
    movingFrame=requestAnimationFrame(settle);
  }
  movingFrame=requestAnimationFrame(settle);
}
view.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0)return;
  const button=e.target.closest('.node');
  if(rebound)resetMovement();
  ignoredClick=null;
  releasedAt=null;
  if(!button)return;
  const id=button.id.slice(5);
  held={id,button,pointerId:e.pointerId,x0:e.clientX,y0:e.clientY,
    w:view.clientWidth,h:view.clientHeight,fixed:obstacles(),active:false};
  button.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove',e=>{
  if(releasedAt && e.pointerType==='mouse' && Math.hypot(e.clientX-releasedAt.x,e.clientY-releasedAt.y)>2){
    releasedAt=null;
    const button=e.target.closest('.node');
    if(button)highlight(byId.get(button.id.slice(5)));
  }
  if(!held || held.pointerId!==e.pointerId)return;
  const vx=e.clientX-held.x0,vy=e.clientY-held.y0;
  if(!held.active){
    if(Math.hypot(vx,vy)<(e.pointerType==='touch'?9:5))return;
    held.active=true;
    held.button.classList.add('moving');
    view.classList.add('pulling');
    highlight(byId.get(held.id));
  }
  const start=rest.get(held.id);
  held.x=start.x+vx/scale;
  held.y=start.y+vy/scale;
  if(!movingFrame)movingFrame=requestAnimationFrame(pushApart);
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(name,finishMove);
window.addEventListener('blur',()=>{if(held||rebound)resetMovement();});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && held)resetMovement();});
function transform(){
  dx=clamp(dx,-view.clientWidth*scale*.42,view.clientWidth*scale*.42);
  dy=clamp(dy,-view.clientHeight*scale*.42,view.clientHeight*scale*.42);
  world.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  $('#plus').disabled=scale>=2.2;
  $('#minus').disabled=scale<=.85;
  view.classList.toggle('zoom',scale>1);
}
function fit(){scale=1;dx=0;dy=0;transform();}
function zoom(by){if(held||rebound)resetMovement();scale=clamp(scale+by,.85,2.2);transform();}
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
// Шрифты загружаются отдельно. После их подстановки подписи меняют ширину.
document.fonts.addEventListener('loadingdone',layout);
new ResizeObserver(()=>{fit();layout();}).observe(view);
filter();

// The project opens with its own local map. Labels navigate back to the full search.
function showNetwork(item,host){
  const scene=el('div','','scene');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  scene.append(svg);
  const pos=[[18,18],[50,10],[82,18],[84,44],[82,73],[50,80],[18,73],[16,44]];
  const n=item.related.length;
  const slots={2:[0,4],3:[1,4,6],4:[0,2,4,6],5:[0,2,3,5,7],6:[0,2,3,4,6,7],7:[0,2,3,4,5,6,7]};
  function add(topic,x,y,center){
    const b=el(center?'div':'button','', 'satellite '+topic.kind);
    b.append(el('span',topic.name));
    b.style.left=x+'%';b.style.top=y+'%';
    if(!center){
      const line=document.createElementNS(svg.namespaceURI,'line');
      for(const [key,val] of Object.entries({x1:500,y1:440,x2:x*10,y2:y*10,'vector-effect':'non-scaling-stroke'}))line.setAttribute(key,val);
      line.setAttribute('class',topic.kind);
      svg.append(line);
      b.addEventListener('focus',()=>line.classList.add('bright'));
      b.addEventListener('blur',()=>line.classList.remove('bright'));
      b.onmouseenter=()=>line.classList.add('bright');
      b.onmouseleave=()=>line.classList.remove('bright');
      b.onclick=()=>{dialog.close();select(topic)};
    }
    scene.append(b);
  }
  item.related.forEach((id,i)=>add(byId.get(id),...pos[slots[n]?.[i]??i]));
  add(item,50,44,true);
  host.append(scene);
  if(!motion.matches){
    const a=buttons.get(item.id).getBoundingClientRect(),b=host.getBoundingClientRect();
    const x=(a.x+a.width/2-b.x-b.width/2)*.22, y=(a.y+16-b.y-b.height*.44)*.22;
    scene.animate([{transform:'translate('+x+'px,'+y+'px) scale(.63)',opacity:.16},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
}
const media=$('#media-dialog');
const enlarge=el('button','Увеличить','media-scale');
const lens=$('.zoom-media');
media.append(enlarge);
function expandImage(on){
  lens.classList.toggle('larger',on);
  enlarge.textContent=on?'Уместить целиком':'Увеличить';
  lens.scrollTo(0,0);
}
enlarge.onclick=lens.onclick=()=>expandImage(!lens.classList.contains('larger'));
document.addEventListener('click',e=>{
  const sample=e.target.closest('.sample');
  if(!sample)return;
  const picture=sample.firstElementChild.cloneNode(true);
  if(picture.tagName==='IMG')picture.loading='eager';
  expandImage(false);
  lens.replaceChildren(picture);
  $('#media-dialog p').textContent=sample.dataset.caption;
  media.showModal();
});
media.addEventListener('click',e=>{
  if(e.target!==media)return;
  const r=media.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)media.close();
});
let noticeTimer;
function notify(s){
  const n=$('.notice');
  n.textContent=s;n.hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{n.hidden=true},2600);
}
for(const button of document.querySelectorAll('.copy-case')){
  button.onclick=async()=>{
    const url=(location.origin+location.pathname)+'#'+button.closest('.case').id;
    const wasCopied=()=>notify('Ссылка на проект скопирована');
    try{await navigator.clipboard.writeText(url);wasCopied()}
    catch{
      const tmp=el('textarea',url);tmp.style.cssText='position:fixed;left:-1000px;top:0';
      document.body.append(tmp);tmp.select();
      let done=false;
      try{done=document.execCommand('copy')}catch{}
      tmp.remove();button.focus({preventScroll:true});
      if(done)wasCopied();else prompt('Ссылка на проект',url);
    }
  };
}
async function goToWork(hash){
  const p=projects.find(p=>'#'+p.card.id===hash);
  if(!p)return;
  direction='all';category='all';query.value='';expanded=true;filter();
  p.card.querySelector('details').open=true;
  await document.fonts.ready;
  requestAnimationFrame(()=>p.card.scrollIntoView({block:'start',behavior:'instant'}));
}
window.addEventListener('hashchange',()=>goToWork(location.hash));
goToWork(location.hash);
document.fonts.ready.then(()=>layout());

})();
