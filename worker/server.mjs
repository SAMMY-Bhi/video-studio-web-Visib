import http from "node:http";
import {spawn} from "node:child_process";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
const PORT=Number(process.env.PORT||8787),TOKEN=process.env.RENDER_WORKER_TOKEN,FFMPEG=process.env.FFMPEG_PATH||"ffmpeg";
const ROOT=path.resolve(process.env.RENDER_OUTPUT_DIR||"./render-output"),jobs=new Map(),queue=[];
const allowedHosts=new Set(["videos.pexels.com","cdn.pixabay.com","videos.pixabay.com"]);
await mkdir(ROOT,{recursive:true});
const send=(res,status,data)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify(data))};
function authorized(req){return !!TOKEN&&req.headers.authorization==="Bearer "+TOKEN}
async function body(req){let s="";for await(const c of req){s+=c;if(s.length>1_000_000)throw new Error("Request too large")}return JSON.parse(s)}
async function download(url,dest){const u=new URL(url);if(u.protocol!=="https:"||!allowedHosts.has(u.hostname))throw new Error("Media host is not allowed: "+u.hostname);const r=await fetch(u,{signal:AbortSignal.timeout(45000),redirect:"error"});if(!r.ok)throw new Error("Media download failed: "+r.status);const len=Number(r.headers.get("content-length")||0);if(len>250_000_000)throw new Error("Media file exceeds 250 MB limit");const b=Buffer.from(await r.arrayBuffer());if(b.length>250_000_000)throw new Error("Media file exceeds 250 MB limit");await writeFile(dest,b)}
function run(args){return new Promise((resolve,reject)=>{const p=spawn(FFMPEG,args,{stdio:["ignore","ignore","pipe"]});let err="";p.stderr.on("data",d=>{err=(err+d.toString()).slice(-8000)});p.on("error",reject);p.on("close",code=>code===0?resolve():reject(new Error("FFmpeg exited "+code+": "+err.slice(-1600))))})}
const escapeFilterPath=p=>p.replace(/\\/g,"\\\\").replace(/:/g,"\\:").replace(/'/g,"\\'");
function effectFilters(name){switch(name){case "noir":return ["hue=s=0"];case "warm":return ["eq=gamma_r=1.08:gamma_b=0.92"];case "cool":return ["colorbalance=rs=-0.05:bs=0.08"];case "vibrant":return ["eq=saturation=1.35"];case "cinematic":return ["eq=contrast=1.12:saturation=0.9"];case "vignette":return ["vignette=PI/5"];case "film-grain":return ["noise=alls=8:allf=t"];default:return []}}
async function render(job){const dir=path.join(ROOT,job.id);await mkdir(dir,{recursive:true});try{
 const scenes=job.project.segments.map(s=>({scene:s,clip:(job.project.clips?.[s.id]||[])[0]})).filter(x=>x.clip?.url);
 if(!scenes.length)throw new Error("No scenes have assigned stock footage. Fetch and assign at least one clip to each scene.");
 const size=job.project.orientation==="9:16"?[1080,1920]:job.project.orientation==="1:1"?[1080,1080]:[1920,1080],inputs=[];
 for(let i=0;i<scenes.length;i++){const file=path.join(dir,"clip-"+i+".mp4");await download(scenes[i].clip.url,file);const caption=path.join(dir,"caption-"+i+".txt");await writeFile(caption,String(scenes[i].scene.text||"").replace(/\s+/g," ").trim().slice(0,500),"utf8");inputs.push({file,caption,scene:scenes[i].scene,duration:Math.max(1,Math.min(120,Number(scenes[i].scene.durationSec)||5))});job.progress=Math.min(35,Math.round((i+1)/scenes.length*35));}
 const args=[];for(const item of inputs)args.push("-i",item.file);
 const graph=inputs.map((item,i)=>{const [width,height]=size,d=item.duration;const filters=["trim=duration="+d,"setpts=PTS-STARTPTS","scale="+width+":"+height+":force_original_aspect_ratio=increase","crop="+width+":"+height,...effectFilters(item.scene.visualFilter),"setsar=1","fps=30","format=yuv420p"];if(item.scene.transition==="fade")filters.push("fade=t=in:st=0:d=0.25","fade=t=out:st="+Math.max(0,d-0.25)+":d=0.25");const captionPath=escapeFilterPath(item.caption);filters.push("drawtext=textfile='"+captionPath+"':fontcolor=white:fontsize="+Math.round(size[0]*.032)+":line_spacing=8:borderw=3:bordercolor=black:box=1:boxcolor=black@0.35:boxborderw=14:x=(w-text_w)/2:y=h*0.78");return "["+i+":v]"+filters.join(",")+"[v"+i+"]"}).join(";");
 const concat=inputs.map((_,i)=>"[v"+i+"]").join("")+"concat=n="+inputs.length+":v=1:a=0[outv]";
 args.push("-filter_complex",graph+";"+concat,"-map","[outv]","-an","-c:v","libx264","-preset","veryfast","-crf","21","-pix_fmt","yuv420p","-movflags","+faststart","-y",path.join(dir,"output.mp4"));
 job.progress=40;await run(args);job.progress=100;job.status="completed";job.downloadUrl="/outputs/"+job.id+"/output.mp4";job.completedAt=new Date().toISOString();
 }catch(e){job.status="failed";job.error=e instanceof Error?e.message:"Render failed"}finally{job.updatedAt=new Date().toISOString()}}
let running=false;async function pump(){if(running||!queue.length)return;running=true;const job=queue.shift();if(job){job.status="processing";job.updatedAt=new Date().toISOString();await render(job)}running=false;pump()}
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,"http://localhost");if(req.method==="GET"&&url.pathname==="/health")return send(res,200,{ok:true,service:"scriptcut-render-worker",queue:queue.length});if(!authorized(req))return send(res,401,{error:"Unauthorized"});
 if(req.method==="POST"&&url.pathname==="/jobs"){const payload=await body(req);if(!payload.project||!Array.isArray(payload.project.segments))return send(res,400,{error:"Invalid project payload"});const id=randomUUID(),job={id,status:"queued",progress:0,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),project:payload.project};jobs.set(id,job);queue.push(job);pump();return send(res,202,{job:{id,status:job.status,progress:job.progress}})}
 const outputMatch=url.pathname.match(/^\/outputs\/([a-f0-9-]{36})\/output\.mp4$/i);if(req.method==="GET"&&outputMatch){try{const file=path.join(ROOT,outputMatch[1],"output.mp4"),data=await readFile(file);res.writeHead(200,{"content-type":"video/mp4","content-length":data.length,"content-disposition":"attachment; filename=scriptcut-export.mp4","cache-control":"private, no-store"});return res.end(data)}catch{return send(res,404,{error:"Rendered file not found"})}}
 const match=url.pathname.match(/^\/jobs\/([a-f0-9-]{36})$/i);if(req.method==="GET"&&match){const j=jobs.get(match[1]);if(!j)return send(res,404,{error:"Job not found"});return send(res,200,{job:{id:j.id,status:j.status,progress:j.progress,error:j.error,downloadUrl:j.downloadUrl,updatedAt:j.updatedAt}})}
 return send(res,404,{error:"Not found"})}catch(e){return send(res,400,{error:e instanceof Error?e.message:"Bad request"})}});
server.listen(PORT,()=>console.log("ScriptCut render worker listening on "+PORT));
