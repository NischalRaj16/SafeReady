// Private MCP stdio server. Spawned by the authenticated chat proxy per request.
import readline from 'node:readline';
import {createMemoryClient} from './chat-memory.mjs';

const VERSION='2025-11-25';
const userId=process.env.SAFEREADY_CHAT_USER_ID||'';
const memoryEnabled=process.env.SAFEREADY_CHAT_MEMORY_ENABLED==='1';
const memory=createMemoryClient();
const exercises={
  anxiety:'If you are physically safe, breathe out slowly, then breathe in gently. Repeat a few times without forcing your breath.',
  panic:'If you are physically safe, name five things you can see and feel your feet on the ground. Keep your breathing comfortable.',
  sadness:'If you are physically safe, sit somewhere comfortable and consider contacting a trusted person.',
  anger:'If you are physically safe, step back from the situation, relax your shoulders, and take a slow breath.',
  calm:'If you are physically safe, pause and notice one thing helping you feel steady.',
};
const tools=[
  {name:'get_coping_exercise',description:'Return a brief grounding exercise only after immediate physical safety has been checked.',inputSchema:{type:'object',properties:{emotion:{type:'string',enum:Object.keys(exercises)}},required:['emotion'],additionalProperties:false}},
  {name:'log_mood',description:'Log a user-requested 1–5 mood score. Raw note text is reduced to a category before Mem0 storage.',inputSchema:{type:'object',properties:{score:{type:'integer',minimum:1,maximum:5},note:{type:'string',maxLength:500}},required:['score','note'],additionalProperties:false}},
];
let initialized=false;
function send(value){process.stdout.write(JSON.stringify(value)+'\n');}
function result(id,value){send({jsonrpc:'2.0',id,result:value});}
function error(id,code,message){send({jsonrpc:'2.0',id,error:{code,message}});}
const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
for await(const line of input){
  let message;try{message=JSON.parse(line);}catch{continue;}
  if(message?.jsonrpc!=='2.0')continue;
  const {id,method,params={}}=message;
  if(method==='initialize'){
    if(params.protocolVersion!==VERSION){error(id,-32602,'Unsupported protocol version');continue;}
    result(id,{protocolVersion:VERSION,capabilities:{tools:{}},serverInfo:{name:'safeready-coping',version:'1.0.0'}});
    continue;
  }
  if(method==='notifications/initialized'){initialized=true;continue;}
  if(id===undefined)continue;
  if(!initialized){error(id,-32000,'Initialize first');continue;}
  if(method==='tools/list'){result(id,{tools:memoryEnabled?tools:tools.slice(0,1)});continue;}
  if(method!=='tools/call'){error(id,-32601,'Unknown method');continue;}
  const name=params.name,args=params.arguments||{};
  try{
    if(name==='get_coping_exercise'){
      const emotion=typeof args.emotion==='string'?args.emotion.toLowerCase():'';
      if(!Object.hasOwn(exercises,emotion))throw Error('invalid_emotion');
      result(id,{content:[{type:'text',text:exercises[emotion]}]});
    }else if(name==='log_mood'&&memoryEnabled&&userId){
      if(!Number.isInteger(args.score)||args.score<1||args.score>5||typeof args.note!=='string'||args.note.length>500)throw Error('invalid_mood');
      await memory.logMood(userId,args.score,args.note);
      result(id,{content:[{type:'text',text:'Mood entry saved for this account.'}]});
    }else throw Error('tool_unavailable');
  }catch{result(id,{content:[{type:'text',text:'Tool unavailable or invalid input.'}],isError:true});}
}
