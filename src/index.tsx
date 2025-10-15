import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Download,
  Share2,
  RefreshCw,
  Sparkles,
  Sun,
  Moon,
  Image as ImageIcon,
  Trash2,
  Timer,
  Repeat,
  Frame as FrameIcon,
  Wand2,
  Type as TypeIcon,
  Layers,
  Upload,
  XCircle,
  Star,
  Heart,
  Music,
} from "lucide-react";

/** Utils */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const useDarkMode = () => {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("photobooth_dark");
    return stored ? JSON.parse(stored) : false;
  });
  useEffect(() => {
    if (dark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    localStorage.setItem("photobooth_dark", JSON.stringify(dark));
  }, [dark]);
  return [dark, setDark] as const;
};

/** Types & Defaults */
const defaultFilters = { grayscale: 0, sepia: 0.35, brightness: 1.0, contrast: 1.05, saturate: 1.05, vignette: 0.25 };
type Filters = typeof defaultFilters;
const defaultText = { text: "", color: "#222222", size: 28, font: "Inter, system-ui, sans-serif", shadow: true };
type TextCfg = typeof defaultText;

const stickerIcons = [
  { key: "star", name: "Star", Icon: Star },
  { key: "heart", name: "Heart", Icon: Heart },
  { key: "camera", name: "Camera", Icon: Camera },
  { key: "music", name: "Music", Icon: Music },
  { key: "sparkles", name: "Sparkles", Icon: Sparkles },
  { key: "sun", name: "Sun", Icon: Sun },
  { key: "moon", name: "Moon", Icon: Moon },
] as const;
type StickerItem = { id: string; x: number; y: number; s: number; iconKey: typeof stickerIcons[number]["key"]; color?: string };

const vintageFrames = [
  { key: "none", name: "None" },
  { key: "polaroid", name: "Polaroid" },
  { key: "film", name: "Film Strip" },
  { key: "crt", name: "CRT / VHS" },
  { key: "leak", name: "Light Leak" },
  { key: "datestamp", name: "Date Stamp" },
] as const;
type FrameKey = typeof vintageFrames[number]["key"];

type Preset = { key: string; name: string; desc?: string; frame: FrameKey; filters: Filters; text?: Partial<TextCfg> };
const presets: Preset[] = [
  { key:"instant-polaroid", name:"Instant Polaroid", desc:"Warm sepia + vignette", frame:"polaroid",
    filters:{ grayscale:0, sepia:0.5, brightness:1.02, contrast:1.08, saturate:1.05, vignette:0.35 },
    text:{ font:"'Courier New', ui-monospace, monospace", color:"#333333", size:26, shadow:false } },
  { key:"70s-film", name:"'70s Film", desc:"Muted, contrasty", frame:"film",
    filters:{ grayscale:0.05, sepia:0.45, brightness:0.98, contrast:1.12, saturate:0.9, vignette:0.3 },
    text:{ font:"'Georgia', serif", color:"#2a1e12", size:28 } },
  { key:"vhs-crt", name:"VHS / CRT", desc:"Crunch + scanlines", frame:"crt",
    filters:{ grayscale:0, sepia:0.25, brightness:0.95, contrast:1.2, saturate:1.0, vignette:0.2 },
    text:{ font:"ui-monospace, SFMono-Regular, Menlo, monospace", color:"#00ff99", size:24, shadow:false } },
  { key:"light-leak", name:"Light Leak", desc:"Dreamy glow", frame:"leak",
    filters:{ grayscale:0, sepia:0.4, brightness:1.06, contrast:1.0, saturate:1.1, vignette:0.15 },
    text:{ font:"'Playfair Display', Georgia, serif", color:"#4b2e2e", size:30 } },
  { key:"bw-print", name:"B&W Print", desc:"Classic mono", frame:"datestamp",
    filters:{ grayscale:1, sepia:0.05, brightness:1.02, contrast:1.15, saturate:0.6, vignette:0.25 },
    text:{ font:"'Helvetica Neue', Arial, sans-serif", color:"#111", size:24, shadow:false } },
  { key:"retro-candy", name:"Retro Candy", desc:"Pastel pop", frame:"polaroid",
    filters:{ grayscale:0, sepia:0.25, brightness:1.1, contrast:1.0, saturate:1.3, vignette:0.1 },
    text:{ font:"'Comic Sans MS', system-ui, sans-serif", color:"#7a1fa2", size:28 } },
  { key:"noir-hard", name:"Hard Noir", desc:"High contrast B&W", frame:"film",
    filters:{ grayscale:1, sepia:0, brightness:1.0, contrast:1.35, saturate:1, vignette:0.45 },
    text:{ font:"ui-monospace, SFMono-Regular, Menlo, monospace", color:"#ffffff", size:22, shadow:true } },
  { key:"golden-hour", name:"Golden Hour", desc:"Warm + soft", frame:"leak",
    filters:{ grayscale:0, sepia:0.55, brightness:1.07, contrast:0.98, saturate:1.15, vignette:0.2 },
    text:{ font:"Georgia, serif", color:"#5a3a1e", size:28 } },
  { key:"clean-reset", name:"Clean Reset", desc:"Defaults", frame:"none",
    filters:{ ...defaultFilters }, text:{ ...defaultText } },
];
const captionStyles: Array<{ key:string; name:string; demo?:string; style: Partial<TextCfg> }> = [
  { key:"typewriter", name:"Typewriter", demo:"HELLO", style:{ font:"'Courier New', ui-monospace, monospace", color:"#333", shadow:false } },
  { key:"classy", name:"Classy Serif", demo:"HELLO", style:{ font:"'Playfair Display', Georgia, serif", color:"#2a1e12" } },
  { key:"mono-green", name:"Mono Green", demo:"HELLO", style:{ font:"ui-monospace, SFMono-Regular, Menlo, monospace", color:"#00ff99", shadow:false } },
  { key:"soft", name:"Soft Sans", demo:"HELLO", style:{ font:"Inter, system-ui, sans-serif", color:"#222" } },
  { key:"noir", name:"Noir", demo:"HELLO", style:{ font:"'Helvetica Neue', Arial, sans-serif", color:"#fff", shadow:true } },
];

