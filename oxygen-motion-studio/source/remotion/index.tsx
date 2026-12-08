import React from 'react';
import {AbsoluteFill,Audio,Composition,Sequence,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {Box,CText,LineArrow,SoftIn,Svg} from '../vendor/anything2explainer/template/src/ui';
import {Fonts} from '../vendor/anything2explainer/template/src/common/lib';
import {DotFieldBg} from '../vendor/anything2explainer/template/src/common/DotFieldBg';
import {SubtitleLine} from '../vendor/anything2explainer/template/src/common/Subtitle';
import {LEMO_STYLES} from '../skills/lemo-styles.mjs';

const clamp=(n:number)=>Math.max(0,Math.min(1,n));

function resolveTheme(name:string){
 if(name==='monochrome')return {bg:'#ffffff',paper:'#ffffff',ink:'#111111',stroke:'#111111',accent:'#111111',font:'Arial',radius:12,dark:false,grid:'none',bloom:false,refStyle:false,sketchy:false};
 if(name==='dark')return {bg:'#080808',paper:'#000000',ink:'#f7f7f5',stroke:'#f7f7f5',accent:'#a175f1',font:'Arial',radius:12,dark:true,grid:'dot-field',bloom:true,refStyle:false,sketchy:false};
 if(name in LEMO_STYLES){const s=(LEMO_STYLES as any)[name];return {...s,bloom:false,refStyle:false,sketchy:true};}
 return {bg:'#080808',paper:'#151515',ink:'#f7f7f5',stroke:'#3b3b3b',accent:'#ff5738',font:'Arial',radius:20,dark:true,grid:'ref-dots',bloom:false,refStyle:true,sketchy:false};
}

const SKETCH_PATHS:Record<string,{ink:string[];accent?:string[]}>={
 person:{ink:['M50 16 A12 12 0 1 1 49.9 16 Z','M50 38 L50 68','M26 50 L50 44 L74 50','M50 68 L34 92 M50 68 L66 92']},
 couple:{ink:['M32 20 A10 10 0 1 1 31.9 20 Z','M32 40 L32 68 M16 52 L32 46 L48 54 M32 68 L22 90 M32 68 L40 90','M68 20 A10 10 0 1 1 67.9 20 Z','M68 40 L68 68 M52 54 L68 46 L84 52 M68 68 L60 90 M68 68 L78 90'],accent:['M50 36 C44 28 38 34 50 44 C62 34 56 28 50 36 Z']},
 family:{ink:['M26 22 A9 9 0 1 1 25.9 22 Z','M26 40 L26 70 M14 52 L26 46 L38 54 M26 70 L18 90 M26 70 L34 90','M74 22 A9 9 0 1 1 73.9 22 Z','M74 40 L74 70 M62 54 L74 46 L86 52 M74 70 L66 90 M74 70 L82 90'],accent:['M50 44 A7 7 0 1 1 49.9 44 Z','M50 58 L50 76 M40 64 L50 60 L60 64 M50 76 L44 90 M50 76 L56 90']},
 heart:{ink:['M50 84 C20 64 12 42 22 26 C32 14 46 20 50 32 C54 20 68 14 78 26 C88 42 80 64 50 84 Z']},
 gift:{ink:['M18 42 L82 42 L82 86 L18 86 Z','M14 30 L86 30 L86 42 L14 42 Z'],accent:['M50 30 L50 86','M50 30 C36 14 26 22 38 30 M50 30 C64 14 74 22 62 30']},
 celebration:{ink:['M22 80 L42 36 L66 60 Z','M34 54 L54 70'],accent:['M60 28 L76 16','M72 44 L90 42','M50 18 L52 6','M80 28 A3 3 0 1 1 79.9 28']},
 house:{ink:['M14 48 L50 16 L86 48','M22 44 L22 86 L78 86 L78 44','M42 86 L42 58 L58 58 L58 86'],accent:['M62 24 L62 14 L72 14 L72 34']},
 lightbulb:{ink:['M36 62 C26 52 26 32 38 22 C46 16 54 16 62 22 C74 32 74 52 64 62 L62 72 L38 72 Z','M40 78 L60 78 M42 84 L58 84'],accent:['M50 6 L50 12 M20 20 L26 25 M80 20 L74 25 M12 44 L18 44 M88 44 L82 44']},
 star:{ink:['M50 10 L61 36 L90 38 L68 56 L75 84 L50 69 L25 84 L32 56 L10 38 L39 36 Z']},
 book:{ink:['M14 24 C28 18 42 20 50 28 L50 80 C42 74 28 72 14 78 Z','M86 24 C72 18 58 20 50 28 L50 80 C58 74 72 72 86 78 Z'],accent:['M22 40 L40 40 M22 52 L40 52 M60 40 L78 40 M60 52 L78 52']},
 clock:{ink:['M50 12 A38 38 0 1 1 49.9 12 Z'],accent:['M50 50 L50 26 M50 50 L70 58']},
 globe:{ink:['M50 12 A38 38 0 1 1 49.9 12 Z','M14 50 L86 50','M22 30 Q50 38 78 30 M22 70 Q50 62 78 70'],accent:['M50 12 Q30 50 50 88 M50 12 Q70 50 50 88']},
 speech:{ink:['M16 24 Q16 16 26 16 L74 16 Q84 16 84 24 L84 60 Q84 68 74 68 L42 68 L24 84 L28 68 L26 68 Q16 68 16 60 Z'],accent:['M32 36 L68 36 M32 48 L56 48']},
 check:{ink:['M50 12 A38 38 0 1 1 49.9 12 Z'],accent:['M30 52 L44 66 L72 34']},
 music:{ink:['M32 72 A10 8 0 1 1 31.9 72 Z','M70 64 A10 8 0 1 1 69.9 64 Z','M40 70 L40 24 L78 16 L78 62'],accent:['M40 34 L78 26']}
};

const SketchArrow:React.FC<{x0:number;y0:number;x1:number;y1:number;curve?:number;p:number;color:string;dashed?:boolean;sw?:number;sketchy?:boolean}>=({x0,y0,x1,y1,curve=0,p,color,dashed,sw=4,sketchy})=>{
 const mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1;
 const cx=mx+(-dy/len)*curve,cy=my+(dx/len)*curve;
 const d=curve?`M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`:`M ${x0} ${y0} L ${x1} ${y1}`;
 const tx=curve?x1-cx:dx,ty=curve?y1-cy:dy,ang=Math.atan2(ty,tx),hs=14;
 const ax1=x1-hs*Math.cos(ang-0.5),ay1=y1-hs*Math.sin(ang-0.5);
 const ax2=x1-hs*Math.cos(ang+0.5),ay2=y1-hs*Math.sin(ang+0.5);
 const headOpacity=clamp((p-0.75)/0.25);
 return <g filter={sketchy?'url(#sketch-wobble)':undefined}>
  <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={dashed?'10 8':'1'} pathLength={dashed?undefined:1} strokeDashoffset={dashed?0:1-p} opacity={dashed?p:1}/>
  <path d={`M ${ax1} ${ay1} L ${x1} ${y1} L ${ax2} ${ay2}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" opacity={headOpacity}/>
 </g>;
};

const ThemeBackground:React.FC<{t:any}>=({t})=>{
 if(t.grid==='dot-field')return <DotFieldBg specs={[]}/>;
 if(t.grid==='blueprint')return <AbsoluteFill style={{backgroundImage:'linear-gradient(rgba(56,189,248,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,.12) 1px, transparent 1px)',backgroundSize:'40px 40px'}}/>;
 if(t.grid==='scanlines')return <AbsoluteFill style={{backgroundImage:'repeating-linear-gradient(0deg, rgba(51,255,102,.05) 0 1px, transparent 1px 4px)'}}/>;
 if(t.grid==='deco')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle at 50% 45%, rgba(212,175,55,.12), transparent 62%)'}}/>;
 if(t.grid==='dot-light')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(15,23,42,.08) 1px, transparent 1.5px)',backgroundSize:'22px 22px'}}/>;
 if(t.grid==='dot-dark')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(255,255,255,.045) 1px, transparent 1.5px)',backgroundSize:'22px 22px'}}/>;
 if(t.grid==='sketchnote')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(26,25,23,.16) 1.3px, transparent 1.5px)',backgroundSize:'26px 26px'}}/>;
 if(t.grid==='chalkboard')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,.045), transparent 70%)'}}/>;
 if(t.grid==='vintage-grain')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(20,18,16,.14) 100%), repeating-linear-gradient(0deg, rgba(20,18,16,.025) 0 1px, transparent 1px 3px)'}}/>;
 if(t.grid==='cel-crt')return <AbsoluteFill style={{backgroundImage:'linear-gradient(180deg, rgba(56,189,248,.12) 0%, rgba(244,63,94,.08) 100%), repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 4px)'}}/>;
 if(t.grid==='portal-glow')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle at 75% 35%, rgba(74,222,128,.16), transparent 45%), radial-gradient(circle at 20% 80%, rgba(56,189,248,.10), transparent 45%)'}}/>;
 if(t.grid==='midcentury')return <AbsoluteFill style={{backgroundImage:'linear-gradient(90deg, rgba(234,88,12,.06) 0 32%, transparent 32%), radial-gradient(circle at 80% 25%, rgba(13,148,136,.08), transparent 45%)'}}/>;
 if(t.grid==='comic-paper')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(68,53,37,.12) 100%), linear-gradient(rgba(68,53,37,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(68,53,37,.05) 1px, transparent 1px)',backgroundSize:'100% 100%, 48px 48px, 48px 48px'}}/>;
 if(t.grid==='manga-screentone')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(9,9,11,.13) 1.2px, transparent 1.4px)',backgroundSize:'10px 10px'}}/>;
 if(t.grid==='ref-dots')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 42% 60%, rgba(120,45,24,.11), transparent 58%), radial-gradient(circle, rgba(255,255,255,.035) 1px, transparent 1.5px)',backgroundSize:'100% 100%, 22px 22px'}}/>;
 return null;
};

const Shot:React.FC<{scene:any;board:any;audio?:string}> = ({scene,board,audio})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig(),t=frame/fps;
 const th=resolveTheme(board.theme);
 const words=scene.narration.split(/\s+/).filter(Boolean);
 const chunks:string[]=[];let chunk='';for(const word of words){if((chunk+' '+word).length>45&&chunk){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+word;}if(chunk)chunks.push(chunk);
 const caption=chunks[Math.min(chunks.length-1,Math.floor(t/scene.duration*chunks.length))]||'';
 const fadeIn=clamp(frame/(fps*0.3));
 return <AbsoluteFill style={{opacity:fadeIn,transform:`translateY(${(1-fadeIn)*10}px)`}}>
  {audio?<Audio src={audio}/>:null}
  {th.sketchy?(
   <div style={{position:'absolute',inset:'24px 36px 40px 36px',borderRadius:th.radius+4,border:th.id==='chalkboard'?'6px solid #4a3728':th.id==='whiteboard'?'3px solid #cbd5e1':`2px dashed ${th.dark?'rgba(255,255,255,0.16)':'rgba(26,25,23,0.16)'}`,pointerEvents:'none'}}/>
  ):null}
  {th.refStyle?<div style={{position:'absolute',left:100,top:82,maxWidth:1080,fontFamily:th.font,fontWeight:700,fontSize:Math.min(48,1800/Math.max(1,scene.title.length)),lineHeight:1.12,color:th.ink}}>{scene.title}</div>:<CText cx={640} cy={78} size={Math.min(42,1000/Math.max(1,scene.title.length)*1.6)} color={th.ink} family={th.font}>{scene.title}</CText>}
  {th.sketchy?(
   <svg viewBox="0 0 1280 130" style={{position:'absolute',left:0,top:0,width:1280,height:130,pointerEvents:'none'}}>
    <path d={`M 360 112 Q 640 ${th.id==='sketchnote'?104:118} 920 112`} fill="none" stroke={th.accent} strokeWidth={th.id==='sketchnote'?12:5} strokeLinecap="round" opacity={th.id==='sketchnote'?0.45:0.85} pathLength={1} strokeDasharray={1} strokeDashoffset={1-clamp(frame/(fps*0.45))}/>
   </svg>
  ):null}
  <div style={{position:'absolute',inset:0}}>
   <svg viewBox="0 0 1280 720" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
    <defs>
     <filter id="sketch-wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/>
     </filter>
    </defs>
   </svg>
   {scene.elements.map((e:any,i:number)=>{
    const p=clamp((t-e.at)/e.duration);const n=Math.round(e.at*fps);const v=e.variant||'default';
    const hlBg=th.dark?'rgba(253,224,71,0.22)':'rgba(234,179,8,0.32)';
    const badgeInk=th.dark?'#111111':(['#eab308','#fde047'].includes(th.accent)?'#111111':'#ffffff');
    if(e.type==='box'){
     const boxFill=v==='badge'?th.accent:v==='highlight'?hlBg:th.paper;
     const boxStroke=v==='accent'||v==='highlight'||v==='badge'?th.accent:th.stroke;
     const boxInk=v==='badge'?badgeInk:th.ink;
     if(th.sketchy){
      return <React.Fragment key={i}><Svg bloom={th.bloom}><rect x={e.x} y={e.y} width={e.width} height={e.height} rx={th.radius} fill={boxFill} stroke={boxStroke} strokeWidth={v==='accent'?4:3} strokeDasharray={v==='dashed'?'10 7':undefined} filter="url(#sketch-wobble)" opacity={p}/></Svg><SoftIn N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x,top:e.y,width:e.width,height:e.height,display:'grid',placeItems:'center',fontFamily:th.font,fontSize:e.fontSize,fontWeight:v==='badge'?700:600,color:boxInk,overflowWrap:'anywhere',padding:10,boxSizing:'border-box',textAlign:'center'}}>{e.text}</div></SoftIn></React.Fragment>;
     }
     return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><Box x={e.x} y={e.y} w={e.width} h={e.height} r={th.radius} stroke={boxStroke} fill={boxFill}><div style={{display:'grid',placeItems:'center',height:'100%',fontFamily:th.font,fontSize:e.fontSize,color:boxInk,overflowWrap:'anywhere',padding:8,boxSizing:'border-box',textAlign:'center'}}>{e.text}</div></Box></SoftIn>;
    }
    if(e.type==='text'){
     const tStyle:React.CSSProperties={position:'absolute',left:e.x,top:e.y,fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:v==='accent'?th.accent:v==='badge'?badgeInk:th.ink,maxWidth:1180-e.x,overflowWrap:'anywhere',...(v==='highlight'?{background:hlBg,padding:'4px 12px',borderRadius:6}:v==='badge'?{background:th.accent,padding:'6px 14px',borderRadius:999}:{})};
     return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={tStyle}>{e.text}</div></SoftIn>;
    }
    if(e.type==='circle'){
     const cFill=v==='badge'?th.accent:v==='highlight'?hlBg:th.paper;
     const cStroke=v==='default'&&th.sketchy?th.stroke:th.accent;
     const cInk=v==='badge'?badgeInk:th.ink;
     return <React.Fragment key={i}><Svg bloom={th.bloom}><ellipse cx={e.x+e.width/2} cy={e.y+e.height/2} rx={e.width/2} ry={e.height/2} fill={cFill} stroke={cStroke} strokeWidth={4} strokeDasharray={v==='dashed'?'10 7':'1'} pathLength={v==='dashed'?undefined:1} strokeDashoffset={v==='dashed'?0:1-p} opacity={v==='dashed'?p:1} filter={th.sketchy?'url(#sketch-wobble)':undefined}/></Svg>{e.text?<SoftIn N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x,top:e.y,width:e.width,height:e.height,display:'grid',placeItems:'center',fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:cInk,padding:10,boxSizing:'border-box',textAlign:'center',overflowWrap:'anywhere'}}>{e.text}</div></SoftIn>:null}</React.Fragment>;
    }
    if(e.type==='sketch'){
     const sk=SKETCH_PATHS[e.icon||'star']||SKETCH_PATHS.star;
     const s=Math.min(e.width,e.height)/100;
     const ox=e.x+(e.width-s*100)/2,oy=e.y+(e.height-s*100)/2;
     const sw=(e.strokeWidth||4)/Math.max(.5,s);
     return <React.Fragment key={i}><Svg bloom={th.bloom}><g transform={`translate(${ox} ${oy}) scale(${s})`} filter={th.sketchy?'url(#sketch-wobble)':undefined}>
      {sk.ink.map((d,k)=><path key={'i'+k} d={d} fill="none" stroke={th.ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>)}
      {(sk.accent||[]).map((d,k)=><path key={'a'+k} d={d} fill="none" stroke={th.accent} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>)}
     </g></Svg>{e.text?<SoftIn N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x-20,top:e.y+e.height+6,width:e.width+40,fontFamily:th.font,fontSize:Math.min(e.fontSize,24),fontWeight:700,color:th.ink,textAlign:'center',overflowWrap:'anywhere'}}>{e.text}</div></SoftIn>:null}</React.Fragment>;
    }
    const x2=typeof e.x2==='number'?e.x2:e.x+e.width;const y2=typeof e.y2==='number'?e.y2:e.y;
    const pathStroke=v==='accent'||v==='highlight'?th.accent:th.ink;
    const pathWidth=e.strokeWidth||(v==='highlight'?16:4);
    return <Svg key={i} bloom={th.bloom}>
      {e.type==='arrow'?<><SketchArrow x0={e.x} y0={e.y} x1={x2} y1={y2} curve={e.curve||0} p={p} color={th.accent} dashed={v==='dashed'} sw={e.strokeWidth||4} sketchy={th.sketchy}/>{th.refStyle&&p===1?<circle cx={e.x+((t-e.at)%2)/2*(x2-e.x)} cy={e.y+((t-e.at)%2)/2*(y2-e.y)} r={5} fill={th.accent}/>:null}</>:null}
      {e.type==='path'?<path d={e.d} fill="none" stroke={pathStroke} strokeWidth={pathWidth} strokeLinecap="round" strokeLinejoin="round" opacity={v==='highlight'?0.38:1} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} filter={th.sketchy?'url(#sketch-wobble)':undefined}/>:null}
    </Svg>;
   })}
  </div>
  {board.captions&&caption?<SubtitleLine text={caption} color={th.ink} stroke={th.dark?4:0}/>:null}
 </AbsoluteFill>;
};
const eio=(t:number)=>{const x=clamp(t);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};

const ZoneElements:React.FC<{scene:any;th:any;tLocal:number;fps:number}>=({scene,th,tLocal,fps})=>{
 const hlBg=th.dark?'rgba(253,224,71,0.22)':'rgba(234,179,8,0.34)';
 const badgeInk=th.dark?'#111111':(['#eab308','#fde047'].includes(th.accent)?'#111111':'#ffffff');
 return <>
  {scene.elements.map((e:any,i:number)=>{
   const p=clamp((tLocal-e.at)/e.duration);
   if(p<=0)return null;
   const v=e.variant||'default';
   if(e.type==='box'){
    const boxFill=v==='badge'?th.accent:v==='highlight'?hlBg:th.paper;
    const boxStroke=v==='accent'||v==='highlight'||v==='badge'?th.accent:th.stroke;
    const boxInk=v==='badge'?badgeInk:th.ink;
    const sw=v==='accent'?4:3;
    const textP=clamp((p-0.35)/0.65);
    return <React.Fragment key={i}>
     <svg viewBox="0 0 1280 720" style={{position:'absolute',inset:0,width:1280,height:720,pointerEvents:'none'}}>
      <rect x={e.x} y={e.y} width={e.width} height={e.height} rx={th.radius} fill={boxFill} fillOpacity={clamp(p*1.6)*0.92} stroke="none"/>
      <rect x={e.x} y={e.y} width={e.width} height={e.height} rx={th.radius} fill="none" stroke={boxStroke} strokeWidth={sw} strokeDasharray={v==='dashed'?'10 7':'1'} pathLength={v==='dashed'?undefined:1} strokeDashoffset={v==='dashed'?0:1-p} opacity={v==='dashed'?p:1} filter="url(#sketch-wobble)"/>
      <rect x={e.x+1.5} y={e.y+1.5} width={Math.max(1,e.width-3)} height={Math.max(1,e.height-3)} rx={th.radius} fill="none" stroke={boxStroke} strokeWidth={sw*0.55} opacity={0.45*p} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} filter="url(#sketch-wobble)"/>
     </svg>
     <div style={{position:'absolute',left:e.x,top:e.y,width:e.width,height:e.height,display:'grid',placeItems:'center',fontFamily:th.font,fontSize:e.fontSize,fontWeight:v==='badge'?700:600,color:boxInk,overflowWrap:'anywhere',padding:10,boxSizing:'border-box',textAlign:'center',clipPath:`inset(0 ${(1-textP)*100}% 0 0)`}}>{e.text}</div>
    </React.Fragment>;
   }
   if(e.type==='text'){
    const tStyle:React.CSSProperties={position:'absolute',left:e.x,top:e.y,fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:v==='accent'?th.accent:v==='badge'?badgeInk:th.ink,maxWidth:1180-e.x,overflowWrap:'anywhere',clipPath:`inset(0 ${(1-p)*100}% 0 0)`,...(v==='highlight'?{background:hlBg,padding:'4px 12px',borderRadius:6}:v==='badge'?{background:th.accent,padding:'6px 14px',borderRadius:999}:{})};
    return <div key={i} style={tStyle}>{e.text}</div>;
   }
   if(e.type==='circle'){
    const cFill=v==='badge'?th.accent:v==='highlight'?hlBg:th.paper;
    const cStroke=v==='default'?th.stroke:th.accent;
    const cInk=v==='badge'?badgeInk:th.ink;
    const textP=clamp((p-0.35)/0.65);
    return <React.Fragment key={i}>
     <svg viewBox="0 0 1280 720" style={{position:'absolute',inset:0,width:1280,height:720,pointerEvents:'none'}}>
      <ellipse cx={e.x+e.width/2} cy={e.y+e.height/2} rx={e.width/2} ry={e.height/2} fill={cFill} fillOpacity={clamp(p*1.6)*0.92} stroke={cStroke} strokeWidth={4} strokeDasharray={v==='dashed'?'10 7':'1'} pathLength={v==='dashed'?undefined:1} strokeDashoffset={v==='dashed'?0:1-p} opacity={v==='dashed'?p:1} filter="url(#sketch-wobble)"/>
     </svg>
     {e.text?<div style={{position:'absolute',left:e.x,top:e.y,width:e.width,height:e.height,display:'grid',placeItems:'center',fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:cInk,padding:10,boxSizing:'border-box',textAlign:'center',overflowWrap:'anywhere',clipPath:`inset(0 ${(1-textP)*100}% 0 0)`}}>{e.text}</div>:null}
    </React.Fragment>;
   }
   if(e.type==='sketch'){
    const sk=SKETCH_PATHS[e.icon||'star']||SKETCH_PATHS.star;
    const s=Math.min(e.width,e.height)/100;
    const ox=e.x+(e.width-s*100)/2,oy=e.y+(e.height-s*100)/2;
    const sw=(e.strokeWidth||4)/Math.max(.5,s);
    const textP=clamp((p-0.4)/0.6);
    return <React.Fragment key={i}>
     <svg viewBox="0 0 1280 720" style={{position:'absolute',inset:0,width:1280,height:720,pointerEvents:'none'}}>
      <g transform={`translate(${ox} ${oy}) scale(${s})`} filter="url(#sketch-wobble)">
       {sk.ink.map((d,k)=><path key={'i'+k} d={d} fill="none" stroke={th.ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>)}
       {(sk.accent||[]).map((d,k)=><path key={'a'+k} d={d} fill="none" stroke={th.accent} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>)}
      </g>
     </svg>
     {e.text?<div style={{position:'absolute',left:e.x-20,top:e.y+e.height+6,width:e.width+40,fontFamily:th.font,fontSize:Math.min(e.fontSize,24),fontWeight:700,color:th.ink,textAlign:'center',overflowWrap:'anywhere',clipPath:`inset(0 ${(1-textP)*100}% 0 0)`}}>{e.text}</div>:null}
    </React.Fragment>;
   }
   const x2=typeof e.x2==='number'?e.x2:e.x+e.width;const y2=typeof e.y2==='number'?e.y2:e.y;
   const pathStroke=v==='accent'||v==='highlight'?th.accent:th.ink;
   const pathWidth=e.strokeWidth||(v==='highlight'?16:4);
   return <svg key={i} viewBox="0 0 1280 720" style={{position:'absolute',inset:0,width:1280,height:720,pointerEvents:'none'}}>
    {e.type==='arrow'?<SketchArrow x0={e.x} y0={e.y} x1={x2} y1={y2} curve={e.curve||0} p={p} color={th.accent} dashed={v==='dashed'} sw={e.strokeWidth||4} sketchy={true}/>:null}
    {e.type==='path'?<path d={e.d} fill="none" stroke={pathStroke} strokeWidth={pathWidth} strokeLinecap="round" strokeLinejoin="round" opacity={v==='highlight'?0.38:1} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p} filter="url(#sketch-wobble)"/>:null}
   </svg>;
  })}
 </>;
};

const SketchPosterFilm:React.FC<{board:any;audioSources:string[];th:any}>=({board,audioSources,th})=>{
 const frame=useCurrentFrame(),{durationInFrames,fps}=useVideoConfig(),t=frame/fps;
 const scenes=board.scenes||[];const n=scenes.length;
 const cols=n<=2?Math.max(1,n):Math.ceil(Math.sqrt(n));
 const rows=Math.max(1,Math.ceil(n/cols));
 const strideX=1380,strideY=820;
 const worldW=cols*strideX-100,worldH=rows*strideY-100;
 const starts:number[]=[];let acc=0;
 for(const sc of scenes){starts.push(acc);acc+=Math.ceil(sc.duration*fps)/fps;}
 let idx=0;for(let i=0;i<n;i++){if(t>=starts[i])idx=i;}
 const zoneCenter=(i:number)=>({x:(i%cols)*strideX+640,y:Math.floor(i/cols)*strideY+360});
 const cur=zoneCenter(idx);
 const tIn=t-starts[idx];
 let camX=cur.x,camY=cur.y,zoom=1;
 if(idx>0&&tIn<0.7){
  const prev=zoneCenter(idx-1),u=eio(tIn/0.7);
  camX=prev.x+(cur.x-prev.x)*u;camY=prev.y+(cur.y-prev.y)*u;
  zoom=1-0.22*Math.sin(Math.PI*u);
 }
 const lastDur=scenes[idx]?.duration||4;
 if(n>1&&idx===n-1&&lastDur>2.2&&tIn>lastDur-1.3){
  const u=eio((tIn-(lastDur-1.3))/1.3);
  const fullZoom=Math.min(1220/worldW,660/worldH);
  camX=cur.x+(worldW/2-cur.x)*u;camY=cur.y+(worldH/2-cur.y)*u;
  zoom=1+(fullZoom-1)*u;
 }
 let cursor=0;
 const activeScene=scenes[idx];
 const words=(activeScene?.narration||'').split(/\s+/).filter(Boolean);
 const chunks:string[]=[];let chunk='';for(const w of words){if((chunk+' '+w).length>45&&chunk){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+w;}if(chunk)chunks.push(chunk);
 const caption=chunks[Math.min(chunks.length-1,Math.floor(clamp(tIn/Math.max(0.1,lastDur))*chunks.length))]||'';
 return <AbsoluteFill style={{background:th.bg,overflow:'hidden'}}>
  <Fonts/>
  <div style={{position:'absolute',left:0,top:0,width:worldW,height:worldH,transform:`translate(${640-camX*zoom}px, ${360-camY*zoom}px) scale(${zoom})`,transformOrigin:'0 0'}}>
   <ThemeBackground t={th}/>
   <svg viewBox={`0 0 ${worldW} ${worldH}`} style={{position:'absolute',inset:0,width:worldW,height:worldH,pointerEvents:'none'}}>
    <defs>
     <filter id="sketch-wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/>
     </filter>
    </defs>
    {scenes.slice(0,-1).map((_:any,i:number)=>{
     const a=zoneCenter(i),b=zoneCenter(i+1),pConn=clamp((t-starts[i+1]+0.2)/0.6);
     if(pConn<=0)return null;
     const sameRow=Math.floor(i/cols)===Math.floor((i+1)/cols);
     const x0=sameRow?a.x+560:a.x,y0=sameRow?a.y:a.y+300;
     const x1=sameRow?b.x-560:b.x,y1=sameRow?b.y:b.y-300;
     return <SketchArrow key={'conn'+i} x0={x0} y0={y0} x1={x1} y1={y1} curve={sameRow?-45:55} p={pConn} color={th.accent} dashed={true} sw={5} sketchy={true}/>;
    })}
   </svg>
   {scenes.map((scene:any,i:number)=>{
    const zx=(i%cols)*strideX,zy=Math.floor(i/cols)*strideY;
    const tLocal=t-starts[i];
    if(tLocal<-0.05)return null;
    const badgeInk=th.dark?'#111111':(['#eab308','#fde047'].includes(th.accent)?'#111111':'#ffffff');
    <div key={i} style={{position:'absolute',left:zx,top:zy,width:1280,height:720}}>
     <div style={{position:'absolute',inset:'24px 36px 40px 36px',borderRadius:th.radius+4,border:th.id==='chalkboard'?'6px solid #4a3728':th.id==='whiteboard'?'3px solid #cbd5e1':th.id==='manga-panels'?`4px solid ${th.ink}`:th.id==='comic-history'?`4px double ${th.stroke}`:['rubber-hose','scifi-toon','cel-anime-80s','midcentury-toon'].includes(th.id)?`4px solid ${th.stroke}`:`2px dashed ${th.dark?'rgba(255,255,255,0.16)':'rgba(26,25,23,0.16)'}`,pointerEvents:'none'}}/>
     <div style={{position:'absolute',left:56,top:42,width:44,height:44,borderRadius:999,background:th.accent,color:badgeInk,fontFamily:th.font,fontWeight:700,fontSize:20,display:'grid',placeItems:'center'}}>{String(i+1).padStart(2,'0')}</div>
     <CText cx={640} cy={74} size={Math.min(42,1000/Math.max(1,scene.title.length)*1.6)} color={th.ink} family={th.font}>{scene.title}</CText>
     <svg viewBox="0 0 1280 130" style={{position:'absolute',left:0,top:0,width:1280,height:130,pointerEvents:'none'}}>
      <path d={`M 360 108 Q 640 ${th.id==='sketchnote'?100:114} 920 108`} fill="none" stroke={th.accent} strokeWidth={th.id==='sketchnote'?12:5} strokeLinecap="round" opacity={th.id==='sketchnote'?0.45:0.85} pathLength={1} strokeDasharray={1} strokeDashoffset={1-clamp(tLocal/0.45)}/>
     </svg>
     <ZoneElements scene={scene} th={th} tLocal={Math.max(0,tLocal)} fps={fps}/>
    </div>;
   })}
  </div>
  {scenes.map((scene:any,i:number)=>{const from=cursor;const duration=Math.ceil(scene.duration*fps);cursor+=duration;return audioSources[i]?<Sequence key={'a'+i} from={from} durationInFrames={duration}><Audio src={audioSources[i]}/></Sequence>:null;})}
  {board.captions&&caption?<SubtitleLine text={caption} color={th.ink} stroke={th.dark?4:0}/>:null}
  {board.progress_bar?<><div style={{position:'absolute',bottom:18,left:100,right:100,height:5,borderRadius:4,background:th.dark?'#333':'#ddd'}}/><div style={{position:'absolute',bottom:18,left:100,height:5,borderRadius:4,background:th.accent,width:`${1080*(frame+1)/durationInFrames}px`}}/></>:null}
 </AbsoluteFill>;
};

const Film:React.FC<any>=({board,audioSources})=>{
 const frame=useCurrentFrame(),{durationInFrames,fps}=useVideoConfig();let cursor=0;
 const th=resolveTheme(board.theme);
 if(th.sketchy)return <SketchPosterFilm board={board} audioSources={audioSources} th={th}/>;
 return <AbsoluteFill style={{background:th.bg}}>
  <Fonts/><ThemeBackground t={th}/>
  {board.scenes.map((scene:any,i:number)=>{const from=cursor;const duration=Math.ceil(scene.duration*fps);cursor+=duration;return <Sequence key={i} from={from} durationInFrames={duration}><Shot board={board} scene={scene} audio={audioSources[i]}/></Sequence>;})}
  {board.progress_bar?<><div style={{position:'absolute',bottom:18,left:100,right:100,height:5,borderRadius:4,background:th.dark?'#333':'#ddd'}}/><div style={{position:'absolute',bottom:18,left:100,height:5,borderRadius:4,background:th.accent,width:`${1080*(frame+1)/durationInFrames}px`}}/></>:null}
 </AbsoluteFill>;
};
const defaultProps={board:{title:'Motion Studio',theme:'monochrome',captions:false,progress_bar:true,fps:30,scenes:[{title:'Start here',duration:2,narration:'',elements:[]}]},audioSources:[]};
const ScaledFilm:React.FC<any>=props=>{const {width}=useVideoConfig();const th=resolveTheme(props.board.theme);return <AbsoluteFill style={{background:th.bg}}><div style={{position:'absolute',width:1280,height:720,transform:`scale(${width/1280})`,transformOrigin:'top left'}}><Film {...props}/></div></AbsoluteFill>;};
const Root=()=> <Composition id="MotionExplainer" component={ScaledFilm} width={1280} height={720} fps={30} durationInFrames={60} defaultProps={defaultProps} calculateMetadata={({props})=>({width:props.board.resolution==='1080p'?1920:1280,height:props.board.resolution==='1080p'?1080:720,fps:props.board.fps,durationInFrames:props.board.scenes.reduce((sum:number,s:any)=>sum+Math.ceil(s.duration*props.board.fps),0)})}/>;
registerRoot(Root);
