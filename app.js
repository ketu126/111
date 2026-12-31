async function startCatalog(){
const {fields,values}=await catalogFilters();
for(const pad of pads){
  for(const {key} of fields) pad[key]=values[pad.id][key];
  pad.g=values[pad.id].g;
}
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const paths = {
  eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  eyeOff:'M3 3l18 18M9 5.8Q16 3 22 12l-3 4M5 8l-3 4q6 9 14 6M10 10a3 3 0 0 0 4 4',
  target:'M3 8V4h5M16 4h5v4M21 16v4h-5M8 20H3v-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  pad:'M8 5h8c3 0 4 2 5 6l1 5c.6 3.5-2.4 5-4.5 2.7L15 16H9l-2.5 2.7C4.4 21 1.4 19.5 2 16l1-5C4 7 5 5 8 5ZM6 10.5h4M8 8.5v4M15 12h.2M17.5 9.5h.2',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  heart:'M20.8 5.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1 7.8 7 7.8-7 1-1a5.5 5.5 0 0 0 0-7.8Z',
  compare:'M12 2v20M8 5H4q-1 0-1 1v12q0 1 1 1h4M16 5h4q1 0 1 1v12q0 1-1 1h-4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.5 4.5 6 6m12 12 1.5 1.5M4.5 19.5 6 18M18 6l1.5-1.5',
  moon:'M20.5 14A9 9 0 0 1 10 3.5a9 9 0 1 0 10.5 10.5Z',
  search:'M18.5 10.5a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16.5 16.5 22 22',
  filter:'M3 6h5m4 0h9M3 18h9m4 0h5M12 6a2 2 0 1 0-4 0 2 2 0 0 0 4 0M16 18a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
  sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4',
  down:'m6 9 6 6 6-6', reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  width:'M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4',
  height:'M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4',
  weight:'M7 8h10q1 0 1.5 1.5l2.3 10Q21 21 19 21H5q-2 0-1.8-1.5l2.3-10Q6 8 7 8ZM15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',check:'m4 12 5 5L20 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6 6-6-6 6-6',
};
const icon = key => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('padscope.'+key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('padscope.'+key,JSON.stringify(value)); }
  catch { toast('浏览器未允许存储，设置仅在本页生效'); }
}
const findPad = id => pads.find(p=>p.id===id);
const storedIds = key => new Set([load(key,[])].flat().filter(findPad));
const favorites = storedIds('favorites');
const picks = storedIds('picks');
const maxPicks = 3;
// Open an explicit comparison without overwriting the visitor's saved tray.
const link=new URL(location.href);
const linkedIds=new Set((link.searchParams.get('compare')||'').split(',').filter(findPad));
if(location.hash==='#compare' && linkedIds.size>=2 && linkedIds.size<=maxPicks){
  picks.clear();
  linkedIds.forEach(id=>picks.add(id));
}
let view = load('view','grid');
let page, activePad, alignment='center', mode='overlay';
let showSticks=true, stickAnchor='left';
let serial=0, timer;
const current = () => [...picks].map(findPad);
function toast(message) {
  clearTimeout(timer);
  $('#notice').textContent=message;
  timer=setTimeout(()=>$('#notice').textContent='',2400);
}

function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  $('#theme').innerHTML=icon(light?'moon':'sun');
  $('#theme').title=light?'切换至深色模式':'切换至浅色模式';
}
setTheme(load('light',false));
$('#theme').onclick=()=>{
  const light=!document.documentElement.classList.contains('light');
  setTheme(light);
  save('light',light);
};