/** App */
function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);

  const [source, setSource] = useState<"camera" | "upload">("camera");
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<MediaTrackConstraints["facingMode"]>("user");
  const [countdown, setCountdown] = useState(0);
  const [flash, setFlash] = useState(false);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [gallery, setGallery] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { const raw = localStorage.getItem("photobooth_gallery"); return raw ? JSON.parse(raw) : []; } catch { return []; }
  });
  const [filters, setFilters] = useState(defaultFilters);
  const [frame, setFrame] = useState<FrameKey>("polaroid");
  const [textCfg, setTextCfg] = useState(defaultText);
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [tool, setTool] = useState<"edit"|"stickers"|"text"|"filters"|"frame"|"presets">("edit");
  const [dark, setDark] = useDarkMode();

  useEffect(() => { if (!overlayRef.current) overlayRef.current = document.createElement("canvas"); }, []);
  useEffect(() => {
    let stopped = false;
    const start = async () => {
      if (source !== "camera") return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
        if (videoRef.current && !stopped) { videoRef.current.srcObject = stream as MediaStream; await videoRef.current.play(); }
      } catch (e) { alert("Could not access the camera. Please allow permissions or switch to Upload mode."); console.error(e); }
    };
    start();
    return () => {
      stopped = true;
      if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t=>t.stop());
    };
  }, [facingMode, source]);

  const cssFilter = useMemo(() => {
    const { grayscale, sepia, brightness, contrast, saturate } = filters;
    return `grayscale(${grayscale}) sepia(${sepia}) brightness(${brightness}) contrast(${contrast}) saturate(${saturate})`;
  }, [filters]);

  const composeFromSource = async () => {
    setFlash(false);
    if (source === "camera") {
      for (let i=3;i>=1;i--){ setCountdown(i); await sleep(400); }
      setCountdown(0); setFlash(true); await sleep(120); setFlash(false);
    }
    const canvas = canvasRef.current!; const ctx = canvas.getContext("2d")!;
    let baseW = 1080, baseH = 1440;
    if (source === "camera" && videoRef.current) {
      const video = videoRef.current;
      const width = Math.min(1080, video.videoWidth || 720);
      const height = Math.round((width / (video.videoWidth || 720)) * (video.videoHeight || 1280));
      baseW = width; baseH = height; canvas.width = width; canvas.height = height;
      (ctx as any).filter = cssFilter; ctx.drawImage(video, 0, 0, width, height);
    } else if (source === "upload" && uploadImgRef.current) {
      const img = uploadImgRef.current;
      const maxSide = 1440;
      const ratio = Math.min(maxSide / (img.naturalWidth || 1080), maxSide / (img.naturalHeight || 1440));
      const width = Math.round((img.naturalWidth || 1080) * ratio);
      const height = Math.round((img.naturalHeight || 1440) * ratio);
      baseW = width; baseH = height; canvas.width = width; canvas.height = height;
      (ctx as any).filter = cssFilter; ctx.drawImage(img, 0, 0, width, height);
    } else { return; }

    if (filters.vignette > 0) {
      const grd = ctx.createRadialGradient(baseW/2, baseH/2, Math.min(baseW,baseH)*(0.35+(1-filters.vignette)*0.2), baseW/2, baseH/2, Math.max(baseW,baseH)*0.6);
      grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, `rgba(0,0,0,${0.55*filters.vignette})`);
      ctx.fillStyle = grd; ctx.fillRect(0,0,baseW,baseH);
    }

    const ocan = overlayRef.current!; ocan.width = baseW; ocan.height = baseH; const octx = ocan.getContext("2d")!;
    octx.clearRect(0,0,baseW,baseH);

    stickers.forEach((s) => {
      const px = s.x * baseW, py = s.y * baseH, size = Math.round(s.s * 64);
      octx.fillStyle = "rgba(255,255,255,0.9)"; octx.beginPath(); octx.arc(px, py, size*0.6, 0, Math.PI*2); octx.fill();
      octx.fillStyle = s.color || "#111"; octx.font = `${Math.round(size)}px ui-sans-serif, system-ui`; octx.textAlign = "center"; octx.textBaseline = "middle";
      const glyph = s.iconKey==="star"?"★":s.iconKey==="heart"?"❤":s.iconKey==="music"?"♪":s.iconKey==="sparkles"?"✦":s.iconKey==="sun"?"☀":s.iconKey==="moon"?"☾":"●";
      octx.fillText(glyph, px, py+2);
    });

    if (textCfg.text.trim()) {
      octx.save(); octx.font = `${textCfg.size}px ${textCfg.font}`; octx.fillStyle = textCfg.color; octx.textAlign = "center"; octx.textBaseline = "bottom";
      if (textCfg.shadow) { octx.shadowColor="rgba(0,0,0,0.35)"; octx.shadowBlur=8; octx.shadowOffsetY=2; }
      octx.fillText(textCfg.text, baseW/2, baseH-20); octx.restore();
    }

    ctx.drawImage(ocan, 0, 0);
    drawFrame(ctx, frame, baseW, baseH);
    const data = canvas.toDataURL("image/png"); setCapturedDataUrl(data);
    const newGal = [data, ...(gallery||[])].slice(0,50); setGallery(newGal); localStorage.setItem("photobooth_gallery", JSON.stringify(newGal));
  };

  function drawFrame(ctx: CanvasRenderingContext2D, kind: FrameKey, w: number, h: number) {
    if (kind === "none") return; ctx.save();
    if (kind === "polaroid") {
      const b = Math.round(Math.min(w,h)*0.03), bottom = Math.round(Math.min(w,h)*0.12);
      ctx.fillStyle="#f5f5f5"; roundRect(ctx,b,b,w-b*2,h-b*2+bottom,18); ctx.fill();
      ctx.strokeStyle="rgba(0,0,0,0.08)"; ctx.lineWidth=2; roundRect(ctx,b+1,b+1,w-(b+1)*2,h-(b+1)*2+bottom-2,16); ctx.stroke();
    }
    if (kind === "film") {
      ctx.fillStyle="#111"; roundRect(ctx,0,0,w,h,10); ctx.fill();
      const m = Math.round(w*0.06); ctx.clearRect(m,m,w-m*2,h-m*2);
      const holes=8, holeW=Math.max(10,w*0.035), holeH=Math.max(6,h*0.025);
      for (let i=0;i<holes;i++){ const y=m+i*((h-m*2-holeH)/(holes-1));
        ctx.fillStyle="#e6e6e6"; roundRect(ctx,m/2-holeW/2,y,holeW,holeH,2); ctx.fill();
        roundRect(ctx,w-m/2-holeW/2,y,holeW,holeH,2); ctx.fill();
      }
    }
    if (kind === "crt") {
      const bezel=Math.round(Math.min(w,h)*0.02);
      ctx.strokeStyle="rgba(0,0,0,0.7)"; ctx.lineWidth=bezel*2; roundRect(ctx,bezel,bezel,w-bezel*2,h-bezel*2,30); ctx.stroke();
      ctx.save(); ctx.globalAlpha=0.18; for(let y=0;y<h;y+=3){ ctx.fillStyle="#000"; ctx.fillRect(0,y,w,1);} ctx.restore();
      const grad=ctx.createLinearGradient(0,0,w,0); grad.addColorStop(0,"rgba(255,0,0,0.08)"); grad.addColorStop(0.5,"rgba(0,255,0,0.08)"); grad.addColorStop(1,"rgba(0,0,255,0.08)");
      ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    }
    if (kind === "leak") {
      const g1=ctx.createRadialGradient(0,0,0,0,0,Math.max(w,h)*0.8); g1.addColorStop(0,"rgba(255,120,0,0.45)"); g1.addColorStop(1,"rgba(255,120,0,0)");
      ctx.fillStyle=g1; ctx.fillRect(0,0,w,h);
      const g2=ctx.createRadialGradient(w,h,0,w,h,Math.max(w,h)*0.6); g2.addColorStop(0,"rgba(255,0,120,0.35)"); g2.addColorStop(1,"rgba(255,0,120,0)");
      ctx.fillStyle=g2; ctx.fillRect(0,0,w,h);
    }
    if (kind === "datestamp") {
      const pad=Math.round(Math.min(w,h)*0.02);
      ctx.fillStyle="rgba(255,255,255,0.9)"; roundRect(ctx,pad,pad,w-pad*2,h-pad*2,14);
      ctx.strokeStyle="rgba(0,0,0,0.08)"; ctx.lineWidth=2; roundRect(ctx,pad,pad,w-pad*2,h-pad*2,14); ctx.stroke();
      const label = new Date().toLocaleDateString(undefined,{year:"2-digit",month:"2-digit",day:"2-digit"});
      ctx.fillStyle="rgba(0,0,0,0.7)"; ctx.font=`${Math.round(w*0.04)}px ui-monospace, SFMono-Regular, Menlo, monospace`; ctx.textAlign="right"; ctx.textBaseline="bottom"; ctx.fillText(label, w-pad*1.5, h-pad*1.2);
    }
    ctx.restore();
  }
  function roundRect(ctx: CanvasRenderingContext2D, x:number,y:number,w:number,h:number,r:number){
    const R=Math.min(r,w/2,h/2); ctx.beginPath(); ctx.moveTo(x+R,y); ctx.arcTo(x+w,y,x+w,y+h,R); ctx.arcTo(x+w,y+h,x,y+h,R); ctx.arcTo(x,y+h,x,y,R); ctx.arcTo(x,y,x+w,y,R); ctx.closePath();
  }

  const addSticker = (iconKey: StickerItem["iconKey"], color?: string) => setStickers(prev=>[...prev,{ id: Math.random().toString(36).slice(2), x:0.5, y:0.5, s:1, iconKey, color }]);
  const removeSticker = (id:string)=> setStickers(prev=>prev.filter(s=>s.id!==id));

  const [drag, setDrag] = useState<{ id: string; ox: number; oy: number } | null>(null);
  const onMouseDownSticker = (e: React.MouseEvent<HTMLDivElement>, id: string) => {
    const rect = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width; const cy = (e.clientY - rect.top) / rect.height;
    setDrag({ id, ox: cx, oy: cy });
  };
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!drag) return; const stage = document.getElementById("stage")!; const rect = stage.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width; const cy = (e.clientY - rect.top) / rect.height;
    setStickers(prev=>prev.map(s=>s.id===drag.id?{...s,x:cx,y:cy}:s));
  };
  const onMouseUp = () => setDrag(null);

  const downloadImage = () => { if (!capturedDataUrl) return; const a=document.createElement("a"); a.href=capturedDataUrl; a.download=`photobooth_${Date.now()}.png`; a.click(); };
  const shareImage = async () => {
    if (!capturedDataUrl) return;
    try {
      const res = await fetch(capturedDataUrl); const blob = await res.blob(); const file = new File([blob], "photobooth.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files:[file], title:"Photobooth", text:"Made with Vintage Photobooth" });
      else alert("Sharing not supported. Try downloading instead.");
    } catch { alert("Could not share the image on this device."); }
  };
  const clearGallery = () => { if (confirm("Clear all saved photos?")) { setGallery([]); localStorage.removeItem("photobooth_gallery"); } };

  const onChooseFile = () => fileInputRef.current?.click();
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) { alert("Please choose a PNG, JPG, or WebP image."); return; }
    const reader = new FileReader(); reader.onload = () => { setUploadedSrc(reader.result as string); setSource("upload"); setCapturedDataUrl(null); setStickers([]); }; reader.readAsDataURL(file);
  };
  const clearUpload = () => { setUploadedSrc(null); setSource("camera"); setCapturedDataUrl(null); };

  const applyPreset = (p: Preset) => { setFilters(p.filters); setFrame(p.frame); if (p.text) setTextCfg(t=>({ ...t, ...p.text })); };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
      <header className="sticky top-0 z-20 border-b border-neutral-200/60 dark:border-neutral-800/80 backdrop-blur bg-white/60 dark:bg-neutral-900/50">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            <h1 className="font-bold tracking-tight text-lg">Vintage Photobooth</h1>
            <span className="ml-2 rounded-full bg-neutral-900/5 dark:bg-white/10 px-2 py-0.5 text-xs">{source === "camera" ? "Camera" : "Upload"} mode</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={()=>setDark(d=>!d)} className="inline-flex items-center gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {dark ? "Light" : "Dark"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6" onMouseMove={onMouseMove} onMouseUp={onMouseUp}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2">
            <div id="stage" className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-neutral-200 dark:bg-neutral-800 shadow-xl ring-1 ring-black/5">
              {!capturedDataUrl && source==="camera" && (
                <motion.video key="video" ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" style={{ filter: cssFilter }} />
              )}
              {!capturedDataUrl && source==="upload" && uploadedSrc && (
                <motion.img key="upload" ref={uploadImgRef} src={uploadedSrc} alt="Uploaded" className="absolute inset-0 h-full w-full object-contain" style={{ filter: cssFilter }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
              )}
              {capturedDataUrl && (
                <motion.img key="captured" src={capturedDataUrl} alt="Captured" className="absolute inset-0 h-full w-full object-contain" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
              )}

              {!capturedDataUrl && stickers.map((s)=>{
                const def = stickerIcons.find(x=>x.key===s.iconKey)!; const IconCmp = def.Icon as any; const size = Math.round(s.s*64);
                return (
                  <div key={s.id} onMouseDown={(e)=>onMouseDownSticker(e,s.id)} className="absolute select-none cursor-grab active:cursor-grabbing" style={{ left:`${s.x*100}%`, top:`${s.y*100}%`, transform:"translate(-50%, -50%)" }}>
                    <div className="rounded-full bg-white/90 shadow ring-1 ring-black/5 grid place-items-center" style={{ width:size*1.2, height:size*1.2 }}>
                      <IconCmp className="w-10 h-10" style={{ width:size*0.8, height:size*0.8, color:s.color||"#111" }} />
                    </div>
                  </div>
                );
              })}

              {textCfg.text.trim() && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-4 px-3 py-1.5 rounded bg-black/20 text-white backdrop-blur-sm" style={{ fontFamily:textCfg.font, fontSize:textCfg.size, textShadow:textCfg.shadow?"0 1px 4px rgba(0,0,0,0.35)":"none", color:textCfg.color }}>
                  {textCfg.text}
                </div>
              )}

              <FrameOverlay frame={frame} />

              <AnimatePresence>
                {countdown>0 && source==="camera" && (
                  <motion.div key="cd" className="absolute inset-0 grid place-items-center text-7xl font-black" initial={{ scale:0.6, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ opacity:0 }}>
                    {countdown}
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {flash && (<motion.div key="flash" className="absolute inset-0 bg-white" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} transition={{ duration:0.15 }} />)}
              </AnimatePresence>

              <div className="absolute left-3 top-3 flex gap-2">
                {source==="camera" && (
                  <button onClick={()=>setFacingMode(m=>m==="user"?"environment":"user")} className="rounded-xl bg-white/80 dark:bg-neutral-900/70 backdrop-blur px-3 py-1.5 text-sm shadow hover:bg-white dark:hover:bg-neutral-800 ring-1 ring-black/5 flex items-center gap-2">
                    <Repeat className="h-4 w-4" /> Switch
                  </button>
                )}
                <button onClick={()=>{ setCapturedDataUrl(null); }} className="rounded-xl bg-white/80 dark:bg-neutral-900/70 backdrop-blur px-3 py-1.5 text-sm shadow hover:bg-white dark:hover:bg-neutral-800 ring-1 ring-black/5 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" /> Reset
                </button>
              </div>

              <canvas ref={canvasRef} className="hidden" />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button onClick={composeFromSource} className="inline-flex items-center gap-2 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 px-5 py-3 font-semibold shadow hover:opacity-90">
                {source==="camera"?<Camera className="h-5 w-5" />:<ImageIcon className="h-5 w-5" />} {source==="camera"?"Take Photo":"Save Edit"}
              </button>
              <button onClick={downloadImage} disabled={!capturedDataUrl} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 px-4 py-2 shadow-sm disabled:opacity-40">
                <Download className="h-5 w-5" /> Download
              </button>
              <button onClick={shareImage} disabled={!capturedDataUrl} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 px-4 py-2 shadow-sm disabled:opacity-40">
                <Share2 className="h-5 w-5" /> Share
              </button>
              <span className="mx-2 h-6 w-px bg-neutral-300 dark:bg-neutral-700" />
              <button onClick={onChooseFile} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 px-4 py-2 shadow-sm">
                <Upload className="h-5 w-5" /> Upload Image
              </button>
              {uploadedSrc && (
                <button onClick={clearUpload} className="inline-flex items-center gap-2 rounded-full border border-red-300 text-red-700 dark:border-red-700 dark:text-red-300 px-4 py-2 shadow-sm">
                  <XCircle className="h-5 w-5" /> Remove Upload
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFileChange} />
            </div>
          </section>

          <aside className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <ToolBtn icon={Sparkles} label="Presets" active={tool==="presets"} onClick={()=>setTool("presets")} />
              <ToolBtn icon={Wand2} label="Filters" active={tool==="filters"} onClick={()=>setTool("filters")} />
              <ToolBtn icon={FrameIcon} label="Frames" active={tool==="frame"} onClick={()=>setTool("frame")} />
              <ToolBtn icon={Star} label="Stickers" active={tool==="stickers"} onClick={()=>setTool("stickers")} />
              <ToolBtn icon={TypeIcon} label="Text" active={tool==="text"} onClick={()=>setTool("text")} />
              <ToolBtn icon={Layers} label="Edit" active={tool==="edit"} onClick={()=>setTool("edit")} />
              <ToolBtn icon={Timer} label="Timer" active={false} onClick={()=> (source==="camera"?composeFromSource():null)} />
            </div>

            {tool==="presets" && (
              <Card title="Presets (Filters + Frame + Caption)" icon={Sparkles}>
                <div className="grid grid-cols-2 gap-2">
                  {presets.map(p=> (
                    <button key={p.key} onClick={()=>applyPreset(p)} className="group rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{p.name}</span>
                        <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-700/60">{p.frame}</span>
                      </div>
                      {p.desc && <div className="text-xs mt-1 text-neutral-500">{p.desc}</div>}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-neutral-500">Tip: Click a preset, then fine-tune in Filters/Frames/Text.</p>
              </Card>
            )}

            {tool==="filters" && (
              <Card title="Image Filters" icon={Wand2}>
                <Slider label="Grayscale" value={filters.grayscale} min={0} max={1} step={0.01} onChange={v=>setFilters({ ...filters, grayscale: v })} />
                <Slider label="Sepia" value={filters.sepia} min={0} max={1} step={0.01} onChange={v=>setFilters({ ...filters, sepia: v })} />
                <Slider label="Brightness" value={filters.brightness} min={0.6} max={1.6} step={0.01} onChange={v=>setFilters({ ...filters, brightness: v })} />
                <Slider label="Contrast" value={filters.contrast} min={0.6} max={1.8} step={0.01} onChange={v=>setFilters({ ...filters, contrast: v })} />
                <Slider label="Saturation" value={filters.saturate} min={0.6} max={2} step={0.01} onChange={v=>setFilters({ ...filters, saturate: v })} />
                <Slider label="Vignette" value={filters.vignette} min={0} max={1} step={0.01} onChange={v=>setFilters({ ...filters, vignette: v })} />
              </Card>
            )}

            {tool==="frame" && (
              <Card title="Frames" icon={FrameIcon}>
                <div className="grid grid-cols-2 gap-2">
                  {vintageFrames.map(f=> (
                    <button key={f.key} onClick={()=>setFrame(f.key)} className={`rounded-xl border px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 ${frame===f.key?"border-neutral-900 dark:border-white":"border-neutral-300 dark:border-neutral-700"}`}>
                      {f.name}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">Live preview is shown on the photo.</p>
              </Card>
            )}

            {tool==="stickers" && (
              <Card title="Stickers (Icons)" icon={Star}>
                <div className="flex flex-wrap gap-2">
                  {stickerIcons.map(({key, Icon})=> (
                    <button key={key} onClick={()=>addSticker(key)} className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <Icon className="h-5 w-5" />
                    </button>
                  ))}
                </div>
                <div className="mt-3 space-y-2">
                  {stickers.length===0 && <p className="text-sm text-neutral-500">No stickers yet. Click an icon to add one, then drag it.</p>}
                  {stickers.map(s=> (
                    <div key={s.id} className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-700 px-2 py-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 w-7 h-7">
                          {React.createElement(stickerIcons.find(x=>x.key===s.iconKey)!.Icon as any, { className:"h-4 w-4" })}
                        </span>
                        <input type="range" min={0.5} max={2} step={0.01} value={s.s} onChange={(e)=>setStickers(prev=>prev.map(x=>x.id===s.id?{...x, s: parseFloat(e.target.value)}:x))} />
                      </div>
                      <button onClick={()=>removeSticker(s.id)} className="p-1 hover:text-red-500" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {tool==="text" && (
              <Card title="Text Overlay" icon={TypeIcon}>
                <div className="space-y-3">
                  <label className="block text-sm">
                    Caption
                    <input className="mt-1 w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" value={textCfg.text} onChange={(e)=>setTextCfg({ ...textCfg, text: e.target.value })} placeholder="Type your caption" />
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="text-sm">Size
                      <input type="number" className="mt-1 w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" value={textCfg.size} onChange={(e)=>setTextCfg({ ...textCfg, size: parseInt(e.target.value||"28",10) })} />
                    </label>
                    <label className="text-sm col-span-2">Font Family
                      <input className="mt-1 w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2" value={textCfg.font} onChange={(e)=>setTextCfg({ ...textCfg, font: e.target.value })} />
                    </label>
                  </div>
                  <label className="text-sm">Color
                    <input type="color" className="mt-1 block h-10 w-full rounded-xl border border-neutral-300 dark:border-neutral-700" value={textCfg.color} onChange={(e)=>setTextCfg({ ...textCfg, color: e.target.value })} />
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={textCfg.shadow} onChange={(e)=>setTextCfg({ ...textCfg, shadow: e.target.checked })} /> Text Shadow
                  </label>
                  <div className="pt-1">
                    <div className="text-xs mb-2 text-neutral-500">Quick caption styles</div>
                    <div className="grid grid-cols-2 gap-2">
                      {captionStyles.map(c=> (
                        <button key={c.key} onClick={()=>setTextCfg(t=>({ ...t, ...c.style }))} className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800">
                          <div className="text-xs" style={{ fontFamily:c.style.font, color:c.style.color }}>{c.name}</div>
                          <div className="text-sm opacity-70" style={{ fontFamily:c.style.font, color:c.style.color }}>{c.demo||"Sample"}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {tool==="edit" && (
              <Card title="Session & Gallery" icon={ImageIcon}>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={()=>{ setCapturedDataUrl(null); setSource("camera"); }} className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800">New Camera Photo</button>
                  <button onClick={onChooseFile} className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800">Upload New Image</button>
                  <button onClick={clearGallery} className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800">Clear Gallery</button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 max-h-64 overflow-auto pr-1">
                  {gallery.length===0 && (<p className="col-span-3 text-sm text-neutral-500">No photos yet. Capture or upload one to see it here.</p>)}
                  {gallery.map((url,i)=>(
                    <button key={i} onClick={()=>setCapturedDataUrl(url)} className="group relative aspect-square overflow-hidden rounded-lg"><img src={url} alt={`photo-${i}`} className="h-full w-full object-cover group-hover:opacity-90" /></button>
                  ))}
                </div>
              </Card>
            )}
          </aside>
        </div>
        <p className="mt-8 text-center text-xs text-neutral-500">Live preview shows filters, frames, stickers, and caption. Use Presets for quick looks.</p>
      </main>
      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFileChange} />
    </div>
  );
}

/** UI Bits */
function Card({ title, icon: Icon, children }: { title: string; icon?: React.ComponentType<any>; children: React.ReactNode }) {
  const IconCmp = Icon as any;
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
      <div className="flex items-center gap-2 border-b border-neutral-200/70 dark:border-neutral-800/70 px-4 py-3">
        {IconCmp && <IconCmp className="h-4 w-4" />}
        <h3 className="font-semibold text-sm">{title}</h3>
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}
function ToolBtn({ icon: Icon, label, active, onClick }: { icon: React.ComponentType<any>; label: string; active: boolean; onClick: () => void }) {
  const IconCmp = Icon as any;
  return (
    <button onClick={onClick} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${active ? "border-neutral-900 dark:border-white bg-neutral-100 dark:bg-neutral-800" : "border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"}`} title={label}>
      {IconCmp && <IconCmp className="h-4 w-4" />} {label}
    </button>
  );
}
function Slider({ label, value, min = 0, max = 1, step = 0.01, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-sm">
      <div className="mb-1 flex items-center justify-between"><span>{label}</span><span className="tabular-nums text-neutral-500">{value.toFixed(2)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e)=>onChange(parseFloat(e.target.value))} className="w-full" />
    </label>
  );
}

/** Frame overlay (CSS preview) */
function FrameOverlay({ frame }: { frame: FrameKey }) {
  if (frame === "none") return null;
  if (frame === "polaroid") {
    return (
      <div className="pointer-events-none absolute inset-0 grid place-items-end">
        <div className="absolute inset-3 rounded-xl bg-white/95 shadow-[0_1px_0_rgba(0,0,0,0.05)]" />
        <div className="absolute left-3 right-3 top-3 bottom-16 rounded-lg bg-transparent" />
        <div className="mb-5 h-10 w-[80%] rounded bg-white/95" />
      </div>
    );
  }
  if (frame === "film") {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 rounded-xl bg-black/95" />
        <div className="absolute inset-6 rounded-lg" />
        <div className="absolute left-2 top-8 bottom-8 w-4 grid" style={{ gridTemplateRows: "repeat(8,1fr)", gap: 16 }}>
          {Array.from({ length: 8 }).map((_, i) => (<div key={`l-${i}`} className="mx-auto h-2 w-3 rounded bg-neutral-200" />))}
        </div>
        <div className="absolute right-2 top-8 bottom-8 w-4 grid" style={{ gridTemplateRows: "repeat(8,1fr)", gap: 16 }}>
          {Array.from({ length: 8 }).map((_, i) => (<div key={`r-${i}`} className="mx-auto h-2 w-3 rounded bg-neutral-200" />))}
        </div>
      </div>
    );
  }
  if (frame === "crt") {
    return (
      <div className="pointer-events-none absolute inset-0 rounded-2xl" style={{ boxShadow: "inset 0 0 0 10px rgba(0,0,0,0.7)" }}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "repeating-linear-gradient(to bottom, rgba(0,0,0,1) 0, rgba(0,0,0,1) 1px, transparent 2px)" }} />
        <div className="absolute inset-0 opacity-20" style={{ background: "linear-gradient(90deg, rgba(255,0,0,0.2), rgba(0,255,0,0.2), rgba(0,0,255,0.2))" }} />
      </div>
    );
  }
  if (frame === "leak") {
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 -top-16 h-2/3 w-2/3 rounded-full" style={{ background: "radial-gradient(circle at center, rgba(255,120,0,0.45), rgba(255,120,0,0))" }} />
        <div className="absolute -right-20 -bottom-20 h-1/2 w-1/2 rounded-full" style={{ background: "radial-gradient(circle at center, rgba(255,0,120,0.35), rgba(255,0,120,0))" }} />
      </div>
    );
  }
  if (frame === "datestamp") {
    const label = new Date().toLocaleDateString(undefined, { year: "2-digit", month: "2-digit", day: "2-digit" });
    return (
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-2 rounded-xl bg-white/95" />
        <div className="absolute inset-4 rounded-lg" />
        <div className="absolute right-4 bottom-4 text-black/70 text-sm font-mono">{label}</div>
      </div>
    );
  }
  return null;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
