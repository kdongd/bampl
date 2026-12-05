'use strict';
(async function operatorLogin(){
  const form=document.getElementById('loginForm');
  const status=document.getElementById('gateStatus');
  async function showScreen(token){
    const response=await fetch('/api/admin/partner/screen',{
      headers:{Authorization:'Bearer '+token},cache:'no-store'
    });
    if(!response.ok)throw Error('밤플 운영자 계정으로 로그인해 주세요.');
    const screen=new DOMParser().parseFromString(await response.text(),'text/html');
    window.partnerSession=token;
    document.body.replaceWith(screen.body);
    const script=document.createElement('script');
    script.src='/partner/assets/admin.js';
    document.head.append(script);
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    const password=document.getElementById('password');
    const button=form.querySelector('button');
    button.disabled=true;
    try{
      const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:document.getElementById('email').value,password:password.value})});
      password.value='';
      if(!response.ok)throw Error('로그인 정보를 확인해 주세요.');
      sessionStorage.removeItem('bampl.partner.locked');
      await showScreen((await response.json()).accessToken);
    }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
  };
  try{
    const existing=JSON.parse(localStorage.getItem('bampl.tokens'))?.accessToken;
    if(existing&&!sessionStorage.getItem('bampl.partner.locked'))await showScreen(existing);
  }catch(error){status.textContent='운영자 계정으로 다시 로그인해 주세요.';}
})();