// Reuse the same path for the original photo clip and its scale drawing.
function frontShape(p) {
  const scan=scanFor(p)?.front;
  if(scan) return {...scan,x:0,y:0,scaleX:1,scaleY:1,path:contour(scan.points),sticks:scan.sticks||[]};
  const source=fronts[p.id];
  if(!source) {
    const {w,h,points}=shapes[p.image];
    return {w:p.w,h:p.h,scaleX:p.w/w,scaleY:p.h/h,x:0,y:0,
      path:contour(points),sticks:stickPositions[p.id]};
  }
  const [x,y,w,h]=source.box;
  const scale=p.w/w;
  return {w:p.w,h:h*scale,scaleX:scale,scaleY:scale,x,y,path:source.path,sticks:source.sticks};
}
function art(pad, index=pad.image) {
  if(pad.scanRender) return `<svg class="art" role="img" aria-label="${pad.name} 扫描渲染" viewBox="0 0 830 590"><image width="830" height="590" href="assets/${pad.id}.png"/></svg>`;
  const source=fronts[pad.id];
  if(index===pad.image && source?.url) {
    const [width,height]=source.size;
    const clip='front'+(++serial);
    return `<svg class="art" role="img" aria-label="${pad.name} 正视图" viewBox="${source.box.join(' ')}">
      <defs><clipPath id="${clip}"><path d="${source.path}"/></clipPath></defs>
      <image width="${width}" height="${height}" clip-path="url(#${clip})" href="${source.url}"/></svg>`;
  }
  const {file,x,y,w,h,points}=shapes[index];
  const id='shape'+(++serial);
  return `<svg class="art" role="img" aria-label="${pad.name} 正面示意图" viewBox="0 0 ${w} ${h}">
    <defs><clipPath id="${id}"><polygon points="${points.join(' ')}"/></clipPath></defs>
    <g clip-path="url(#${id})"><image x="${-x}" y="${-y}" width="1536" height="1024" href="assets/pads-${file}.png"/></g></svg>`;
}
const favoriteButton=p=>`<button class="favorite" data-fav="${p.id}" aria-label="收藏 ${p.name}" aria-pressed="${favorites.has(p.id)}">${icon('heart')}</button>`;
const compareButton=p=>`<button class="add" data-add="${p.id}" aria-pressed="${picks.has(p.id)}">${addLabel(p.id)}</button>`;
const addLabel=id=>picks.has(id)?icon('check')+'已加入对比':icon('plus')+'加入对比';
const massLabel=p=>p.g==null?'待确认':p.g+' g';
function card(p) {
  return `<article class="card ${picks.has(p.id)?'selected':''}">
    <div class="photo">${art(p)}</div>${favoriteButton(p)}
    <div class="info">
      <div class="brand">${p.brand}</div>
      <h2 class="model"><button data-detail="${p.id}">${p.name}</button></h2>
      <div class="metrics">
        <span title="宽度">${icon('width')}${dimensions(p).w} mm</span><em></em>
        <span title="高度">${icon('height')}${dimensions(p).h} mm</span><em></em>
        <span title="重量">${icon('weight')}${massLabel(p)}</span>
      </div>
      ${compareButton(p)}
    </div>
  </article>`;
}

const groups=[
  ...fields.map(f=>[f.label,f.key,f.options]),
  ['重量','weight',['小于 200 g','200 – 250 g','超过 250 至 300 g','超过 300 g']]
];
function matches(p, key, value) {
  if(key==='weight') return p.g!=null && value===groups.at(-1)[2][p.g<200?0:p.g<=250?1:p.g<=300?2:3];
  return Array.isArray(p[key]) ? p[key].includes(value) : p[key]===value;
}
$('#options').innerHTML=groups.map(([label,key,options],i)=>`
  <details ${i<6?'open':''}>
    <summary>${label}${icon('down')}</summary>
    ${options.map(value=>`<label class="option"><input type="checkbox" name="${key}" value="${value}">${value}<small></small></label>`).join('')}
  </details>`).join('');
