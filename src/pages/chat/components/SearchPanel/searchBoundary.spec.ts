/** Whole Members/Search/Files + SDK/API/router/Info/Redux paths, with controlled SDK/UI/DOM hosts. */
import type { Constructor,Element,Subject } from '../../../../../scripts/spec-fixtures/chatSearchFixture';
const assert:typeof import('node:assert/strict')=require('node:assert/strict');
const {makeSearchFixture}=require('../../../../../scripts/spec-fixtures/chatSearchFixture.ts') as {makeSearchFixture:import('../../../../../scripts/spec-fixtures/chatSearchFixture').MakeSearchFixture};
type Data=Record<string,unknown>;
const root='src/pages/chat/';
let passed=0;
async function check(name:string,run:()=>unknown|Promise<unknown>){await run();passed++;console.log('  ✓ '+name);}
async function main(){
 await check('actual count API routes mutate and forward the same query while preserving sparse tabs and missing counts',async()=>{
  for(const group of [true,false])for(const result of [{matchedMessageCount:8,matchedFileCount:2,matchedMemberCount:1},{}]){const f=makeSearchFixture(),Type=f.Type(root+'components/SearchPanel/index.tsx'),item=f.instance(Type,{session:{id:'g',isGroup:group},searchText:'needle',onGotoMessage(){},onOpenSession(){}});item.componentDidMount();assert.equal(f.calls[0]!.action,group?'GetGroupCountByTabName':'GetUserCountByTabName');assert.equal(f.calls[0]!.args['loadTabType'],group?7:6);assert.equal(f.calls[0]!.args[group?'groupId':'withUser'],'g');await f.resolveRequest(0,result);const tabs=item.state['tab'] as Data[];assert.equal(tabs.length,3);if(!group)assert.equal(2 in tabs,false);assert.equal(item.state['type'],'message');if(!Object.keys(result).length)assert.equal(Object.hasOwn(tabs[0]!,'count'),true);assert.doesNotThrow(()=>item.render());}
 });
 await check('actual member pages retain row references, missing IDs, deferred reset callbacks and bound event arguments',async()=>{
  const f=makeSearchFixture(),Type=f.Type(root+'components/Members/Panel.tsx'),opened:unknown[][]=[];let receiver:unknown;
  const props={session:{id:undefined,groupMemberCount:2},onSetPanelVisible(){},onOpenSession:function(this:unknown,...args:unknown[]){receiver=this;opened.push(args);}};
  const item=f.instance(Type,props);item.componentDidMount();const row={accountId:undefined,fullname:undefined,avatar:undefined},metadata={kept:true};await f.resolveRequest(0,{groupUsers:[row],groupMemberCount:2,matchedMemberCount:2,metadata});assert.equal((item.state['members'] as Data[])[0],row);assert.equal(f.calls[0]!.args['type'],1);assert.equal(Object.hasOwn(f.calls[0]!.args,'groupId'),true);
  const Member=f.load(root+'components/Members/Panel.tsx')['Member'] as Constructor;const member=f.instance(Member,{item:row,onOpenSession:props.onOpenSession}),node=f.nodes(member.render()).find(node=>node.props['className']==='userAction')!;const event={type:'click'};(node.props['onClick'] as (event:unknown)=>void)(event);assert.equal(receiver,member);assert.equal(opened[0]![0],row);assert.equal(opened[0]![1],event);
  const dropdown=f.load('src/ming-ui/components/Dropdown.tsx')['default'] as Constructor&{defaultProps:Data};
  const drop=f.nodes(item.render()).find(node=>node.type===dropdown)!;
  const control=f.instance(dropdown,{...dropdown.defaultProps,...drop.props});
  const select=f.nodes(control.render()).find(node=>node.type===f.Select)!;
  assert.equal(select.props['value'],'__opt_0');
  (select.props['onSelect'] as (key:string)=>void)('__opt_1');
  assert.equal(f.calls.length,1);
  f.commit();
  assert.equal(f.calls[1]!.args['type'],4);
  (control as unknown as {handleChange(event:unknown,item:Data):void}).handleChange({},{value:undefined});
  assert.equal(f.calls.length,2);
  f.commit();
  assert.equal(f.calls.length,3);
  assert.equal(Object.hasOwn(f.calls[2]!.args,'type'),true);
  assert.equal(f.calls[2]!.args['type'],undefined);
 });
 await check('search member fallback and overlapping requests keep the original captured-array semantics',async()=>{
  const f=makeSearchFixture(),Type=f.Type(root+'components/SearchPanel/Members.tsx'),item=f.instance(Type,{session:{id:'g'},searchText:undefined,onOpenSession(){}});f.defer(true);item.componentDidMount();(item as unknown as {updateMembers(text:unknown):void}).updateMembers(undefined);assert.equal(f.calls.length,2);f.commit();const row={accountId:'u'};await f.resolveRequest(0,{groupUsers:[row],groupMemberCount:1,matchedMemberCount:1});await f.resolveRequest(1,{groupMemberCount:0,matchedMemberCount:0});f.commit();assert.deepEqual(item.state['members'],[]);assert.equal(item.state['pageIndex'],0);assert.equal(item.state['loading'],false);
 });
 await check('real raw HTTP search -> actual Info callback -> Redux keeps full rows and numeric/undefined message IDs',async()=>{
  for(const id of [0,undefined]){const f=makeSearchFixture(),session={id:'g',groupId:'g',isGroup:true},Info=(f.load(root+'containers/ChatPanelSessionInfo/index.tsx')['default'] as {WrappedComponent:Constructor}).WrappedComponent;const info=f.instance(Info,{...f.getState(),session,dispatch:f.dispatch,infoVisible:true,searchText:'needle',isOpenFile:false});info.state['panelType']='search';info.state['panelVisible']=true;
   const Search=f.Type(root+'components/SearchPanel/index.tsx'),searchProps=f.nodes(info.render()).find(node=>node.type===Search)!.props;const search=f.instance(Search,searchProps);search.componentDidMount();await f.resolveRequest(0,{matchedMessageCount:10});const Messages=f.Type(root+'components/SearchPanel/Messages.tsx'),messageProps=f.nodes(search.render()).find(node=>node.type===Messages)!.props;const messages=f.instance(Messages,messageProps);messages.componentDidMount();assert.equal(f.calls[1]!.controller,'');assert.match(String((f.calls[1]!.options['ajaxOptions'] as Data)['url']),/\/group_messages$/);
   const extra={ref:true},row={id,time:'2026-10-20 12:34:56.789',msg:{con:'needle <tag>'},fromAccount:{name:'Sender',logo:'avatar'},extra};await f.resolveRequest(1,[row]);assert.equal((messages.state['messages'] as Data[])[0],row);assert.equal(row.time,'2026-10-20 12:34');assert.equal(row.extra,extra);assert.match(String((messages.state['messages'] as Data[])[0]!['content']),/&lt;/);const click=f.nodes(messages.render()).find(node=>node.props['className']==='search-message')!;(click.props['onClick'] as (event:unknown)=>void)({type:'click'});assert.deepEqual(f.dispatched.at(-1),{type:'SET_GOTO_MESSAGE',id:'g',messageId:id});assert.equal((f.getState()['gotoMessage'] as Data)['g'],id);
  }
 });
 await check('file list/search format real rows in place and preview uses the original attachment construction',async()=>{
  const f=makeSearchFixture(),Type=f.Type(root+'components/Files/index.tsx'),props={session:{id:'u',isGroup:false},onSetPanelVisible(){}},item=f.instance(Type,props);item.componentDidMount();assert.equal(f.calls[0]!.action,'GetUserFileList');assert.equal(f.calls[0]!.args['fileType'],-1);
  const author={fullname:'Uploader'},extra={retained:true},row={fileId:0,name:'a.png',url:'https://files.invalid/a?x=1',size:2048,time:'2026-10-20 12:34:56',type:2,createAccount:author,extra};const list=[row];await f.resolveRequest(0,{list});assert.equal(item.state['files'],list);assert.equal((item.state['files'] as Data[])[0],row);assert.equal(row.createAccount,author);assert.equal(row.extra,extra);assert.equal((row as Data)['previewUrl'],row.url+'&imageView2/0/w/100/h/100/q/90');
  const FileItem=f.load(root+'components/Files/index.tsx')['FileItem'] as Constructor;const file=f.instance(FileItem,{item:row});const target=new EventTarget();Object.defineProperty(target,'tagName',{value:'DIV'});const click=f.nodes(file.render()).find(node=>node.props['className']==='ChatPanel-File-item')!;(click.props['onClick'] as (event:unknown)=>void)({target});assert.equal(f.previews.length,1);assert.deepEqual((f.previews[0]![0] as Data)['attachments'],[{fileid:0,name:row.name,path:row.url,size:row.size,previewAttachmentType:'QINIU'}]);
  const anchor=new EventTarget();Object.defineProperty(anchor,'tagName',{value:'A'});(click.props['onClick'] as (event:unknown)=>void)({target:anchor});assert.equal(f.previews.length,1);const error=new Error('tag getter');const failed=new EventTarget();Object.defineProperty(failed,'tagName',{get(){throw error;}});assert.throws(()=>(click.props['onClick'] as (event:unknown)=>void)({target:failed}),reason=>reason===error);assert.throws(()=>(click.props['onClick'] as (event:unknown)=>void)({target:null}),TypeError);
  const Search=f.Type(root+'components/SearchPanel/Files.tsx'),search=f.instance(Search,{session:{id:'g',isGroup:true},searchText:'a'});search.componentDidMount();await f.resolveRequest(1,{list:[row]});assert.equal((search.state['files'] as Data[])[0],row);assert.equal(f.calls[1]!.action,'GetGroupFileList');
 });
 await check('complete endpoint wrappers retain name/length, key positions, all SDK modes and request/return identity',()=>{
  const f=makeSearchFixture(),api=f.load('src/api/chat.ts')['default'] as Record<string,(args:Data,options?:Data)=>unknown>;for(const [name,action]of [['getGroupFileList','GetGroupFileList'],['getUserFileList','GetUserFileList'],['getGroupCountByTabName','GetGroupCountByTabName'],['getUserCountByTabName','GetUserCountByTabName']]){const fn=api[name!]!;assert.equal(fn.name,name);assert.equal(fn.length,1);for(const options of [undefined,{}, {ajaxOptions:{sync:true}}, {customParseResponse:true}, {isReadableStream:true}, {agent:true}]){const args={groupId:undefined,withUser:undefined};const result=fn(args,options);assert.equal(result,f.requests.at(-1)!.request);assert.equal(f.calls.at(-1)!.action,action);assert.equal(f.calls.at(-1)!.args,args);if(options)assert.equal(f.calls.at(-1)!.options,options);}}
 });
 await check('actual SDK rejection, nil count replies and missing raw requests retain failure/state semantics',async()=>{
  const f=makeSearchFixture(),Type=f.Type(root+'components/SearchPanel/index.tsx'),item=f.instance(Type,{session:{id:'g',isGroup:true},searchText:'x',onGotoMessage(){},onOpenSession(){}});item.componentDidMount();const reason={code:500};await f.rejectRequest(0,reason);assert.deepEqual(item.state['tab'],[]);assert.equal(item.state['type'],'');
  const bad=makeSearchFixture(),other=bad.instance(bad.Type(root+'components/SearchPanel/index.tsx'),{session:{id:'g'},searchText:'x',onGotoMessage(){},onOpenSession(){}});other.componentDidMount();await assert.rejects(bad.resolveRequest(0,null),TypeError);assert.deepEqual(other.state['tab'],[]);
  const missing=makeSearchFixture(),messages=missing.instance(missing.Type(root+'components/SearchPanel/Messages.tsx'),{session:{id:'g',isGroup:true},searchText:'x',onGotoMessage(){}});Reflect.set(Reflect.get(globalThis,'window') as object,'mdyAPI',()=>undefined);assert.throws(()=>messages.componentDidMount(),TypeError);assert.equal(messages.state['loading'],true);
 });
 await check('actual message formatting keeps getter/setter order, receiver, references and native setter exceptions',async()=>{
  const f=makeSearchFixture(),item=f.instance(f.Type(root+'components/SearchPanel/Messages.tsx'),{session:{id:'g'},searchText:'needle',onGotoMessage(){}}),trace:string[]=[];let stored='';
  const content=Object.defineProperty({},'con',{get(){trace.push('con');return 'needle';}}),row=Object.defineProperties({id:'m',fromAccount:{name:'User'}},{time:{get(){trace.push('time');return '2026-10-20 12:34:56.789';},set(value){trace.push('time-set:'+value);}},msg:{get(){trace.push('msg');return content;}},content:{get(){return stored;},set(value){trace.push('content-set');stored=value;}}});
  item.componentDidMount();await f.resolveRequest(0,[row]);assert.equal((item.state['messages'] as unknown[])[0],row);assert.deepEqual(trace,['time','time-set:2026-10-20 12:34','msg','con','content-set']);assert.match(stored,/colorPrimary/);
  const bad=makeSearchFixture(),broken=bad.instance(bad.Type(root+'components/SearchPanel/Messages.tsx'),{session:{id:'g'},searchText:'x',onGotoMessage(){}}),failure=new Error('time setter');broken.componentDidMount();await assert.rejects(bad.resolveRequest(0,[Object.defineProperty({msg:{con:'x'}},'time',{get(){return '2026-10-20 12:34:56.789';},set(){throw failure;}})]),error=>error===failure);assert.equal(broken.state['loading'],true);
 });
 await check('actual file author getters remain repeated in the original order and native field failures remain visible',()=>{
  const f=makeSearchFixture(),FileItem=f.load(root+'components/Files/index.tsx')['FileItem'] as Constructor,trace:string[]=[];let n=0;const author=Object.defineProperty({},'fullname',{get(){trace.push('name:'+ ++n);return 'Uploader';}}),row=Object.defineProperty({name:'file'},'createAccount',{get(){trace.push('author');return author;}});f.instance(FileItem,{item:row}).render();assert.deepEqual(trace,['author','name:1','name:2']);
  const failure=new Error('author getter');const bad=Object.defineProperty({name:'file'},'createAccount',{get(){throw failure;}});assert.throws(()=>f.instance(FileItem,{item:bad}).render(),error=>error===failure);
 });
 await check('real member click flows through Info and actual session actions/Redux without inventing missing IDs',async()=>{
  for(const id of ['u',undefined]){const f=makeSearchFixture(),Info=(f.load(root+'containers/ChatPanelSessionInfo/index.tsx')['default'] as {WrappedComponent:Constructor}).WrappedComponent,info=f.instance(Info,{...f.getState(),session:{id:'g',isGroup:true},dispatch:f.dispatch,isWindow:false,infoVisible:true,searchText:'u',isOpenFile:false});info.state['panelType']='search';info.state['panelVisible']=true;
   const Search=f.Type(root+'components/SearchPanel/index.tsx'),props=f.nodes(info.render()).find(node=>node.type===Search)!.props,search=f.instance(Search,props);search.componentDidMount();await f.resolveRequest(0,{matchedMemberCount:12,matchedMessageCount:0,matchedFileCount:0});const Members=f.Type(root+'components/SearchPanel/Members.tsx'),memberProps=f.nodes(search.render()).find(node=>node.type===Members)!.props,members=f.instance(Members,memberProps);members.componentDidMount();const row={accountId:id,fullname:undefined,avatar:'/avatar',metadata:{kept:true}};await f.resolveRequest(1,{groupUsers:[row],groupMemberCount:1,matchedMemberCount:1});
   const Member=f.load(root+'components/Members/Panel.tsx')['Member'] as Constructor,child=f.nodes(members.render()).find(node=>node.type===Member)!,member=f.instance(Member,child.props),click=f.nodes(member.render()).find(node=>node.props['className']==='userAction')!;(click.props['onClick'] as (event:unknown)=>void)({type:'click'});
   const sessions=f.getState()['sessionList'] as Data[];assert.equal(sessions.length,1);assert.equal(sessions[0]!['value'],id);assert.equal(Object.hasOwn(sessions[0]!,'value'),true);assert.equal(row.accountId,id);assert.equal(row.avatar,'/avatar');assert.equal(f.calls.length,2);
  }
 });
 console.log(`Actual member/search/file chain: ${passed} checks passed`);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
