import React from 'react';
import {AbsoluteFill,Audio,Composition,Sequence,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {Box,CText,LineArrow,SoftIn,Svg} from '../vendor/anything2explainer/template/src/ui';
import {Fonts} from '../vendor/anything2explainer/template/src/common/lib';
import {DotFieldBg} from '../vendor/anything2explainer/template/src/common/DotFieldBg';
import {SubtitleLine} from '../vendor/anything2explainer/template/src/common/Subtitle';

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const Shot:React.FC<{scene:any;board:any;audio?:string}> = ({scene,board,audio})=>{
 const frame=useCurrentFrame(),{fps}=useVideoConfig(),t=frame/fps;
 const reference=board.theme==='reference',dark=board.theme!=='monochrome',ink=dark?'#f7f7f5':'#111',paper=reference?'#151515':dark?'#000':'#fff';
 const words=scene.narration.split(/\s+/).filter(Boolean);
 // Caption blocks are scene-duration estimates, not forced word alignment.
 const chunks:string[]=[];let chunk='';for(const word of words){if((chunk+' '+word).length>45&&chunk){chunks.push(chunk);chunk='';}chunk+=(chunk?' ':'')+word;}if(chunk)chunks.push(chunk);
 const caption=chunks[Math.min(chunks.length-1,Math.floor(t/scene.duration*chunks.length))]||'';
 return <AbsoluteFill>
  {audio?<Audio src={audio}/>:null}
  {reference?<div style={{position:'absolute',left:100,top:82,maxWidth:1080,fontFamily:'Arial',fontWeight:700,fontSize:Math.min(48,1800/Math.max(1,scene.title.length)),lineHeight:1.12,color:ink}}>{scene.title}</div>:<CText cx={640} cy={95} size={Math.min(40,1000/Math.max(1,scene.title.length)*1.6)} color={ink} family="Arial">{scene.title}</CText>}
  <div style={{position:'absolute',inset:0,transform:'translateY(40px) scaleY(.8)',transformOrigin:'top'}}>
   {scene.elements.map((e:any,i:number)=>{
    const p=clamp((t-e.at)/e.duration);const n=Math.round(e.at*fps);
    if(e.type==='box')return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><Box x={e.x} y={e.y} w={e.width} h={e.height} r={reference?20:12} stroke={reference?'#3b3b3b':ink} fill={paper}><div style={{display:'grid',placeItems:'center',height:'100%',fontFamily:'Arial',fontSize:e.fontSize,color:ink,overflowWrap:'anywhere',padding:8,boxSizing:'border-box',textAlign:'center'}}>{e.text}</div></Box></SoftIn>;
    if(e.type==='text')return <SoftIn key={i} N={frame} f0={n} len={Math.round(e.duration*fps)}><div style={{position:'absolute',left:e.x,top:e.y,fontFamily:'Arial',fontSize:e.fontSize,fontWeight:700,color:ink,maxWidth:1180-e.x,overflowWrap:'anywhere'}}>{e.text}</div></SoftIn>;
    return <Svg key={i} bloom={dark&&!reference}>
      {e.type==='arrow'?<><LineArrow x0={e.x} y0={e.y} x1={e.x+e.width} y1={e.y} p={p} color={reference?'#ff5738':ink}/>{reference&&p===1?<circle cx={e.x+((t-e.at)%2)/2*e.width} cy={e.y} r={5} fill="#ff5738"/>:null}</>:null}
      {e.type==='circle'?<ellipse cx={e.x+e.width/2} cy={e.y+e.height/2} rx={e.width/2} ry={e.height/2} fill="none" stroke={ink} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>:null}
      {e.type==='path'?<path d={e.d} fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>:null}
    </Svg>;
   })}
  </div>
  {board.captions&&caption?<SubtitleLine text={caption} color={ink} stroke={dark?4:0}/>:null}
 </AbsoluteFill>;
};
const Film:React.FC<any>=({board,audioSources})=>{
 const frame=useCurrentFrame(),{durationInFrames,fps}=useVideoConfig();let cursor=0;
 return <AbsoluteFill style={{background:board.theme==='monochrome'?'#fff':'#080808'}}>
  <Fonts/>{board.theme==='dark'?<DotFieldBg specs={[]}/>:null}
  {board.theme==='reference'?<AbsoluteFill style={{backgroundImage:'radial-gradient(ellipse at 42% 60%, rgba(120,45,24,.11), transparent 58%), radial-gradient(circle, rgba(255,255,255,.035) 1px, transparent 1.5px)',backgroundSize:'100% 100%, 22px 22px'}}/>:null}
  {board.scenes.map((scene:any,i:number)=>{const from=cursor;const duration=Math.ceil(scene.duration*fps);cursor+=duration;return <Sequence key={i} from={from} durationInFrames={duration}><Shot board={board} scene={scene} audio={audioSources[i]}/></Sequence>;})}
  {board.progress_bar?<><div style={{position:'absolute',bottom:18,left:100,right:100,height:5,borderRadius:4,background:board.theme==='monochrome'?'#ddd':'#333'}}/><div style={{position:'absolute',bottom:18,left:100,height:5,borderRadius:4,background:board.theme==='reference'?'#ff5738':board.theme==='dark'?'#a175f1':'#111',width:`${1080*(frame+1)/durationInFrames}px`}}/></>:null}
 </AbsoluteFill>;
};
const defaultProps={board:{title:'Motion Studio',theme:'monochrome',captions:false,progress_bar:true,fps:30,scenes:[{title:'Start here',duration:2,narration:'',elements:[]}]},audioSources:[]};
const ScaledFilm:React.FC<any>=props=>{const {width}=useVideoConfig();return <AbsoluteFill style={{background:props.board.theme==='monochrome'?'#fff':'#080808'}}><div style={{position:'absolute',width:1280,height:720,transform:`scale(${width/1280})`,transformOrigin:'top left'}}><Film {...props}/></div></AbsoluteFill>;};
const Root=()=> <Composition id="MotionExplainer" component={ScaledFilm} width={1280} height={720} fps={30} durationInFrames={60} defaultProps={defaultProps} calculateMetadata={({props})=>({width:props.board.resolution==='1080p'?1920:1280,height:props.board.resolution==='1080p'?1080:720,fps:props.board.fps,durationInFrames:props.board.scenes.reduce((sum:number,s:any)=>sum+Math.ceil(s.duration*props.board.fps),0)})}/>;
registerRoot(Root);
