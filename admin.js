(()=>{
'use strict';
const $=id=>document.getElementById(id);
const owner='ketu126',repo='/repos/ketu126/PadScope',file=repo+'/contents/filters.json';
let token='',config,sha,original,busy=false,timer;
const changed=()=>!!config && JSON.stringify(config)!==original;
function notice(message,error=false){
  clearTimeout(timer);
  $('status').classList.toggle('error',error);
  $('status').textContent=message;
  timer=setTimeout(()=>$('status').textContent='',error?11000:6000);
}
function refresh(){
  $('dirty').textContent=busy?'正在发布…':changed()?'有未发布的修改':'已与仓库同步';
  $('publish').disabled=busy||!changed();
}
async function github(path,body){
  const response=await fetch('https://api.github.com'+path,{
    method:body?'PUT':'GET',redirect:'error',cache:'no-store',credentials:'omit',
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined
  });
  if(response.status===401) throw Error('令牌无效或已过期，请重新验证。');
  if(response.status===409) throw Error('仓库数据已更新。请先记录本页修改，再刷新并重新编辑，避免覆盖他人修改。');
  if([403,404].includes(response.status)) throw Error('请检查令牌是否仅授权 PadScope，且 Contents 有读写权限。');
  if(!response.ok) throw Error('GitHub 请求失败（'+response.status+'），请核对仓库状态。');
  return response.json();
}
function message(e){
  notice(e instanceof TypeError?'网络请求失败，请检查与 GitHub 的连接和仓库中的最新版本。':e.message,true);
}
$('connect').onclick=async()=>{
  if(self!==top) return notice('请在独立页面中打开管理页。',true);
  token=$('token').value.trim();
  $('token').value='';
  if(!token.startsWith('github_pat_')) {token='';return notice('请使用 GitHub 细粒度令牌。',true);}
  $('connect').disabled=true;
  $('connect').textContent='验证中…';
  try{
    const user=await github('/user');
    if(user.id!==184600277||user.login.toLowerCase()!==owner) throw Error('此账号不是 PadScope 管理员。');
    const project=await github(repo);
    if(project.id!==1519038312||!project.permissions?.admin) throw Error('需要 PadScope 仓库管理员权限。');
    const data=await github(file+'?ref=gh-pages');
    const parsed=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data.content),c=>c.charCodeAt(0))));
    validateFilters(parsed);
    sha=data.sha;
    config=parsed;
    original=JSON.stringify(config);
    render();
    $('login').hidden=true;
    $('editor').hidden=false;
    notice('已加载最新筛选数据');
  }catch(e){token='';message(e);}
  finally{$('connect').disabled=false;$('connect').textContent='验证并进入管理页';}
};
$('token').onkeydown=e=>{if(e.key==='Enter'&&!$('connect').disabled) $('connect').click();};
function element(tag,text){
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  return el;
}
function button(text,action){
  const b=element('button',text); b.onclick=action; return b;
}
function fieldInput(value,placeholder){
  const el=element('input');
  el.maxLength=40;el.value=value;el.placeholder=placeholder;
  el.setAttribute('aria-label',placeholder);
  return el;
}
function row(...children){
  const el=element('div');el.className='row';el.append(...children);return el;
}
for(const pad of pads) $('model').add(new Option(pad.name,pad.id));
$('model').onchange=renderValues;
function renderValues(){
  const values=config.values[$('model').value];
  const list=$('values');
  list.replaceChildren();
  for(const {key,label,options,multi} of config.fields){
    const title=element('label',label);
    list.append(title);
    if(multi){
      for(const option of options){
        const check=element('input');check.type='checkbox';check.checked=values[key].includes(option);
        check.onchange=()=>{
          const next=check.checked?[...values[key],option]:values[key].filter(v=>v!==option);
          if(!next.length){check.checked=true;return notice('请保留至少一个选项。',true);}
          values[key]=next;refresh();
        };
        const item=element('label');item.className='choice';item.append(check,option);list.append(item);
      }
    }else{
      const select=element('select');select.id='val-'+key;title.htmlFor=select.id;
      for(const v of options) select.add(new Option(v,v));
      select.value=values[key];
      select.onchange=()=>{values[key]=select.value;refresh();};
      list.append(select);
    }
  }
  const weight=element('input');weight.type='number';weight.step='any';weight.value=values.g??'';weight.placeholder='待确认';weight.id='grams';
  const label=element('label','重量（克）');label.htmlFor=weight.id;
  weight.oninput=()=>{values.g=weight.value || weight.validity.badInput ? weight.valueAsNumber : null;refresh();};
  list.append(label,weight);
}
function render(openKey){
  renderValues();
  $('fields').replaceChildren();
  for(const f of config.fields){
    const {key,label,options,multi}=f;
    const box=element('details');box.open=openKey===key;
    box.append(element('summary',label+' · '+(multi?'多选':'单选')));
    const name=fieldInput(label,'字段名称');
    box.append(row(name,button('改名',()=>modify(()=>{
      f.label=name.value.trim();
    },key))));
    options.forEach((option,i)=>{
      const input=fieldInput(option,'选项名称');
      box.append(row(input,button('改名',()=>modify(()=>{
        const next=input.value.trim();
        options[i]=next;
        for(const value of Object.values(config.values)){
          if(multi) value[key]=value[key].map(v=>v===option?next:v);
          else if(value[key]===option) value[key]=next;
        }
      },key)),button('删除',()=>{
        if(Object.values(config.values).some(v=>multi?v[key].includes(option):v[key]===option))
          return notice('有手柄正在使用该选项，请先修改对应手柄。',true);
        modify(()=>options.splice(i,1),key);
      })));
    });
    const extra=fieldInput('','新选项');
    box.append(row(extra,button('增加选项',()=>modify(()=>options.push(extra.value.trim()),key))));
    if(key.startsWith('custom_')) box.append(button('删除此字段',()=>{
      if(!confirm('删除「'+label+'」及所有手柄的对应值？发布后生效。')) return;
      modify(()=>{
        config.fields=config.fields.filter(x=>x.key!==key);
        for(const v of Object.values(config.values)) delete v[key];
      });
    }));
    $('fields').append(box);
  }
  refresh();
}
function modify(fn,key){
  const previous=structuredClone(config);
  try{fn();validateFilters(config);}
  catch(e){config=previous;render(key);message(e);return false;}
  render(key);
  return true;
}
$('add').onclick=()=>{
  const key='custom_'+crypto.randomUUID().replaceAll('-','');
  const multi=$('multi').checked;
  const options=$('options').value.split(/[,，]/).map(v=>v.trim()).filter(Boolean);
  if(!options.includes('待确认')) options.push('待确认');
  if(modify(()=>{
    config.fields.push({key,label:$('label').value.trim(),multi,options});
    for(const values of Object.values(config.values)) values[key]=multi?['待确认']:'待确认';
  },key)){
    $('label').value='';$('options').value='';$('multi').checked=false;
    notice('已添加字段，请在上方为各款手柄设置值，再发布。');
  }
};
$('publish').onclick=async()=>{
  if(!changed()||busy) return;
  try{
    validateFilters(config);
    if(!confirm('将当前数据发布到公开网站？所有访客都能看到修改。')) return;
    busy=true;refresh();$('editor').inert=true;
    const payload=JSON.stringify(config,null,2)+'\n';
    const content=btoa(Array.from(new TextEncoder().encode(payload),v=>String.fromCharCode(v)).join(''));
    const result=await github(file,{message:'Update PadScope filters',content,sha,branch:'gh-pages'});
    sha=result.content.sha;original=JSON.stringify(config);
    notice('已保存至 GitHub。Pages 部署完成后，请刷新手柄库查看。');
  }catch(e){message(e);}
  finally{busy=false;$('editor').inert=false;refresh();}
};
$('exit').onclick=()=>{
  if(changed()&&!confirm('未发布的修改将丢失，确认退出？')) return;
  token='';config=null;location.reload();
};
window.addEventListener('beforeunload',e=>{if(changed()){e.preventDefault();e.returnValue='';}});
window.addEventListener('pagehide',()=>{token='';$('token').value='';});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
})();
