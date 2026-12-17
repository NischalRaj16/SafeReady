import React,{useEffect,useRef,useState} from 'react';
import {Alert,Linking,SafeAreaView,ScrollView,StyleSheet,Switch,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {fetch as streamFetch} from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';

type Message={role:'user'|'assistant';content:string};
type Tokens={access_token:string;refresh_token:string;expires_at:number};
const API=(process.env.EXPO_PUBLIC_SAFEREADY_API_URL||'').replace(/\/$/,'');
const AUTH=(process.env.EXPO_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'');
const ANON=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'';
const TOKEN_KEY='safeready_verified_tokens';
const choices={
  coping:[['slow_breathing','Slow breathing'],['five_senses_grounding','Five senses grounding'],['contact_trusted_person','Contact a trusted person'],['move_to_safe_place','Move to a safe place']],
  goal:[['practice_grounding','Practice grounding'],['prepare_emergency_plan','Prepare an emergency plan'],['contact_support_person','Contact a support person'],['check_official_alerts','Check official alerts']],
} as const;

function Button({label,onPress,disabled=false,kind='teal'}:{label:string;onPress:()=>void;disabled?:boolean;kind?:'teal'|'red'|'light'}){
  return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button,kind==='red'?styles.red:kind==='light'?styles.light:styles.teal,disabled&&styles.disabled]}><Text style={[styles.buttonText,kind==='light'&&styles.darkText]}>{label}</Text></TouchableOpacity>;
}
function readFrames(buffer:string,onFrame:(event:string,data:any)=>void){
  buffer=buffer.replace(/\r\n/g,'\n');
  let end:number;
  while((end=buffer.indexOf('\n\n'))>=0){
    const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);
    const event=frame.split('\n').find(line=>line.startsWith('event:'))?.slice(6).trim()||'message';
    const raw=frame.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).join('\n');
    if(raw)try{onFrame(event,JSON.parse(raw));}catch{}
  }
  return buffer;
}
export default function App(){
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [tokens,setTokens]=useState<Tokens|null>(null),[loading,setLoading]=useState(false),[input,setInput]=useState('');
  const [messages,setMessages]=useState<Message[]>([]),[crisis,setCrisis]=useState<any>(null),[error,setError]=useState('');
  const [memoryOptIn,setMemoryOptIn]=useState(false),[reviewType,setReviewType]=useState<'coping'|'goal'>('coping'),[reviewValue,setReviewValue]=useState('');
  const abort=useRef<AbortController|null>(null);
  useEffect(()=>{SecureStore.getItemAsync(TOKEN_KEY).then(raw=>{if(raw)try{setTokens(JSON.parse(raw));}catch{}});return()=>abort.current?.abort();},[]);
  async function saveTokens(next:Tokens|null){setTokens(next);if(next)await SecureStore.setItemAsync(TOKEN_KEY,JSON.stringify(next));else await SecureStore.deleteItemAsync(TOKEN_KEY);}
  async function providerToken(path:string,body:any){
    if(!AUTH||!ANON)throw Error('Supabase public settings are missing.');
    const response=await fetch(`${AUTH}/auth/v1/${path}`,{method:'POST',headers:{apikey:ANON,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!response.ok)throw Error('Sign-in or session refresh failed. Check email verification.');
    const data=await response.json();
    if(!data.access_token||!data.refresh_token||!data.user?.email_confirmed_at)throw Error('Verify your email before using AI chat.');
    return {access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Date.now()+Math.max(60,data.expires_in||3600)*1000};
  }
  async function signIn(){setLoading(true);setError('');try{await saveTokens(await providerToken('token?grant_type=password',{email:email.trim(),password}));setPassword('');}catch(e:any){setError(e.message);}finally{setLoading(false);}}
  async function validToken(){
    if(!tokens)throw Error('Sign in first.');
    if(tokens.expires_at>Date.now()+60000)return tokens.access_token;
    const next=await providerToken('token?grant_type=refresh_token',{refresh_token:tokens.refresh_token});
    await saveTokens(next);return next.access_token;
  }
  async function send(){
    const message=input.trim();if(!message||loading)return;
    if(!API) {setError('Backend URL is missing.');return;}
    setInput('');setError('');setCrisis(null);setLoading(true);
    const history=messages.slice(-10);setMessages(old=>[...old,{role:'user',content:message},{role:'assistant',content:''}]);
    const controller=new AbortController();abort.current=controller;
    try{
      const access=await validToken();
      const response=await streamFetch(`${API}/api/chat`,{method:'POST',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({message,history,memoryOptIn}),signal:controller.signal});
      if(!response.ok||!response.body)throw Error(response.status===401?'Session expired. Sign in again.':'Chat is unavailable.');
      const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='';
      for(;;){const {done,value}=await reader.read();if(done)break;buffer=readFrames(buffer+decoder.decode(value,{stream:true}),(event,data)=>{
        if(event==='crisis')setCrisis(data);
        if(event==='token'&&typeof data.text==='string')setMessages(old=>old.map((item,index)=>index===old.length-1?{...item,content:item.content+data.text}:item));
        if(event==='error')setError('AI reply stopped. Emergency call options remain available.');
      });}
    }catch(e:any){if(!controller.signal.aborted)setError(e.message||'Connection failed.');}
    finally{setLoading(false);abort.current=null;}
  }
  async function saveReviewed(){
    if(!memoryOptIn||!reviewValue)return;
    setLoading(true);setError('');
    try{const access=await validToken();const response=await fetch(`${API}/api/memory`,{method:'POST',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json'},body:JSON.stringify({memoryOptIn:true,type:reviewType,value:reviewValue})});if(!response.ok)throw Error('Could not save this memory.');setReviewValue('');Alert.alert('Saved','Your reviewed choice was saved to your account.');}
    catch(e:any){setError(e.message);}finally{setLoading(false);}
  }
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.brand}>🐱 Captain Cat · SafeReady</Text>
    <Text style={styles.subtitle}>A calm place to ask for help in Taiwan</Text>
    <View style={styles.emergency}><Text style={styles.section}>Immediate danger?</Text><Text>Call Taiwan emergency services now.</Text><View style={styles.row}><Button label="Call 119" kind="red" onPress={()=>Linking.openURL('tel:119')}/><Button label="Call 110" kind="red" onPress={()=>Linking.openURL('tel:110')}/></View></View>
    {!tokens?<View style={styles.card}><Text style={styles.section}>Verified account</Text><TextInput accessibilityLabel="Email" autoCapitalize="none" keyboardType="email-address" placeholder="Email" value={email} onChangeText={setEmail} style={styles.input}/><TextInput accessibilityLabel="Password" secureTextEntry placeholder="Password" value={password} onChangeText={setPassword} style={styles.input}/><Button label="Sign in" onPress={signIn} disabled={loading}/><Text style={styles.hint}>Create and verify your account in the SafeReady web app first. The emergency guide works without sign-in.</Text></View>:
      <><View style={styles.card}><Text style={styles.section}>Ask Captain Cat</Text><Text style={styles.hint}>Share only what you need. AI responses can be wrong; follow official emergency instructions.</Text><View style={styles.row}><Text style={styles.flex}>Use my saved memory</Text><Switch accessibilityLabel="Use saved memory" value={memoryOptIn} onValueChange={setMemoryOptIn}/></View><Button label="Sign out" kind="light" onPress={()=>{abort.current?.abort();saveTokens(null);setMessages([]);setCrisis(null);setMemoryOptIn(false);}}/></View>
      {crisis&&<View style={styles.crisis}><Text style={styles.section}>Help is available now</Text><Text>If you may be in immediate danger, call emergency services and ask someone nearby to stay with you.</Text><View style={styles.row}><Button label="Call 119" kind="red" onPress={()=>Linking.openURL('tel:119')}/><Button label="Call 110" kind="red" onPress={()=>Linking.openURL('tel:110')}/></View></View>}
      <View style={styles.card}>{messages.map((item,index)=><View key={index} style={[styles.bubble,item.role==='user'?styles.userBubble:styles.catBubble]}><Text style={styles.bubbleLabel}>{item.role==='user'?'You':'🐱 Captain Cat'}</Text><Text>{item.content||'Thinking…'}</Text></View>)}<TextInput accessibilityLabel="Message Captain Cat" multiline placeholder="Type your message…" value={input} onChangeText={setInput} style={[styles.input,styles.messageInput]}/><Button label={loading?'Responding…':'Send message'} onPress={send} disabled={loading||!input.trim()}/>{loading&&<Button label="Stop reply" kind="light" onPress={()=>abort.current?.abort()}/>}</View>
      <View style={styles.card}><Text style={styles.section}>Save a reviewed memory</Text><Text style={styles.hint}>Choose exactly what to remember. Free-text chat is not saved to memory here.</Text><View style={styles.row}><Button label="Coping" kind={reviewType==='coping'?'teal':'light'} onPress={()=>{setReviewType('coping');setReviewValue('');}}/><Button label="Goal" kind={reviewType==='goal'?'teal':'light'} onPress={()=>{setReviewType('goal');setReviewValue('');}}/></View>{choices[reviewType].map(([value,label])=><TouchableOpacity accessibilityRole="radio" accessibilityState={{selected:reviewValue===value}} key={value} style={[styles.choice,reviewValue===value&&styles.choiceSelected]} onPress={()=>setReviewValue(value)}><Text>{reviewValue===value?'● ':'○ '}{label}</Text></TouchableOpacity>)}<Button label="Review and save selection" onPress={()=>Alert.alert('Save this memory?',`Save: ${choices[reviewType].find(([v])=>v===reviewValue)?.[1]||''}`,[{text:'Cancel',style:'cancel'},{text:'Save',onPress:saveReviewed}])} disabled={!memoryOptIn||!reviewValue||loading}/>{!memoryOptIn&&<Text style={styles.hint}>Turn on memory above to save a choice.</Text>}</View></>}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </ScrollView></SafeAreaView>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:'#eef7f7'},content:{padding:18,gap:14},brand:{fontSize:23,fontWeight:'800',color:'#133d4c'},subtitle:{fontSize:15,color:'#486570'},card:{backgroundColor:'white',padding:18,borderRadius:18,gap:12},emergency:{backgroundColor:'#fff8f4',padding:18,borderRadius:18,gap:10,borderWidth:1,borderColor:'#f2d2c8'},crisis:{backgroundColor:'#fff0ed',padding:18,borderRadius:18,gap:10,borderWidth:2,borderColor:'#b94734'},section:{fontSize:18,fontWeight:'700',color:'#173f4c'},hint:{fontSize:13,lineHeight:19,color:'#536b73'},row:{flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'},flex:{flex:1},input:{borderWidth:1,borderColor:'#9fb8bd',borderRadius:10,padding:12,fontSize:16,color:'#173f4c'},messageInput:{minHeight:80,textAlignVertical:'top'},button:{minHeight:46,paddingHorizontal:16,paddingVertical:11,borderRadius:10,alignItems:'center',justifyContent:'center'},teal:{backgroundColor:'#087d7d'},red:{backgroundColor:'#b94734'},light:{backgroundColor:'#e5f1f1'},buttonText:{color:'white',fontWeight:'700',fontSize:15},darkText:{color:'#173f4c'},disabled:{opacity:0.5},bubble:{padding:12,borderRadius:12,gap:4},userBubble:{backgroundColor:'#e3f3f0',alignSelf:'flex-end'},catBubble:{backgroundColor:'#f1f4f7',alignSelf:'flex-start'},bubbleLabel:{fontWeight:'700',color:'#315762'},choice:{borderWidth:1,borderColor:'#c7d9dc',padding:12,borderRadius:10},choiceSelected:{borderColor:'#087d7d',backgroundColor:'#e3f3f0'},error:{color:'#a63125',fontWeight:'600'}});
