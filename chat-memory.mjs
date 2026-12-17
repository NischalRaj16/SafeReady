// Mem0 Platform v3. Only bounded, categorical facts leave this server.
const BASE='https://api.mem0.ai/v3/memories/';
const copingValues=['slow_breathing','five_senses_grounding','contact_trusted_person','move_to_safe_place'];
const goalValues=['practice_grounding','prepare_emergency_plan','contact_support_person','check_official_alerts'];
const safeFact=/^(?:Mood score [1-5] of 5; context category: (?:aftershock|school|travel|crowd|alone|breathing|grounding|family|unspecified)|Reviewed coping strategy: (?:slow_breathing|five_senses_grounding|contact_trusted_person|move_to_safe_place)|Reviewed goal: (?:practice_grounding|prepare_emergency_plan|contact_support_person|check_official_alerts))\.$/;
export const reviewedMemoryChoices={coping:copingValues,goal:goalValues};
const categories=[
  ['aftershock',/aftershock|earthquake|地震|dư chấn/i],
  ['school',/school|class|exam|university|學校|考試|đại học/i],
  ['travel',/travel|tour|trip|journey|旅遊|du lịch/i],
  ['crowd',/crowd|busy place|人群|đông người/i],
  ['alone',/alone|lonely|separated|獨自|孤單|một mình/i],
  ['breathing',/breath|呼吸|hít thở/i],
  ['grounding',/ground|感官|tiếp đất/i],
  ['family',/family|relative|家人|gia đình/i],
];
export function categoryFromNote(note){
  if(typeof note!=='string')return 'unspecified';
  return categories.find(([,pattern])=>pattern.test(note.slice(0,500)))?.[0]||'unspecified';
}
export function createMemoryClient({key=process.env.SAFEREADY_MEM0_API_KEY,fetcher=fetch}={}){
  const request=async(path,body)=>{
    if(!key)throw Error('memory_unconfigured');
    const response=await fetcher(BASE+path,{method:'POST',headers:{Authorization:'Token '+key,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('memory_provider');
    return response.json();
  };
  return {
    async search(userId){
      const data=await request('search/',{query:'Recurring coping strategies, mood patterns, triggers and goals',filters:{user_id:userId},top_k:5});
      return Array.isArray(data.results)?data.results.filter(item=>item.user_id===userId&&typeof item.memory==='string'&&safeFact.test(item.memory)).slice(0,5).map(item=>item.memory):[];
    },
    async logMood(userId,score,note){
      if(!Number.isInteger(score)||score<1||score>5)throw Error('invalid_mood');
      const category=categoryFromNote(note);
      return request('add/',{user_id:userId,messages:[{role:'user',content:`Mood score ${score} of 5; context category: ${category}.`}],infer:false,metadata:{source:'safeready_mood',category}});
    },
    async saveReviewed(userId,type,value){
      if(!Object.hasOwn(reviewedMemoryChoices,type)||!reviewedMemoryChoices[type].includes(value))throw Error('invalid_memory');
      const fact=`Reviewed ${type==='coping'?'coping strategy':'goal'}: ${value}.`;
      return request('add/',{user_id:userId,messages:[{role:'user',content:fact}],infer:false,metadata:{source:'safeready_reviewed',type}});
    },
  };
}
