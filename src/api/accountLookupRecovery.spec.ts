/** Actual stale lookup and nil-row callback failures, not hand-written stand-ins. */
const assert:typeof import('node:assert/strict')=require('node:assert/strict');
const {makeMobile}=require('../../scripts/spec-fixtures/mobileInviteLoader.ts') as {makeMobile:import('../../scripts/spec-fixtures/mobileInviteLoader').MakeMobile};
type Data=Record<string,unknown>;let passed=0;async function check(name:string,fn:()=>unknown|Promise<unknown>){const filter=process.argv.find(x=>x.startsWith('--case='))?.slice(7);if(filter&&!name.startsWith(filter))return;await fn();passed++;console.log('  ✓ '+name);}
async function main(){
 await check('nilrows: nil lookup rows stay stored but never crash actual result rendering or successful row updates',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='q@example.test';item.handleSearch();await f.passCaptcha();const row={accountId:'u',fullname:'User'},list=[null,row,undefined];await f.finish(0,{list});assert.equal(item.state['searchData'],list);assert.doesNotThrow(()=>item.render());item.inviteFriend(row);await f.finish(1,{sendMessageResult:1});const rows=item.state['searchData'] as unknown[];assert.equal(rows[0],null);assert.equal(rows[2],undefined);assert.equal((rows[1] as Data)['disabled'],true);assert.equal(f.alerts.length,0);});
 await check('cleared: invite callback keeps missing/null searchData instead of throwing or restoring old results',async()=>{for(const value of [null,undefined]){const f=makeMobile(),item=f.page();item.state['keywords']='q@example.test';item.state['searchData']=[{accountId:'u'}];item.inviteFriend({accountId:'u'});item.state['searchData']=value;await f.finish(0,{sendMessageResult:1});assert.equal(item.state['searchData'],value);assert.equal(Object.hasOwn(item.state,'searchData'),true);assert.equal(f.alerts.length,0);}});
 await check('stale: complete earlier lookup response cannot overwrite a more recent successful lookup',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='old@example.test';item.handleSearch();await f.passCaptcha();item.state['keywords']='new@example.test';item.handleSearch();await f.passCaptcha();const latest=[{accountId:'new'}];await f.finish(1,{list:latest});let reads=0;await f.finish(0,Object.defineProperty({},'list',{get(){reads++;return[{accountId:'old'}];}}));assert.equal(reads,0);assert.equal(item.state['searchData'],latest);});
 await check('same: identical lookup accounts still reject the earlier request generation',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='same@example.test';item.handleSearch();await f.passCaptcha();item.handleSearch();await f.passCaptcha();const latest=[{accountId:'new'}];await f.finish(1,{list:latest});await f.finish(0,{list:[{accountId:'old'}]});assert.equal(item.state['searchData'],latest);});
 await check('input: changed/cleared keyword rejects a completed lookup before reading its raw list',async()=>{for(const value of ['new@example.test','']){const f=makeMobile(),item=f.page();item.state['keywords']='old@example.test';item.handleSearch();await f.passCaptcha();item.state['keywords']=value;let reads=0;await f.finish(0,Object.defineProperty({},'list',{get(){reads++;return[];}}));assert.equal(reads,0);assert.equal(item.state['searchData'],null);}});
 await check('unmount: cleanup rejects late lookup state writes and payload getter reads',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='q@example.test';item.handleSearch();await f.passCaptcha();item.componentWillUnmount?.();const patches=f.patches.length;let reads=0;await f.finish(0,Object.defineProperty({},'list',{get(){reads++;return[];}}));assert.equal(reads,0);assert.equal(f.patches.length,patches);});
 await check('stalefailure: an obsolete rejected lookup cannot show an error for the new keyword',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='old@example.test';item.handleSearch();await f.passCaptcha();item.state['keywords']='new@example.test';await f.fail(0,new Error('obsolete'));assert.equal(f.alerts.length,0);});
 await check('latecaptcha: completed verification after cleanup never starts a new lookup request',async()=>{const f=makeMobile(),item=f.page();item.state['keywords']='q@example.test';item.handleSearch();item.componentWillUnmount?.();await f.passCaptcha();assert.equal(f.calls.length,0);});
 await check('rsa: chunk rejection sends no invitation and allows retry', async () => {
  const f = makeMobile();
  const item = f.page();
  item.state['keywords'] = 'q@example.test';
  f.setRsaLoadFailure(new Error('chunk unavailable'));
  item.inviteFriend({ accountId: 'u' });
  await f.tick();
  assert.equal(f.calls.length, 0);
  assert.equal(item.state['loading'], false);
  assert.deepEqual(f.alerts, [{ text: '邀请失败', level: 2 }]);
  f.setRsaLoadFailure(undefined);
  item.inviteFriend({ accountId: 'u' });
  await f.waitForRequest(0);
  assert.equal(f.calls[0]?.action, 'InviteUser');
  await f.finish(0, { sendMessageResult: 1 });
  assert.equal(item.state['loading'], false);
 });
 console.log(`Actual account lookup recovery: ${passed} checks passed`);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
