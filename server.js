const http=require('http'),fs=require('fs'),path=require('path');
const L=k=>(process.env[k]||'').split(',').map(s=>s.trim()).filter(Boolean);
const K={cf:L('CLOUDFLARE_KEYS'),hf:L('HF_TOKENS'),horde:L('HORDE_KEYS'),poll:L('POLLINATIONS_KEYS')};
if(!K.horde.length)K.horde=['0000000000'];   // AI Horde: key ছাড়াই চলে
if(!K.poll.length)K.poll=[''];               // Pollinations: key ছাড়াই চেষ্টা করে
const cool=new Map();let rr=0;
const pick=p=>{const n=Date.now(),a=K[p].filter(k=>(cool.get(p+k)||0)<n);return a.length?a[rr++%a.length]:null};
const fail=async r=>{const e=new Error(r.status+' '+(await r.text()).slice(0,120));e.status=r.status;return e};
const b64=async r=>Buffer.from(await r.arrayBuffer()).toString('base64');
const J={'Content-Type':'application/json'};
const durl=b=>'data:image/'+(b.startsWith('iVBOR')?'png':b.startsWith('UklGR')?'webp':'jpeg')+';base64,'+b;

async function cf(m,o,key){
  const [acc,tok]=key.split(':');
  const model=m==='txt2img'?'@cf/black-forest-labs/flux-1-schnell':'@cf/runwayml/stable-diffusion-v1-5-img2img';
  const body=m==='txt2img'?{prompt:o.prompt,steps:6}:{prompt:o.prompt,image_b64:o.image,strength:o.strength,num_steps:20};
  const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${model}`,{method:'POST',headers:{...J,Authorization:'Bearer '+tok},body:JSON.stringify(body)});
  if(!r.ok)throw await fail(r);
  if((r.headers.get('content-type')||'').includes('json'))return (await r.json()).result.image;
  return b64(r);
}
async function hf(m,o,key){
  const r=await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',{method:'POST',headers:{...J,Authorization:'Bearer '+key},body:JSON.stringify({inputs:o.prompt})});
  if(!r.ok)throw await fail(r);return b64(r);
}
async function poll(m,o,key){
  const r=await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(o.prompt)}?model=flux&nologo=true&width=${o.w}&height=${o.h}`,{headers:key?{Authorization:'Bearer '+key}:{}});
  if(!r.ok)throw await fail(r);return b64(r);
}
async function horde(m,o,key){
  const h={...J,apikey:key,'Client-Agent':'free-image-studio:1:none'};
  const body={prompt:o.prompt,nsfw:false,censor_nsfw:true,r2:true,shared:false,params:{width:o.w,height:o.h,steps:25,n:1,sampler_name:'k_euler_a'}};
  if(m==='img2img'){body.source_image=o.image;body.source_processing='img2img';body.params.denoising_strength=o.strength}
  const r=await fetch('https://aihorde.net/api/v2/generate/async',{method:'POST',headers:h,body:JSON.stringify(body)});
  if(!r.ok)throw await fail(r);
  const {id}=await r.json();
  for(let i=0;i<75;i++){
    await new Promise(s=>setTimeout(s,2000));
    const c=await (await fetch('https://aihorde.net/api/v2/generate/check/'+id)).json();
    if(c.faulted)throw new Error('horde faulted');
    if(c.done){
      const s=await (await fetch('https://aihorde.net/api/v2/generate/status/'+id)).json();
      const g=s.generations&&s.generations[0];if(!g)throw new Error('empty result');
      return g.img.startsWith('http')?b64(await fetch(g.img)):g.img;
    }
  }
  throw new Error('horde timeout');
}
// ক্রম: প্রথমটা ব্যর্থ হলে পরেরটা চেষ্টা হয়
const ORDER={txt2img:[['poll',poll],['cf',cf],['hf',hf],['horde',horde]],img2img:[['cf',cf],['horde',horde]]};

async function generate(m,o){
  const errs=[];
  for(const [id,fn] of ORDER[m])for(let i=0;i<K[id].length;i++){
    const k=pick(id);if(k===null)break;
    try{return {image:durl(await fn(m,o,k)),via:id}}
    catch(e){errs.push(id+': '+e.message);cool.set(id+k,Date.now()+([402,403,429].includes(e.status)?15*6e4:3e4))}
  }
  throw new Error(errs.join(' | ')||'কোনো provider কনফিগার করা নেই');
}

http.createServer(async(q,s)=>{
  const send=(c,o)=>{s.writeHead(c,J);s.end(JSON.stringify(o))};
  try{
    if(q.method==='GET'&&q.url==='/api/status')return send(200,{locked:!!process.env.ACCESS_CODE,providers:Object.keys(K).filter(p=>K[p].length)});
    if(q.method==='POST'&&q.url==='/api/generate'){
      if(process.env.ACCESS_CODE&&q.headers['x-code']!==process.env.ACCESS_CODE)return send(401,{error:'অ্যাক্সেস কোড ভুল'});
      let d='',n=0;for await(const c of q){n+=c.length;if(n>9e6)return send(413,{error:'ছবি বেশি বড়'});d+=c}
      const o=JSON.parse(d),m=o.mode==='txt2img'?'txt2img':'img2img';
      if(!o.prompt||(m==='img2img'&&!o.image))return send(400,{error:'prompt আর ছবি দরকার'});
      o.prompt=String(o.prompt).slice(0,800);
      o.image=String(o.image||'').replace(/^data:.*?,/,'');
      o.strength=Math.min(1,Math.max(.1,+o.strength||.6));
      o.w=Math.min(1024,Math.max(64,+o.w||512));o.h=Math.min(1024,Math.max(64,+o.h||512));
      return send(200,await generate(m,o));
    }
    if(q.method==='GET'&&q.url==='/'){s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return s.end(fs.readFileSync(path.join(__dirname,'public','index.html')))}
    send(404,{error:'not found'});
  }catch(e){send(500,{error:e.message})}
}).listen(process.env.PORT||3000,()=>console.log('running'));