const checks=$$('.option input');
const normalize=s=>s.toLowerCase().replace(/[\s-]/g,'');
const order={light:(a,b)=>(a.g??Infinity)-(b.g??Infinity),heavy:(a,b)=>(b.g??0)-(a.g??0),narrow:(a,b)=>dimensions(a).w-dimensions(b).w,wide:(a,b)=>dimensions(b).w-dimensions(a).w};
function renderLibrary() {
  const query=normalize($('#query').value);
  const selected=checks.filter(c=>c.checked);
  const base=pads.filter(p=>(page!=='favorites'||favorites.has(p.id)) &&
    normalize([p.brand,p.name,aliases[p.brand],...Object.keys(p.colors)].join(' ')).includes(query));
  const passes=(p,except)=>groups.every(([,key])=>{
    const values=selected.filter(c=>c.name===key);
    return key===except || !values.length || values.some(c=>matches(p,key,c.value));
  });
  checks.forEach(c=>{
    c.nextElementSibling.textContent=base.filter(p=>passes(p,c.name)&&matches(p,c.name,c.value)).length;
  });
  const result=base.filter(p=>passes(p));
  const sort=order[$('#sort').value];
  if(sort) result.sort(sort);
  $('#count').textContent=result.length+' 款';
  $('#applyFilters').textContent='查看 '+result.length+' 款手柄';
  $('#showFilters').classList.toggle('active',!!selected.length);
  $('#chips').innerHTML=selected.map(c=>`<button data-uncheck="${checks.indexOf(c)}">${fields.find(f=>f.key===c.name)?.label||''} ${c.value}${icon('close')}</button>`).join('');
  $$('#views button').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.view===view));
  $('#cards').className=view;
  const noFav=page==='favorites'&&!favorites.size;
  $('#cards').innerHTML=result.length ? result.map(card).join('') :
    `<div class="empty">${icon(noFav?'heart':'search')}<h2>${noFav?'还没有收藏手柄':'没有找到匹配的手柄'}</h2>
      ${noFav?'<a href="#browse" class="primary">浏览手柄库</a>':'<button data-action="reset" class="primary">清除搜索和筛选</button>'}</div>`;
}
function reset() {
  checks.forEach(c=>c.checked=false);
  $('#query').value='';
  $('#sort').value='default';
  renderLibrary();
}
$('#query').oninput=renderLibrary;
$('#sort').onchange=renderLibrary;
$('#options').onchange=renderLibrary;
function showFilters(open) {
  document.body.classList.toggle('filter-open',open);
  $('#backdrop').hidden=!open;
  $('#showFilters').setAttribute('aria-expanded',open);
  if(open) $('#hideFilters').focus();
  else $('#showFilters').focus();
}
$('#showFilters').onclick=()=>showFilters(true);
$('#backdrop').onclick=$('#hideFilters').onclick=$('#applyFilters').onclick=()=>showFilters(false);

