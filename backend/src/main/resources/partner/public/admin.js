'use strict';
const $=id=>document.getElementById(id);
const labels={PENDING:'승인 문자 확인 대기',HOLD:'보류',VERIFIED:'권한 확인 완료',REGISTERED:'등록 완료',REJECTED:'반려',WITHDRAWN:'철회',EXPIRED:'미확인 만료'};
const verbs={NOTE:'메모 저장',HOLD:'보류',VERIFY:'승인 확인 완료',REGISTER:'매장 공개',REJECT:'반려·종결',WITHDRAW:'철회·비공개',KEEP:'근거와 만료일 저장',RELEASE:'예외 보존 해제',COPY:'사본 링크 재발급',SUBMITTED:'동의 접수'};
const t=iso=>new Date(iso).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
const day=iso=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso));
let access='',cache,active,detail,busy=false;
function lock(){
  access='';cache=null;active=null;detail=null;
  for(const id of ['rows','history','summary','snapshot','title','result','copyLink','stats'])$(id).replaceChildren();
  for(const id of ['password','channelSource','approval','materials','address','description','note','venueId','latitude','longitude','until','query','date'])$(id).value='';
  $('panel').hidden=true;$('detail').hidden=true;$('gate').hidden=false;
}
$('logout').onclick=()=>{lock();sessionStorage.setItem('bampl.partner.locked','yes');location.reload();};
async function request(path,options={}){
  const response=await fetch('/api/admin/partner'+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+access,...options.headers}});
  if(!response.ok){if([401,403].includes(response.status))lock();const e=await response.json().catch(()=>({}));throw Error(e.message||'운영자 권한 또는 접수 상태를 확인해 주세요.');}return response;
}
function report(e){($('gate').hidden?($('detail').hidden?$('listStatus'):$('result')):$('gateStatus')).textContent=e.message;}
$('loginForm').onsubmit=async e=>{
  e.preventDefault();
  try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('password').value})});
    $('password').value='';if(!r.ok)throw Error('로그인 정보를 확인해 주세요.');access=(await r.json()).accessToken;await list();}
  catch(e){report(e);}
};
function button(label,fn,parent){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=async()=>{try{await fn();}catch(e){report(e);}};parent.append(b);return b;
}
for(const [k,v] of Object.entries(labels))$('filter').add(new Option(v,k));
function drawRows(){
  const q=$('query').value.trim(),d=$('date').value,f=$('filter').value;
  $('rows').replaceChildren();
  for(const row of cache.rows){
    if((q&&!row.venue.includes(q))||(d&&d!==day(row.created_at))||(f&&f!==row.status))continue;
    const b=button(row.venue+' · '+labels[row.status]+'\n'+row.signer+' · '+(row.address||row.map_url)+' · '+t(row.created_at),
      ()=>openItem(row.id),$('rows'));b.className='record';
  }
  if(!$('rows').childElementCount)$('rows').textContent='표시할 접수가 없습니다. 파기된 건은 집계에만 포함됩니다.';
}
async function list(){
  cache=await(await request('')).json();$('gate').hidden=true;$('panel').hidden=false;$('detail').hidden=true;
  $('stats').textContent='등록 목표 '+(cache.counts.REGISTERED||0)+' / 10곳 · 전체 접수 '+Object.values(cache.counts).reduce((n,v)=>n+v,0)+'건\n'+Object.keys(labels).map(k=>labels[k]+' '+(cache.counts[k]||0)).join(' · ');
  $('neighborhood').replaceChildren(...cache.neighborhoods.map(n=>new Option(n.name,n.id)));
  $('listStatus').textContent='';drawRows();
}
for(const id of ['query','date','filter'])$(id).oninput=drawRows;
$('back').onclick=()=>list().catch(report);
async function openItem(id){
  detail=await(await request('/'+id)).json();active=id;
  const e=detail.original.evidence,w=detail.work;
  $('panel').hidden=true;$('detail').hidden=false;$('title').textContent=e.venue;
  $('summary').textContent=labels[w.status]+' · '+e.signer+' · '+t(e.signedAt)+' · '+(e.address||e.mapUrl)+' · '+id;
  if(e.mapUrl){const a=document.createElement('a');a.href=e.mapUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent=' 네이버 지도 열기 ↗';$('summary').append(a);}
  if(w.keep_until)$('summary').append(document.createTextNode(' · 예외 보존 '+t(w.keep_until)+' / '+w.keep_reason));
  $('snapshot').textContent=e.policy.clauses.map(c=>'[동의] '+c.title+'\n'+c.text).join('\n\n')+'\n\n'+e.policy.signature+'\n원본 검증값 '+detail.original.digest;
  $('history').replaceChildren(...detail.history.map(h=>{const p=document.createElement('p');p.textContent=t(h.happened_at)+' · '+(verbs[h.action]||h.action)+' · '+(h.actor?'운영자 #'+h.actor:'제출자')+' · '+h.details;return p;}));
  for(const k of ['note','channelSource','approval','materials','venueId','latitude','longitude','description','until'])$(k).value='';
  $('authorityMatched').checked=false;
  $('address').value=e.address;$('verifyFields').hidden=!['PENDING','HOLD'].includes(w.status);$('venueFields').hidden=w.status!=='VERIFIED';
  $('files').replaceChildren();for(const format of ['pdf','png','jpg'])button(format.toUpperCase()+' 저장',()=>download(format),$('files'));
  $('actions').replaceChildren();$('keeps').replaceChildren();
  let actions=['NOTE'];if(['PENDING','HOLD'].includes(w.status))actions.push('HOLD','VERIFY','REJECT');
  if(w.status==='VERIFIED')actions.push('REGISTER','REJECT');
  if(!['WITHDRAWN','REJECTED'].includes(w.status))actions.push('COPY','WITHDRAW');
  for(const action of actions)button(verbs[action],()=>change(action),$('actions'));
  for(const action of ['KEEP','RELEASE'])button(verbs[action],()=>change(action),$('keeps'));
  $('result').textContent='';$('copyLink').replaceChildren();scrollTo(0,0);
}
async function download(format){
  const r=await request('/'+active+'/files/'+format);const url=URL.createObjectURL(await r.blob());
  const a=document.createElement('a');a.href=url;a.download='bampl-'+active+(format==='pdf'?'.pdf':'-'+format+'.zip');a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function change(action){
  if(busy)return;
  if(action==='VERIFY'&&(!$('channelSource').value.trim()||!$('approval').value.trim()||!$('materials').value.trim()||!$('authorityMatched').checked)){
    $('result').textContent='공식 연락처 출처, 승인 답장과 자료를 기록하고 권한 확인란을 선택해 주세요.';
    $('verifyFields').scrollIntoView({block:'start'});return;
  }
  if(['WITHDRAW','REJECT','REGISTER','RELEASE'].includes(action)&&!confirm(verbs[action]+' 처리를 진행할까요? 종료된 접수는 별도 보존 근거가 없으면 개인 기록과 사본이 파기됩니다.'))return;
  busy=true;try{
    const num=id=>$(id).value===''?null:Number($(id).value);
    const body={action,channelSource:$('channelSource').value,authorityMatched:$('authorityMatched').checked,note:$('note').value,approval:$('approval').value,materials:$('materials').value,
      until:$('until').value?$('until').value+':00+09:00':null,venueId:num('venueId'),category:$('category').value,
      neighborhoodId:num('neighborhood'),address:$('address').value,latitude:num('latitude'),longitude:num('longitude'),description:$('description').value};
    const result=await(await request('/'+active,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
    if(result.fragment){
      $('copyLink').replaceChildren();const input=document.createElement('input');input.readOnly=true;input.value=location.origin+'/partner/consent#'+result.fragment;
      input.setAttribute('aria-label','24시간 사본 주소');$('copyLink').append(input);input.select();$('result').textContent='매장 측에만 전달할 24시간 유효 주소입니다.';
    }else if(['WITHDRAWN','REJECTED'].includes(result.status)){await list();$('listStatus').textContent='처리했습니다.';}
    else{await openItem(active);$('result').textContent='저장했습니다.';}
  }finally{busy=false;}
}
access=window.partnerSession||'';delete window.partnerSession;
if(access)list().catch(report);
