'use strict';
const $=id=>document.getElementById(id);
const modal=$('modal');
$('close').onclick=()=>modal.close();
function showModal(title,text,src){
  $('modalTitle').textContent=title;
  $('fullText').textContent=text;
  $('large').hidden=!src;
  if(src){$('large').src=src;$('large').alt=title;}
  modal.showModal();
}
const slides=[
  ['매장 소개','사진, 주소, 영업시간을 확인합니다.','03-detail'],
  ['새로 등록된 매장','동네와 업종별로 찾아봅니다.','02-new'],
  ['지도 탐색','지도에서 주변 매장을 확인합니다.','04-map'],
  ['행사 일정','날짜와 종류별로 행사를 찾아봅니다.','05-events']
];
function intro(){
  $('intro').hidden=false;
  fetch('/api/partner/policy').then(r=>r.ok?r.json():null).then(policy=>{
    if(policy?.operator)$('operatorLabel').textContent='밤플 운영자 '+policy.operator;
  }).catch(()=>{});
  const rail=$('gallery');
  for(const [title,description,file] of slides){
    const img=new Image();img.src='/partner/assets/'+file+'.jpg';img.alt=title+' 실제 화면';
    const button=document.createElement('button');button.setAttribute('aria-label',title+' 화면 확대');
    button.append(img);button.onclick=()=>showModal(title+' · 시연용','',img.src);rail.append(button);
  }
  function index(){return Math.max(0,Math.min(slides.length-1,Math.round(rail.scrollLeft/rail.clientWidth)));}
  function sync(){const i=index();$('caption').textContent=slides[i][0];$('description').textContent=slides[i][1];
    $('count').textContent=(i+1)+' / '+slides.length;$('prev').disabled=i===0;$('next').disabled=i===slides.length-1;}
  rail.onscroll=sync;window.addEventListener('resize',sync);sync();
  $('prev').onclick=()=>rail.scrollTo({left:(index()-1)*rail.clientWidth});
  $('next').onclick=()=>rail.scrollTo({left:(index()+1)*rail.clientWidth});
}
const STORAGE='bampl.partner.attempt.v1';
let memory=null;
function readAttempt(){try{return JSON.parse(sessionStorage.getItem(STORAGE))||memory;}catch{return memory;}}
function saveAttempt(value){memory=value;try{sessionStorage.setItem(STORAGE,JSON.stringify(value));}catch{/* In-app private browsing. */}}
function randomSecret(){const bytes=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function seoul(iso){return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'long',timeStyle:'medium'}).format(new Date(iso));}
async function failure(r){const b=await r.json().catch(()=>({}));return b.message||(r.status===429?'잠시 후 다시 시도해 주세요.':'요청을 완료하지 못했습니다.');}
function copyArea(id,token){
  $('copyArea').hidden=false;
  $('download').onclick=async()=>{
    $('download').disabled=true;
    try{const r=await fetch('/api/partner/copies/'+id,{method:'POST',headers:{'X-Copy-Token':token},cache:'no-store'});
      if(!r.ok)throw Error(await failure(r));
      const blob=await r.blob(),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='BAMPL-'+id+'.pdf';document.body.append(a);a.click();a.remove();
      $('copyStatus').textContent='사본을 열거나 파일에 저장해 주세요.';setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(e){$('copyStatus').textContent=e.message+' 필요하면 문의처로 재발급을 요청해 주세요.';}
    finally{$('download').disabled=false;}
  };
}
function showSignedForm(attempt, openComposer=false){
  $('consent').hidden=true;$('done').hidden=false;$('receivedVenue').textContent=attempt.receipt.venue;
  $('receiptId').textContent=attempt.receipt.id;$('receivedAt').textContent=seoul(attempt.receipt.signedAt);
  const receipt=attempt.receipt;
  if(/^010[0-9]{8}$/.test(receipt.smsNumber)){
    const phone=receipt.smsNumber.replace(/^(010)([0-9]{4})([0-9]{4})$/,'$1-$2-$3');
    const message='[밤플 매장 등록 승인] '+receipt.venue+' / 접수번호 '+receipt.id+
      ' / 이 매장의 대표자 또는 위임받은 담당자로서 밤플 매장 등록을 승인합니다.';
    $('smsPhone').textContent=phone;$('smsMessage').textContent=message;
    const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    $('sendSms').href='sms:'+receipt.smsNumber+(apple?'&':'?')+'body='+encodeURIComponent(message);
    $('copySms').onclick=async()=>{
      try{await navigator.clipboard.writeText(message);$('smsStatus').textContent='문구를 복사했습니다.';}
      catch{$('smsStatus').textContent='위 문구를 길게 눌러 복사해 주세요.';}
    };
    $('smsApproval').hidden=false;
    if(openComposer)window.location.assign($('sendSms').href);
  }
  copyArea(attempt.receipt.id,attempt.copySecret);window.scrollTo(0,0);
}
async function form(){
  $('step').textContent='STEP 02 / 02';
  const fragment=new URLSearchParams(location.hash.slice(1)).get('copy');
  if(fragment){
    const match=/^([0-9a-f-]{36})\.([\w-]{43})$/.exec(fragment);
    if(match){saveAttempt({copy:[match[1],match[2]]});history.replaceState(null,'',location.pathname);copyArea(match[1],match[2]);return;}
  }
  let attempt=readAttempt();
  if(attempt?.copy){copyArea(...attempt.copy);return;}
  if(attempt?.receipt){showSignedForm(attempt);return;}
  if(attempt?.sent){
    try{
      const r=await fetch('/api/partner/recovery',{method:'POST',cache:'no-store',
        headers:{'X-Request-Key':attempt.key,'X-Copy-Token':attempt.copySecret}});
      if(r.ok){attempt.receipt=await r.json();saveAttempt(attempt);showSignedForm(attempt);return;}
    }catch{/* A retry uses the same request key. */}
  }
  $('consent').hidden=false;
  if(!attempt){attempt={key:randomSecret(),copySecret:randomSecret()};saveAttempt(attempt);}
  let policy,usingAddress=false,busy=false;
  const drafts=['',''];
  const checks=[];
  function validPlace(){
    const v=$('place').value.trim();if(usingAddress)return v.length>0&&v.length<=200;
    try{const u=new URL(v);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&u.pathname.length>1&&['naver.me','map.naver.com','m.map.naver.com','m.place.naver.com','pcmap.place.naver.com'].includes(u.hostname);}
    catch{return false;}
  }
  function sync(){
    const n=checks.filter(c=>c.checked).length;
    $('all').checked=n===3;$('all').indeterminate=n>0&&n<3;
    $('placeError').textContent=$('place').value&&!validPlace()?'지도 링크를 확인하거나 매장 주소로 입력해 주세요.':'';
    $('submit').disabled=busy||!policy?.open||n!==3||!validPlace()||!$('signer').value.trim()||!$('venue').value.trim();
  }
  async function load(){
    try{const r=await fetch('/api/partner/policy',{cache:'no-store'});if(!r.ok)throw Error(await failure(r));policy=await r.json();
      for(const el of document.querySelectorAll('.clause'))el.remove();checks.length=0;
      for(const c of policy.clauses){
        const row=document.createElement('div');row.className='row clause';
        const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';checks.push(box);const title=document.createElement('span');title.textContent=c.title;label.append(box,title);
        const btn=document.createElement('button');btn.type='button';btn.textContent='전문 보기';btn.setAttribute('aria-label',c.title+' 전문 보기');btn.onclick=()=>showModal(c.title,c.text);
        row.append(label,btn);$('choices').append(row);
      }
      $('signature').textContent=policy.signature;$('status').textContent=policy.open?'':'현재 실제 접수 준비 중입니다.';
      $('reloadPolicy').hidden=true;sync();
    }catch(e){$('status').textContent=e.message;$('reloadPolicy').hidden=false;}
  }
  $('reloadPolicy').onclick=load;
  $('entry').oninput=e=>{if(e.target!==$('all'))sync();};
  $('all').onchange=()=>{checks.forEach(c=>c.checked=$('all').checked);sync();};
  $('switcher').onclick=()=>{
    drafts[+usingAddress]=$('place').value;usingAddress=!usingAddress;
    $('placeLabel').textContent=usingAddress?'매장 주소':'네이버 지도 링크';
    $('place').type=usingAddress?'text':'url';$('place').maxLength=usingAddress?200:1000;
    $('place').placeholder=usingAddress?'매장을 찾을 수 있는 주소':'네이버 지도 공유 링크 붙여넣기';
    $('place').value=drafts[+usingAddress];$('switcher').textContent=usingAddress?'네이버 지도 링크 입력':'링크 대신 주소 입력';
    $('place').focus();sync();
  };
  $('entry').onsubmit=async ev=>{
    ev.preventDefault();if($('submit').disabled)return;busy=true;sync();$('status').textContent='서명 내용을 저장하고 문자 앱을 여는 중입니다.';
    try{const body={venue:$('venue').value,signer:$('signer').value,mapUrl:usingAddress?'':$('place').value,address:usingAddress?$('place').value:'',
      version:policy.version,content:checks[0].checked,authority:checks[1].checked,privacy:checks[2].checked,key:attempt.key,copySecret:attempt.copySecret};
      attempt.sent=true;saveAttempt(attempt);
      const r=await fetch('/api/partner/receipts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!r.ok){if(r.status===409){checks.forEach(c=>c.checked=false);$('reloadPolicy').hidden=false;}throw Error(await failure(r));}
      attempt.receipt=await r.json();saveAttempt(attempt);showSignedForm(attempt,true);
    }catch(e){$('status').textContent=e.message+' 입력 내용을 확인하고 다시 시도해 주세요.';}
    finally{busy=false;sync();}
  };await load();
}
if(location.pathname==='/partner/consent')form();else intro();
