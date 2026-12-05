import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeAccess,goalsAreReadOnly,featureOff} from './memberAccess.js';
import {prepare,perform} from '../supabase/functions/admin-office/core.js';
const good={available:true,status:'active',deletion_at:null,features:{trade_logs:true,finance:true,challenge:true,case_studies:true,strategy_testing:true},multiple_accounts_allowed:true,account_limit:null,accounts_used:1,journal_cloud_write_allowed:true,image_upload_allowed:true};
test('Goals stays separate from the existing five-feature protocol',()=>{
 assert.equal(normalizeAccess(good).goalsAllowed,true);
 const access=normalizeAccess({...good,goals_allowed:false});assert.equal(access.available,true);assert.equal(goalsAreReadOnly(access,true),true);assert.equal(access.journalCloudWriteAllowed,true);assert.equal(featureOff(access,'finance',true),false);assert.deepEqual(access.features,good.features);
 for(const value of [null,'false',0,{},[]])assert.equal(normalizeAccess({...good,goals_allowed:value}).available,false);
});
test('Goals is read-only until access is verified and during account restrictions',()=>{
 for(const access of [null,{available:false},normalizeAccess({...good,status:'suspended'}),normalizeAccess({...good,status:'banned'}),normalizeAccess({...good,status:'deleting',deletion_at:'2026-12-31T00:00:00Z'})])assert.equal(goalsAreReadOnly(access,true),true);
 assert.equal(goalsAreReadOnly(normalizeAccess(good),true),false);assert.equal(goalsAreReadOnly(null,false),false);
});
test('gateway preserves boolean Goals changes and rejects malformed permission values',()=>{
 for(const value of [true,false])assert.equal(prepare({operation:'admin_update_member',goals_allowed:value,actor:'forged'}).payload.goals_allowed,value);
 for(const value of ['false',null,1,{}])assert.equal(prepare({operation:'admin_update_member',goals_allowed:value}),null);
 assert.equal(Object.hasOwn(prepare({operation:'admin_update_member',plan:'free'}).payload,'goals_allowed'),false);
});
test('gateway advertises Goals support only when the DB rows include its contract',async()=>{
 const userId='12000000-0000-4000-8000-000000000001',session='12000000-0000-4000-8000-000000000010';
 const token='header.'+btoa(JSON.stringify({sub:userId,role:'authenticated',session_id:session,exp:Date.now()/1000+1000}))+'.signature';
 for(const [rows,expected] of [[[{}],false],[[{goals_allowed:false}],true],[[{goals_allowed:'false'}],false]]){
  const result=await perform({input:{operation:'admin_list_members'},token,userClient:{auth:{getUser:async()=>({data:{user:{id:userId}}})}},serviceClient:{rpc:async()=>({data:{ok:true,rows}})}});assert.equal(result.body.goals_permission_supported,expected);
 }
});
test('Office mock saves, counts and preserves Goals through older plan updates',async()=>{
 const source=readFileSync(new URL('./adminOfficeApi.js',import.meta.url),'utf8').replaceAll('import.meta.env','({DEV:true})');
 const {officeApi,offCount,offReasons}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 let row=(await officeApi.listMembers()).rows.find(r=>r.user_id==='u4');
 const previous=offCount(row);row=await officeApi.updateMember({...row,expected_revision:row.revision,goals_allowed:false,pin:'123456'});
 assert.equal(row.goals_allowed,false);assert.equal(offCount(row),previous+1);assert.ok(offReasons(row).includes('Goals off'));
 const {goals_allowed:ignored,...older}=row;row=await officeApi.updateMember({...older,plan:'free',apply_plan_defaults:true,expected_revision:row.revision,pin:'123456'});assert.equal(row.goals_allowed,false);
});

test('gateway mutation responses advertise their paired permission support',async()=>{
 const userId='12000000-0000-4000-8000-000000000001',sid='12000000-0000-4000-8000-000000000010';
 const token='h.'+btoa(JSON.stringify({sub:userId,role:'authenticated',session_id:sid,exp:Date.now()/1000+1000}))+'.s';
 for(const operation of ['admin_update_member','admin_set_status']){
  const result=await perform({input:{operation},token,userClient:{auth:{getUser:async()=>({data:{user:{id:userId}}})}},serviceClient:{rpc:async()=>({data:{ok:true,member:{goals_allowed:false}}})}});assert.equal(result.body.goals_permission_supported,true);
 }
});