function updateFavorite(id) {
  if(favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  save('favorites',[...favorites]);
  $$('[data-fav]').forEach(b=>b.setAttribute('aria-pressed',favorites.has(b.dataset.fav)));
  if(page==='favorites') renderLibrary();
}
function togglePick(id) {
  const adding=!picks.has(id);
  if(adding&&picks.size>=maxPicks) {
    if($('#detail').open) $('#detail').close();
    setTray(true);
    toast('最多同时对比 3 款，请先移除一款');
    return;
  }
  if(adding) picks.add(id);
  else picks.delete(id);
  syncPicks();
  if($('#detail').open) $('#detail').close();
  setTray(page!=='compare'&&!!picks.size);
}
function syncPicks() {
  for(const id of hiddenPads) if(!picks.has(id)) hiddenPads.delete(id);
  if(!picks.has(focusedPad)) focusedPad=null;
  if(link.searchParams.has('compare')){
    link.searchParams.delete('compare');
    link.hash=location.hash;
    history.replaceState(null,'',link.href);
  }
  save('picks',[...picks]);
  $$('[data-add]').forEach(b=>{
    const id=b.dataset.add;
    b.setAttribute('aria-pressed',picks.has(id));
    b.innerHTML=addLabel(id);
    b.closest('.card')?.classList.toggle('selected',picks.has(id));
  });
  renderTray();
  if(page==='compare') renderComparison();
}
function setTray(open) {
  $('#tray').hidden=!open;
  $('#toggleTray').setAttribute('aria-expanded',open);
  document.body.classList.toggle('tray-open',open);
}
function renderTray() {
  $('#toggleTray b').textContent=picks.size;
  $('#tray').innerHTML=`<div class="wrap tray-in">
    <strong>对比栏 <small>${picks.size} / 3</small></strong>
    <div class="tray-items">${current().map(p=>`
      <div class="mini">${art(p)}<span>${p.name}</span>
      <button data-remove="${p.id}" aria-label="移除 ${p.name}">${icon('close')}</button></div>`).join('')}
      ${!picks.size?'<span>选择 2 至 3 款手柄进行对比</span>':''}
      ${picks.size<3?'<a href="#browse" class="more" data-action="hide-tray" aria-label="继续选择">'+icon('plus')+'</a>':''}
    </div>
    ${picks.size?'<button data-action="clear">清空</button>':''}
    <button class="primary" data-action="compare" ${picks.size<2?'disabled':''}>开始对比 ${icon('arrow')}</button>
    <button data-action="hide-tray" aria-label="收起对比栏">${icon('down')}</button>
  </div>`;
}
$('#toggleTray').onclick=()=>setTray($('#tray').hidden);

const specs=[
  ['宽度',p=>dimensions(p).w+' mm'],['高度',p=>dimensions(p).h+' mm'],['厚度',p=>dimensions(p).d+' mm'],['重量',massLabel],
  ...fields.map(f=>[f.label,p=>f.multi?p[f.key].join(' / '):p[f.key]])
];
function showDetail(p) {
  activePad=p;
  const modal=$('#detail');
  modal.innerHTML=`<div class="photo">${art(p)}
    <button data-action="close" aria-label="关闭详情">${icon('close')}</button>${favoriteButton(p)}</div>
    <div class="dialog-info"><p class="brand">${p.brand}</p><h2>${p.name}</h2>
    <div class="swatches">${Object.entries(p.colors).map(([color,i])=>`<button data-color="${i}" aria-pressed="${i===p.image}">${color}</button>`).join('')}</div>
    <dl>${specs.map(([name,val])=>`<div><dt>${name}</dt><dd>${val(p)}</dd></div>`).join('')}</dl>
    ${p.reference?`<a class="source" target="_blank" rel="noopener noreferrer" href="${p.reference}">${p.source} ↗</a>`:''}
    <p class="note">${scanFor(p)?'三视图和宽高厚来自扫描模型。':fronts[p.id]?'默认配色使用提供的正视图，轮廓按原图提取。':'轮廓来自 AI 示意图。'}其他参数为参考值。</p>
    ${compareButton(p)}</div>`;
  modal.showModal();
}
$('#detail').onclick=event=>{
  if(event.target===$('#detail')){
    const r=event.target.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) event.target.close();
  }
};

