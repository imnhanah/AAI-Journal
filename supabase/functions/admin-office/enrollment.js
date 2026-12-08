// One-time enrollment: authenticated identity only; no secrets, payloads or tokens are logged.
function encodeImage(value){
 const bytes=new TextEncoder().encode(value);
 let binary='';
 for(const byte of bytes)binary+=String.fromCharCode(byte);
 return btoa(binary);
}
const operations=new Set(['admin_enrollment_status','admin_enrollment_begin','admin_enrollment_verify','admin_enrollment_complete','admin_enrollment_cancel']);
export const isEnrollment=operation=>operations.has(operation);
export async function performEnrollment({operation,payload,dispatch,mfa,claims,sessionClaims,userId,digestCode}){
 const call=(action,value={})=>dispatch(action,value);
 if(operation==='admin_enrollment_status')return call('status');
 if(operation==='admin_enrollment_begin'){
  const ticket=await call('begin');if(!ticket.ok)return ticket;
  const listed=await mfa.listFactors();
  if(listed.error){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'auth_unavailable'};}
  const factors=listed.data?.totp;
  if(!Array.isArray(factors)){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'auth_unavailable'};}
  const existing=factors.filter(f=>f.status==='verified');
  if(existing.length>1){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'authenticator_selection_required'};}
  let factor,qr=null;
  if(existing.length===1)factor=existing[0];
  else{
   const enrolled=await mfa.enroll({factorType:'totp',friendlyName:'AAI Office '+ticket.ticket_id.slice(0,8),issuer:'AAI Journal'});
   if(enrolled.error){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'auth_unavailable'};}
   factor=enrolled.data;const image=factor?.totp?.qr_code;
   if(typeof factor?.id!=='string'||typeof image!=='string'||image.length>1048576){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'auth_unavailable'};}
   // Only an image data URL is returned. Never return the manual secret, otpauth URI, or Auth tokens.
   qr=image.startsWith('data:image/svg+xml;utf-8,')?'data:image/svg+xml;base64,'+encodeImage(image.slice('data:image/svg+xml;utf-8,'.length)):(image.trimStart().startsWith('<svg')||image.trimStart().startsWith('<?xml'))?'data:image/svg+xml;base64,'+encodeImage(image):null;
   if(!qr||qr.length>1398128){await call('cancel',{ticket_id:ticket.ticket_id});return {ok:false,error:'auth_unavailable'};}
  }
  const attached=await call('attach',{ticket_id:ticket.ticket_id,factor_id:factor.id});if(!attached.ok)return attached;
  return {ok:true,ticket_id:ticket.ticket_id,pin_mode:ticket.pin_mode,mode:qr?'scan':'existing',expires_at:ticket.expires_at,qr_code:qr};
 }
 if(operation==='admin_enrollment_verify'){
  if(typeof payload.totp_code!=='string'||!/^\d{6}$/.test(payload.totp_code))return {ok:false,error:'wrong_code'};
  const prepared=await call('prepare_verify',{ticket_id:payload.ticket_id});if(!prepared.ok)return prepared;
  const verified=await mfa.challengeAndVerify({factorId:prepared.factor_id,code:payload.totp_code});
  if(verified.error&&(verified.error.status===429||verified.error.status>=500))return {ok:false,error:'auth_unavailable'};
  const upgraded=!verified.error&&verified.data?.access_token&&sessionClaims(verified.data.access_token,userId);
  if(!upgraded||upgraded.aal!=='aal2'||upgraded.session_id!==claims.session_id)return {ok:false,error:'wrong_code'};
  return call('verified',{ticket_id:payload.ticket_id,factor_id:prepared.factor_id,mfa_verified:true,code_digest:await digestCode(userId,prepared.factor_id,payload.totp_code)});
 }
 if(operation==='admin_enrollment_complete')return call('complete',{ticket_id:payload.ticket_id,pin:payload.pin});
 if(operation==='admin_enrollment_cancel')return call('cancel',{ticket_id:payload.ticket_id});
 return {ok:false,error:'invalid_request'};
}
