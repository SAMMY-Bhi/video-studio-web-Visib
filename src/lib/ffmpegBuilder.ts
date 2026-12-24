import type {Orientation,TimelineClip} from "./types";

const esc=(value:string)=>value.replace(/\\/g,"\\\\").replace(/:/g,"\\:").replace(/'/g,"\\'");

export function buildFilterGraph(clips:TimelineClip[],orientation:Orientation):string{
  if(!clips.length)throw new Error("At least one clip is required");
  const [width,height]=orientation==="16:9"?[1920,1080]:orientation==="9:16"?[1080,1920]:[1080,1080];
  const chains=clips.map((clip,index)=>{
    const duration=Math.max(.1,clip.trimEnd-clip.trimStart);
    const filters=[
      "trim=start="+clip.trimStart+":duration="+duration,
      "setpts=PTS-STARTPTS",
      "scale="+width+":"+height+":force_original_aspect_ratio=increase",
      "crop="+width+":"+height,
    ];
    if(clip.effects.filter==="noir")filters.push("hue=s=0");
    if(clip.effects.filter==="warm")filters.push("eq=gamma_r=1.08:gamma_b=0.92");
    if(clip.effects.filter==="vibrant")filters.push("eq=saturation=1.35");
    if(clip.effects.filter==="cinematic")filters.push("eq=contrast=1.12:saturation=0.9");
    filters.push("setsar=1","format=yuv420p");
    return "["+index+":v]"+filters.join(",")+"[v"+index+"]";
  });
  return chains.join(";")+";"+clips.map((_,index)=>"[v"+index+"]").join("")+"concat=n="+clips.length+":v=1:a=0[outv]";
}

export function buildFfmpegArgs(clips:TimelineClip[],orientation:Orientation):string[]{
  if(!clips.length)throw new Error("At least one clip is required");
  const missingSource=clips.findIndex(clip=>!clip.source);
  if(missingSource!==-1)throw new Error("Clip "+(missingSource+1)+" is missing its source media");
  return clips.flatMap(clip=>["-ss",String(clip.trimStart),"-i",clip.source!.url]).concat([
    "-filter_complex",buildFilterGraph(clips,orientation),"-map","[outv]","-c:v","libx264","-preset","medium","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart","output.mp4"
  ]);
}

export function buildCaptionFilter(text:string){
  return "drawtext=text='"+esc(text)+"':fontcolor=white:fontsize=48:borderw=3:bordercolor=black:x=(w-text_w)/2:y=h*0.82";
}
