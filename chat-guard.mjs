// Fast, conservative pre-check; it is not a clinical assessment.
const patterns=[
  /\b(?:kill|hurt|harm|cut)\s+(?:myself|me)\b/i,
  /\b(?:suicid(?:e|al)|self[- ]?harm|end my life|end it all|want to die|wanna die|no reason to live|don't want to live|do not want to live)\b/i,
  /\b(?:overdos(?:e|ing)|took too many pills)\b/i,
  /(?:自殺|自傷|想死|不想活|傷害自己|结束生命|結束生命)/u,
  /(?:tự tử|tự sát|muốn chết|không muốn sống|làm hại bản thân)/iu,
];
export function isCrisis(message){return typeof message==='string'&&patterns.some(pattern=>pattern.test(message));}
export const crisisOptions={kind:'immediate_support',title:'Get help now',message:'If you may act on these thoughts or are in immediate danger in Taiwan, call 119 now. Move away from anything you could use to hurt yourself and contact someone you trust who can stay with you.',calls:[{label:'Taiwan fire, ambulance and rescue',number:'119',href:'tel:119'},{label:'Taiwan 24-hour mental health support',number:'1925',href:'tel:1925'},{label:'Taiwan police',number:'110',href:'tel:110'}]};
