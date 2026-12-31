const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const paths = {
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
let view = load('view','grid');
let page, activePad, alignment='center', mode='overlay';
let showSticks=true;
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
function card(p) {
  return `<article class="card ${picks.has(p.id)?'selected':''}">
    <div class="photo">${art(p)}</div>${favoriteButton(p)}
    <div class="info">
      <div class="brand">${p.brand}</div>
      <h2 class="model"><button data-detail="${p.id}">${p.name}</button></h2>
      <div class="metrics">
        <span title="宽度">${icon('width')}${p.w} mm</span><em></em>
        <span title="高度">${icon('height')}${p.h} mm</span><em></em>
        <span title="重量">${icon('weight')}${p.g} g</span>
      </div>
      ${compareButton(p)}
    </div>
  </article>`;
}

const groups=[
  ['手柄品牌','brand',['Sony','Microsoft','Nintendo','8BitDo']],
  ['手柄布局','layout',['对称式','非对称式']],
  ...switchFields.map(([name,key])=>[name,key,[...new Set(pads.map(p=>p[key]))].sort((a,b)=>Number(a==='待确认')-Number(b==='待确认'))]),
  ['支持平台','platforms',['PC','PS5','PS4','Xbox','Switch','Android','iOS','GameCube']],
  ['连接方式','connections',['蓝牙','有线','2.4 GHz']],
  ['重量','weight',['小于 200 g','200 – 250 g','251 – 300 g','超过 300 g']]
];
function matches(p, key, value) {
  if(key==='weight') return value===groups.at(-1)[2][p.g<200?0:p.g<=250?1:p.g<=300?2:3];
  return Array.isArray(p[key]) ? p[key].includes(value) : p[key]===value;
}
$('#options').innerHTML=groups.map(([label,key,options],i)=>`
  <details ${i<6?'open':''}>
    <summary>${label}${icon('down')}</summary>
    ${options.map(value=>`<label class="option"><input type="checkbox" name="${key}" value="${value}">${value}<small></small></label>`).join('')}
  </details>`).join('');
const checks=$$('.option input');
const normalize=s=>s.toLowerCase().replace(/[\s-]/g,'');
const order={light:(a,b)=>a.g-b.g,heavy:(a,b)=>b.g-a.g,narrow:(a,b)=>a.w-b.w,wide:(a,b)=>b.w-a.w};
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
  $('#chips').innerHTML=selected.map(c=>`<button data-uncheck="${checks.indexOf(c)}">${switchFields.find(([,k])=>k===c.name)?.[0].slice(0,3)||''} ${c.value}${icon('close')}</button>`).join('');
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
  ['宽度',p=>p.w+' mm'],['高度',p=>p.h+' mm'],['厚度',p=>p.d+' mm'],['重量',p=>p.g+' g'],
  ['手柄布局',p=>p.layout],...switchFields.map(([name,key])=>[name,p=>p[key]]),['支持平台',p=>p.platforms.join(' / ')],['连接方式',p=>p.connections.join(' / ')]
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
    <p class="note">${fronts[p.id]?'产品图为 AI 示意，正视轮廓按提供的正视图描绘。':'轮廓来自 AI 示意图。'}参数为参考值，非实测数据。</p>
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
function outline(p,i,baseline,m) {
  const {w,h,scaleX,scaleY,x,y,path,sticks}=m;
  const offset=alignment==='bottom'?baseline-h:-h/2;
  const markers=sticks.map(([cx,cy])=>`
    <g transform="translate(${(cx-x)*scaleX} ${(cy-y)*scaleY})" stroke="${inks[i]}" fill="none">
      <circle r="7" stroke-width=".5" stroke-dasharray="1.5 1"/>
      <path d="M-2 0H2M0 -2V2" stroke-width=".6"/>
    </g>`).join('');
  return `<g transform="translate(${-w/2} ${offset})">
    <path class="silhouette" transform="scale(${scaleX} ${scaleY}) translate(${-x} ${-y})"
    d="${path}" stroke="${inks[i]}" fill="${inks[i]}" fill-opacity=".065"
    stroke-width="2.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"><title>${p.name}</title></path>
    ${showSticks?markers:''}</g>`;
}
let projection='front';
const scans=load('scans',{});
const pending=new Map();
const scanFor=p=>scans[p.id]||publishedScans[p.id];
function scanPanel(items){
  const n=items.filter(scanFor).length;
  return `<div class="scan-panel">
    <strong>3D 扫描轮廓 · ${n} / ${items.length}</strong>
    <p>导入 STL 或 OBJ 三角网格，每个文件不超过 64 MB。请先按毫米对齐模型，X 正向朝右，Y 正向朝肩键，Z 正向朝按键面。仅在本机保存轮廓，原文件不会上传。</p>
    ${items.map((p,i)=>{
      const scan=scanFor(p), loading=pending.has(p.id);
      return `<div class="scan-row">
        <div><b style="color:${inks[i]}">${p.name}</b>
        <small>${loading?'正在生成轮廓…':scan?
          [scan.top.w,scan.side.w,scan.top.h].map(v=>v.toFixed(1)).join(' × ')+' mm · 宽 × 高 × 厚':'待导入扫描文件'}</small></div>
        ${scans[p.id]?'<button data-discard="'+p.id+'">移除扫描</button>':''}
        <button data-import="${p.id}" ${loading?'disabled':''}>${icon('plus')}${scan?'替换':'导入扫描'}</button>
        <input hidden type="file" accept=".obj,.stl" data-file="${p.id}">
      </div>`;
    }).join('')}</div>`;
}
function importMesh(id,file){
  if(!file||pending.has(id)) return;
  let worker;
  try { worker=new Worker('mesh.js?v=2'); }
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
    if(page==='compare') renderComparison();
  };
  worker.onmessage=e=>finish(e.data);
  worker.onerror=()=>finish({error:'读取失败，请检查文件或简化网格后重试'});
  worker.postMessage(file);
}
$('#comparison').addEventListener('change',e=>{
  if(e.target.dataset.file) importMesh(e.target.dataset.file,e.target.files[0]);
});
function graph() {
  const items=current(), front=projection==='front';
  const models=items.map(p=>front?frontShape(p):scanFor(p)?.[projection]);
  const ready=models.filter(Boolean);
  if(!ready.length) return `<div class="no-scan">${icon('layers')}<strong>等待 3D 扫描文件</strong>
    <span>图片仅用于正视图</span><button class="primary" data-action="scan-panel">导入扫描文件</button></div>`;
  const split=mode==='split',spacing=Math.max(...ready.map(m=>m.w))+20;
  const w=split?items.length*spacing:Math.max(180,spacing+20);
  const half=Math.max(42,Math.max(...ready.map(m=>m.h))/2+16);
  const baseline=half-15;
  return `<div class="graph"><svg role="img" aria-label="等比例手柄轮廓，每格 10 毫米" viewBox="${-w/2} ${-half} ${w} ${half*2}">
    <defs><pattern id="mmgrid" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M10 0H0V10" fill="none" stroke="var(--control)" stroke-width=".42"/></pattern></defs>
    <rect x="-1500" y="${-half}" width="3000" height="${half*2}" fill="url(#mmgrid)"/>
    ${items.map((p,i)=>{
      const m=models[i];
      const shape=!m?(split?'<text text-anchor="middle" font-size="6" fill="var(--muted)">待导入扫描</text>':''):
        front?outline(p,i,baseline,m):`<path class="silhouette" transform="translate(${-m.w/2} ${alignment==='bottom'?baseline-m.h:-m.h/2})"
        d="${contour(m.points)}" stroke="${inks[i]}" fill="${inks[i]}" fill-opacity=".065"
        stroke-width="2.3" vector-effect="non-scaling-stroke"><title>${p.name}</title></path>`;
      return `<g transform="translate(${split?(i-(items.length-1)/2)*spacing:0} 0)">${shape}</g>`;
    }).join('')}
    <g transform="translate(${-w/2+8} ${half-8})">
      <path d="M0 0v3h10v-3" stroke="var(--muted)" stroke-width=".6" fill="none"/>
      <text x="13" y="4" font-size="4" fill="var(--muted)">10 mm</text>
    </g>
  </svg></div>`;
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
  $('#comparison').innerHTML=head+`
    <div class="plot">
      <div class="projections">${tabs('projection',projection,{front:'正视图',top:'顶视图',side:'侧视图'})}
        <span>${projection==='front'?'图片轮廓':'3D 扫描 · '+(projection==='top'?'从肩键方向观察':'从右侧观察')}</span></div>
      <div class="plot-tools">${tabs('mode',mode,{overlay:'叠加',split:'并排'})}
        <label class="option" ${projection==='front'?'':'hidden'}><input type="checkbox" id="sticks" ${showSticks?'checked':''}>标记摇杆位置</label>
        ${tabs('align',alignment,{center:'中心对齐',bottom:'底部对齐'})}</div>
      ${graph()}
      <div class="legend">${items.map((p,i)=>`<span style="--ink:${inks[i]}">${p.name}
        <button data-remove="${p.id}" aria-label="移除 ${p.name}">${icon('close')}</button></span>`).join('')}
        ${items.length<3?'<a href="#browse" data-action="choose">'+icon('plus')+'添加手柄</a>':''}</div>
      <p class="note">${projection==='front'?'每格 10 mm · 虚线圆标记摇杆中心。'+(items.every(p=>fronts[p.id])?'轮廓按提供的正视图描绘，以参考宽度等比缩放。':items.some(p=>fronts[p.id])?'正视图描绘与 AI 示意轮廓混合显示。':'轮廓来自 AI 示意图。')+'仅供外形参考。':'每格 10 mm · 仅显示已导入的扫描轮廓，按文件尺寸投影。下方参数表为型号参考值。'}</p>
    </div>
    ${projection!=='front'?scanPanel(items):''}
    <h2 class="spec-title">参数对比</h2>
    <div class="table-wrap"><table><thead><tr><th>手柄型号</th>${items.map((p,i)=>`<th style="color:${inks[i]}"><button data-detail="${p.id}">${p.name}</button></th>`).join('')}</tr></thead>
    <tbody>${specs.map(([name,val])=>`<tr><th>${name}</th>${items.map(p=>`<td>${val(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  $('#sticks').onchange=e=>{
    showSticks=e.target.checked;
    $('.graph').outerHTML=graph();
  };
}
function route() {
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
    renderComparison();
  }
  if(d.align||d.mode||d.projection) {
    projection=d.projection||projection;
    alignment=d.align||alignment;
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
