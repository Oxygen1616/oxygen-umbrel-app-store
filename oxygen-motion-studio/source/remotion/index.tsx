import React from 'react';
import {AbsoluteFill,Audio,Composition,Sequence,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {Box,CText,LineArrow,SoftIn,Svg} from '../vendor/anything2explainer/template/src/ui';
import {Fonts} from '../vendor/anything2explainer/template/src/common/lib';
import {DotFieldBg} from '../vendor/anything2explainer/template/src/common/DotFieldBg';
import {SubtitleLine} from '../vendor/anything2explainer/template/src/common/Subtitle';
import {LEMO_STYLES} from '../skills/lemo-styles.mjs';

const clamp=(n:number)=>Math.max(0,Math.min(1,n));

function resolveTheme(name:string){
 if(name==='monochrome')return {bg:'#ffffff',paper:'#ffffff',ink:'#111111',stroke:'#111111',accent:'#111111',font:'Arial',radius:12,dark:false,grid:'none',bloom:false,refStyle:false};
 if(name==='dark')return {bg:'#080808',paper:'#000000',ink:'#f7f7f5',stroke:'#f7f7f5',accent:'#a175f1',font:'Arial',radius:12,dark:true,grid:'dot-field',bloom:true,refStyle:false};
 if(name in LEMO_STYLES){const s=(LEMO_STYLES as any)[name];return {...s,bloom:false,refStyle:true};}
 return {bg:'#080808',paper:'#151515',ink:'#f7f7f5',stroke:'#3b3b3b',accent:'#ff5738',font:'Arial',radius:20,dark:true,grid:'ref-dots',bloom:false,refStyle:true};
}

const ThemeBackground:React.FC<{t:any}>=({t})=>{
 if(t.grid==='dot-field')return <DotFieldBg specs={[]}/>;
 if(t.grid==='blueprint')return <AbsoluteFill style={{backgroundImage:'linear-gradient(rgba(56,189,248,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,.12) 1px, transparent 1px)',backgroundSize:'40px 40px'}}/>;
 if(t.grid==='scanlines')return <AbsoluteFill style={{backgroundImage:'repeating-linear-gradient(0deg, rgba(51,255,102,.05) 0 1px, transparent 1px 4px)'}}/>;
 if(t.grid==='deco')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle at 50% 45%, rgba(212,175,55,.12), transparent 62%)'}}/>;
 if(t.grid==='dot-light')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(15,23,42,.08) 1px, transparent 1.5px)',backgroundSize:'22px 22px'}}/>;
 if(t.grid==='dot-dark')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(255,255,255,.045) 1px, transparent 1.5px)',backgroundSize:'22px 22px'}}/>;
 if(t.grid==='sketchnote')return <AbsoluteFill style={{backgroundImage:'radial-gradient(circle, rgba(26,25,23,.16) 1.3px, transparent 1.5px)',backgroundSize:'26px 26px'}}/>;
 if(t.grid==='chalkboard')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,.045), transparent 70%)'}}/>;
 if(t.grid==='ref-dots')return <AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 42% 60%, rgba(120,45,24,.11), transparent 58%), radial-gradient(circle, rgba(255,255,255,.035) 1px, transparent 1.5px)',backgroundSize:'100% 100%, 22px 22px'}}/>;
 return null;
};

const Shot:React.FC<{scene:any;board:any;audio?:string}> = ({scene,board,audio})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig(),t=frame/fps;
 const th=resolveTheme(board.theme);
 const words=scene.narration.split(/\s+/).filter(Boolean);
 const chunks:string[]=[];let chunk='';for(const word of words){if((chunk+' '+word).length>45&&chunk){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+word;}if(chunk)chunks.push(chunk);
 const caption=chunks[Math.min(chunks.length-1,Math.floor(t/scene.duration*chunks.length))]||'';
 return <AbsoluteFill>
  {audio?<Audio src={audio}/>:null}
  {th.refStyle?<div style={{position:'absolute',left:100,top:82,maxWidth:1080,fontFamily:th.font,fontWeight:700,fontSize:Math.min(48,1800/Math.max(1,scene.title.length)),lineHeight:1.12,color:th.ink}}>{scene.title}</div>:<CText cx={640} cy={95} size={Math.min(40,1000/Math.max(1,scene.title.length)*1.6)} color={th.ink} family={th.font}>{scene.title}</CText>}
  <div style={{position:'absolute',inset:0,transform:'translateY(40px) scaleY(.8)',transformOrigin:'top'}}>
   {scene.elements.map((e:any,i:number)=>{
    const p=clamp((t-e.at)/e.duration);const n=Math.round(e.at*fps);
    if(e.type==='box')return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><Box x={e.x} y={e.y} w={e.width} h={e.height} r={th.radius} stroke={th.stroke} fill={th.paper}><div style={{display:'grid',placeItems:'center',height:'100%',fontFamily:th.font,fontSize:e.fontSize,color:th.ink,overflowWrap:'anywhere',padding:8,boxSizing:'border-box',textAlign:'center'}}>{e.text}</div></Box></SoftIn>;
    if(e.type==='text')return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x,top:e.y,fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:th.ink,maxWidth:1180-e.x,overflowWrap:'anywhere'}}>{e.text}</div></SoftIn>;
    if(e.type==='circle')return <React.Fragment key={i}><Svg bloom={th.bloom}><ellipse cx={e.x+e.width/2} cy={e.y+e.height/2} rx={e.width/2} ry={e.height/2} fill={th.paper} stroke={th.accent} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/></Svg>{e.text?<SoftIn N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x,top:e.y,width:e.width,height:e.height,display:'grid',placeItems:'center',fontFamily:th.font,fontSize:e.fontSize,fontWeight:700,color:th.ink,padding:10,boxSizing:'border-box',textAlign:'center',overflowWrap:'anywhere'}}>{e.text}</div></SoftIn>:null}</React.Fragment>;
    return <Svg key={i} bloom={th.bloom}>
      {e.type==='arrow'?<><LineArrow x0={e.x} y0={e.y} x1={e.x+e.width} y1={e.y} p={p} color={th.accent}/>{th.refStyle&&p===1?<circle cx={e.x+((t-e.at)%2)/2*e.width} cy={e.y} r={5} fill={th.accent}/>:null}</>:null}
      {e.type==='path'?<path d={e.d} fill="none" stroke={th.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>:null}
    </Svg>;
   })}
  </div>
  {board.captions&&caption?<SubtitleLine text={caption} color={th.ink} stroke={th.dark?4:0}/>:null}
 </AbsoluteFill>;
};
const Film:React.FC<any>=({board,audioSources})=>{
 const frame=useCurrentFrame(),{durationInFrames,fps}=useVideoConfig();let cursor=0;
 const th=resolveTheme(board.theme);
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
