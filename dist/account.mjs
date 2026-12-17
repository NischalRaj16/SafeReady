const copy={
  en:{title:'Your account',offline:'Accounts are not connected yet. Emergency guidance is available now.',guest:'Use the safety guide without signing in.',signed:'Signed in as',signout:'Sign out',email:'Email address',password:'Password',code:'Email verification code',newpass:'New password',login:'Sign in',signup:'Create account',verify:'Verify email',resend:'Resend verification email',forgot:'Forgot password?',recover:'Send recovery code',resetVerify:'Verify recovery code',reset:'Set new password',back:'Back to sign in',wait:'Please wait…',signupSent:'If the address can receive a new account, a confirmation email has been sent. Copy the confirmation link from the email and paste it below. If your email contains a numeric code, you can enter that instead.',resent:'If the address is eligible, a verification email has been sent.',recoverSent:'If an account exists, a recovery email has been sent. Enter its code below if the email contains one.',resetDone:'Your password was updated. Sign in with your new password.',invalid:'Check your email, password or code and try again.',passwordHelp:'Use 10 to 128 characters for a new password.',rate:'Too many attempts. Please wait and try again.',failed:'Account service unavailable. Check your connection and try again.',signedOut:'Signed out.',verificationOff:'Account verification is not configured. Contact the app administrator.'},
  zh:{title:'帳戶',offline:'帳戶服務尚未連接。您仍可使用緊急指南。',guest:'不登入也能使用安全指南。',signed:'登入帳戶',signout:'登出',email:'電子郵件',password:'密碼',code:'電子郵件驗證碼',newpass:'新密碼',login:'登入',signup:'建立帳戶',verify:'驗證電子郵件',resend:'重新傳送驗證碼',forgot:'忘記密碼？',recover:'傳送密碼重設驗證碼',resetVerify:'驗證重設碼',reset:'設定新密碼',back:'返回登入',wait:'請稍候…',signupSent:'若此郵件可建立帳戶，驗證碼已寄出。請輸入郵件中的驗證碼。',resent:'若符合條件，驗證碼已寄出。',recoverSent:'若帳戶存在，重設碼已寄出，請在下方輸入。',resetDone:'密碼已更新，請使用新密碼登入。',invalid:'請檢查郵件、密碼或驗證碼後重試。',passwordHelp:'新密碼須為 10 至 128 個字元。',rate:'嘗試次數過多，請稍後重試。',failed:'帳戶服務無法使用，請檢查網路後重試。',signedOut:'已登出。',verificationOff:'帳戶驗證尚未設定，請聯絡管理員。'},
  vi:{title:'Tài khoản',offline:'Dịch vụ tài khoản chưa được kết nối. Bạn vẫn có thể xem hướng dẫn khẩn cấp.',guest:'Bạn có thể dùng hướng dẫn an toàn mà không cần đăng nhập.',signed:'Đã đăng nhập',signout:'Đăng xuất',email:'Địa chỉ email',password:'Mật khẩu',code:'Mã xác minh qua email',newpass:'Mật khẩu mới',login:'Đăng nhập',signup:'Tạo tài khoản',verify:'Xác minh email',resend:'Gửi lại mã xác minh',forgot:'Quên mật khẩu?',recover:'Gửi mã khôi phục',resetVerify:'Xác minh mã khôi phục',reset:'Đặt mật khẩu mới',back:'Quay lại đăng nhập',wait:'Vui lòng đợi…',signupSent:'Nếu địa chỉ đủ điều kiện tạo tài khoản, mã xác minh đã được gửi. Hãy nhập mã trong email.',resent:'Nếu địa chỉ đủ điều kiện, mã xác minh đã được gửi.',recoverSent:'Nếu tài khoản tồn tại, mã khôi phục đã được gửi. Hãy nhập mã bên dưới.',resetDone:'Mật khẩu đã được cập nhật. Hãy đăng nhập bằng mật khẩu mới.',invalid:'Kiểm tra email, mật khẩu hoặc mã rồi thử lại.',passwordHelp:'Mật khẩu mới gồm 10 đến 128 ký tự.',rate:'Quá nhiều lần thử. Hãy đợi rồi thử lại.',failed:'Dịch vụ tài khoản không khả dụng. Hãy kiểm tra kết nối và thử lại.',signedOut:'Đã đăng xuất.',verificationOff:'Xác minh tài khoản chưa được cấu hình. Hãy liên hệ quản trị viên.'}
};
export function mountAccount(el,lang='en') {
  const t=copy[lang]||copy.en,controller=new AbortController();
  if(lang==='en'){
    t.code='Verification code or email link';
    t.recover='Send recovery email';t.resetVerify='Verify recovery email';
    t.recoverSent='If an account exists, a recovery email has been sent. Copy the reset link from that email and paste it below, or enter its code if one is included.';
  } else if(lang==='zh'){
    t.code='驗證碼或郵件連結';t.recover='傳送重設密碼郵件';t.resetVerify='驗證重設郵件';
    t.signupSent='若此郵件可建立帳戶，確認郵件已寄出。請點擊郵件中的確認連結後返回登入；若郵件含有數字驗證碼，也可在下方輸入。';
    t.resent='若符合條件，確認郵件已寄出。';
    t.recoverSent='若帳戶存在，重設郵件已寄出。請複製郵件中的重設連結並貼在下方；若郵件含有驗證碼，也可輸入驗證碼。';
  } else if(lang==='vi'){
    t.code='Mã xác minh hoặc liên kết trong email';t.recover='Gửi email khôi phục';t.resetVerify='Xác minh email khôi phục';
    t.signupSent='Nếu địa chỉ đủ điều kiện, email xác nhận đã được gửi. Mở liên kết xác nhận rồi quay lại đăng nhập, hoặc nhập mã số bên dưới nếu email có mã.';
    t.resent='Nếu địa chỉ đủ điều kiện, email xác minh đã được gửi.';
    t.recoverSent='Nếu tài khoản tồn tại, email khôi phục đã được gửi. Sao chép liên kết đặt lại từ email và dán bên dưới, hoặc nhập mã số nếu email có mã.';
  }
  let mode='login',email='',busy=false;
  const form=document.createElement('section');form.className='card stack';
  const heading=document.createElement('h2');heading.textContent=t.title;
  const content=document.createElement('form');content.className='stack';
  content.addEventListener('submit',event=>{event.preventDefault();content.querySelector('.btn-primary')?.click();});
  const status=document.createElement('p');status.setAttribute('role','status');
  const guest=document.createElement('p');guest.className='hint';guest.textContent=t.guest;
  form.append(heading,guest,content,status);el.replaceChildren(form);
  function input(label,type,autocomplete) {
    const wrapper=document.createElement('label');wrapper.className='stack';wrapper.textContent=label;
    const field=document.createElement('input');field.type=type;field.className='field';field.autocomplete=autocomplete;field.required=true;
    if(type==='email'){field.maxLength=254;field.value=email;}
    if(type==='password'){field.maxLength=128;}
    if(autocomplete==='one-time-code'){field.maxLength=4096;}
    wrapper.append(field);content.append(wrapper);return field;
  }
  function button(text,fn,primary=false) {
    const b=document.createElement('button');b.type='button';b.className=primary?'btn btn-primary':'btn';b.textContent=text;b.onclick=fn;content.append(b);return b;
  }
  async function call(action,payload={}) {
    if(busy)return null;
    if(!content.reportValidity())return null;
    busy=true;status.textContent=t.wait;content.querySelectorAll('button').forEach(b=>b.disabled=true);
    try {
      const response=await fetch('/api/account/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
      const result=await response.json();
      if(!response.ok){status.textContent=result.error==='rate_limit'?t.rate:result.error==='password'?t.passwordHelp:result.error==='verification_disabled'?t.verificationOff:response.status===400||response.status===401?t.invalid:t.failed;return null;}
      status.textContent='';return result;
    } catch {if(!controller.signal.aborted)status.textContent=t.failed;return null;}
    finally {busy=false;content.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  function show(next,notice='') {
    mode=next;content.replaceChildren();status.textContent=notice;
    if(mode==='signed') {
      const p=document.createElement('p');p.textContent=t.signed+' '+email;content.append(p);
      button(t.signout,async()=>{if(await call('logout')){email='';show('login',t.signedOut);}},true);return;
    }
    let address,pass,code;
    if(mode!=='reset')address=input(t.email,'email','email');
    if(['login','signup','reset'].includes(mode))pass=input(mode==='reset'?t.newpass:t.password,'password',mode==='login'?'current-password':'new-password');
    if(['verify','recovery-code'].includes(mode))code=input(t.code,'text','one-time-code');
    if(['signup','reset'].includes(mode)){const hint=document.createElement('p');hint.className='hint';hint.textContent=t.passwordHelp;content.append(hint);}
    const collect=()=>{email=address?.value.trim()||email;return {email,password:pass?.value,code:code?.value};};
    if(mode==='login') {
      button(t.login,async()=>{const result=await call('login',collect());if(result)show('signed');},true);
      button(t.signup,()=>{collect();show('signup');});
      button(t.forgot,()=>{collect();show('recover');});
      button(t.verify,()=>{collect();show('verify');});
    } else if(mode==='signup') {
      button(t.signup,async()=>{if(await call('signup',collect()))show('verify',t.signupSent);},true);
    } else if(mode==='verify') {
      button(t.verify,async()=>{if(await call('verify',collect()))show('signed');},true);
      button(t.resend,async()=>{if(await call('resend',collect()))status.textContent=t.resent;});
    } else if(mode==='recover') {
      button(t.recover,async()=>{if(await call('recover',collect()))show('recovery-code',t.recoverSent);},true);
    } else if(mode==='recovery-code') {
      button(t.resetVerify,async()=>{const data=collect();data.kind='recovery';if(await call('verify',data))show('reset');},true);
      button(t.recover,async()=>{if(await call('recover',collect()))status.textContent=t.recoverSent;});
    } else if(mode==='reset') {
      button(t.reset,async()=>{if(await call('reset',collect()))show('login',t.resetDone);},true);
    }
    if(mode!=='login')button(t.back,()=>{collect();show('login');});
  }
  function showSetup() {
    content.replaceChildren();
    const intro=document.createElement('p');
    intro.textContent=lang==='zh'?'連接 Supabase 專案後即可註冊和驗證電子郵件。請使用公開的 publishable 或 anon 金鑰。':lang==='vi'?'Kết nối dự án Supabase để tạo tài khoản và xác minh email. Chỉ dùng khóa publishable hoặc anon công khai.':'Connect a Supabase project to enable account registration and email verification. Use its public publishable or anon key.';
    const link=document.createElement('a');link.href='https://supabase.com/dashboard';link.target='_blank';link.rel='noopener noreferrer';link.textContent=lang==='zh'?'開啟 Supabase':'Open Supabase';content.append(intro,link);
    const url=input(lang==='zh'?'Supabase 專案網址':lang==='vi'?'URL dự án Supabase':'Supabase project URL','url','off');
    url.placeholder='https://your-project.supabase.co';
    const key=input(lang==='zh'?'公開金鑰（publishable 或 anon）':lang==='vi'?'Khóa công khai (publishable hoặc anon)':'Public publishable or anon key','text','off');
    key.maxLength=4096;
    const hint=document.createElement('p');hint.className='hint';
    hint.textContent=lang==='zh'?'請勿輸入 secret 或 service-role 金鑰。請在 Supabase 開啟電子郵件確認，並設定郵件使用數字驗證碼。':lang==='vi'?'Không nhập khóa secret hoặc service-role. Bật xác nhận email và cấu hình email gửi mã số.':'Do not enter a secret or service-role key. Enable email confirmation and configure the emails to include a numeric verification code.';
    content.append(hint);
    button(lang==='zh'?'連接帳戶服務':lang==='vi'?'Kết nối dịch vụ tài khoản':'Connect account service',async()=>{
      if(await call('setup',{url:url.value.trim(),key:key.value.trim()})){key.value='';show('login');}
    },true);
  }
  async function initialize() {
    try{
      const response=await fetch('/api/account/status',{cache:'no-store',signal:controller.signal});
      if(!response.ok){const data=await response.json();if(data.error==='not_configured'){status.textContent=t.offline;showSetup();}else status.textContent=t.failed;return;}
      const result=await response.json();email=result.email||'';show(result.signedIn?'signed':'login');
    }catch{if(!controller.signal.aborted)status.textContent=t.offline;}
  }
  initialize();
  return ()=>controller.abort();
}
