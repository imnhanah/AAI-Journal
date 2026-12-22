import {isEnrollment,performEnrollment} from './enrollment.js';
// No credentials, PINs, OTPs or request bodies are logged by this gateway.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FIELDS={
 admin_enrollment_status:[],admin_enrollment_begin:[],admin_enrollment_verify:['ticket_id','totp_code'],admin_enrollment_complete:['ticket_id','pin'],admin_enrollment_cancel:['ticket_id'],
 admin_lock:[],admin_unlock:['pin','totp_code'],admin_change_pin:['current_pin','new_pin'],
 admin_backup_codes_enable:['pin'],admin_backup_codes_disable:['pin','code'],
 admin_list_members:['search','filter','after','page_size'],
 admin_update_member:['user_id','plan','journal_sync','image_access','features','goals_allowed','aai_allowed','live_sync_allowed','multiple_accounts_allowed','account_limit','apply_plan_defaults','expected_revision','pin'],
 admin_set_status:['user_id','action','reason','expected_revision','pin'],
 admin_send_announcement:['title','body','audience','pin'],
 admin_list_announcements:['after','page_size'],admin_list_log:['category','search','before_id','page_size'],
};
export function sessionClaims(token,userId){
 try{
  const middle=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const c=JSON.parse(atob(middle));
  // Call only AFTER Auth getUser has verified this exact bearer token.
  if(c.sub!==userId||c.role!=='authenticated'||!UUID.test(c.session_id)||!Number.isFinite(c.exp)||c.exp*1000<=Date.now())return null;
  return c;
 }catch{return null;}
}
export function prepare(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||!Object.hasOwn(FIELDS,input.operation))return null;
 const payload=Object.fromEntries(FIELDS[input.operation].filter(k=>Object.hasOwn(input,k)).map(k=>[k,input[k]]));
 if(input.request_id!=null&&!UUID.test(input.request_id))return null;
 if(Object.hasOwn(payload,'goals_allowed')&&typeof payload.goals_allowed!=='boolean')return null;
 if(Object.hasOwn(payload,'aai_allowed')&&typeof payload.aai_allowed!=='boolean')return null;
 if(Object.hasOwn(payload,'live_sync_allowed')&&typeof payload.live_sync_allowed!=='boolean')return null;
 payload.request_id=input.request_id||crypto.randomUUID();
 return {operation:input.operation,payload};
}
export function httpStatus(result){
 if(result?.ok===true)return 200;
 if(['stale','enrollment_expired','enrollment_replayed','already_configured','enrollment_in_progress','authenticator_code_used'].includes(result?.error))return 409;
 if(result?.error==='enrollment_rate_limited')return 429;
 if(result?.error==='reauthentication_required')return 401;
 if(result?.error==='locked')return 429;
 if(result?.error==='auth_unavailable')return 503;
 if(['not_allowed','office_locked','session_unavailable'].includes(result?.error))return 403;
 return 400;
}
export async function perform({input,token,userClient,serviceClient,digestCode}){
 const request=prepare(input);if(!request)return {status:400,body:{ok:false,error:'invalid_request'}};
 const {data,error}=await userClient.auth.getUser(token);
 if(error||!data?.user)return {status:401,body:{ok:false,error:'authentication_required'}};
 const claims=sessionClaims(token,data.user.id);if(!claims)return {status:401,body:{ok:false,error:'authentication_required'}};
 const dispatch=async(action,payload)=>{
  const r=await serviceClient.rpc('tj_office_dispatch',{actor:data.user.id,auth_session:claims.session_id,action,payload});
  if(r.error||!r.data||typeof r.data.ok!=='boolean')throw new Error('Office unavailable');
  return r.data;
 };
 if(isEnrollment(request.operation)){
  const enrollmentDispatch=async(action,payload={})=>{
   const r=await serviceClient.rpc('tj_office_enrollment',{actor:data.user.id,auth_session:claims.session_id,action,payload});
   if(r.error||!r.data||typeof r.data.ok!=='boolean')throw new Error('Office unavailable');
   return r.data;
  };
  const result=await performEnrollment({operation:request.operation,payload:request.payload,dispatch:enrollmentDispatch,mfa:userClient.auth.mfa,claims,sessionClaims,userId:data.user.id,digestCode});
  return {status:httpStatus(result),body:result};
 }
 let result;
 if(request.operation==='admin_unlock'){
  const {pin,totp_code,request_id}=request.payload;
  result=await dispatch('begin_unlock',{pin,request_id});
  if(result.ok){
   const {data:factors,error:factorError}=await userClient.auth.mfa.listFactors();
   const bound=await serviceClient.rpc('tj_office_enrollment',{actor:data.user.id,auth_session:claims.session_id,action:'status',payload:{}});
   const factor=!bound.error&&bound.data?.ok&&bound.data.configured&&factors?.totp?.find(f=>f.status==='verified'&&f.id===bound.data.factor_id);
   if(factorError||!factor)result={ok:false,error:'not_configured'};
   else if(typeof totp_code!=='string'||!/^\d{6}$/.test(totp_code))result=await dispatch('wrong_code',{request_id});
   else{
    const verified=await userClient.auth.mfa.challengeAndVerify({factorId:factor.id,code:totp_code});
    const upgraded=verified.data?.access_token&&sessionClaims(verified.data.access_token,data.user.id);
    if(verified.error&&(verified.error.status>=500||verified.error.status===429))result={ok:false,error:'auth_unavailable'};
    else if(verified.error||!upgraded||upgraded.aal!=='aal2'||upgraded.session_id!==claims.session_id)result=await dispatch('wrong_code',{request_id});
    else result=await dispatch('admin_unlock',{pin,request_id,mfa_verified:true,mfa_factor_id:factor.id,code_digest:await digestCode(data.user.id,factor.id,totp_code)});
   }
  }
 }else result=await dispatch(request.operation,request.payload);
 if(request.operation==='admin_list_members'&&result.ok)result={...result,goals_permission_supported:Array.isArray(result.rows)&&result.rows.every(row=>typeof row.goals_allowed==='boolean'),aai_permission_supported:Array.isArray(result.rows)&&result.rows.every(row=>typeof row.aai_allowed==='boolean'),live_sync_permission_supported:Array.isArray(result.rows)&&result.rows.every(row=>typeof row.live_sync_allowed==='boolean')};
 if(['admin_update_member','admin_set_status'].includes(request.operation)&&result.ok)result={...result,goals_permission_supported:typeof result.member?.goals_allowed==='boolean',aai_permission_supported:typeof result.member?.aai_allowed==='boolean',live_sync_permission_supported:typeof result.member?.live_sync_allowed==='boolean'};
 return {status:httpStatus(result),body:result};
}
