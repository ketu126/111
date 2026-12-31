// Shared by the public catalog and the editor. Only allow catalog properties.
const coreFilters=[
  ['手柄品牌','brand',['Sony','Microsoft','Nintendo','GameSir','Steam']],
  ['手柄布局','layout',['对称式','非对称式']],
  ...switchFields.map(([name,key])=>[name,key,[...new Set(pads.map(p=>p[key]))].sort((a,b)=>Number(a==='待确认')-Number(b==='待确认'))]),
  ['支持平台','platforms',['PC','PS5','PS4','Xbox','Switch','Android','iOS','GameCube']],
  ['连接方式','connections',['蓝牙','有线','2.4 GHz']]
];
function defaultFilters(){
  return {
    fields:coreFilters.map(([label,key,options])=>({label,key,options:[...options],multi:['platforms','connections'].includes(key)})),
    values:Object.fromEntries(pads.map(p=>[p.id,Object.fromEntries([...coreFilters.map(([,k])=>[k,p[k]]),['g',p.g]])]))
  };
}
function validName(s){
  return typeof s==='string' && !!s.trim() && s===s.trim() && s.length<=40 && !/[<>&"'\x00-\x1f]/.test(s);
}
function validateFilters({fields,values}){
  const names=new Set(['重量','宽度','高度','厚度','手柄型号']), keys=new Set();
  for(const {key,label,multi,options} of fields){
    if(typeof key!=='string'||keys.has(key)||!(coreFilters.some(([,k])=>k===key)||/^custom_[a-z0-9]+$/.test(key))) throw Error('字段标识无效');
    if(!validName(label)||names.has(label)) throw Error('字段名称重复或含特殊字符');
    if(typeof multi!=='boolean'||!Array.isArray(options)||!options.length||options.some(v=>!validName(v))||new Set(options).size!==options.length) throw Error(label+' 的选项为空、重复或含特殊字符');
    names.add(label);keys.add(key);
    for(const p of pads){
      const v=values[p.id][key];
      if(multi?(!Array.isArray(v)||!v.length||v.some(x=>!options.includes(x))):!options.includes(v)) throw Error(p.name+' 的「'+label+'」需要选择有效值');
    }
  }
  for(const [,key] of coreFilters){
    if(fields.find(f=>f.key===key)?.multi!==['platforms','connections'].includes(key)) throw Error('基础字段缺失或类型错误');
  }
  for(const p of pads){
    const g=values[p.id].g;
    if(g===null) continue;
    if(!Number.isFinite(g)||g<=0||g>10000) throw Error(p.name+' 的重量应在 0 到 10000 克之间');
  }
}
async function catalogFilters(){
  if(location.protocol==='file:'&&!window.embeddedFilters) return defaultFilters();
  try{
    const config=window.embeddedFilters||await fetch('filters.json',{cache:'no-cache'}).then(r=>r.json());
    validateFilters(config);
    return config;
  }catch{
    document.querySelector('footer span').textContent='筛选数据加载失败，当前显示内置数据，请刷新重试。';
    return defaultFilters();
  }
}
