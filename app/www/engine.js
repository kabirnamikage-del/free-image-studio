(()=>{
const H=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.CapacitorHttp;
const durl=b=>'data:image/'+(b.startsWith('iVBOR')?'png':b.startsWith('UklGR')?'webp':'jpeg')+';base64,'+b;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=d=>typeof d==='string'?JSON.parse(d):d,JH={'Content-Type':'application/json'};
async function req(url,method,headers,data,blob){
  if(H){const r=await H.request({url,method,headers,data,responseType:blob?'blob':undefined,readTimeout:120000,connectTimeout:30000});
    if(r.status>=400)throw new Error(r.status+' '+(typeof r.data==='string'?r.data:JSON.stringify(r.data)).slice(0,100));return r.data}
  const r=await fetch(url,{method,headers,body:data?JSON.stringify(data):undefined});
  if(!r.ok)throw new Error(r.status+' '+(await r.text()).slice(0,100));
  if(!blob)return r.json();
  const b=await r.blob();return new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(b)});
}
const cfg=()=>{const s=(localStorage.getItem('cf')||'').split(':'),b=window.BUILD||{};return {acc:s[0]||b.cfAcc,tok:s[1]||b.cfTok,hf:localStorage.getItem('hf')||b.hf}};
async function cf(m,o,c){
  const t=m==='txt2img';
  const u=`https://api.cloudflare.com/client/v4/accounts/${c.acc}/ai/run/`+(t?'@cf/black-forest-labs/flux-1-schnell':'@cf/runwayml/stable-diffusion-v1-5-img2img');
  const d=await req(u,'POST',{...JH,Authorization:'Bearer '+c.tok},t?{prompt:o.prompt,steps:6}:{prompt:o.prompt,image_b64:o.image,strength:o.strength,num_steps:20},!t);
  return t?js(d).result.image:d;
}
const hf=(m,o,c)=>req('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell','POST',{...JH,Authorization:'Bearer '+c.hf},{inputs:o.prompt},true);
const poll=(m,o)=>req(`https://image.pollinations.ai/prompt/${encodeURIComponent(o.prompt)}?model=flux&nologo=true&width=${o.w}&height=${o.h}`,'GET',{},null,true);
async function horde(m,o){
  const h={...JH,apikey:'0000000000','Client-Agent':'free-image-studio:1:none'};
  const b={prompt:o.prompt,nsfw:false,censor_nsfw:true,r2:true,shared:false,params:{width:o.w,height:o.h,steps:25,n:1,sampler_name:'k_euler_a'}};
  if(m==='img2img'){b.source_image=o.image;b.source_processing='img2img';b.params.denoising_strength=o.strength}
  const {id}=js(await req('https://aihorde.net/api/v2/generate/async','POST',h,b));
  for(let i=0;i<75;i++){await sleep(2000);
    const c=js(await req('https://aihorde.net/api/v2/generate/check/'+id,'GET',h));
    if(c.faulted)throw new Error('faulted');
    if(c.done){const s=js(await req('https://aihorde.net/api/v2/generate/status/'+id,'GET',h)),g=s.generations&&s.generations[0];
      if(!g)throw new Error('empty');return g.img.startsWith('http')?req(g.img,'GET',{},null,true):g.img}}
  throw new Error('timeout');
}
window.engine=async o=>{
  const c=cfg(),m=o.mode,P=[],errs=[];
  if(c.acc&&c.tok)P.push(['cf',cf]);
  if(m==='txt2img'){if(c.hf)P.push(['hf',hf]);P.push(['poll',poll])}
  P.push(['horde',horde]);
  for(const [id,fn] of P){try{return {image:durl(await fn(m,o,c)),via:id}}catch(e){errs.push(id+': '+e.message)}}
  throw new Error(errs.join(' | '));
};
document.getElementById('cfgl').onclick=e=>{e.preventDefault();
  const v=prompt('Cloudflare: ACCOUNT_ID:API_TOKEN (Workers AI permission)',localStorage.getItem('cf')||'6ac6c6f86261f6da06865faa57f9da9d:');
  if(v!==null)localStorage.setItem('cf',v.trim());
  const h=prompt('Hugging Face token (ঐচ্ছিক)',localStorage.getItem('hf')||'');if(h!==null)localStorage.setItem('hf',h.trim())};
})();
