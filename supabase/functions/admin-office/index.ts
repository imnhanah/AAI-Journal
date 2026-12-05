import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {perform} from './core.js';
const TARGET='https://vuopjbkkbrcohtjlzlxt.supabase.co';
const origins=new Set(['https://aaijournal.trade']);
Deno.serve(async request=>{
 const origin=request.headers.get('Origin');
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',
  ...(origin&&origins.has(origin)?{'Access-Control-Allow-Origin':origin}:{}),
  'Access-Control-Allow-Headers':'authorization,apikey,x-client-info,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!origins.has(origin))return reply({ok:false,error:'origin_not_allowed'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return reply({ok:false,error:'method_not_allowed'},405);
 if(Deno.env.get('SUPABASE_URL')!==TARGET)return reply({ok:false,error:'deployment_target_unavailable'},503);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({ok:false,error:'invalid_request'},400);
 const authorization=request.headers.get('Authorization')||'';
 if(!authorization.startsWith('Bearer '))return reply({ok:false,error:'authentication_required'},401);
 try{
  const raw=await request.text();if(new TextEncoder().encode(raw).length>16384)return reply({ok:false,error:'request_too_large'},413);
  const input=JSON.parse(raw);const token=authorization.slice(7);
  const publicKey=Deno.env.get('SUPABASE_ANON_KEY')!;
  const nativeClient=createClient(TARGET,publicKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  // Stateless Edge calls use the native Auth HTTP endpoints with the verified bearer.
  // They never require a browser refresh token or persist the upgraded session.
  const authPost=async(path:string,body:unknown)=>{
   const response=await fetch(TARGET+'/auth/v1/'+path,{method:'POST',headers:{apikey:publicKey,Authorization:authorization,'Content-Type':'application/json'},body:JSON.stringify(body)});
   const value=await response.json();return response.ok?{data:value,error:null}:{data:null,error:{status:response.status}};
  };
  const userClient={auth:{getUser:(jwt:string)=>nativeClient.auth.getUser(jwt),mfa:{
   enroll:async({friendlyName,issuer}:{friendlyName:string,issuer:string})=>authPost('factors',{factor_type:'totp',friendly_name:friendlyName,issuer}),
   listFactors:async()=>{const r=await nativeClient.auth.getUser(token);return {data:{totp:(r.data?.user?.factors||[]).filter(f=>f.factor_type==='totp')},error:r.error};},
   challengeAndVerify:async({factorId,code}:{factorId:string,code:string})=>{
    const challenge=await authPost('factors/'+factorId+'/challenge',{});
    if(challenge.error)return challenge;
    return authPost('factors/'+factorId+'/verify',{challenge_id:challenge.data.id,code});
   }
  }}};
  const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const serviceClient=createClient(TARGET,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const digestCode=async(userId:string,factorId:string,code:string)=>{
   const encoder=new TextEncoder();
   const key=await crypto.subtle.importKey('raw',encoder.encode(serviceKey),{name:'HMAC',hash:'SHA-256'},false,['sign']);
   const signature=await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify(['aai-office-totp-v1',userId,factorId,code])));
   return Array.from(new Uint8Array(signature),value=>value.toString(16).padStart(2,'0')).join('');
  };
  const result=await perform({input,token,userClient,serviceClient,digestCode});return reply(result.body,result.status);
 }catch{return reply({ok:false,error:'office_unavailable'},503);}
});
