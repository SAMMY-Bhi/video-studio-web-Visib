import {describe,it,expect} from "vitest";
import {buildCaptionFilter,buildFilterGraph,buildFfmpegArgs} from "../src/lib/ffmpegBuilder";
import type {TimelineClip} from "../src/lib/types";

function clip(overrides:Partial<TimelineClip>={}):TimelineClip{
  return {
    id:"clip-1",segmentId:"scene-1",
    source:{id:"media-1",provider:"test",url:"https://videos.pexels.com/video-files/test.mp4",width:1920,height:1080,durationSec:12,tags:[],score:1},
    trimStart:2,trimEnd:7,zoom:{filter:"none",speed:1,zoom:"none",scale:1},
    transition:"cut",caption:"A test caption",
    captionStyle:{animation:"pop-in",fontSize:48,color:"#ffffff",position:"bottom"},
    effects:{filter:"none",speed:1,zoom:"none",scale:1},
    ...overrides,
  };
}

describe("FFmpeg render builder",()=>{
  it("builds a landscape filter graph with trim and concat",()=>{
    const graph=buildFilterGraph([clip()],"16:9");
    expect(graph).toContain("trim=start=2:duration=5");
    expect(graph).toContain("scale=1920:1080");
    expect(graph).toContain("concat=n=1:v=1:a=0[outv]");
  });
  it("uses portrait and square output dimensions",()=>{
    expect(buildFilterGraph([clip()],"9:16")).toContain("scale=1080:1920");
    expect(buildFilterGraph([clip()],"1:1")).toContain("scale=1080:1080");
  });
  it("adds supported visual filters",()=>{
    expect(buildFilterGraph([clip({effects:{filter:"noir",speed:1,zoom:"none",scale:1}})],"16:9")).toContain("hue=s=0");
    expect(buildFilterGraph([clip({effects:{filter:"warm",speed:1,zoom:"none",scale:1}})],"16:9")).toContain("gamma_r=1.08");
  });
  it("creates one input per clip and maps the combined video",()=>{
    const args=buildFfmpegArgs([clip(),clip({id:"clip-2",segmentId:"scene-2"})],"16:9");
    expect(args.filter(value=>value==="-i")).toHaveLength(2);
    expect(args).toContain("[outv]");
    expect(args).toContain("libx264");
  });
  it("rejects clips without source media instead of creating misaligned FFmpeg inputs",()=>{
    expect(()=>buildFfmpegArgs([clip(),clip({id:"missing",source:undefined})],"16:9")).toThrow("Clip 2 is missing its source media");
  });
  it("rejects an empty render",()=>{
    expect(()=>buildFilterGraph([],"16:9")).toThrow("At least one clip is required");
    expect(()=>buildFfmpegArgs([],"16:9")).toThrow("At least one clip is required");
  });
  it("escapes caption punctuation",()=>{
    expect(buildCaptionFilter("A: B")).toContain("A\\: B");
    expect(buildCaptionFilter("It's ready")).toContain("It\\'s ready");
  });
});
