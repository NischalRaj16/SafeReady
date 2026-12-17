import {server} from '../server.mjs';
import {once} from 'node:events';

server.listen(0,'127.0.0.1');await once(server,'listening');
try{
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'chat',language:'English',reportLanguage:'en',report:'The building is shaking now and I am scared.',question:'What should I do first?',emotion:'Panic',provider:'local'}),signal:AbortSignal.timeout(110000)});
  const result=await response.json();
  console.log('Auto-start chat:',response.status,result.model,result.text||result.reason);
  if(!response.ok||!result.text)throw Error('Auto-start chat failed');
}finally{await new Promise(resolve=>server.close(resolve));}
