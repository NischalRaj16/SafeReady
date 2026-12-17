import { randomBytes } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';

// The publishable key identifies a project. Never use a service-role or secret key.
export function authConfig(env=process.env) {
  const raw=env.SAFEREADY_AUTH_URL || '', key=env.SAFEREADY_AUTH_PUBLISHABLE_KEY || '';
  try {
    const url=new URL(raw);
    if(url.protocol!=='https:' || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) ||
       url.pathname!=='/' || url.search || url.hash || url.username || url.password ||
       !key || key.startsWith('sb_secret_') || key.length>4096) return null;
    if(key.split('.').length===3) {
      const payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8'));
      if(payload.role!=='anon')return null;
    } else if(!key.startsWith('sb_publishable_'))return null;
    return {origin:url.origin,key};
  } catch {return null;}
}

export function createAuthHandler({env=process.env,fetcher=fetch,now=Date.now,configFile}={}) {
  const sessions=new Map(),attempts=new Map();
  const cookieName='safeready_session';
  const ttl=30*60*1000;
  const send=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data));return true;};
  const cookie=id=>cookieName+'='+id+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800';
  async function provider(config,path,body,token,method='POST') {
    const response=await fetcher(config.origin+'/auth/v1/'+path,{
      method,headers:{apikey:config.key,Authorization:'Bearer '+(token||config.key),'Content-Type':'application/json'},
      body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)
    });
    let data={};try{data=await response.json();}catch{}
    return {ok:response.ok,status:response.status,data};
  }
  function createSession(result,kind='normal',expectedEmail='') {
    const d=result.data,user=d.user;
    if(!result.ok || !d.access_token || !user?.email || !user.email_confirmed_at ||
       user.email.toLowerCase()!==expectedEmail.toLowerCase())return null;
    const id=randomBytes(32).toString('hex');
    sessions.set(id,{access:d.access_token,email:user.email,userId:typeof user.id==='string'?user.id:null,expires:now()+Math.min((Number(d.expires_in)||3600)*1000,ttl),kind});
    return id;
  }
  async function getConfig(){
    const configured=authConfig(env);if(configured)return configured;
    if(!configFile)return null;
    try{return authConfig(JSON.parse(await readFile(configFile,'utf8')));}catch{return null;}
  }
  const handleAuth = async function(req,res) {
    const path=req.url.split('?')[0];
    if(!path.startsWith('/api/account/'))return false;
    for(const [key,value] of sessions)if(value.expires<=now())sessions.delete(key);
    for(const [key,value] of attempts)if(!value.some(time=>now()-time<60000))attempts.delete(key);
    const action=path.slice('/api/account/'.length);
    if(!['status','setup','signup','verify','login','resend','recover','reset','logout'].includes(action))return send(res,404,{error:'unavailable'});
    if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host && req.headers.origin!=='https://'+req.headers.host)return send(res,403,{error:'forbidden'});
    if(req.headers['sec-fetch-site']==='cross-site')return send(res,403,{error:'forbidden'});
    const config=await getConfig();
    if(action==='setup') {
      if(req.method!=='POST')return send(res,405,{error:'method'},{Allow:'POST'});
      if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'content_type'});
      if(config || !configFile)return send(res,409,{error:'already_configured'});
      let raw='';try{for await(const chunk of req){raw+=chunk;if(raw.length>6000)return send(res,413,{error:'too_large'});}}catch{return send(res,400,{error:'invalid'});}
      let value;try{value=JSON.parse(raw);}catch{return send(res,400,{error:'invalid'});}
      const settings={SAFEREADY_AUTH_URL:value?.url,SAFEREADY_AUTH_PUBLISHABLE_KEY:value?.key};
      if(!authConfig(settings))return send(res,400,{error:'invalid'});
      try{await writeFile(configFile,JSON.stringify(settings,null,2)+'\n',{flag:'wx',mode:0o600});}
      catch(error){return send(res,error.code==='EEXIST'?409:503,{error:'provider'});}
      return send(res,200,{ok:true});
    }
    if(!config)return send(res,503,{error:'not_configured'});
    const id=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    let session=id && sessions.get(id);
    if(session && session.expires<=now()){sessions.delete(id);session=null;}
    if(action==='status') {
      if(req.method!=='GET')return send(res,405,{error:'method'},{Allow:'GET'});
      return send(res,200,{configured:true,signedIn:Boolean(session?.kind==='normal'),email:session?.kind==='normal'?session.email:null});
    }
    if(req.method!=='POST')return send(res,405,{error:'method'},{Allow:'POST'});
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'content_type'});
    if(action==='logout') {
      if(id)sessions.delete(id);
      return send(res,200,{ok:true},{'Set-Cookie':cookie('')});
    }
    const key=req.socket.remoteAddress||'local', recent=(attempts.get(key)||[]).filter(x=>now()-x<60000);
    if(recent.length>=20)return send(res,429,{error:'rate_limit'});
    recent.push(now());attempts.set(key,recent);
    let raw='';
    try{for await(const chunk of req){raw+=chunk;if(raw.length>12000)return send(res,413,{error:'too_large'});}}catch{return send(res,400,{error:'invalid'});}
    let input;try{input=JSON.parse(raw);}catch{return send(res,400,{error:'invalid'});}
    if(!input||typeof input!=='object'||Array.isArray(input))return send(res,400,{error:'invalid'});
    const email=typeof input.email==='string'?input.email.trim():'';
    const validEmail=email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const password=typeof input.password==='string'?input.password:'';
    const validPassword=password.length>=10 && password.length<=128;
    try {
      if(['signup','login','verify','resend','recover'].includes(action)&&!validEmail)return send(res,400,{error:'invalid'});
      if((['signup','reset'].includes(action)&&!validPassword) || (action==='login'&&(!password||password.length>128)))return send(res,400,{error:'password'});
      if(action==='signup') {
        const result=await provider(config,'signup',{email,password});
        if(result.status===429)return send(res,429,{error:'rate_limit'});
        if(!result.ok)return send(res,503,{error:'provider'});
        // Confirmation must be enabled by the operator. A session here means it is not.
        if(result.data.access_token)return send(res,503,{error:'verification_disabled'});
        return send(res,200,{ok:true});
      }
      if(action==='resend' || action==='recover') {
        const result=await provider(config,action==='resend'?'resend':'recover',action==='resend'?{type:'signup',email}:{email});
        if(result.status===429)return send(res,429,{error:'rate_limit'});
        if(result.status>=500)return send(res,503,{error:'provider'});
        return send(res,200,{ok:true});
      }
      if(action==='login'||action==='verify') {
        const kind=input.kind==='recovery'?'recovery':'normal';
        let verification;
        if(action==='verify') {
          const entered=String(input.code||'').trim();
          if(/^\d{6,8}$/.test(entered))verification={email,token:entered,type:kind==='recovery'?'recovery':'email'};
          else {
            try {
              const link=new URL(entered),token=link.searchParams.get('token'),type=link.searchParams.get('type');
              if(link.origin!==config.origin || link.pathname!=='/auth/v1/verify' ||
                 type!==(kind==='recovery'?'recovery':'signup') || !/^[a-f0-9]{64}$/i.test(token||''))return send(res,400,{error:'invalid'});
              verification={token_hash:token,type};
            } catch {return send(res,400,{error:'invalid'});}
          }
        }
        const result=action==='login'?await provider(config,'token?grant_type=password',{email,password}):
          await provider(config,'verify',verification);
        if(result.status===429)return send(res,429,{error:'rate_limit'});
        const sessionId=createSession(result,action==='login'?'normal':kind,email);
        if(!sessionId)return send(res,result.status>=500?503:401,{error:'credentials'});
        if(id)sessions.delete(id);
        return send(res,200,{ok:true,recovery:kind==='recovery'&&action==='verify'},{'Set-Cookie':cookie(sessionId)});
      }
      if(action==='reset') {
        if(!session || session.kind!=='recovery')return send(res,401,{error:'credentials'});
        const result=await provider(config,'user',{password},session.access,'PUT');
        sessions.delete(id);
        if(!result.ok)return send(res,503,{error:'provider'},{'Set-Cookie':cookie('')});
        return send(res,200,{ok:true},{'Set-Cookie':cookie('')});
      }
    } catch {return send(res,503,{error:'provider'});}
    return send(res,404,{error:'unavailable'});
  };
  handleAuth.getVerifiedIdentity=req=>{
    const id=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    const session=id&&sessions.get(id);
    return session?.kind==='normal'&&session.expires>now()&&typeof session.userId==='string'&&session.userId.length<=128?{userId:session.userId}:null;
  };
  handleAuth.getVerifiedMobileIdentity=async req=>{
    const authorization=req.headers.authorization||'';
    if(!/^Bearer [A-Za-z0-9._~-]{20,8192}$/.test(authorization))return null;
    const config=await getConfig();
    if(!config)return null;
    try{
      const result=await provider(config,'user',undefined,authorization.slice(7),'GET');
      const user=result.data;
      return result.ok&&typeof user.id==='string'&&user.id.length<=128&&user.email_confirmed_at?{userId:user.id}:null;
    }catch{return null;}
  };
  return handleAuth;
}
