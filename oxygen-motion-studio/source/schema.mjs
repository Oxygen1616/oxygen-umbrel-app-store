import {z} from 'zod';
import {LEMO_STYLE_IDS} from './skills/lemo-styles.mjs';
export const THEME_IDS=['reference','monochrome','dark',...LEMO_STYLE_IDS];
export const SKETCH_ICONS=['person','couple','family','heart','gift','celebration','house','lightbulb','star','book','clock','globe','speech','check','music'];
const Element=z.object({
  type:z.enum(['box','circle','arrow','path','text','sketch']),
  icon:z.enum(SKETCH_ICONS).optional(),
  x:z.number().min(0).max(1280).default(100),y:z.number().min(0).max(720).default(300),
  x2:z.number().min(0).max(1280).optional(),y2:z.number().min(0).max(720).optional(),
  width:z.number().positive().max(1100).default(200),height:z.number().positive().max(600).default(100),
  text:z.string().max(90).default(''),
  d:z.string().max(5000).regex(/^[MmLlHhVvCcSsQqTtAaZz0-9., eE+\-]*$/).default(''),
  variant:z.enum(['default','highlight','accent','dashed','badge']).optional(),
  curve:z.number().min(-250).max(250).optional(),
  strokeWidth:z.number().min(1).max(24).optional(),
  at:z.number().min(0).max(120).default(0),duration:z.number().min(.1).max(120).default(1),
  fontSize:z.number().min(14).max(96).default(32)
});
export const Scene=z.object({title:z.string().max(80),narration:z.string().max(1800).default(''),duration:z.number().min(1).max(120).default(6),audio_id:z.string().uuid().optional(),elements:z.array(Element).min(1).max(30)});
export const Storyboard=z.object({title:z.string().min(1).max(100),engine:z.enum(['anything2explainer','svg']).default('anything2explainer'),theme:z.enum(THEME_IDS).default('reference'),resolution:z.enum(['720p','1080p']).default('1080p'),captions:z.boolean().default(false),progress_bar:z.boolean().default(true),mode:z.enum(['whiteboard','diagram','typography']).default('diagram'),fps:z.union([z.literal(12),z.literal(24),z.literal(30)]).default(30),narrate:z.boolean().default(false),scenes:z.array(Scene).min(1).max(60)}).superRefine((v,ctx)=>{if(v.scenes.reduce((n,s)=>n+s.duration,0)>1800)ctx.addIssue({code:'custom',message:'Maximum planned runtime is 30 minutes.'});});
export const presets={
  whiteboard:{title:'Small steps become a habit',mode:'whiteboard',fps:24,narrate:false,scenes:[{title:'Start with one small action',duration:6,narration:'A small action is easier to repeat. Repetition builds a habit.',elements:[{type:'path',d:'M180 440 L180 380 L380 380 L380 310 L580 310 L580 240 L780 240',at:0,duration:3},{type:'circle',x:900,y:200,width:100,height:100,at:3,duration:1},{type:'text',x:180,y:530,text:'Repeat one small action',at:3.5,duration:.6}]}]},
  diagram:{title:'How a message travels',mode:'diagram',fps:24,narrate:false,scenes:[{title:'Send, process, receive',duration:6,narration:'A message leaves the sender, passes through the server, and reaches the receiver.',elements:[{type:'box',x:120,y:310,text:'Sender',at:0,duration:.6},{type:'arrow',x:330,y:360,width:160,at:.8,duration:.6},{type:'box',x:500,y:310,text:'Server',at:1.6,duration:.6},{type:'arrow',x:710,y:360,width:160,at:2.4,duration:.6},{type:'box',x:880,y:310,text:'Receiver',at:3.2,duration:.6}]}]},
  typography:{title:'Make room to focus',mode:'typography',fps:24,narrate:false,scenes:[{title:'One thing at a time',duration:5,narration:'Choose one task. Remove one distraction. Take the next step.',elements:[{type:'text',x:140,y:280,text:'Choose one task.',fontSize:64,at:0,duration:.6},{type:'text',x:140,y:390,text:'Remove one distraction.',fontSize:56,at:1.4,duration:.6},{type:'text',x:140,y:500,text:'Take the next step.',fontSize:64,at:2.8,duration:.6}]}]}
};