const inks=['var(--outline1)','var(--outline2)','var(--outline3)'];
// Use midpoints as curve endpoints to smooth corners on the sampled contour.
function contour(points) {
  const mid=([x,y],[a,b])=>[(x+a)/2,(y+b)/2];
  return 'M'+mid(points.at(-1),points[0])+points.map((pt,i)=>
    'Q'+pt+' '+mid(pt,points[(i+1)%points.length])
  ).join('')+'Z';
}
// Use the same millimetre coordinates for the marker and its alignment anchor.
function stickPoints({sticks,x,y,scaleX,scaleY}) {
  return sticks.map(([cx,cy])=>[(cx-x)*scaleX,(cy-y)*scaleY]);
}
function stickOffsets(models) {
  const anchors=models.map(m=>{
    const [left,right]=stickPoints(m);
    if(stickAnchor==='middle') return left.map((v,i)=>(v+right[i])/2);
    return stickAnchor==='left'?left:right;
  });
  // Centre the union of translated bounds, keeping identical spacing in split mode.
  const bounds=['w','h'].map((key,k)=>{
    const before=Math.max(...anchors.map(a=>a[k]));
    const after=Math.max(...anchors.map((a,i)=>models[i][key]-a[k]));
    return {size:before+after,origin:(before-after)/2};
  });
  return {width:bounds[0].size,height:bounds[1].size,
    offsets:anchors.map(a=>a.map((v,k)=>bounds[k].origin-v))};
}
function outline(p,i,baseline,m,offset) {
  const {w,h,scaleX,scaleY,x,y,path}=m;
  const [tx,ty]=offset??[-w/2,alignment==='bottom'?baseline-h:-h/2];
  const markers=stickPoints(m).map(([cx,cy])=>`
    <g transform="translate(${cx} ${cy})" stroke="${inks[i]}" fill="none">
      <circle r="7" stroke-width=".5" stroke-dasharray="1.5 1"/>
      <path d="M-2 0H2M0 -2V2" stroke-width=".6"/>
    </g>`).join('');
  return `<g transform="translate(${tx} ${ty})">
    <path class="silhouette" transform="scale(${scaleX} ${scaleY}) translate(${-x} ${-y})"
    d="${path}" stroke="${inks[i]}" fill="${inks[i]}" fill-opacity=".065"
    stroke-width="2.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"><title>${p.name}</title></path>
    ${showSticks?markers:''}</g>`;
}
let projection='front';
const scans=load('scans',{});
const pending=new Map();
// Older imports lack a front projection and used mirrored top/side axes.
const scanFor=p=>scans[p.id]?.front?scans[p.id]:publishedScans[p.id];
function dimensions(p){
  const scan=scanFor(p);
  if(!scan) return p;
  return {w:+scan.front.w.toFixed(1),h:+scan.front.h.toFixed(1),d:+scan.top.h.toFixed(1)};
}
function viewSource(p){
  if(scanFor(p)) return scans[p.id]?.front?'本机扫描':'3D 扫描';
  if(projection!=='front') return '缺少扫描';
  return fronts[p.id]?'正视图':'AI 示意图';
}
function scanPanel(items){
  const n=items.filter(scanFor).length;
  return `<div class="scan-panel">
    <strong>3D 扫描轮廓 · ${n} / ${items.length}</strong>
    ${items.some(p=>scans[p.id]&&!scans[p.id].front)?'<p>旧版本地轮廓缺少正视数据，请重新导入原文件。当前优先显示网站提供的扫描。</p>':''}
    <p>导入 STL 或 OBJ 三角网格，每个文件不超过 64 MB。请先按毫米对齐模型，X 正向朝右，Y 正向朝肩键，Z 正向朝按键面。仅在本机保存轮廓，原文件不会上传。</p>
    ${items.map((p,i)=>{
      const scan=scanFor(p), loading=pending.has(p.id);
      return `<div class="scan-row">
        <div><b style="color:${inks[i]}">${p.name}</b>
        <small>${loading?'正在生成轮廓…':scan?
          [scan.top.w,scan.side.w,scan.top.h].map(v=>v.toFixed(1)).join(' × ')+' mm · 宽 × 高 × 厚':'待导入扫描文件'}</small></div>
        ${scans[p.id]?'<button data-discard="'+p.id+'">'+(publishedScans[p.id]?'恢复内置':'移除扫描')+'</button>':''}
        <button data-import="${p.id}" ${loading?'disabled':''}>${icon('plus')}${scan?'替换':'导入扫描'}</button>
        <input hidden type="file" accept=".obj,.stl" data-file="${p.id}">
      </div>`;
    }).join('')}</div>`;
}
function importMesh(id,file){
  if(!file||pending.has(id)) return;
  let worker;
  try { worker=new Worker('mesh.js?v=5'); }
  catch { toast('请通过网站访问以使用扫描导入'); return; }
  pending.set(id,worker);
  if(page==='compare') renderComparison();
  const finish=result=>{
    worker.terminate();
    pending.delete(id);
    if(result.error) toast(result.error);
    else {
      scans[id]=result;
      save('scans',scans);
    }
    renderLibrary();
    if(page==='compare') renderComparison();
  };
  worker.onmessage=e=>finish(e.data);
  worker.onerror=()=>finish({error:'读取失败，请检查文件或简化网格后重试'});
  worker.postMessage(file);
}
$('#comparison').addEventListener('change',e=>{
  if(e.target.dataset.file) importMesh(e.target.dataset.file,e.target.files[0]);
});
// Display-only choices last until the visitor leaves comparison.
const hiddenPads=new Set();
let focusedPad=null;
function updateLayers(){
  const layers=$$('.graph [data-layer]');
  const active=layers.find(g=>g.dataset.layer===focusedPad);
  for(const layer of layers){
    const id=layer.dataset.layer;
    layer.classList.toggle('invisible',hiddenPads.has(id));
    layer.classList.toggle('highlight',layer===active);
    layer.classList.toggle('muted',!!active && layer!==active);
  }
  // Draw the selected curve above overlapping lines without changing its coordinates.
  const order=[...picks];
  layers.sort((a,b)=>order.indexOf(a.dataset.layer)-order.indexOf(b.dataset.layer));
  for(const layer of layers) if(layer!==active) layer.parentNode.append(layer);
  if(active) active.parentNode.append(active);
  const restore=$('.graph .restore');
  if(restore) restore.hidden=layers.some(g=>!hiddenPads.has(g.dataset.layer));
  for(const row of $$('.legend [data-pad]')){
    const id=row.dataset.pad;
    const hidden=hiddenPads.has(id),focused=active?.dataset.layer===id;
    const visibility=row.querySelector('[data-visibility]');
    row.classList.toggle('is-hidden',hidden);
    row.classList.toggle('is-focused',focused);
    visibility.innerHTML=hidden?icon('eyeOff')+'显示':icon('eye')+'隐藏';
    visibility.setAttribute('aria-label',(hidden?'显示':'隐藏')+findPad(id).name+'轮廓');
    const focus=row.querySelector('[data-focus]');
    focus.setAttribute('aria-pressed',focused);
    focus.title=focused?'取消聚焦':'聚焦此手柄';
  }
}
function graph() {
  const items=current(), front=projection==='front';
  const models=items.map(p=>front?frontShape(p):scanFor(p)?.[projection]);
  const ready=models.filter(Boolean);
  if(!ready.length) return `<div class="no-scan">${icon('layers')}<strong>等待 3D 扫描文件</strong>
    <span>图片仅用于正视图</span><button class="primary" data-action="scan-panel">导入扫描文件</button></div>`;
  const aligned=front && alignment==='sticks' && models.every(m=>m.sticks.length===2)?stickOffsets(models):null;
  const split=mode==='split',spacing=(aligned?.width??Math.max(...ready.map(m=>m.w)))+20;
  const w=split?items.length*spacing:Math.max(180,spacing+20);
  const half=Math.max(42,(aligned?.height??Math.max(...ready.map(m=>m.h)))/2+16);
  const baseline=half-15;
  return `<div class="graph"><svg role="img" aria-label="等比例手柄轮廓，每格 10 毫米" viewBox="${-w/2} ${-half} ${w} ${half*2}">
    <defs><pattern id="mmgrid" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M10 0H0V10" fill="none" stroke="var(--control)" stroke-width=".42"/></pattern></defs>
    <rect x="-1500" y="${-half}" width="3000" height="${half*2}" fill="url(#mmgrid)"/>
    ${items.map((p,i)=>{
      const m=models[i];
      const shape=!m?(split?'<text text-anchor="middle" font-size="6" fill="var(--muted)">待导入扫描</text>':''):
        front?outline(p,i,baseline,m,aligned?.offsets[i]):`<path class="silhouette" transform="translate(${-m.w/2} ${alignment==='bottom'?baseline-m.h:-m.h/2})"
        d="${contour(m.points)}" stroke="${inks[i]}" fill="${inks[i]}" fill-opacity=".065"
        stroke-width="2.3" vector-effect="non-scaling-stroke"><title>${p.name}</title></path>`;
      return `<g ${m?'data-layer="'+p.id+'"':''} transform="translate(${split?(i-(items.length-1)/2)*spacing:0} 0)">${shape}</g>`;
    }).join('')}
    <g transform="translate(${-w/2+8} ${half-8})">
      <path d="M0 0v3h10v-3" stroke="var(--muted)" stroke-width=".6" fill="none"/>
      <text x="13" y="4" font-size="4" fill="var(--muted)">10 mm</text>
    </g>
  </svg><button class="restore primary" data-action="restore" hidden>显示全部轮廓</button></div>`;
}
function tabs(key,active,options) {
  return `<div class="tabs">${Object.entries(options).map(([id,name])=>`<button data-${key}="${id}" aria-pressed="${id===active}">${name}</button>`).join('')}</div>`;
}
function renderComparison() {
  const items=current();
  const head=`<div class="toolbar"><h1>轮廓对比</h1><a href="#browse">${icon('back')}返回手柄库</a></div>`;
  if(items.length<2){
    $('#comparison').innerHTML=head+`<div class="empty">${icon('layers')}<h2>选择 2 至 3 款手柄进行对比</h2>
      <p>${items.length?'已选 '+items[0].name+'，请再选择一款':'对比正视、顶视和侧视轮廓，逐项比较尺寸和重量'}</p>
      <a href="#browse" class="primary" data-action="choose">${icon('plus')}选择手柄</a></div>`;
    return;
  }
  const count=items.filter(scanFor).length;
  const canMark=projection==='front' && items.some(p=>frontShape(p).sticks.length);
  const canAlign=canMark && items.every(p=>frontShape(p).sticks.length===2);
  const options={center:'中心对齐',bottom:'底部对齐'};
  if(canAlign) options.sticks='摇杆对齐';
  const active=alignment==='sticks'&&!canAlign?'center':alignment;
  $('#comparison').innerHTML=head+`
    <div class="plot">
      <div class="projections">${tabs('projection',projection,{front:'正视图',top:'顶视图',side:'侧视图'})}
        <span>${projection==='front'?(count===items.length?'3D 扫描 · 从按键面观察':count?'扫描与图片轮廓':'图片轮廓'):'3D 扫描 · '+(projection==='top'?'从肩键方向观察':'从右侧观察')}</span></div>
      <div class="plot-tools">${tabs('mode',mode,{overlay:'叠加',split:'并排'})}
        <label class="option" ${canMark?'':'hidden'}><input type="checkbox" id="sticks" ${showSticks?'checked':''}>标记摇杆位置</label>
        ${tabs('align',active,options)}</div>
      ${active==='sticks'?`<div class="stick-anchor">${tabs('anchor',stickAnchor,{left:'左摇杆',middle:'双杆中点',right:'右摇杆'})}</div>`:''}
      ${graph()}
      <div class="legend">${items.map((p,i)=>{
        const disabled=projection!=='front'&&!scanFor(p)?'disabled':'';
        return `<div class="legend-item" data-pad="${p.id}" style="--ink:${inks[i]}">
          <span>${p.name}<small>${viewSource(p)}</small></span>
          <button data-remove="${p.id}" aria-label="移除 ${p.name}" title="从对比栏移除">${icon('close')}</button>
          <button data-visibility="${p.id}" ${disabled}></button>
          <button data-focus="${p.id}" aria-label="聚焦${p.name}轮廓" ${disabled}>${icon('target')}聚焦</button>
        </div>`;
      }).join('')}
      ${items.length<3?'<a href="#browse" data-action="choose">'+icon('plus')+'添加手柄</a>':''}</div>
      <p class="note">每格 10 mm · ${projection==='front'?'有扫描时使用扫描正投影，缺少扫描时按图片和参考宽度绘制。':'仅显示有扫描数据的型号，按模型尺寸正投影。'}
      ${canMark&&showSticks?'虚线圆标记已知的摇杆中心。':''}</p>
    </div>
    ${scanPanel(items)}
    <h2 class="spec-title">参数对比</h2>
    <div class="table-wrap"><table><thead><tr><th>手柄型号</th>${items.map((p,i)=>`<th style="color:${inks[i]}"><button data-detail="${p.id}">${p.name}</button></th>`).join('')}</tr></thead>
    <tbody>${specs.map(([name,val])=>`<tr><th>${name}</th>${items.map(p=>`<td>${val(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  updateLayers();
  $('#sticks').onchange=e=>{
    showSticks=e.target.checked;
    $('.graph').outerHTML=graph();
    updateLayers();
  };
}
function route() {
  hiddenPads.clear();
  focusedPad=null;
  page=['favorites','compare'].includes(location.hash.slice(1))?location.hash.slice(1):'browse';
  $$('nav a').forEach(link=>{
    if(link.hash==='#'+page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  $('#library').hidden=page==='compare';
  $('#comparison').hidden=page!=='compare';
  $('#library h1').textContent=page==='favorites'?'我的收藏':'手柄数据库';
  document.title='PadScope · '+(page==='compare'?'轮廓对比':$('#library h1').textContent);
  if($('#detail').open) $('#detail').close();
  setTray(false);
  if(page==='compare') renderComparison();
  else reset();
  window.scrollTo(0,0);
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button,a');
  if(!b) return;
  const d=b.dataset;
  if(d.visibility){
    if(hiddenPads.has(d.visibility)) hiddenPads.delete(d.visibility);
    else hiddenPads.add(d.visibility);
    if(focusedPad===d.visibility) focusedPad=null;
    updateLayers();
  }
  if(d.focus){
    hiddenPads.delete(d.focus);
    focusedPad=focusedPad===d.focus?null:d.focus;
    updateLayers();
  }
  if(d.action==='restore'){
    hiddenPads.clear();
    focusedPad=null;
    updateLayers();
  }
  if(d.fav) updateFavorite(d.fav);
  if(d.detail) showDetail(findPad(d.detail));
  if(d.color) {
    $('#detail .art').outerHTML=art(activePad,Number(d.color));
    $$('[data-color]').forEach(c=>c.setAttribute('aria-pressed',b===c));
  }
  if(d.view) { view=d.view; save('view',view); renderLibrary(); }
  if(d.uncheck) { checks[d.uncheck].checked=false; renderLibrary(); }
  if(d.add||d.remove) togglePick(d.add||d.remove);
  if(d.action==='scan-panel') $('.scan-panel').scrollIntoView({block:'center'});
  if(d.import) $('#comparison input[data-file="'+d.import+'"]').click();
  if(d.discard) {
    delete scans[d.discard];
    save('scans',scans);
    renderLibrary();
    renderComparison();
  }
  if(d.align||d.mode||d.projection||d.anchor) {
    projection=d.projection||projection;
    alignment=d.align||alignment;
    stickAnchor=d.anchor||stickAnchor;
    mode=d.mode||mode;
    renderComparison();
  }
  if(d.action==='reset') reset();
  if(d.action==='close') $('#detail').close();
  if(d.action==='hide-tray') setTray(false);
  if(d.action==='clear') { picks.clear();syncPicks();setTray(false); }
  if(d.action==='compare') { setTray(false);location.hash='compare'; }
});
document.addEventListener('keydown',e=>{
  if($('#detail').open) return;
  if(e.key==='Escape') {
    if(document.body.classList.contains('filter-open')) showFilters(false);
    else setTray(false);
  }
  if(e.key==='/'&&e.target.tagName!=='INPUT'&&page!=='compare'&&!e.ctrlKey&&!e.metaKey) {
    e.preventDefault(); $('#query').focus();
  }
});
window.addEventListener('hashchange',route);
window.addEventListener('resize',()=>{
  if(innerWidth>900&&document.body.classList.contains('filter-open')) showFilters(false);
});
renderTray();
route();

}
startCatalog();
