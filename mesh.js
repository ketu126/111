// Worker input coordinates in mm: +X right, +Y towards shoulders, +Z towards player.
// Keep all raw geometry inside the worker.
function triangles(file,buffer,add) {
  const data=new DataView(buffer);
  const count=data.byteLength>=84?data.getUint32(80,true):0;
  if (/\.stl$/i.test(file) && count && 84+count*50===buffer.byteLength) {
    const point=i=>[0,4,8].map(n=>data.getFloat32(i+n,true));
    for(let i=96;i<buffer.byteLength;i+=50) add(point(i),point(i+12),point(i+24));
    return;
  }
  const obj=/\.obj$/i.test(file);
  const verts=[];
  const text=new TextDecoder().decode(buffer);
  for(const [line] of text.matchAll(/[^\r\n]+/g)){
    const row=line.split('#')[0].trim();
    if(!/^(v|vertex|f)\s/i.test(row)) continue;
    const [type,...fields]=row.split(/\s+/);
    if(obj && type==='f'){
      const face=fields.map(v=>{
        const i=Number(v.split('/')[0]);
        return verts[i<0?verts.length+i:i-1];
      });
      for(let i=2;i<face.length;i++) add(face[0],face[i-1],face[i]);
    }else if(obj?type==='v':type.toLowerCase()==='vertex'){
      verts.push(fields.slice(0,3).map(Number));
      if(!obj&&verts.length===3) add(...verts.splice(0));
    }
  }
  if(!obj&&verts.length) throw Error('STL 三角面不完整');
}

// Orthographic union of triangles. Accumulate horizontal intervals at 0.25 mm
// pitch using a difference array, then follow the exterior pixel boundary.
function projection(mesh,lo,hi,axis,sign,vertical=2){
  const width=hi[axis]-lo[axis],height=hi[vertical]-lo[vertical];
  const W=Math.ceil(width*4)+4,H=Math.ceil(height*4)+4;
  const mask=new Int32Array(W*H);
  const x=i=>2+4*(sign>0?mesh[i+axis]-lo[axis]:hi[axis]-mesh[i+axis]);
  const y=i=>2+4*(hi[vertical]-mesh[i+vertical]);
  let budget=1e8;
  for(let i=0;i<mesh.length;i+=9){
    const a=x(i),b=x(i+3),c=x(i+6),u=y(i),v=y(i+3),w=y(i+6);
    const end=Math.max(u,v,w);
    for(let r=Math.ceil(Math.min(u,v,w)-0.5);r+0.5<end;r++){
      if(--budget<0) throw Error('扫描网格过于复杂，请先简化模型');
      const t=r+0.5;
      const ab=(u>t)!==(v>t),bc=(v>t)!==(w>t);
      const start=ab?a+(b-a)*(t-u)/(v-u):c+(a-c)*(t-w)/(u-w);
      const stop=bc?b+(c-b)*(t-v)/(w-v):c+(a-c)*(t-w)/(u-w);
      mask[r*W+Math.ceil(Math.min(start,stop)-0.5)]++;
      mask[r*W+Math.ceil(Math.max(start,stop)-0.5)]--;
    }
  }
  for(let i=1;i<mask.length;i++) mask[i]+=mask[i-1];
  const edges=new Map();
  function link(a,b){
    if(edges.size>90000) throw Error('轮廓过于破碎，请清理扫描网格');
    if(!edges.has(a)) edges.set(a,[]);
    edges.get(a).push(b);
  }
  for(let i=0;i<mask.length;i++) if(mask[i]){
    if(!mask[i-W]) link(i,i+1);
    if(!mask[i+1]) link(i+1,i+W+1);
    if(!mask[i+W]) link(i+W+1,i+W);
    if(!mask[i-1]) link(i+W,i);
  }
  let best=[],area=0;
  for(const start of edges.keys()){
    let p=start,sum=0;
    const path=[];
    do{
      const list=edges.get(p),q=list.pop();
      if(!list.length) edges.delete(p);
      const a=p%W,b=Math.floor(p/W);
      path.push([(a-2)/4,(b-2)/4]);
      sum+=a*Math.floor(q/W)-b*(q%W);
      p=q;
    }while(p!==start);
    if(sum>area){best=path;area=sum;}
  }
  if(area<width*height*32*0.15) throw Error('未找到完整外形，请检查网格及坐标轴');
  return {w:width,h:height,points:best.filter((_,i)=>i%3===0)};
}
onmessage=async ({data:file})=>{
  try{
    if(!/\.(obj|stl)$/i.test(file.name)||file.size>64*1024*1024) throw Error('请选择 64 MB 以内的 STL 或 OBJ 网格文件');
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v);
    let values=new Float32Array(90000),n=0;
    triangles(file.name,await file.arrayBuffer(),(...points)=>{
      if(n>=9000000) throw Error('请将网格简化至 100 万个三角面以内');
      if(n===values.length){
        const next=new Float32Array(Math.min(9000000,n*2));
        next.set(values); values=next;
      }
      for(const point of points){
        if(point?.length!==3||!point.every(Number.isFinite)) throw Error('无效的网格顶点');
        for(let j=0;j<3;j++){
          values[n++]=point[j];
          lo[j]=Math.min(lo[j],point[j]);
          hi[j]=Math.max(hi[j],point[j]);
        }
      }
    });
    if(!n) throw Error('文件中没有可读取的三角面');
    const [w,h,d]=hi.map((v,i)=>v-lo[i]);
    if(w<40||w>400||h<20||h>300||d<5||d>200) throw Error('尺寸超出手柄范围，请检查毫米单位与坐标轴');
    const mesh=values.subarray(0,n);
    // Screen axes (right, up) for views from +Z, +Y, +X respectively.
    postMessage({front:projection(mesh,lo,hi,0,1,1),top:projection(mesh,lo,hi,0,-1),side:projection(mesh,lo,hi,1,1)});
  }catch(e){postMessage({error:e.message});}
};
