// Browser language packs run on device. Original English/Chinese remains available.
export function enableScreenLanguages(){
  const chooser=document.querySelector('#screen-lang'),status=document.querySelector('#lang-info');
  const names=new Intl.DisplayNames([navigator.language||'en'],{type:'language'});
  for(const code of 'ar bg bn ca cs da de el en es et fa fi fr gu he hi hr hu id it ja kn ko lt lv ml mr ms nl no pl pt ro ru sk sl sv sw ta te th tr uk ur vi zh-Hant'.split(' ')){
    chooser.add(new Option(names.of(code),code));
  }
  let generation=0,translator=null,observer=null,original=new Map(),sourceLang='';
  function restore(){
    generation++;observer?.disconnect();translator?.destroy();translator=null;
    for(const [node,record] of original)if(node.isConnected && node.nodeValue===record.translated)node.nodeValue=record.source;
    original.clear();
  }
  chooser.onchange=async()=>{
    restore();status.textContent='';
    const target=chooser.value,current=generation;
    sourceLang=document.documentElement.lang==='en'?'en':'zh-Hant';
    if(!target||target===sourceLang)return;
    const options={sourceLanguage:sourceLang,targetLanguage:target};
    try{
      if(!globalThis.Translator || await Translator.availability(options)==='unavailable')throw Error();
      status.textContent='Preparing on-device translation…';
      const model=await Translator.create(options);
      if(current!==generation){model.destroy();return;}translator=model;
      let running=false,dirty=false;
      async function translate(){
        if(running){dirty=true;return;}running=true;
        try{
          do{
            dirty=false;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];
            while(walker.nextNode())nodes.push(walker.currentNode);
            for(const node of nodes){
              if(current!==generation)return;
              const source=node.nodeValue;
              if(!node.isConnected||!source?.trim()||!/[\p{L}]/u.test(source)||node.parentElement?.closest('script,style,textarea,select,#screen-languages,[lang]:not(html),.brand')||original.get(node)?.translated===source)continue;
              const translated=await model.translate(source);
              if(current!==generation)return;
              if(node.isConnected && node.nodeValue===source){original.set(node,{source,translated});node.nodeValue=translated;}
            }
          }while(dirty);
          status.textContent='Machine-translated screen · '+names.of(target);
        }catch{if(current===generation)status.textContent='Screen translation interrupted. Original text may remain.';}
        finally{running=false;for(const n of original.keys())if(!n.isConnected)original.delete(n);}
      }
      observer=new MutationObserver(records=>{if(records.some(r=>!document.querySelector('#screen-languages').contains(r.target)))translate();});
      observer.observe(document.body,{subtree:true,childList:true,characterData:true});translate();
    }catch{if(current===generation){chooser.value='';status.textContent='This browser lacks that language pack. Use the Translator in the field guide.';}}
  };
  document.querySelector('#language').addEventListener('click',()=>{restore();chooser.value='';status.textContent='';});
}
