import{pretendSales as __js1}from"./pretend_sales.js";
const __rt=(()=>{
let CURRENT=null;
let OWNER=null;
let CATCHER=null;
const REPORTED=new WeakSet();
const QUEUE=[];
let flushing=false;
let CREATED=0;
class Signal{
constructor(value){
this.value=value;
this.subscribers=new Set();
}
get(){
if(CURRENT){
this.subscribers.add(CURRENT);
CURRENT.sources.add(this.subscribers);
}
return this.value;
}
set(next){
if(Object.is(this.value,next))return;
this.value=next;
for(const sub of this.subscribers)schedule(sub);
}
}
function signal(initial){
return new Signal(initial);
}
class Computed extends Signal{
constructor(){
super(undefined);
this.failure=null;
}
get(){
const current=super.get();
if(this.failure)throw this.failure;
return current;
}
}
function effect(fn){
const node={fn,sources:new Set(),disposed:false,catcher:CATCHER,order:++CREATED};
if(OWNER)OWNER.push(node);
run(node);
return()=>dispose(node);
}
function computed(fn){
const value=new Computed();
let last;
let first=true;
const node={
fn(){
let next;
try{
next=fn();
}catch(error){
value.failure=error;
first=true;
value.set({});
throw error;
}
value.failure=null;
if(first||!eq(last,next))value.set(next);
first=false;
last=next;
},
sources:new Set(),
disposed:false,
catcher:CATCHER,
order:++CREATED,
};
if(OWNER)OWNER.push(node);
run(node);
return value;
}
function untrack(fn){
const previous=CURRENT;
CURRENT=null;
try{
return fn();
}finally{
CURRENT=previous;
}
}
function when(test,buildThen,buildElse){
const anchor=document.createComment("");
const fragment=document.createDocumentFragment();
fragment.appendChild(anchor);
let shown;
let nodes=[];
let disposeBranch=null;
const clear=()=>{
if(disposeBranch)disposeBranch();
for(const node of nodes)node.remove();
nodes=[];
disposeBranch=null;
};
if(OWNER){
OWNER.push(()=>{
clear();
anchor.remove();
});
}
effect(()=>{
const next=Boolean(test());
if(next===shown)return;
shown=next;
untrack(()=>{
clear();
const build=next?buildThen:buildElse;
if(!build)return;
const[node,dispose]=scope(build);
nodes=node.nodeType===11?[...node.childNodes]:[node];
disposeBranch=dispose;
anchor.parentNode.insertBefore(node,anchor);
});
});
return fragment;
}
function chooserOf(builder,args){
if(typeof builder!=="function"){
throw pyError("TypeError",`'${typeName(builder)}' object is not callable`);
}
return builder(...args);
}
function given(builder,args){
let choose=null;
return()=>(choose??=chooserOf(builder,args))();
}
function pick(builder,args,fallback){
const choose=chooserOf(builder,args);
const anchor=document.createComment("");
const fragment=document.createDocumentFragment();
fragment.appendChild(anchor);
let shown;
let nodes=[];
let disposeBranch=null;
const clear=()=>{
if(disposeBranch)disposeBranch();
for(const node of nodes)node.remove();
nodes=[];
disposeBranch=null;
};
if(OWNER){
OWNER.push(()=>{
clear();
anchor.remove();
});
}
effect(()=>{
const next=choose()??fallback??null;
if(next===shown)return;
shown=next;
untrack(()=>{
clear();
if(!next)return;
const[node,dispose]=scope(next);
nodes=node.nodeType===11?[...node.childNodes]:[node];
disposeBranch=dispose;
anchor.parentNode.insertBefore(node,anchor);
});
});
return fragment;
}
function each(source,keyOf,buildRow){
const anchor=document.createComment("");
const fragment=document.createDocumentFragment();
fragment.appendChild(anchor);
let rows=[];
let warned=false;
const removeRow=(row)=>{
cleanUp(row.cleanups);
row.node.remove();
};
if(OWNER){
OWNER.push(()=>{
for(const row of rows)removeRow(row);
rows=[];
anchor.remove();
});
}
const reconcile=(items)=>{
const parent=anchor.parentNode;
if(items.length===0){
if(rows.length>1&&parent.childNodes.length===rows.length+1){
for(const row of rows)cleanUp(row.cleanups);
parent.textContent="";
parent.appendChild(anchor);
}else{
for(const row of rows)removeRow(row);
}
return[];
}
const pool=new Map();
rows.forEach((row,position)=>{
row.position=position;
const queue=pool.get(row.key);
if(queue)queue.push(row);
else pool.set(row.key,[row]);
});
const seen=keyOf?new Set():null;
const next=items.map((item)=>{
const key=keyOf?keyOf(item):item;
if(seen){
if(seen.has(key)&&!warned){
warned=true;
console.warn(`spidder: duplicate list key ${str(key)}; keys should be unique.`);
}
seen.add(key);
}
const reused=pool.get(key)?.shift();
if(reused){
reused.item.set(item);
return reused;
}
return{key,item,node:null,cleanups:null,position:-1};
});
for(const queue of pool.values())for(const row of queue)removeRow(row);
for(const row of next){
if(row.node)continue;
const item=signal(row.item);
const cleanups=[];
const previous=OWNER;
OWNER=cleanups;
try{
row.node=buildRow(item);
}catch(error){
cleanUp(cleanups);
throw error;
}finally{
OWNER=previous;
}
row.item=item;
row.cleanups=cleanups;
}
if(rows.length===0){
const batch=document.createDocumentFragment();
for(const row of next)batch.appendChild(row.node);
parent.insertBefore(batch,anchor);
return next;
}
const stays=longestIncreasing(next.map((row)=>row.position));
let successor=anchor;
for(let i=next.length-1;i>=0;i--){
const row=next[i];
if(!stays[i])parent.insertBefore(row.node,successor);
successor=row.node;
}
return next;
};
effect(()=>{
const items=toList(source());
untrack(()=>{
rows=reconcile(items);
});
});
return fragment;
}
let APP_BASE=null;
function appBase(){
if(APP_BASE===null){
const meta=document.querySelector('meta[name="spidder-base"]');
APP_BASE=(meta?.content??"").replace(/\/+$/,"");
}
return APP_BASE;
}
function appUrl(value){
if(typeof value!=="string")return value;
if(isScriptUrl(value)){
console.error(`spidder left out a javascript: address, which would run code when followed: ${value.slice(0, 80)}`);
return null;
}
if(value.startsWith("/")&&!value.startsWith("//")){
return appBase()+value;
}
return value;
}
function isScriptUrl(url){
return/^javascript:/i.test(String(url).replace(/[\t\n\r]/g,"").replace(/^[\u0000- ]+/,""));
}
let PATH=null;
let QUERY=null;
let PAGED=false;
function urlSignals(){
if(!PATH){
PATH=signal(appPath());
QUERY=signal(readQuery());
startHistory();
addEventListener("popstate",()=>{
readLocation();
queueMicrotask(()=>document.documentElement.getBoundingClientRect());
});
document.addEventListener("click",followLink);
}
return PATH;
}
function urlPath(used=true){
if(used)PAGED=true;
return urlSignals();
}
function urlQuery(){
urlSignals();
return QUERY;
}
function appPath(){
const folder=appBase();
let pathname=location.pathname;
if(pathname.endsWith("/index.html"))pathname=pathname.slice(0,-"index.html".length);
if(!folder)return pathname;
if(pathname===folder)return"/";
return pathname.startsWith(folder+"/")?pathname.slice(folder.length):null;
}
function readQuery(){
const values={};
for(const[key,value]of new URLSearchParams(location.search)){
if(!(key in values))values[key]=value;
}
return values;
}
function readLocation(){
PATH.set(appPath());
const next=readQuery();
if(!eq(QUERY.get(),next))QUERY.set(next);
}
let SCROLLS=new Map();
let ENTRIES_MADE=0;
const MAX_SCROLLS=50;
function newEntry(){
return`${Date.now().toString(36)}.${ENTRIES_MADE++}`;
}
function startHistory(){
try{
SCROLLS=new Map(JSON.parse(sessionStorage.getItem("spidder-scroll")??"[]"));
}catch{
SCROLLS=new Map();
}
const entry=history.state?.spidder;
const position=SCROLLS.get(entry);
if(!entry)history.replaceState({...history.state,spidder:newEntry()},"");
else if(position&&document.readyState!=="complete")queueMicrotask(()=>scrollTo(...position));
addEventListener("pagehide",()=>{
leaveEntry();
try{
sessionStorage.setItem("spidder-scroll",JSON.stringify([...SCROLLS]));
}catch{
}
});
}
function leaveEntry(){
const entry=history.state?.spidder;
if(!entry)return;
SCROLLS.delete(entry);
SCROLLS.set(entry,[scrollX,scrollY]);
if(SCROLLS.size>MAX_SCROLLS)SCROLLS.delete(SCROLLS.keys().next().value);
}
function showTop(hash){
queueMicrotask(()=>{
let target=null;
try{
target=hash&&document.getElementById(decodeURIComponent(hash.slice(1)));
}catch{
target=null;
}
if(target)target.scrollIntoView();
else scrollTo(0,0);
});
}
function followLink(event){
if(event.defaultPrevented||event.button!==0)return;
if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
const link=event.target.closest?.("a[href]");
if(!link||!(link instanceof HTMLAnchorElement))return;
if((link.target&&link.target!=="_self")||link.hasAttribute("download"))return;
if(link.relList.contains("external"))return;
const to=new URL(link.href);
if(to.origin!==location.origin)return;
if(!PAGED&&to.pathname!==location.pathname)return;
if(to.pathname===location.pathname&&to.search===location.search&&to.hash)return;
const folder=appBase();
if(folder&&to.pathname!==folder&&!to.pathname.startsWith(folder+"/"))return;
event.preventDefault();
goTo(to,false);
}
function navigate(to,replace=false,scroll=true){
const address=str(to);
if(isScriptUrl(address)){
throw new Error(`navigate() refused a javascript: address, which would run code: ${address.slice(0, 80)}`);
}
const target=new URL(appUrl(address),location.href);
if(target.origin!==location.origin){
location.assign(target.href);
return;
}
goTo(target,replace,scroll);
}
function goTo(target,replace,scroll=true){
urlSignals();
const next=target.pathname+target.search+target.hash;
if(next===location.pathname+location.search+location.hash){
if(scroll)showTop(target.hash);
return;
}
if(replace){
history.replaceState(history.state,"",next);
readLocation();
return;
}
leaveEntry();
history.pushState({spidder:newEntry()},"",next);
readLocation();
if(scroll)showTop(target.hash);
}
function mount(component,target,props={}){
const[node,dispose]=scope(()=>untrack(()=>component(props)));
const nodes=node.nodeType===11?[...node.childNodes]:[node];
target.appendChild(node);
return()=>{
dispose();
for(const child of nodes)child.remove();
};
}
function attr(el,name,value){
if(name==="checked"){
const next=truthy(value);
if(el.checked!==next)el.checked=next;
return;
}
if(name==="value"&&el.tagName!=="OPTION"){
const next=value===null||value===undefined?"":str(value);
if(el.value!==next)el.value=next;
return;
}
if(value===null||value===undefined||value===false){
if(el.hasAttribute(name))el.removeAttribute(name);
return;
}
const next=value===true?"":str(value);
if(el.getAttribute(name)!==next)el.setAttribute(name,next);
}
let styleProbe;
function endsItself(name,text){
const{style}=document.createElement("i");
style.cssText=`${name}: ${text}; --end: 1`;
return style.getPropertyValue("--end")!=="";
}
function styleText(value){
if(!isDict(value))return value;
const{style}=(styleProbe??=document.createElement("i"));
style.cssText="";
for(const[key,item]of dictEntries(value)){
if(item===null||item===undefined||typeof item==="boolean")continue;
let name=str(key);
if(!name.startsWith("--"))name=name.replace(/_/g,"-").replace(/[A-Z]/g,(letter)=>"-"+letter.toLowerCase());
let text=str(item).trim();
const important=/\s*!\s*important$/i;
const priority=important.test(text)?"important":"";
text=text.replace(important,"");
if(typeof item==="number"&&!CSS.supports(name,text))text+="px";
if(/["'\\([{]|\/\*/.test(text)&&!endsItself(name,text))continue;
if(text)style.setProperty(name,text,priority);
}
return style.cssText||null;
}
let LAST_ID=0;
function uniqueId(prefix=""){
LAST_ID+=1;
return prefix?`${prefix}-sp${LAST_ID}`:`sp${LAST_ID}`;
}
function focus(id){
queueMicrotask(function focusNow(){
if(flushing)return queueMicrotask(focusNow);
document.getElementById(str(id))?.focus();
});
}
const NAV_KEYS=new Set([
"ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"," ","Enter",
]);
function widgetKeys(event){
if(event.target===event.currentTarget&&NAV_KEYS.has(event.key))event.preventDefault();
}
function after(seconds,fn){
let id=null;
const alive=lifetime(()=>clearTimeout(id));
queueMicrotask(()=>{
if(alive())id=setTimeout(()=>untrack(fn),untrack(seconds)*1000);
});
}
function lifetime(stop){
let alive=true;
if(OWNER){
OWNER.push(()=>{
alive=false;
if(stop)stop();
});
}
return()=>alive;
}
function fetchJson(url,data,loading,error,options){
let controller=null;
let latest=0;
let current=null;
let refused=null;
const load=(target)=>{
const request=++latest;
if(controller)controller.abort();
controller=null;
if(refused!==null)error.set(refused);
if(target===null||target===undefined){
loading.set(false);
return;
}
controller=new AbortController();
loading.set(true);
error.set(null);
if(options&&options.reading)data.set(options.empty);
const init=requestInit(null,options,controller.signal);
const attempt=()=>fetch(target,init);
(options&&options.retrying?options.retrying(attempt,options,init.signal):attempt())
.then((response)=>
((options&&options.reading)||readResponse)(response,(sofar)=>{
if(request===latest)data.set(sofar);
}),
)
.then((value)=>{
if(request!==latest)return;
data.set(value);
loading.set(false);
})
.catch((failure)=>{
if(request!==latest||failure.name==="AbortError")return;
controller.abort();
error.set(String(failure.message||failure));
loading.set(false);
});
};
effect(()=>{
current=refused=null;
try{
current=url();
}catch(failure){
if(failure.name!=="ValueError")throw failure;
refused=failure.message;
}
if(options&&options.headers)options.headers();
untrack(()=>load(current));
});
lifetime(()=>{
latest++;
if(controller)controller.abort();
});
return()=>load(current);
}
function send(method,url,pending,error,result,then,options,progress,transport){
let controller=null;
let latest=0;
let undo=null;
const alive=lifetime(()=>{
if(controller)controller.abort();
if(undo)undo();
});
const fn=(body)=>{
if(!alive()||untrack(()=>pending.get()))return;
undo=options&&options.recording?options.recording(()=>options.optimistic(body)):null;
const request=++latest;
controller=new AbortController();
pending.set(true);
error.set(null);
if(progress)progress.set(0);
if(result&&options&&"empty"in options)result.set(options.empty);
const failed=(failure)=>{
controller.abort();
controller=null;
if(undo)undo();
error.set(String(failure.message||failure));
pending.set(false);
};
const init=requestInit({method,body},options,controller.signal);
let address;
try{
address=untrack(url);
}catch(failure){
failed(failure);
if(failure.name!=="ValueError")throw failure;
return;
}
const attempt=()=>(transport?transport(address,init,progress):fetch(address,init));
(options&&options.retrying?options.retrying(attempt,options,init.signal):attempt())
.then((response)=>
((options&&options.reading)||readResponse)(response,(sofar)=>{
if(result&&alive()&&request===latest)result.set(sofar);
}),
)
.then((value)=>{
if(!alive()||request!==latest)return;
controller=null;
undo=null;
if(result)result.set(value);
if(progress)progress.set(100);
pending.set(false);
if(then)untrack(()=>then(value));
})
.catch((failure)=>{
if(alive()&&request===latest&&failure.name!=="AbortError")failed(failure);
});
};
fn.cancel=()=>{
if(!controller)return;
latest++;
controller.abort();
controller=null;
if(undo)undo();
if(progress)progress.set(0);
pending.set(false);
};
return fn;
}
function saveResponse(response,name){
if(!response.ok)return readResponse(response);
return response.blob().then((blob)=>{
const link=document.createElement("a");
link.href=URL.createObjectURL(blob);
link.download=name||=sentName(response);
link.click();
setTimeout(()=>URL.revokeObjectURL(link.href),60000);
return name;
});
}
function sentName(response){
const said=response.headers.get("content-disposition")||"";
const[,any]=/filename\*=utf-8''([^;]+)/i.exec(said)||[];
const[,quoted,plain]=/filename=(?:"([^"]+)"|([^;\s]+))/i.exec(said)||[];
const end=new URL(response.url||"/",location.href).pathname.split("/").pop();
try{
return decodeURIComponent(any||"")||quoted||plain||decodeURIComponent(end)||"download";
}catch{
return quoted||plain||"download";
}
}
function requestInit(sending,options,signal){
const init={signal,headers:{}};
if(options&&options.headers)Object.assign(init.headers,untrack(options.headers)||{});
if(options&&options.credentials)init.credentials=options.credentials;
if(sending){
init.method=sending.method;
const body=sending.body;
if(body!==undefined&&body!==null){
const named=Object.keys(init.headers).some((key)=>key.toLowerCase()==="content-type");
if(!(FILE_BODY&&FILE_BODY(body,init,named))){
const text=typeof body==="string";
init.body=text?body:JSON.stringify(body,sendable);
if(!named)init.headers["Content-Type"]=text?"text/plain; charset=utf-8":"application/json";
}
}
}
return init;
}
let FILE_BODY=null;
function readResponse(response){
const type=response.headers.get("content-type")||"";
if(!response.ok){
const status=`${response.status} ${response.statusText}`.trim();
return response.text().then(
(text)=>{
const said=serverMessage(text,type);
const again=[response.statusText,status].some((words)=>words&&said.toLowerCase()===words.toLowerCase());
throw new Error(said&&!again?`${status}: ${said}`:status);
},
()=>{
throw new Error(status);
},
);
}
return response.text().then((text)=>{
if(text==="")return null;
return type.includes("json")?JSON.parse(text):text;
});
}
const SERVER_MESSAGE_LIMIT=300;
function serverMessage(text,type){
let said="";
if(type.includes("json")){
let body;
try{
body=JSON.parse(text);
}catch{
return"";
}
if(typeof body==="string")said=body;
else if(body&&typeof body==="object"&&!Array.isArray(body)){
const detail=body.detail;
if(typeof detail==="string")said=detail;
else if(Array.isArray(detail)&&detail[0]&&typeof detail[0].msg==="string")said=invalid(detail[0]);
else if(typeof body.message==="string")said=body.message;
else if(typeof body.error==="string")said=body.error;
}
}else if(type.startsWith("text/plain")){
said=text;
}
said=said.trim();
return said.length<=SERVER_MESSAGE_LIMIT?said:"";
}
function invalid({loc,msg}){
const[part,...rest]=Array.isArray(loc)?loc:[];
const name=["path","query","header","cookie","body"].includes(part)?rest:[];
return name.some((one)=>typeof one==="string")?`${name.join(".")}: ${msg}`:msg;
}
function value(event){
if(event.type==="keydown"||event.type==="keyup")return event.key;
const el=event.target;
if(el.type==="checkbox"||el.type==="radio")return el.checked;
if(el.type==="number"||el.type==="range")return el.value===""?null:Number(el.value);
return el.value;
}
function jsFunction(f){
if(typeof f==="function"&&/^class\b/.test(Function.prototype.toString.call(f))){
return(...args)=>new f(...args);
}
return f;
}
const FILE=Symbol("file");
function longestIncreasing(values){
const tails=[];
const previous=new Int32Array(values.length).fill(-1);
for(let i=0;i<values.length;i++){
const value=values[i];
if(value<0)continue;
let low=0;
let high=tails.length;
while(low<high){
const mid=(low+high)>>1;
if(values[tails[mid]]<value)low=mid+1;
else high=mid;
}
if(low>0)previous[i]=tails[low-1];
tails[low]=i;
}
const marks=new Uint8Array(values.length);
for(let k=tails.length?tails[tails.length-1]:-1;k>=0;k=previous[k]){
marks[k]=1;
}
return marks;
}
const NOT_DICT=Symbol("not a dict");
const isDict=(value)=>
value!==null&&typeof value==="object"&&!Array.isArray(value)&&value[NOT_DICT]===undefined;
const isIterator=(value)=>value!=null&&value[NOT_DICT]==="iterator";
const RECORD=Symbol("record");
const isRecord=(value)=>value!==null&&typeof value==="object"&&value[RECORD]!==undefined;
class PySet{
constructor(items=[]){
this.items=new Map();
for(const item of items)this.add(item);
}
add(item){
const key=hashKey(item);
if(!this.items.has(key))this.items.set(key,item);
}
has(item){
return this.items.has(hashKey(item));
}
delete(item){
return this.items.delete(hashKey(item));
}
get size(){
return this.items.size;
}
values(){
return[...this.items.values()];
}
}
PySet.prototype[NOT_DICT]="set";
function hashKey(value){
if(value===null||value===undefined)return"N";
if(typeof value==="boolean"||typeof value==="number")return"n:"+Number(value);
if(typeof value==="string")return"s:"+value;
if(isTuple(value))return"t:"+JSON.stringify(value.map(hashKey));
if(isRecord(value)&&value[RECORD].hash)return"r:"+value[RECORD].hash(value);
throw pyError("TypeError",`unhashable type: '${typeOf(value)}'`);
}
const KEYS=Symbol("keys");
function keyName(key){
if(typeof key==="string")return key;
return"\0"+hashKey(key);
return"\0";
}
function keyUnder(dict,name){
if(name.charCodeAt(0)!==0)return name;
const table=dict[KEYS];
return table?.has(name)?table.get(name):unhash(name.slice(1));
}
function unhash(code){
if(code==="N")return null;
if(code.startsWith("n:"))return Number(code.slice(2));
if(code.startsWith("s:"))return code.slice(2);
if(code.startsWith("t:"))return tuple(JSON.parse(code.slice(2)).map(unhash));
return code;
}
function putItem(dict,name,key,value){
if(name.charCodeAt(0)===0&&!Object.hasOwn(dict,name)){
let table=dict[KEYS];
if(!table)dict[KEYS]=table=new Map();
else if(table.has(name)&&table.get(name)!==key)dict[KEYS]=table=new Map(table);
table.set(name,key);
}
dict[name]=value;
}
function setItem(dict,key,value){
if(typeof key==="string")dict[key]=value;
else putItem(dict,"\0"+hashKey(key),key,value);
}
function dictKeys(dict){
if(dict[KEYS])return Object.keys(dict).map((name)=>keyUnder(dict,name));
return Object.keys(dict);
}
function dictEntries(dict){
if(dict[KEYS])return Object.keys(dict).map((name)=>[keyUnder(dict,name),dict[name]]);
return Object.entries(dict);
}
function mergeDict(target,source){
if(source[KEYS])return Object.keys(source).reduce((dict,name)=>(putItem(dict,name,keyUnder(source,name),source[name]),dict),target);
return Object.assign(target,source);
}
const isSet=(value)=>value instanceof PySet;
function set(items){
return new PySet(items);
}
function pySetOf(value=[]){
return new PySet(toList(value));
}
const TUPLE=Symbol("tuple");
function tuple(items){
items[TUPLE]=true;
return Object.freeze(items);
}
const isTuple=(value)=>Array.isArray(value)&&value[TUPLE]===true;
const typeName=(value)=>
value===null||value===undefined
?"NoneType"
:Array.isArray(value)
?isTuple(value)?"tuple":"list"
:value instanceof PySet
?"set"
:isRecord(value)
?Object.getPrototypeOf(value).constructor.name
:isIterator(value)
?"generator"
:value[COLLECTION]?value[COLLECTION].name
:isDict(value)
?"dict"
:{string:"str",number:"int",boolean:"bool"}[typeof value]??typeof value;
function truthy(value){
if(Array.isArray(value)||typeof value==="string")return value.length>0;
if(isSet(value))return value.size>0;
if(isRecord(value)&&value[RECORD].bool)return value[RECORD].bool(value);
if(isRecord(value))return true;
if(isDict(value))return Object.keys(value).length>0;
return Boolean(value);
}
function and(value,rest){
return truthy(value)?rest():value;
}
function or(value,rest){
return truthy(value)?value:rest();
}
function eq(a,b){
if(a===b)return true;
if(Array.isArray(a)){
return Array.isArray(b)&&isTuple(a)===isTuple(b)&&a.length===b.length&&a.every((x,i)=>eq(x,b[i]));
}
if(isRecord(a)){
if(a[RECORD].eq)return a[RECORD].eq(a,b);
return isRecord(b)&&Object.getPrototypeOf(a)===Object.getPrototypeOf(b)&&
a[RECORD].fields.every((field)=>eq(a[field],b[field]));
}
if(isSet(a))return isSet(b)&&a.size===b.size&&a.values().every((item)=>b.has(item));
if(isDict(a)){
if(a[COLLECTION]?.eq?.(a,b)!==undefined)return a[COLLECTION].eq(a,b);
if(!isDict(b)||a[FILE]!==b[FILE])return false;
const keys=Object.keys(a);
return keys.length===Object.keys(b).length&&
keys.every((key)=>Object.hasOwn(b,key)&&eq(a[key],b[key]));
}
return false;
}
function len(value){
if(Array.isArray(value)||typeof value==="string")return value.length;
if(isSet(value))return value.size;
if(isDict(value))return Object.keys(value).length;
throw new TypeError(`object of type '${typeName(value)}' has no len()`);
}
function contains(container,item){
if(typeof container==="string")return container.includes(item);
if(Array.isArray(container))return container.some((x)=>eq(x,item));
if(isSet(container))return container.has(item);
if(isDict(container))return Object.hasOwn(container,keyName(item));
if(isIterator(container))return seek(container,(x)=>eq(x,item));
throw new TypeError(`argument of type '${typeName(container)}' is not iterable`);
}
function list(value){
return[...toList(value)];
}
function seek(iterator,test){
for(let step=iterator.next();!step.done;step=iterator.next()){
if(test(step.value))return true;
}
return false;
}
function sorted(value,key=null,reverse=false){
const items=list(value);
const keys=key?items.map(key):items;
const flip=truthy(reverse)?-1:1;
const order=items.map((_,i)=>i);
order.sort((i,j)=>flip*Math.sign(compare(keys[i],keys[j]))||i-j);
return order.map((i)=>items[i]);
}
function toList(value){
if(Array.isArray(value))return value;
if(isSet(value))return value.values();
if(typeof value==="string")return[...value];
if(isDict(value)&&value[KEYS])return dictKeys(value);
if(isDict(value))return Object.keys(value);
if(isIterator(value))return[...value];
throw new TypeError(`'${typeName(value)}' object is not iterable`);
}
function str(value){
if(value===true)return"True";
if(value===false)return"False";
if(value===null||value===undefined)return"None";
if(isRecord(value)&&value[RECORD].text)return value[RECORD].text(value,true);
if(Array.isArray(value)||isDict(value)||isSet(value)||isRecord(value))return repr(value);
if(typeof value==="number"){
if(!Number.isFinite(value))return value>0?"inf":value<0?"-inf":"nan";
if(value%1&&Math.abs(value)<1e-4)return value.toExponential().replace(/e-(\d)$/,"e-0$1");
}
return String(value);
}
function floatStr(value){
if(typeof value!=="number"||!Number.isInteger(value))return str(value);
if(Math.abs(value)>=1e16)return value.toExponential();
return Object.is(value,-0)?"-0.0":value+".0";
}
function repr(value){
if(typeof value==="string"){
const quote=value.includes("'")&&!value.includes('"')?'"':"'";
let body=value
.replace(/\\/g,"\\\\")
.replace(/\n/g,"\\n")
.replace(/\r/g,"\\r")
.replace(/\t/g,"\\t");
if(quote==="'")body=body.replace(/'/g,"\\'");
return quote+body+quote;
}
if(isTuple(value))return"("+value.map(repr).join(", ")+(value.length===1?",)":")");
if(isRecord(value)){
if(value[RECORD].text)return value[RECORD].text(value,false);
const fields=value[RECORD].fields.map((field)=>`${field}=${repr(value[field])}`);
return`${typeOf(value)}(${fields.join(", ")})`;
}
if(isSet(value))return value.size===0?"set()":"{"+value.values().map(repr).join(", ")+"}";
if(Array.isArray(value))return"["+value.map(repr).join(", ")+"]";
if(isDict(value)){
if(value[COLLECTION])return value[COLLECTION].text(value);
if(value[KEYS])return"{"+dictEntries(value).map(([k,v])=>`${repr(k)}: ${repr(v)}`).join(", ")+"}";
return"{"+Object.entries(value).map(([k,v])=>`${repr(k)}: ${repr(v)}`).join(", ")+"}";
}
return str(value);
}
function pyError(name,message){
const error=new Error(message);
error.name=name;
return error;
}
const isNum=(value)=>typeof value==="number"||typeof value==="boolean";
const isInt=(value)=>typeof value==="boolean"||Number.isInteger(value);
const typeOf=(value)=>
typeof value==="number"&&!Number.isInteger(value)?"float":typeName(value);
function operands(symbol,a,b){
if(!isNum(a)||!isNum(b)){
throw pyError(
"TypeError",
`unsupported operand type(s) for ${symbol}: '${typeOf(a)}' and '${typeOf(b)}'`,
);
}
return[Number(a),Number(b)];
}
function pyAdd(a,b){
if(isNum(a)&&isNum(b))return Number(a)+Number(b);
if(typeof a==="string"&&typeof b==="string")return a+b;
if(Array.isArray(a)&&Array.isArray(b)&&isTuple(a)===isTuple(b)){
return isTuple(a)?tuple([...a,...b]):[...a,...b];
}
if(typeof a==="string"||Array.isArray(a)){
const kind=typeOf(a);
throw pyError("TypeError",`can only concatenate ${kind} (not "${typeOf(b)}") to ${kind}`);
}
if(hooked(a)||hooked(b))return operate("+",a,b);
throw pyError("TypeError",`unsupported operand type(s) for +: '${typeOf(a)}' and '${typeOf(b)}'`);
}
function operate(symbol,a,b){
const result=libraryHooks(a)?.operate?.(symbol,a,b,false)??libraryHooks(b)?.operate?.(symbol,b,a,true);
if(result!==undefined)return result;
if(symbol==="neg"||symbol==="pos"||symbol==="abs"){
throw pyError("TypeError",`bad operand type for ${symbol === "abs" ? "abs()" : symbol === "neg" ? "unary -" : "unary +"}: '${typeOf(a)}'`);
}
throw pyError("TypeError",`unsupported operand type(s) for ${symbol}: '${typeOf(a)}' and '${typeOf(b)}'`);
}
function pySub(a,b){
if(isSet(a)&&isSet(b))return new PySet(a.values().filter((item)=>!b.has(item)));
if(hooked(a)||hooked(b))return operate("-",a,b);
const[x,y]=operands("-",a,b);
return x-y;
}
function pyMul(a,b){
if(isNum(a)&&isNum(b))return Number(a)*Number(b);
if(hooked(a)||hooked(b))return operate("*",a,b);
const[sequence,times]=isNum(a)?[b,a]:[a,b];
if(typeof sequence==="string"||Array.isArray(sequence)){
if(!isInt(times)){
throw pyError("TypeError",`can't multiply sequence by non-int of type '${typeOf(times)}'`);
}
const count=Math.max(0,Number(times));
if(typeof sequence==="string")return sequence.repeat(count);
const out=[];
for(let i=0;i<count;i++)out.push(...sequence);
return isTuple(sequence)?tuple(out):out;
}
throw pyError(
"TypeError",
`unsupported operand type(s) for *: '${typeOf(a)}' and '${typeOf(b)}'`,
);
}
function pyDiv(a,b){
if(hooked(a)||hooked(b))return operate("/",a,b);
const[x,y]=operands("/",a,b);
if(y===0)throw pyError("ZeroDivisionError","division by zero");
return x/y;
}
function pyFloordiv(a,b){
if(hooked(a)||hooked(b))return operate("//",a,b);
const[x,y]=operands("//",a,b);
if(y===0){
const message=isInt(a)&&isInt(b)
?"integer division or modulo by zero"
:"float floor division by zero";
throw pyError("ZeroDivisionError",message);
}
return Math.floor(x/y);
}
function pyMod(a,b){
if(typeof a==="string"){
throw pyError("TypeError","`%` formatting of strings is not supported: use an f-string");
}
if(hooked(a)||hooked(b))return operate("%",a,b);
const[x,y]=operands("%",a,b);
if(y===0){
const message=isInt(a)&&isInt(b)?"integer modulo by zero":"float modulo";
throw pyError("ZeroDivisionError",message);
}
let r=x%y;
if(r!==0&&r<0!==y<0)r+=y;
return r;
}
function unary(symbol,value){
if(!isNum(value)){
throw pyError("TypeError",`bad operand type for unary ${symbol}: '${typeOf(value)}'`);
}
return Number(value);
}
function pyNeg(value){
if(hooked(value))return operate("neg",value);
return-unary("-",value);
}
function integer(value){
if(!isInt(value)){
throw pyError("TypeError",`'${typeOf(value)}' object cannot be interpreted as an integer`);
}
return Number(value);
}
function pyRange(start,stop,step=1){
if(stop===undefined)[start,stop]=[0,start];
start=integer(start);
stop=integer(stop);
step=integer(step);
if(step===0)throw pyError("ValueError","range() arg 3 must not be zero");
const out=[];
for(let i=start;step>0?i<stop:i>stop;i+=step)out.push(i);
return out;
}
function pyEnumerate(iterable,start=0){
start=integer(start);
return toList(iterable).map((item,i)=>tuple([start+i,item]));
}
function pyZip(...iterables){
const lists=iterables.map(toList);
const length=Math.min(...lists.map((items)=>items.length));
return Array.from({length},(_,i)=>tuple(lists.map((items)=>items[i])));
}
function compare(a,b){
if(isNum(a)&&isNum(b))return Number(a)-Number(b);
if(typeof a==="string"&&typeof b==="string")return a<b?-1:a>b?1:0;
if(Array.isArray(a)&&Array.isArray(b)&&isTuple(a)===isTuple(b)){
for(let i=0;i<Math.min(a.length,b.length);i++){
if(!eq(a[i],b[i]))return compare(a[i],b[i]);
}
return a.length-b.length;
}
if(isRecord(a)&&a[RECORD].compare?.(a,b)!==undefined)return a[RECORD].compare(a,b);
throw pyError(
"TypeError",
`'<' not supported between instances of '${typeOf(a)}' and '${typeOf(b)}'`,
);
}
function pyLt(a,b){
if(isSet(a)&&isSet(b))return a.size<b.size&&subset(a,b);
return compare(a,b)<0;
}
function pyLe(a,b){
if(isSet(a)&&isSet(b))return subset(a,b);
return compare(a,b)<=0;
}
function pyGt(a,b){
if(isSet(a)&&isSet(b))return pyLt(b,a);
return compare(a,b)>0;
}
function pyGe(a,b){
if(isSet(a)&&isSet(b))return subset(b,a);
return compare(a,b)>=0;
}
const subset=(a,b)=>a.values().every((item)=>b.has(item));
function extreme(name,args,better){
const items=args.length===1?toList(args[0]):args;
if(items.length===0)throw pyError("ValueError",`${name}() arg is an empty sequence`);
return items.reduce((best,item)=>(better(compare(item,best))?item:best));
}
function pyExtremeBy(name,args,key,hasDefault,fallback,better){
if(hasDefault&&args.length!==1){
throw pyError("TypeError",`Cannot specify a default for ${name}() with multiple positional arguments`);
}
const items=args.length===1?toList(args[0]):args;
if(items.length===0){
if(hasDefault)return fallback;
throw pyError("ValueError",`${name}() iterable argument is empty`);
}
if(key===null||key===undefined)return items.reduce((best,item)=>(better(compare(item,best))?item:best));
let best=items[0];
let bestKey=key(best);
for(const item of items.slice(1)){
const itemKey=key(item);
if(better(compare(itemKey,bestKey)))[best,bestKey]=[item,itemKey];
}
return best;
}
function pyMinBy(args,key,hasDefault,fallback){
return pyExtremeBy("min",args,key,hasDefault,fallback,(order)=>order<0);
}
function pyMaxBy(args,key,hasDefault,fallback){
return pyExtremeBy("max",args,key,hasDefault,fallback,(order)=>order>0);
}
function pyMin(...args){
return extreme("min",args,(order)=>order<0);
}
function pyMax(...args){
return extreme("max",args,(order)=>order>0);
}
function pySum(iterable,start=0){
if(typeof start==="string"){
throw pyError("TypeError","sum() can't sum strings [use ''.join(seq) instead]");
}
return toList(iterable).reduce((total,item)=>{
if(Array.isArray(total)&&Array.isArray(item))return[...total,...item];
if(hooked(total)||hooked(item))return operate("+",total,item);
const[x,y]=operands("+",total,item);
return x+y;
},start);
}
function pyAbs(value){
if(isRecord(value))return operate("abs",value);
if(!isNum(value))throw pyError("TypeError",`bad operand type for abs(): '${typeOf(value)}'`);
return Math.abs(Number(value));
}
function fixed(value,digits){
if(!Number.isFinite(value))return String(value);
if(Math.abs(value)>=1e21){
return BigInt(value).toString()+(digits>0?"."+"0".repeat(digits):"");
}
const exact=value.toFixed(Math.min(100,digits+30));
const point=exact.indexOf(".");
const rest=exact.slice(point+1+digits);
if(/^50*$/.test(rest)){
const kept=exact.slice(0,point+1+digits).replace(/\.$/,"");
const last=kept[kept.length-1];
if(Number(last)%2===0)return kept;
}
return value.toFixed(digits);
}
function pyRound(value,digits){
if(!isNum(value)){
throw pyError("TypeError",`type ${typeOf(value)} doesn't define __round__ method`);
}
value=Number(value);
const places=digits===undefined||digits===null?0:integer(digits);
if(!Number.isFinite(value)){
if(digits===undefined||digits===null){
throw pyError(
Number.isNaN(value)?"ValueError":"OverflowError",
Number.isNaN(value)
?"cannot convert float NaN to integer"
:"cannot convert float infinity to integer",
);
}
return value;
}
if(places<0){
const unit=10**-places;
return Number(fixed(value/unit,0))*unit;
}
const rounded=Number(fixed(value,places));
return Object.is(rounded,-0)?0:rounded;
}
function pyInt(value=0){
if(typeof value==="boolean")return Number(value);
if(typeof value==="number"){
if(Number.isNaN(value))throw pyError("ValueError","cannot convert float NaN to integer");
if(!Number.isFinite(value)){
throw pyError("OverflowError","cannot convert float infinity to integer");
}
return Math.trunc(value)||0;
}
if(typeof value==="string"){
const text=value.trim();
if(/^[+-]?\d+(_\d+)*$/.test(text))return Number(text.replace(/_/g,""))||0;
throw pyError("ValueError",`invalid literal for int() with base 10: ${repr(value)}`);
}
throw pyError(
"TypeError",
`int() argument must be a string, a bytes-like object or a real number, not '${typeOf(value)}'`,
);
}
function pyFloat(value=0){
if(isNum(value))return Number(value);
if(typeof value==="string"){
const text=value.trim().toLowerCase().replace(/^([+-]?)infinity$/,"$1inf");
if(/^[+-]?inf$/.test(text))return text.startsWith("-")?-Infinity:Infinity;
if(/^[+-]?nan$/.test(text))return NaN;
const digits="\\d+(_\\d+)*";
const number=new RegExp(
`^[+-]?((${digits})(\\.(${digits})?)?|\\.(${digits}))(e[+-]?${digits})?$`,
);
if(number.test(text))return Number(text.replace(/_/g,""));
throw pyError("ValueError",`could not convert string to float: ${repr(value)}`);
}
throw pyError(
"TypeError",
`float() argument must be a string or a real number, not '${typeOf(value)}'`,
);
}
function pyAny(iterable){
if(isIterator(iterable))return seek(iterable,truthy);
return toList(iterable).some(truthy);
}
function pyAll(iterable){
if(isIterator(iterable))return!seek(iterable,(item)=>!truthy(item));
return toList(iterable).every(truthy);
}
function receiver(value,kind,method){
const ok=kind==="str"?typeof value==="string":kind==="set"?isSet(value):isDict(value);
if(!ok){
throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${method}'`);
}
return value;
}
function strArg(value,method){
if(typeof value!=="string"){
throw pyError("TypeError",`${method} arg must be None or str`);
}
return value;
}
function pyUpper(text){
return receiver(text,"str","upper").toUpperCase();
}
function pyLower(text){
return receiver(text,"str","lower").toLowerCase();
}
function pyCapitalize(text){
receiver(text,"str","capitalize");
return text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
}
function pySplit(text,separator=null,limit=-1){
if(isRecord(text))return pyMethod(text,"split",[...arguments].slice(1),{});
receiver(text,"str","split");
limit=integer(limit);
if(separator===null||separator===undefined){
const parts=[];
let rest=text.replace(/^\s+/,"");
while(rest!==""){
if(limit>=0&&parts.length===limit){
parts.push(rest);
break;
}
const match=/\s+/.exec(rest);
if(!match){
parts.push(rest);
break;
}
parts.push(rest.slice(0,match.index));
rest=rest.slice(match.index+match[0].length);
}
return parts;
}
separator=strArg(separator,"split");
if(separator==="")throw pyError("ValueError","empty separator");
const parts=text.split(separator);
if(limit<0||parts.length<=limit+1)return parts;
return[...parts.slice(0,limit),parts.slice(limit).join(separator)];
}
function pyJoin(separator,iterable){
receiver(separator,"str","join");
const items=toList(iterable);
items.forEach((item,i)=>{
if(typeof item!=="string"){
throw pyError(
"TypeError",
`sequence item ${i}: expected str instance, ${typeOf(item)} found`,
);
}
});
return items.join(separator);
}
function pyReplace(text,old,replacement,count=-1){
if(isRecord(text))return pyMethod(text,"replace",[...arguments].slice(1),{});
receiver(text,"str","replace");
strArg(old,"replace");
strArg(replacement,"replace");
count=integer(count);
const parts=text.split(old);
if(old===""){
const chars=[...text];
const slots=count<0?chars.length+1:Math.min(count,chars.length+1);
let out="";
for(let i=0;i<=chars.length;i++){
if(i<slots)out+=replacement;
if(i<chars.length)out+=chars[i];
}
return out;
}
if(count<0||parts.length-1<=count)return parts.join(replacement);
return parts.slice(0,count+1).join(replacement)+old+parts.slice(count+1).join(old);
}
function affixes(value,method){
const wanted=Array.isArray(value)?value:[value];
return wanted.map((item)=>{
if(typeof item!=="string"){
throw pyError(
"TypeError",
`${method} first arg must be str or a tuple of str, not ${typeOf(item)}`,
);
}
return item;
});
}
function pyStartswith(text,prefix){
receiver(text,"str","startswith");
return affixes(prefix,"startswith").some((item)=>text.startsWith(item));
}
function pyFind(text,part,start,end){
receiver(text,"str","find");
strArg(part,"find");
if(start===undefined&&end===undefined)return text.indexOf(part);
const area=strArea(text,start,end,part);
const at=area?area.part.indexOf(part):-1;
return at<0?-1:area.from+at;
}
function pyIsdigit(text){
return/^\p{Nd}+$/u.test(receiver(text,"str","isdigit"));
}
function strBounds(length,start,end){
const at=(value,fallback)=>{
if(value===undefined||value===null)return fallback;
const n=integer(value);
return n<0?Math.max(0,length+n):n;
};
return[at(start,0),Math.min(at(end,length),length)];
}
function strArea(text,start,end,sub){
const[from,to]=strBounds(text.length,start,end);
return to-from<sub.length?null:{from,part:text.slice(from,to)};
}
const strCharacters=(pattern)=>(text,method)=>pattern.test(receiver(text,"str",method));
const strIsDecimal=strCharacters(/^\p{Nd}+$/u);
const pyIsdecimal=(text)=>strIsDecimal(text,"isdecimal");
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
const URL_SAFE="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~";
function pyQuote(text,safe="/"){
if(typeof text!=="string")throw pyError("TypeError","quote_from_bytes() expected bytes");
if(text==="")return text;
const lone=text.match(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
if(lone){
throw pyError(
"UnicodeEncodeError",
`'utf-8' codec can't encode character '\\u${lone[0].charCodeAt(0).toString(16)}' in position ${lone.index}: surrogates not allowed`,
);
}
if(typeof safe!=="string")throw pyError("TypeError",`'${typeOf(safe)}' object is not iterable`);
const keep=URL_SAFE+[...safe].filter((c)=>c<"\x80").join("");
let out="";
for(const byte of new TextEncoder().encode(text)){
const c=String.fromCharCode(byte);
out+=byte<0x80&&keep.includes(c)?c:"%"+byte.toString(16).toUpperCase().padStart(2,"0");
}
return out;
}
function pyQuotePlus(text,safe=""){
if(typeof text==="string"&&!text.includes(" "))return pyQuote(text,safe);
if(typeof safe!=="string"){
throw pyError("TypeError",`unsupported operand type(s) for +: '${typeOf(safe)}' and 'bytes'`);
}
return pyQuote(text,safe+" ").replaceAll(" ","+");
}
function mathFloatText(x){
if(Number.isNaN(x))return"nan";
if(!Number.isFinite(x))return x>0?"inf":"-inf";
if(x===0)return Object.is(x,-0)?"-0.0":"0.0";
const[mantissa,power]=x.toExponential().split("e");
const exponent=Number(power);
if(exponent<-4||exponent>=16){
return`${mantissa}e${exponent < 0 ? "-" : "+"}${String(Math.abs(exponent)).padStart(2, "0")}`;
}
const text=String(x);
return text.includes(".")?text:text+".0";
}
function jsonString(text,ascii){
let out='"';
for(let i=0;i<text.length;i++){
const char=text[i];
const code=text.charCodeAt(i);
if(char==='"'||char==="\\")out+="\\"+char;
else if(code===10)out+="\\n";
else if(code===13)out+="\\r";
else if(code===9)out+="\\t";
else if(code===8)out+="\\b";
else if(code===12)out+="\\f";
else if(code<0x20||(ascii&&code>0x7e))out+="\\u"+code.toString(16).padStart(4,"0");
else out+=char;
}
return out+'"';
}
function jsonKey(key,allowNan){
if(typeof key==="string")return key;
if(key===true||key===false||key===null)return String(key);
if(typeof key==="number")return jsonNumber(key,allowNan);
return undefined;
}
function jsonNumber(x,allowNan){
if(!Number.isFinite(x)){
if(!allowNan){
throw pyError("ValueError",`Out of range float values are not JSON compliant: ${mathFloatText(x)}`);
}
return Number.isNaN(x)?"NaN":x>0?"Infinity":"-Infinity";
}
if(Number.isInteger(x)&&Math.abs(x)<1e16)return String(x);
return mathFloatText(x);
}
function pyJsonDumps(obj,skipkeys=false,ensureAscii=true,allowNan=true,indent=null,separators=null,sortKeys=false){
if(indent!==null&&!isNum(indent)&&typeof indent!=="string"){
throw pyError("TypeError",`can't multiply sequence by non-int of type '${typeOf(indent)}'`);
}
if(isNum(indent)&&!isInt(indent)){
throw pyError("TypeError",`can't multiply sequence by non-int of type '${typeOf(indent)}'`);
}
const step=indent===null?null:typeof indent==="string"?indent:" ".repeat(Math.max(0,Number(indent)));
let[itemSeparator,keySeparator]=step===null?[", ",": "]:[",",": "];
if(separators!==null)[itemSeparator,keySeparator]=[...toList(separators)];
const ascii=truthy(ensureAscii);
const nan=truthy(allowNan);
const open=new Set();
const write=(value,level)=>{
if(typeof value==="string")return jsonString(value,ascii);
if(value===null||value===undefined)return"null";
if(value===true)return"true";
if(value===false)return"false";
if(typeof value==="number")return jsonNumber(value,nan);
const list=Array.isArray(value);
if(!list&&!isDict(value)){
throw pyError("TypeError",`Object of type ${isRecord(value) ? value[RECORD].short ?? typeOf(value) : typeOf(value)} is not JSON serializable`);
}
let entries=list?value:dictEntries(value);
if(!entries.length)return list?"[]":"{}";
if(open.has(value))throw pyError("ValueError","Circular reference detected");
open.add(value);
if(!list&&truthy(sortKeys))entries=sorted(entries,(entry)=>entry[0]);
if(!list){
entries=entries.flatMap(([key,item])=>{
const text=jsonKey(key,nan);
if(text!==undefined)return[[text,item]];
if(truthy(skipkeys))return[];
throw pyError("TypeError",`keys must be str, int, float, bool or None, not ${typeOf(key)}`);
});
if(!entries.length)return"{}";
}
const inner=step===null?"":"\n"+step.repeat(level+1);
const parts=entries.map((entry)=>
list?write(entry,level+1):jsonString(entry[0],ascii)+keySeparator+write(entry[1],level+1),
);
open.delete(value);
const close=step===null?"":"\n"+step.repeat(level);
return(list?"[":"{")+inner+parts.join(itemSeparator+inner)+close+(list?"]":"}");
};
return write(obj,0);
}
function dtRecordFormat(value,spec){
const own=value[RECORD].format(value,spec);
if(own!==undefined)return own;
throw pyError("TypeError",`unsupported format string passed to ${typeOf(value)}.__format__`);
}
function pyMethod(value,name,args,named={}){
const method=libraryHooks(value)?.methods?.[name];
if(!method)throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${name}'`);
return method(value,args,named);
}
const COLLECTION=Symbol("collection");
const libraryHooks=(value)=>(isRecord(value)?value[RECORD]:value?.[COLLECTION]);
const hooked=(value)=>libraryHooks(value)!==undefined;
function pyIsinstance(value,types){
return types.some((type)=>{
if(typeof type==="function")return isRecord(value)&&value instanceof type;
switch(type){
case"bool":
return typeof value==="boolean";
case"int":
return typeof value==="boolean"||Number.isInteger(value);
case"float":
return typeof value==="number"&&!Number.isInteger(value);
case"str":
return typeof value==="string";
case"list":
return Array.isArray(value)&&!isTuple(value);
case"tuple":
return isTuple(value);
case"set":
return isSet(value);
case"dict":
return isDict(value);
default:
return false;
}
});
}
function sendable(key,value){
if(isSet(value)||isRecord(value)){
throw pyError("TypeError",`Object of type ${typeOf(value)} is not JSON serializable`);
}
if(isDict(value)&&value[KEYS]){
return Object.fromEntries(dictEntries(value).map(([dictKey,item])=>{
const text=jsonKey(dictKey,true);
if(text===undefined)throw pyError("TypeError",`keys must be str, int, float, bool or None, not ${typeOf(dictKey)}`);
return[text,item];
}));
}
return value;
}
function pyUnpack(value,count){
if(!(typeof value==="string"||Array.isArray(value)||isDict(value))){
throw pyError("TypeError",`cannot unpack non-iterable ${typeOf(value)} object`);
}
const items=toList(value);
if(items.length<count){
throw pyError("ValueError",`not enough values to unpack (expected ${count}, got ${items.length})`);
}
if(items.length>count)throw pyError("ValueError",`too many values to unpack (expected ${count})`);
return items;
}
function pyDictOf(...parts){
const dict={};
for(const part of parts){
if(part.length===2)setItem(dict,part[0],part[1]);
else if(isDict(part[0]))mergeDict(dict,part[0]);
else throw pyError("TypeError",`'${typeOf(part[0])}' object is not a mapping`);
}
return dict;
}
function pyCall(callee,...args){
if(typeof callee!=="function"){
throw pyError("TypeError",`'${typeOf(callee)}' object is not callable`);
}
return callee(...args);
}
function pyItem(base,index){
if(isDict(base))return pyAt(base,index);
const value=base.at(index);
return value!==undefined?value:pyAt(base,index);
}
function pyDictFrom(pairs){
const dict={};
for(const[key,value]of pairs)setItem(dict,key,value);
return dict;
}
function position(items,index,problem){
if(!isInt(index)){
throw pyError("TypeError",`list indices must be integers or slices, not ${typeOf(index)}`);
}
const at=Number(index)<0?items.length+Number(index):Number(index);
if(at<0||at>=items.length)throw pyError("IndexError",problem);
return at;
}
const PARENT_ERRORS={
JSONDecodeError:"ValueError",
StatisticsError:"ValueError",
ZeroDivisionError:"ArithmeticError",
OverflowError:"ArithmeticError",
KeyError:"LookupError",
IndexError:"LookupError",
UnboundLocalError:"NameError",
NotImplementedError:"RuntimeError",
};
function pyCatches(error,names){
if(names.includes("Exception"))return true;
for(let name=error?.name;name;name=PARENT_ERRORS[name]){
if(names.includes(name))return true;
}
return false;
}
function sequence(value,what){
if(typeof value==="string"||Array.isArray(value))return value;
throw pyError("TypeError",`'${typeOf(value)}' object is not ${what}`);
}
function pyAt(base,index){
if(isRecord(base)&&base[RECORD].item)return base[RECORD].item(base,index);
if(isDict(base)){
const name=keyName(index);
if(Object.hasOwn(base,name))return base[name];
if(base[COLLECTION])return base[COLLECTION].missing(base,index);
throw pyError("KeyError",repr(index));
}
sequence(base,"subscriptable");
const kind=typeof base==="string"?"string":isTuple(base)?"tuple":base[NOT_DICT]==="deque"?"deque":"list";
if(!isInt(index)){
const type=typeOf(index);
throw pyError(
"TypeError",
kind==="string"?`string indices must be integers, not '${type}'`
:kind==="deque"?`sequence index must be integer, not '${type}'`
:`${kind} indices must be integers or slices, not ${type}`,
);
}
const position=Number(index)<0?base.length+Number(index):Number(index);
if(position<0||position>=base.length){
throw pyError("IndexError",`${kind} index out of range`);
}
return base[position];
}
function pyKey(base,key){
const value=base[key];
return value!==undefined&&typeof value!=="function"&&base.constructor===Object?value:pyAt(base,key);
}
function pyPosition(base,index){
const value=base.at(index);
return value!==undefined?value:pyAt(base,index);
}
function pySlice(base,start,stop,step){
sequence(base,"subscriptable");
const length=base.length;
const bound=(value)=>{
if(value===null||value===undefined)return null;
if(!isInt(value)){
throw pyError(
"TypeError",
"slice indices must be integers or None or have an __index__ method",
);
}
return Number(value);
};
step=bound(step)??1;
if(step===0)throw pyError("ValueError","slice step cannot be zero");
const clamp=(value,fallback)=>{
if(value===null)return fallback;
if(value<0)value+=length;
if(step>0)return Math.min(Math.max(value,0),length);
return Math.min(Math.max(value,-1),length-1);
};
const from=clamp(bound(start),step>0?0:length-1);
const to=clamp(bound(stop),step>0?length:-1);
const items=typeof base==="string"?[...base]:base;
if(step===1){
const part=items.slice(from,Math.max(from,to));
return typeof base==="string"?part.join(""):isTuple(base)?tuple(part):part;
}
const out=[];
for(let i=from;step>0?i<to:i>to;i+=step)out.push(items[i]);
return typeof base==="string"?out.join(""):isTuple(base)?tuple(out):out;
}
function group(digits){
return digits.replace(/\B(?=(\d{3})+(?!\d))/g,",");
}
function exponent(value,digits){
const[mantissa,power]=value.toExponential(digits).split("e");
const sign=power[0]==="-"?"-":"+";
return`${mantissa}e${sign}${power.replace(/^[+-]/, "").padStart(2, "0")}`;
}
function general(value,precision){
if(!Number.isFinite(value))return String(value);
const p=precision===0?1:precision;
const power=value===0?0:Number(value.toExponential(p-1).split("e")[1]);
const text=power>=-4&&power<p?fixed(value,p-1-power):exponent(value,p-1);
return text.replace(/(\.\d*?)0+(?=$|e)/,"$1").replace(/\.(?=$|e)/,"");
}
const SPEC=/^(?:(.)?([<>^=]))?([+\- ])?(0)?(\d+)?(,)?(?:\.(\d+))?([dfes%])?$/;
function pyFormat(value,spec,useRepr,float=false){
float&&=typeof value==="number";
if(useRepr&&!float)value=repr(value);
if(spec==="")return float?floatStr(value):str(value);
if(isRecord(value)&&value[RECORD].format)return dtRecordFormat(value,spec);
const match=SPEC.exec(spec);
if(!match)throw pyError("ValueError",`Invalid format specifier '${spec}'`);
let[,fill,align,sign,zero,width,comma,precision,type]=match;
if(zero&&!align)[fill,align]=["0","="];
fill??=" ";
width=width===undefined?0:Number(width);
precision=precision===undefined?undefined:Number(precision);
let body;
let prefix="";
if(typeof value==="string"){
if(type&&type!=="s"){
throw pyError("ValueError",`Unknown format code '${type}' for object of type 'str'`);
}
if(sign)throw pyError("ValueError","Sign not allowed in string format specifier");
if(comma)throw pyError("ValueError","Cannot specify ',' with 's'.");
if(align==="="){
throw pyError("ValueError","'=' alignment not allowed in string format specifier");
}
body=precision===undefined?value:[...value].slice(0,precision).join("");
align??="<";
}else if(isNum(value)){
const number=Number(value);
if(type==="s"){
throw pyError("ValueError",`Unknown format code 's' for object of type '${typeOf(value)}'`);
}
if(type==="d"){
if(float||!isInt(value)){
throw pyError("ValueError",`Unknown format code 'd' for object of type '${float ? "float" : typeOf(value)}'`);
}
if(precision!==undefined){
throw pyError("ValueError","Precision not allowed in integer format specifier");
}
}
const negative=number<0||Object.is(number,-0);
const magnitude=Math.abs(number);
let digits;
if(type==="f")digits=fixed(magnitude,precision??6);
else if(type==="%")digits=fixed(magnitude*100,precision??6)+"%";
else if(type==="e")digits=exponent(magnitude,precision??6);
else if(type==="d"||(precision===undefined&&isInt(value)&&!float)){
digits=String(magnitude);
}else if(precision!==undefined)digits=general(magnitude,precision);
else digits=float?floatStr(magnitude):str(magnitude);
if(!Number.isFinite(magnitude))digits=Number.isNaN(magnitude)?"nan":"inf";
if(comma){
const[whole,...rest]=digits.split(/(?=[.e%])/);
digits=group(whole)+rest.join("");
}
prefix=negative&&!Number.isNaN(number)?"-":sign==="+"?"+":sign===" "?" ":"";
body=digits;
align??=">";
}else{
throw pyError("TypeError",`unsupported format string passed to ${typeOf(value)}.__format__`);
}
const padding=Math.max(0,width-prefix.length-[...body].length);
if(align==="=")return prefix+fill.repeat(padding)+body;
const text=prefix+body;
if(align==="<")return text+fill.repeat(padding);
if(align===">")return fill.repeat(padding)+text;
const left=Math.floor(padding/2);
return fill.repeat(left)+text+fill.repeat(padding-left);
}
function scope(fn){
const cleanups=[];
const previous=OWNER;
OWNER=cleanups;
const stop=()=>cleanUp(cleanups);
try{
return[fn(),stop];
}catch(error){
stop();
throw error;
}finally{
OWNER=previous;
}
}
function cleanUp(cleanups){
for(const cleanup of cleanups.splice(0)){
if(typeof cleanup==="function")cleanup();
else dispose(cleanup);
}
}
function run(node){
if(node.disposed)return;
if(node.sources.size)unsubscribe(node);
const previous=CURRENT;
CURRENT=node;
try{
node.fn();
}catch(error){
report(error);
node.catcher?.(error);
}finally{
CURRENT=previous;
}
}
function report(error){
const object=typeof error==="object"&&error!==null;
if(object&&REPORTED.has(error))return;
if(object)REPORTED.add(error);
(globalThis.reportError??console.error)(error);
}
function unsubscribe(node){
for(const subscribers of node.sources)subscribers.delete(node);
node.sources.clear();
}
function dispose(node){
node.disposed=true;
unsubscribe(node);
}
function schedule(node){
if(node.queued)return;
node.queued=true;
heapPush(node);
if(flushing)return;
flushing=true;
queueMicrotask(flush);
}
function flush(){
while(QUEUE.length){
const node=heapPop();
node.queued=false;
run(node);
}
flushing=false;
}
function heapPush(node){
let at=QUEUE.push(node)-1;
for(let up;at&&QUEUE[(up=(at-1)>>1)].order>node.order;at=up)QUEUE[at]=QUEUE[up];
QUEUE[at]=node;
}
function heapPop(){
const top=QUEUE[0];
const last=QUEUE.pop();
let at=0;
for(let child=1;child<QUEUE.length;at=child,child=2*at+1){
if(QUEUE[child+1]?.order<QUEUE[child].order)child++;
if(QUEUE[child].order>=last.order)break;
QUEUE[at]=QUEUE[child];
}
if(QUEUE.length)QUEUE[at]=last;
return top;
}
return{jsFunction,str,pyInt,pySlice,pyAt,pySub,truthy,pyGet,pyCall,pyKey,pyEnumerate,pyUnpack,eq,len,pyAdd,and,pyJoin,contains,list,or,pyQuotePlus,pyReplace,pyItem,pyFloat,pyCatches,pyAbs,pySplit,pyDictFrom,pyStartswith,pyFormat,pyRound,tuple,pyGe,pyDiv,pyLe,pyMin,pyMul,pyGt,pyFloordiv,pyNeg,pyRange,pyPosition,pyZip,pyMax,pySum,floatStr,effect,attr,when,each,computed,pyUpper,pyMod,pyFind,uniqueId,value,signal,sorted,pick,pyIsinstance,pyAny,pyDictOf,urlPath,urlQuery,navigate,pyIsdecimal,pyQuote,pyJsonDumps,pySetOf,fetchJson,pyAll,focus,given,pyLt,after,pyIsdigit,send,widgetKeys,saveResponse,pyCapitalize,pyMinBy,pyMaxBy,styleText,pyLower,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const BOX_ON="bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]";
const BOX_OFF="bg-white dark:bg-zinc-900 text-transparent ring-1 ring-zinc-950/15 dark:ring-white/[0.21] shadow-[0_1px_2px_rgb(24_24_27/0.05)] ";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
const _MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const _STEP="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition duration-150 select-none motion-reduce:transition-none ";
const TABLE="w-full border-collapse text-left text-sm";
const TABLE_HEAD="border-b border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-800/40";
const TABLE_BODY="divide-y divide-zinc-950/[0.05] dark:divide-white/10";
const TABLE_ROW="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 hover:shadow-[inset_3px_0_0_var(--color-accent)] ";
const TABLE_STRIPE="even:bg-zinc-50/60 dark:even:bg-zinc-800/30";
const _CELL_CHART_HEIGHT=28;
const _PICK_CELL="w-px py-0 pr-0 pl-2";
const _CHOICE=("h-8 cursor-pointer rounded-full px-3 text-sm ring-1 ring-inset transition motion-reduce:transition-none "+__rt.str(ACCENT_RING));
const _CHOICE_ON=" bg-accent text-accent-contrast ring-accent-strong forced-colors:border-4";
const _CHOICE_OFF=" bg-white text-zinc-700 ring-zinc-950/12 hover:ring-zinc-950/25 forced-colors:border dark:bg-zinc-900 dark:text-zinc-300 dark:ring-white/[0.17] dark:hover:ring-white/[0.28]";
const _CHART_FILLS=["bg-accent","bg-zinc-400 dark:bg-zinc-500","bg-[#f47230] dark:bg-[#e76624]","bg-[#00b894] dark:bg-[#00a888]"];
const _CHART_PARTS=["bg-[#257de0] dark:bg-[#338ced]","bg-[#f47230] dark:bg-[#e76624]","bg-[#00b894] dark:bg-[#00a888]","bg-[#f2a600] dark:bg-[#d28e05]","bg-[#ee7fac] dark:bg-[#e24d8b]","bg-[#008a17] dark:bg-[#0aac23]"];
const _CHART_GUTTER=52;
const _CHART_ACROSS=20;
const _CHART_ACROSS_GROUPED=12;
function _calendar_short(day){
return(__rt.str(__rt.pyInt(__rt.pySlice(day,8,null,null)))+" "+__rt.str(__rt.pySlice(__rt.pyAt(_MONTHS,__rt.pySub(__rt.pyInt(__rt.pySlice(day,5,7,null)),1)),null,3,null))+" "+__rt.str(__rt.pySlice(day,null,4,null)));
}
function _cell_said(column,value){
return((value===null)?"–":(__rt.truthy(__rt.pyGet(column,"format"))?__rt.pyCall(__rt.pyKey(column,"format"),value):__rt.str(value)));
}
function _cell_path(places,zero,filled){
let parts,i,place,x,y,starts,ends;
parts=[];
for([i,place]of __rt.pyEnumerate(places)){
if(__rt.truthy(place)){
[x,y]=__rt.pyUnpack(place,2);
starts=((i===0)||(!__rt.truthy(__rt.pyAt(places,__rt.pySub(i,1)))));
ends=(__rt.eq(i,__rt.pySub(__rt.len(places),1))||(!__rt.truthy(__rt.pyAt(places,__rt.pyAdd(i,1)))));
parts.push((__rt.truthy(starts)?(__rt.truthy(filled)?("M"+__rt.str(x)+","+__rt.str(zero)+" L"+__rt.str(x)+","+__rt.str(y)):("M"+__rt.str(x)+","+__rt.str(y)+" h0")):("L"+__rt.str(x)+","+__rt.str(y))));
if(__rt.truthy(__rt.and(filled,()=>ends))){
parts.push(("L"+__rt.str(x)+","+__rt.str(zero)+" Z"));
}
}
}
return __rt.pyJoin(" ",parts);
}
function _cell_shift(at){
return((at<0.2)?"-12px":((at>0.8)?"calc(-100% + 12px)":"-50%"));
}
function _link_name(key){
return(__rt.contains(["sort","dir","search","page","hide"],key)?("filter."+__rt.str(key)):key);
}
function _link_with(query,written){
let after_it,words;
after_it=({...query,...written});
words=__rt.list(after_it).filter((name)=>__rt.truthy(__rt.or(__rt.pyAt(after_it,name),()=>(!__rt.contains(written,name))))).map((name)=>(__rt.str(__rt.pyQuotePlus(name,""))+"="+__rt.str(__rt.pyQuotePlus(__rt.pyAt(after_it,name),","))));
return("?"+__rt.str(__rt.pyJoin("&",words)));
}
function _choice_text(choice){
return((choice===null)?"none":((choice===true)?"yes":((choice===false)?"no":__rt.pyReplace(__rt.str(choice),",","%2C"))));
}
function _range_end(text){
let value;
if(((__rt.len(text)===10)&&(__rt.pyItem(text,4)==="-")&&(__rt.pyItem(text,7)==="-"))){
return text;
}
try{
value=__rt.pyFloat(text);
}catch(__e1){
if(__rt.pyCatches(__e1,["ValueError"])){
return null;
}else{
throw __e1;
}
}
return((__rt.pyAbs(value)<1e300)?value:null);
}
function _shown_filter(choices,text){
let names,low,high,ends;
if((choices==="chart")){
names=__rt.pySplit(text,",").filter((name)=>__rt.truthy(name)).map((name)=>((name==="none")?null:__rt.pyReplace(name,"%2C",",")));
return(__rt.contains(names,null)?[...names,"none"]:names);
}
[low,high]=__rt.pyUnpack((__rt.contains(text,"..")?__rt.pySlice(__rt.pySplit(text,".."),null,2,null):["",""]),2);
if(((choices===true)&&__rt.contains(text,".."))){
ends=({"min":_range_end(low),"max":_range_end(high)});
return __rt.pyDictFrom(__rt.list(ends).filter((name)=>(__rt.pyAt(ends,name)!==null)).map((name)=>[name,__rt.pyAt(ends,name)]));
}
names=[...__rt.pySplit(text,","),...(__rt.eq(low,high)?[low]:[])];
return __rt.list(((choices===true)?[true,false,null]:choices)).filter((choice)=>__rt.truthy(__rt.and(text,()=>__rt.contains(names,_choice_text(choice)))));
}
function _shown_filters(showing,columns){
let found;
found=__rt.pyDictFrom(__rt.list(columns).filter((column)=>__rt.truthy(__rt.pyGet(column,"filter"))).map((column)=>[__rt.pyKey(column,"key"),_shown_filter(__rt.pyKey(column,"filter"),__rt.pyGet(showing,_link_name(__rt.pyKey(column,"key")),""))]));
return __rt.pyDictFrom(__rt.list(found).filter((key)=>__rt.truthy(__rt.pyAt(found,key))).map((key)=>[key,__rt.pyAt(found,key)]));
}
function _table_refused(error){
return((!__rt.truthy(error))?"":(__rt.pyStartswith(error,"401")?"You need to sign in to see this.":(__rt.pyStartswith(error,"403")?"You don't have access to this.":"")));
}
function _sent_as(kind){
return((kind==="number")?({"align":"right"}):((kind==="numbers")?({"sortable":false}):(((kind==="date")||(kind==="datetime"))?({"format":_sent_date}):((kind==="bool")?({"format":((value)=>(__rt.truthy(value)?"Yes":"No"))}):({})))));
}
function _sent_date(value){
let day,offset;
day=_calendar_short(__rt.pySlice(value,null,10,null));
if((__rt.len(value)<16)){
return day;
}
offset=(((__rt.len(value)>19)&&(__rt.pyItem(value,-3)===":"))?__rt.pySlice(value,-6,null,null):"");
return((__rt.str(day)+", "+__rt.str(__rt.pySlice(value,11,16,null)))+((offset==="+00:00")?" UTC":(__rt.truthy(offset)?(" "+__rt.str(offset)):"")));
}
function _chart_number(value,prefix="",suffix="",decimals=null){
let size,digits;
size=__rt.pyAbs(value);
if((decimals===null)){
digits=(__rt.eq(size,__rt.pyInt(size))?(__rt.pyFormat(__rt.pyInt(size),",",false)):(__rt.pyFormat(size,",.2f",false)));
}else if((decimals<=0)){
digits=(__rt.pyFormat(size,",.0f",false));
}else if((decimals===1)){
digits=(__rt.pyFormat(size,",.1f",false));
}else if((decimals===2)){
digits=(__rt.pyFormat(size,",.2f",false));
}else{
digits=(__rt.pyFormat(size,",.3f",false));
}
return __rt.pyAdd(__rt.pyAdd(__rt.pyAdd(((value<0)?"-":""),prefix),digits),suffix);
}
function _chart_compact(value,prefix="",suffix=""){
let size,digits,unit,letter,count;
size=__rt.pyAbs(value);
digits=(__rt.eq(size,__rt.pyInt(size))?__rt.str(__rt.pyInt(size)):__rt.str(__rt.pyRound(size,2)));
for([unit,letter]of[__rt.tuple([1000000000,"B"]),__rt.tuple([1000000,"M"]),__rt.tuple([1000,"k"])]){
if(__rt.pyGe(size,unit)){
count=__rt.pyDiv(size,unit);
digits=__rt.pyAdd((__rt.eq(count,__rt.pyInt(count))?__rt.str(__rt.pyInt(count)):(__rt.pyFormat(count,".1f",false,true))),letter);
break;
}
}
return __rt.pyAdd(__rt.pyAdd(__rt.pyAdd(((value<0)?"-":""),prefix),digits),suffix);
}
function _chart_ticks(low,high){
let rough,scale,step,times,first,last;
if(__rt.pyLe(high,low)){
high=((low>=0)?__rt.pyAdd(low,1):__rt.pyAdd(low,__rt.pyAbs(low)));
low=__rt.pyMin(low,0);
}
rough=__rt.pyDiv(__rt.pySub(high,low),4);
scale=1.0;
while((__rt.pyMul(scale,10)<=rough)){
scale=__rt.pyMul(scale,10);
}
while(__rt.pyGt(scale,rough)){
scale=__rt.pyDiv(scale,10);
}
step=__rt.pyMul(scale,10);
for(times of[1,2,2.5,5]){
if((__rt.pyMul(scale,times)>=rough)){
step=__rt.pyMul(scale,times);
break;
}
}
first=__rt.pyMul(__rt.pyFloordiv(low,step),step);
last=__rt.pyMul(__rt.pyNeg(__rt.pyFloordiv(__rt.pyNeg(high),step)),step);
return __rt.pyRange((__rt.pyInt(__rt.pyRound(__rt.pyDiv(__rt.pySub(last,first),step)))+1)).map((n)=>__rt.pyRound(__rt.pyAdd(first,__rt.pyMul(step,n)),9));
}
function _chart_shift(at){
return((at<0.15)?"translateX(-6px)":((at>0.85)?"translateX(calc(-100% + 6px))":"translateX(-50%)"));
}
function _chart_y(value,low,high,height){
return __rt.pySub(height,__rt.pyMul(__rt.pyDiv(__rt.pySub(value,low),__rt.pySub(high,low)),height));
}
function _chart_said(row,x,keys,names,prefix="",suffix="",decimals=null){
let values;
values=__rt.list(keys).map((key)=>_chart_number(__rt.pyAt(row,key),prefix,suffix,decimals));
if((__rt.len(keys)===1)){
return(__rt.str(__rt.pyAt(row,x))+": "+__rt.str(__rt.pyPosition(values,0)));
}
return((__rt.str(__rt.pyAt(row,x))+": ")+__rt.pyJoin(", ",__rt.pyZip(names,values).map(([name,value])=>(__rt.str(name)+" "+__rt.str(value)))));
}
function _chart_move(key,active,count){
if(((key==="ArrowRight")||(key==="ArrowDown"))){
return __rt.pyMin(__rt.pyAdd(active,1),__rt.pySub(count,1));
}
if(((key==="ArrowLeft")||(key==="ArrowUp"))){
return((active>=0)?__rt.pyMax(__rt.pySub(active,1),0):__rt.pySub(count,1));
}
if((key==="Home")){
return 0;
}
if((key==="End")){
return __rt.pySub(count,1);
}
return active;
}
function _chart_total(row,keys,stacked){
return(__rt.truthy(stacked)?__rt.pySum(__rt.list(keys).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0))):__rt.pyAt(row,__rt.pyItem(keys,0)));
}
function _chart_bar(i,j,row,keys,stacked,horizontal,count,low,high,height){
let value,start,end,near,far,covered,gap,group,thick,radius,width,place,size;
value=(__rt.truthy(stacked)?__rt.pyMax(__rt.pyAt(row,__rt.pyAt(keys,j)),0):__rt.pyAt(row,__rt.pyAt(keys,j)));
start=(__rt.truthy(stacked)?__rt.pySum(__rt.list(__rt.pySlice(keys,null,j,null)).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0))):0);
end=__rt.pyAdd(start,value);
near=__rt.pyDiv(__rt.pySub(__rt.pyMin(start,end),low),__rt.pySub(high,low));
far=__rt.pyDiv(__rt.pySub(__rt.pyMax(start,end),low),__rt.pySub(high,low));
covered=__rt.and(stacked,()=>(__rt.pySum(__rt.list(__rt.pySlice(keys,__rt.pyAdd(j,1),null,null)).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0)))>0));
gap=(__rt.truthy(__rt.and(stacked,()=>(start>0)))?2:0);
group=(__rt.truthy(stacked)?1:__rt.len(keys));
if(__rt.truthy(horizontal)){
thick=((group===1)?_CHART_ACROSS:_CHART_ACROSS_GROUPED);
radius=(__rt.truthy(covered)?"0":((value>=0)?"0 4px 4px 0":"4px 0 0 4px"));
return({"key":(__rt.str(i)+"-"+__rt.str(j)),"row":i,"series":j,"style":(("position: absolute; left: calc("+__rt.floatStr(__rt.pyRound(__rt.pyMul(near,100),3))+"% + "+__rt.str(gap)+"px); width: max(calc("+__rt.floatStr(__rt.pyRound(__rt.pyMul(__rt.pySub(far,near),100),3))+"% - "+__rt.str(gap)+"px), "+__rt.str(((value===0)?0:1))+"px); ")+("top: "+__rt.str(((group===1)?0:__rt.pyMul(j,__rt.pyAdd(thick,2))))+"px; height: "+__rt.str(thick)+"px; border-radius: "+__rt.str(radius)))});
}
width=("min(24px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(60,__rt.pyMul(count,group)),3))+"%)");
place=((group===1)?("left: "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i,0.5),100),count),3))+"%; width: "+__rt.str(width)+"; transform: translateX(-50%)"):("left: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i,0.5),100),count),3))+"% + "+__rt.floatStr(__rt.pySub(j,__rt.pyDiv(group,2)))+" * ("+__rt.str(width)+" + 2px)); width: "+__rt.str(width)));
radius=(__rt.truthy(covered)?"0":((value>=0)?"4px 4px 0 0":"0 0 4px 4px"));
size=__rt.pySub(__rt.pyMul(__rt.pySub(far,near),height),gap);
return({"key":(__rt.str(i)+"-"+__rt.str(j)),"row":i,"series":j,"style":(("position: absolute; "+__rt.str(place)+"; top: "+__rt.floatStr(__rt.pyRound(__rt.pySub(height,__rt.pyMul(far,height)),2))+"px; ")+("height: "+__rt.str(__rt.pyRound((__rt.truthy(stacked)?__rt.pyMax(size,0):__rt.pyMax(size,1)),2))+"px; border-radius: "+__rt.str(radius)))});
}
function _bar_name(value,step,years){
let day,month,year,name;
if((value===null)){
return"No value";
}
if((!__rt.truthy(step))){
return((value===true)?"Yes":((value===false)?"No":__rt.str(value)));
}
if((step==="year")){
return __rt.pySlice(value,null,4,null);
}
[day,month,year]=__rt.pyUnpack(__rt.pySplit(_calendar_short(value)," "),3);
name=((step==="month")?month:(__rt.str(day)+" "+__rt.str(month)));
return(__rt.truthy(years)?(__rt.str(name)+" "+__rt.str(year)):name);
}
function Icon(__props={}){
const name=__props.name;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el1,"class",("shrink-0 "+__rt.str(((size()==="sm")?"size-3.5":((size()==="lg")?"size-5":"size-4"))))));
__el1.setAttribute("viewBox","0 0 24 24");
__el1.setAttribute("fill","none");
__el1.setAttribute("stroke","currentColor");
__el1.setAttribute("stroke-width","2");
__el1.setAttribute("stroke-linecap","round");
__el1.setAttribute("stroke-linejoin","round");
__el1.setAttribute("aria-hidden","true");
const __el2=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.effect(()=>__rt.attr(__el2,"d",__rt.pyGet(ICONS,name(),"")));
__el1.appendChild(__el2);
return __el1;
}
function Spinner(__props={}){
const label=__props.label??(()=>"Loading");
const size=__props.size??(()=>"md");
const variant=__props.variant??(()=>"ring");
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__el1.className="inline-flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400";
__el1.setAttribute("role","status");
__rt.effect(()=>__rt.attr(__el1,"aria-label",(label()?label():"Loading")));
const __show2=__rt.when(()=>(variant()==="dots"),()=>{
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("inline-flex items-center "+__rt.str(((size()==="sm")?"h-3.5 gap-0.5":((size()==="lg")?"h-6 gap-1.5":"h-4 gap-1"))))));
__el3.setAttribute("aria-hidden","true");
const __list4=__rt.each(()=>["[animation-delay:-0.32s]","[animation-delay:-0.16s]","[animation-delay:0s]"],(delay)=>delay,(delay)=>{
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("rounded-full bg-accent animate-spidder-dots motion-reduce:animate-pulse "+__rt.str(delay.get())+__rt.str(((size()==="sm")?" size-1":((size()==="lg")?" size-2.5":" size-1.5"))))));
return __el5;
});
__el3.appendChild(__list4);
return __el3;
},()=>{
const __el6=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el6,"class",("animate-spin text-accent motion-reduce:animate-[spin_3s_linear_infinite] "+__rt.str(((size()==="sm")?"size-3.5":((size()==="lg")?"size-6":"size-4"))))));
__el6.setAttribute("viewBox","0 0 24 24");
__el6.setAttribute("fill","none");
__el6.setAttribute("aria-hidden","true");
const __el7=document.createElementNS("http://www.w3.org/2000/svg","circle");
__el7.setAttribute("class","opacity-15");
__el7.setAttribute("cx","12");
__el7.setAttribute("cy","12");
__el7.setAttribute("r","9");
__el7.setAttribute("stroke","currentColor");
__el7.setAttribute("stroke-width","3");
__el6.appendChild(__el7);
const __el8=document.createElementNS("http://www.w3.org/2000/svg","path");
__el8.setAttribute("d","M21 12a9 9 0 0 0-9-9");
__el8.setAttribute("stroke","currentColor");
__el8.setAttribute("stroke-width","3");
__el8.setAttribute("stroke-linecap","round");
__el6.appendChild(__el8);
return __el6;
});
__el1.appendChild(__show2);
const __show9=__rt.when(()=>label(),()=>{
const __el10=document.createElement("span");
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(label());});
__el10.appendChild(__txt11);
return __el10;
},null);
__el1.appendChild(__show9);
return __el1;
}
function Button(__props={}){
const label=__props.label;
const on_click=__props.on_click??null;
const variant=__props.variant??(()=>"primary");
const size=__props.size??(()=>"md");
const disabled=__props.disabled??(()=>false);
const type=__props.type??(()=>"button");
const icon=__props.icon??(()=>"");
const loading=__props.loading??(()=>false);
const end_icon=__props.end_icon??(()=>"");
const className=__props.className??(()=>"");
const expanded=__props.expanded??(()=>null);
const popup=__props.popup??(()=>"");
const id=__props.id??(()=>"");
const __el1=document.createElement("button");
__rt.effect(()=>__rt.attr(__el1,"class",("group/button relative isolate inline-flex w-fit shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden font-medium whitespace-nowrap transition duration-150 ease-out select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0 "+__rt.str(ACCENT_RING)+" "+__rt.str(((size()==="sm")?"h-8 rounded-lg px-3 text-xs ":((size()==="lg")?"h-11 rounded-xl px-5 text-base ":"h-9 rounded-lg px-3.5 text-sm ")))+__rt.str(((variant()==="secondary")?"bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_1px_2px_rgb(24_24_27/0.06)] hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-50 hover:ring-zinc-950/15 dark:hover:ring-white/[0.21] forced-colors:border":((variant()==="soft")?"bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10 hover:bg-accent/10 forced-colors:border":((variant()==="ghost")?"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-zinc-50":((variant()==="beam")?"border border-transparent font-semibold text-zinc-900 dark:text-zinc-100 animate-spidder-beam [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-200)_100%)_border-box] dark:[background:linear-gradient(var(--color-zinc-900),var(--color-zinc-900))_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-700)_0%,var(--color-zinc-700)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-700)_100%)_border-box] shadow-md shadow-accent/15 hover:shadow-lg hover:shadow-accent/20 motion-reduce:animate-none":((variant()==="danger")?("bg-red-600 bg-linear-to-b from-red-600 to-red-700 text-white ring-1 ring-red-700/70 inset-shadow-[0_1px_0_rgb(255_255_255/0.22)] shadow-[0_1px_2px_rgb(127_29_29/0.25),0_6px_16px_-6px_rgb(220_38_38/0.55)] hover:from-red-700 hover:to-red-800 forced-colors:border "+"before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"):"bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/30 forced-colors:border before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden")))))))));
__rt.effect(()=>__rt.attr(__el1,"id",(id()?id():null)));
__rt.effect(()=>__rt.attr(__el1,"type",type()));
__rt.effect(()=>__rt.attr(__el1,"disabled",(disabled()||loading())));
__rt.effect(()=>__rt.attr(__el1,"aria-busy",(loading()?"true":null)));
__rt.effect(()=>__rt.attr(__el1,"aria-expanded",((expanded()===null)?null:(expanded()?"true":"false"))));
__rt.effect(()=>__rt.attr(__el1,"aria-haspopup",(popup()?popup():null)));
__el1.addEventListener("click",()=>{if(on_click)on_click();});
const __show2=__rt.when(()=>loading(),()=>{
const __c3=Spinner({label:()=>"",size:()=>"sm"});
return __c3;
},()=>{
const __show4=__rt.when(()=>icon(),()=>{
const __c5=Icon({name:()=>icon(),size:()=>((size()==="sm")?"sm":"md")});
return __c5;
},null);
return __show4;
});
__el1.appendChild(__show2);
const __el6=document.createElement("span");
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(label());});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
const __show8=__rt.when(()=>end_icon(),()=>{
const __el9=document.createElement("span");
__el9.className="-mr-1 opacity-60 transition-transform duration-150 group-hover/button:translate-x-0.5";
const __c10=Icon({name:()=>end_icon(),size:()=>"sm"});
__el9.appendChild(__c10);
return __el9;
},null);
__el1.appendChild(__show8);
return __el1;
}
function Badge(__props={}){
const label=__props.label;
const tone=__props.tone??(()=>"slate");
const dot=__props.dot??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset "+__rt.str(((tone()==="green")?"bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-600/20 dark:ring-emerald-400/30":((tone()==="amber")?"bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 ring-amber-600/25 dark:ring-amber-400/35":((tone()==="red")?"bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 ring-red-600/20 dark:ring-red-400/30":((tone()==="blue")?"bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-600/20 dark:ring-sky-400/30":((tone()==="indigo")?"bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-indigo-600/20 dark:ring-indigo-400/30":"bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 ring-zinc-500/20")))))))));
const __show2=__rt.when(()=>dot(),()=>{
const __el3=document.createElement("span");
__el3.className="relative flex size-1.5";
const __show4=__rt.when(()=>(tone()==="green"),()=>{
const __el5=document.createElement("span");
__el5.className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden";
return __el5;
},null);
__el3.appendChild(__show4);
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("relative inline-flex size-1.5 rounded-full "+__rt.str(((tone()==="green")?"bg-emerald-500":((tone()==="amber")?"bg-amber-500":((tone()==="red")?"bg-red-500":((tone()==="blue")?"bg-sky-500":((tone()==="indigo")?"bg-indigo-500":"bg-zinc-400 dark:bg-zinc-500")))))))));
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el7=document.createElement("span");
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(label());});
__el7.appendChild(__txt8);
__el1.appendChild(__el7);
return __el1;
}
function Avatar(__props={}){
const name=__props.name;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const initials=__rt.computed(()=>__rt.pyUpper(__rt.pyJoin("",__rt.pySlice(__rt.pySplit(name()).map((part)=>__rt.pyItem(part,0)),null,2,null))));
const letters=__rt.computed(()=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ");
const tone=__rt.computed(()=>__rt.pyMod((__rt.pyFind(letters.get(),__rt.pySlice(initials.get(),null,1,null))+__rt.pyFind(letters.get(),__rt.pySlice(initials.get(),-1,null,null))+__rt.len(name())),6));
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-zinc-950 shadow-[0_1px_2px_rgb(24_24_27/0.15)] "+__rt.str(((size()==="sm")?"size-7 text-[11px] ":((size()==="lg")?"size-12 text-base ":"size-9 text-sm ")))+__rt.str(__rt.pyAt(AVATAR_TONES,tone.get())))));
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"aria-label",name()));
__rt.effect(()=>__rt.attr(__el1,"title",name()));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(initials.get());});
__el1.appendChild(__txt2);
return __el1;
}
function TextField(__props={}){
const value=__props.value;
const on_input=__props.on_input;
const label=__props.label??(()=>"");
const placeholder=__props.placeholder??(()=>"");
const type=__props.type??(()=>"text");
const hint=__props.hint??(()=>"");
const error=__props.error??(()=>"");
const icon=__props.icon??(()=>"");
const id=__props.id??(()=>"");
const autocomplete=__props.autocomplete??(()=>"");
const on_blur=__props.on_blur??null;
const className=__props.className??(()=>"");
const generated=__rt.uniqueId("field");
const field=__rt.computed(()=>(id()?id():generated));
const __el1=document.createElement("label");
__el1.className="group/field flex flex-col gap-1.5";
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("span");
__el3.className="text-sm font-medium text-zinc-800 dark:text-zinc-200";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __el5=document.createElement("div");
__el5.className="relative flex items-center";
const __show6=__rt.when(()=>icon(),()=>{
const __el7=document.createElement("span");
__rt.effect(()=>__rt.attr(__el7,"class",("pointer-events-none absolute left-3 transition-colors duration-150 "+__rt.str((error()?"text-red-400":"text-zinc-400 dark:text-zinc-500 group-focus-within/field:text-accent-ink")))));
const __c8=Icon({name:()=>icon()});
__el7.appendChild(__c8);
return __el7;
},null);
__el5.appendChild(__show6);
const __el9=document.createElement("input");
__rt.effect(()=>__rt.attr(__el9,"class",("h-10 w-full rounded-lg bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-950 dark:text-zinc-50 shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset transition duration-150 forced-colors:border placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-4 focus:outline-offset-0 "+__rt.str((icon()?"pl-9.5 ":""))+__rt.str((error()?"ring-red-300 dark:ring-red-500/50 focus:ring-red-500 focus:outline-red-500/15":"ring-zinc-950/12 dark:ring-white/[0.17] hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:ring-accent focus:outline-accent/10")))));
__rt.effect(()=>__rt.attr(__el9,"id",(id()?id():null)));
__rt.effect(()=>__rt.attr(__el9,"type",type()));
__rt.effect(()=>__rt.attr(__el9,"value",value()));
__rt.effect(()=>__rt.attr(__el9,"autocomplete",(autocomplete()?autocomplete():null)));
__rt.effect(()=>__rt.attr(__el9,"placeholder",placeholder()));
__rt.effect(()=>__rt.attr(__el9,"aria-label",(label()?label():(placeholder()?placeholder():null))));
__rt.effect(()=>__rt.attr(__el9,"aria-invalid",(error()?"true":null)));
__rt.effect(()=>__rt.attr(__el9,"aria-describedby",(error()?(__rt.str(field.get())+"-error"):(hint()?(__rt.str(field.get())+"-hint"):null))));
__el9.addEventListener("input",(__e)=>{if(on_input)on_input(__rt.value(__e));});
__el9.addEventListener("blur",()=>{if(on_blur)on_blur();});
__el5.appendChild(__el9);
__el1.appendChild(__el5);
const __show10=__rt.when(()=>error(),()=>{
const __el11=document.createElement("span");
__el11.className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400";
__rt.effect(()=>__rt.attr(__el11,"id",(__rt.str(field.get())+"-error")));
const __c12=Icon({name:()=>"error",size:()=>"sm"});
__el11.appendChild(__c12);
const __el13=document.createElement("span");
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(error());});
__el13.appendChild(__txt14);
__el11.appendChild(__el13);
return __el11;
},()=>{
const __show15=__rt.when(()=>hint(),()=>{
const __el16=document.createElement("span");
__el16.className="text-xs text-zinc-500 dark:text-zinc-400";
__rt.effect(()=>__rt.attr(__el16,"id",(__rt.str(field.get())+"-hint")));
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str(hint());});
__el16.appendChild(__txt17);
return __el16;
},null);
return __show15;
});
__el1.appendChild(__show10);
return __el1;
}
function Alert(__props={}){
const title=__props.title;
const content=__props.content??null;
const children=__props.children??null;
const tone=__props.tone??(()=>"info");
const on_close=__props.on_close??null;
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("relative flex gap-3.5 overflow-hidden rounded-xl bg-white dark:bg-zinc-900 p-4 text-sm ring-1 shadow-[0_1px_2px_rgb(24_24_27/0.04)] forced-colors:border "+__rt.str(((tone()==="success")?"bg-linear-to-r from-emerald-50 dark:from-emerald-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-emerald-600/15 dark:ring-emerald-400/25":((tone()==="warning")?"bg-linear-to-r from-amber-50 dark:from-amber-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-amber-600/20 dark:ring-amber-400/30":((tone()==="error")?"bg-linear-to-r from-red-50 dark:from-red-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-red-600/15 dark:ring-red-400/25":"bg-linear-to-r from-sky-50 dark:from-sky-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-sky-600/15 dark:ring-sky-400/25")))))));
__rt.effect(()=>__rt.attr(__el1,"role",(((tone()==="error")||(tone()==="warning"))?"alert":"status")));
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",("absolute inset-y-0 left-0 w-1 "+__rt.str(((tone()==="success")?"bg-emerald-500":((tone()==="warning")?"bg-amber-500":((tone()==="error")?"bg-red-500":"bg-sky-500")))))));
__el1.appendChild(__el2);
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset "+__rt.str(((tone()==="success")?"bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-600/15 dark:ring-emerald-400/25":((tone()==="warning")?"bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-amber-600/20 dark:ring-amber-400/30":((tone()==="error")?"bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400 ring-red-600/15 dark:ring-red-400/25":"bg-sky-100 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 ring-sky-600/15 dark:ring-sky-400/25")))))));
const __c4=Icon({name:()=>(((tone()==="success")||(tone()==="warning")||(tone()==="error"))?tone():"info")});
__el3.appendChild(__c4);
__el1.appendChild(__el3);
const __el5=document.createElement("div");
__rt.attr(__el5,"class",("flex flex-col gap-1 pt-1"+__rt.str((__rt.truthy(on_close)?" pr-8":""))));
const __el6=document.createElement("span");
__el6.className="font-semibold text-zinc-950 dark:text-zinc-50";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(title());});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __el8=document.createElement("div");
__el8.className="text-zinc-600 dark:text-zinc-400";
const __slot9=content?content():document.createDocumentFragment();
__el8.appendChild(__slot9);
const __slot10=children?children():document.createDocumentFragment();
__el8.appendChild(__slot10);
__el5.appendChild(__el8);
__el1.appendChild(__el5);
const __show11=__rt.when(()=>__rt.truthy(on_close),()=>{
const __el12=document.createElement("button");
__rt.attr(__el12,"class",("absolute top-3 right-3 cursor-pointer rounded-md p-1 text-zinc-500 dark:text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-300 "+__rt.str(ACCENT_RING)));
__el12.setAttribute("type","button");
__el12.setAttribute("aria-label","Dismiss");
__el12.addEventListener("click",()=>{if(on_close)on_close();});
const __c13=Icon({name:()=>"x",size:()=>"sm"});
__el12.appendChild(__c13);
return __el12;
},null);
__el1.appendChild(__show11);
return __el1;
}
function Pagination(__props={}){
const page=__props.page;
const pages=__props.pages;
const on_change=__props.on_change;
const variant=__props.variant??(()=>"numbers");
const siblings=__props.siblings??(()=>1);
const label=__props.label??(()=>"Pages");
const className=__props.className??(()=>"");
const shown=__rt.computed(()=>__rt.pyRange(1,(pages()+1)).filter((n)=>((n===1)||__rt.eq(n,pages())||(__rt.pyAbs(__rt.pySub(n,page()))<=siblings())||((n===2)&&(__rt.pySub(page(),siblings())===3))||(__rt.eq(n,__rt.pySub(pages(),1))&&((page()+siblings())===__rt.pySub(pages(),2))))));
const first=__rt.computed(()=>(page()<=1));
const last=__rt.computed(()=>(page()>=pages()));
const __el1=document.createElement("nav");
__el1.className="flex";
__rt.effect(()=>__rt.attr(__el1,"aria-label",label()));
const __el2=document.createElement("ul");
__el2.className="flex items-center gap-1";
const __el3=document.createElement("li");
const __el4=document.createElement("button");
__rt.effect(()=>__rt.attr(__el4,"class",(_STEP+ACCENT_RING+(first.get()?" cursor-not-allowed text-zinc-400 dark:text-zinc-500":" text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")+((variant()==="simple")?" pr-3 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-xs":""))));
__el4.setAttribute("type","button");
__el4.setAttribute("aria-label","Previous page");
__rt.effect(()=>__rt.attr(__el4,"aria-disabled",(first.get()?"true":null)));
__el4.addEventListener("click",()=>((!first.get())?on_change(__rt.pySub(page(),1)):undefined));
const __c5=Icon({name:()=>"chevron-left",size:()=>"sm"});
__el4.appendChild(__c5);
const __el6=document.createElement("span");
__el6.className="max-sm:sr-only";
const __txt7=document.createTextNode("Previous");
__el6.appendChild(__txt7);
__el4.appendChild(__el6);
__el3.appendChild(__el4);
__el2.appendChild(__el3);
const __el8=document.createElement("li");
__rt.effect(()=>__rt.attr(__el8,"class",("px-3 text-sm whitespace-nowrap text-zinc-500 dark:text-zinc-400 tabular-nums "+__rt.str(((variant()==="simple")?"":"sm:hidden")))));
const __el9=document.createElement("span");
const __txt10=document.createTextNode("Page ");
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("span");
__el11.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(page());});
__el11.appendChild(__txt12);
__el8.appendChild(__el11);
const __el13=document.createElement("span");
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=(" of "+__rt.str(pages()));});
__el13.appendChild(__txt14);
__el8.appendChild(__el13);
__el2.appendChild(__el8);
const __show15=__rt.when(()=>(variant()!=="simple"),()=>{
const __list16=__rt.each(()=>__rt.pyEnumerate(shown.get()),([i,n])=>__rt.str(n),(__item0)=>{
const __el17=document.createElement("li");
__el17.className="flex items-center gap-1 max-sm:hidden";
const __show18=__rt.when(()=>((__item0.get().at(0)>0)&&(__rt.pySub(__item0.get().at(1),__rt.pyAt(shown.get(),__rt.pySub(__item0.get().at(0),1)))>1)),()=>{
const __el19=document.createElement("span");
__el19.className="grid w-6 place-items-center text-zinc-400 dark:text-zinc-500";
__el19.setAttribute("aria-hidden","true");
const __txt20=document.createTextNode("…");
__el19.appendChild(__txt20);
return __el19;
},null);
__el17.appendChild(__show18);
const __el21=document.createElement("button");
__rt.effect(()=>__rt.attr(__el21,"class",("grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm tabular-nums transition duration-150 motion-reduce:transition-none "+__rt.str(ACCENT_RING)+__rt.str((__rt.eq(__item0.get().at(1),page())?" bg-accent bg-linear-to-b from-white/15 to-transparent font-semibold text-accent-contrast shadow-sm shadow-accent/25 ring-1 ring-accent-strong forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]":" font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")))));
__el21.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el21,"aria-label",("Page "+__rt.str(__item0.get().at(1)))));
__rt.effect(()=>__rt.attr(__el21,"aria-current",(__rt.eq(__item0.get().at(1),page())?"page":null)));
__el21.addEventListener("click",()=>on_change(__item0.get().at(1)));
const __txt22=document.createTextNode("");
__rt.effect(()=>{__txt22.data=__rt.str(__item0.get().at(1));});
__el21.appendChild(__txt22);
__el17.appendChild(__el21);
return __el17;
});
return __list16;
},null);
__el2.appendChild(__show15);
const __el23=document.createElement("li");
const __el24=document.createElement("button");
__rt.effect(()=>__rt.attr(__el24,"class",(_STEP+ACCENT_RING+(last.get()?" cursor-not-allowed text-zinc-400 dark:text-zinc-500":" text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")+((variant()==="simple")?" pl-3 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-xs":""))));
__el24.setAttribute("type","button");
__el24.setAttribute("aria-label","Next page");
__rt.effect(()=>__rt.attr(__el24,"aria-disabled",(last.get()?"true":null)));
__el24.addEventListener("click",()=>((!last.get())?on_change((page()+1)):undefined));
const __el25=document.createElement("span");
__el25.className="max-sm:sr-only";
const __txt26=document.createTextNode("Next");
__el25.appendChild(__txt26);
__el24.appendChild(__el25);
const __c27=Icon({name:()=>"chevron-right",size:()=>"sm"});
__el24.appendChild(__c27);
__el23.appendChild(__el24);
__el2.appendChild(__el23);
__el1.appendChild(__el2);
return __el1;
}
function Table(__props={}){
const columns=__props.columns;
const rows=__props.rows;
const empty=__props.empty??(()=>"Nothing here yet");
const striped=__props.striped??(()=>false);
const cell=__props.cell??null;
const className=__props.className??(()=>"");
const label=__props.label??(()=>"");
const page_size=__props.page_size??(()=>0);
const sort_by=__rt.signal("");
const set_sort_by=(v)=>sort_by.set(v);
const descending=__rt.signal(false);
const set_descending=(v)=>descending.set(v);
const page=__rt.signal(1);
const set_page=(v)=>page.set(v);
const pages=__rt.computed(()=>(page_size()?__rt.pyMax(1,__rt.pyFloordiv(__rt.pySub((__rt.len(rows())+page_size()),1),page_size())):1));
const current=__rt.computed(()=>__rt.pyMin(page.get(),pages.get()));
const start=__rt.computed(()=>__rt.pyMul(__rt.pySub(current.get(),1),page_size()));
const end=__rt.computed(()=>__rt.pyMin((start.get()+page_size()),__rt.len(rows())));
const shown=__rt.computed(()=>(sort_by.get()?[...__rt.sorted(rows().filter((row)=>(__rt.pyAt(row,sort_by.get())!==null)),((row)=>__rt.pyAt(row,sort_by.get())),descending.get()),...rows().filter((row)=>(__rt.pyAt(row,sort_by.get())===null))]:rows()));
function sort(key){
let again,stop;
again=__rt.eq(sort_by.get(),key);
stop=__rt.and(again,()=>descending.get());
set_sort_by((__rt.truthy(stop)?"":key));
set_descending(__rt.and(again,()=>(!__rt.truthy(stop))));
set_page(1);
return null;
}
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("relative overflow-x-auto rounded-2xl "+__rt.str(SURFACE)));
const __el2=document.createElement("table");
__rt.attr(__el2,"class",TABLE);
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()||null)));
const __el3=document.createElement("thead");
__rt.attr(__el3,"class",TABLE_HEAD);
const __el4=document.createElement("tr");
const __list5=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c6=_TableHeader({column:()=>column.get(),order:()=>(__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?(descending.get()?"descending":"ascending"):""),on_sort:sort});
return __c6;
});
__el4.appendChild(__list5);
__el3.appendChild(__el4);
__el2.appendChild(__el3);
const __el7=document.createElement("tbody");
__rt.attr(__el7,"class",TABLE_BODY);
const __list8=__rt.each(()=>(page_size()?__rt.pySlice(shown.get(),start.get(),end.get(),null):shown.get()),null,(row)=>{
const __el9=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el9,"class",(TABLE_ROW+(striped()?TABLE_STRIPE:""))));
const __list10=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c11=_TableData({column:()=>column.get(),row:()=>row.get(),first:()=>__rt.eq(__rt.pyKey(column.get(),"key"),__rt.pyKey(__rt.pyPosition(columns(),0),"key")),cell:cell});
return __c11;
});
__el9.appendChild(__list10);
return __el9;
});
__el7.appendChild(__list8);
__el2.appendChild(__el7);
__el1.appendChild(__el2);
const __show12=__rt.when(()=>(!__rt.truthy(shown.get())),()=>{
const __c13=_TableEmpty({text:()=>empty()});
return __c13;
},null);
__el1.appendChild(__show12);
const __show14=__rt.when(()=>(pages.get()>1),()=>{
const __c15=_TableFooter({first:()=>(start.get()+1),last:()=>end.get(),total:()=>__rt.str(__rt.len(rows())),page:()=>current.get(),pages:()=>pages.get(),on_page:set_page,label:()=>label()});
return __c15;
},null);
__el1.appendChild(__show14);
return __el1;
}
function _TableHeader(__props={}){
const column=__props.column;
const order=__props.order;
const on_sort=__props.on_sort;
const __el1=document.createElement("th");
__rt.effect(()=>__rt.attr(__el1,"class",("px-5 py-3 text-[11px] font-semibold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase "+__rt.str(((__rt.pyGet(column(),"align","left")==="right")?"text-right":"text-left")))));
__el1.setAttribute("scope","col");
__rt.effect(()=>__rt.attr(__el1,"aria-sort",(order()||null)));
const __show2=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"sortable",true)),()=>{
const __el3=document.createElement("button");
__rt.effect(()=>__rt.attr(__el3,"class",("group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 uppercase transition hover:text-zinc-950 dark:hover:text-zinc-50 "+__rt.str(ACCENT_RING)+" "+__rt.str((order()?"text-zinc-950 dark:text-zinc-50":"")))));
__el3.setAttribute("type","button");
__el3.addEventListener("click",()=>on_sort(__rt.pyKey(column(),"key")));
const __el4=document.createElement("span");
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyKey(column(),"label"));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("transition "+__rt.str((order()?"opacity-100":"opacity-0 group-hover:opacity-50")))));
const __c7=Icon({name:()=>((order()==="ascending")?"chevron-up":"chevron-down"),size:()=>"sm"});
__el6.appendChild(__c7);
__el3.appendChild(__el6);
return __el3;
},()=>{
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",(__rt.truthy(__rt.pyKey(column(),"label"))?"":"sr-only")));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.or(__rt.pyKey(column(),"label"),()=>__rt.pyKey(column(),"key")));});
__el8.appendChild(__txt9);
return __el8;
});
__el1.appendChild(__show2);
return __el1;
}
function _TableData(__props={}){
const column=__props.column;
const row=__props.row;
const first=__props.first;
const cell=__props.cell;
const __el1=document.createElement("td");
__rt.effect(()=>__rt.attr(__el1,"class",("px-5 py-3.5 whitespace-nowrap "+__rt.str(((__rt.pyGet(column(),"align","left")==="right")?"text-right text-zinc-700 dark:text-zinc-300 tabular-nums":(first()?"font-medium text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400"))))));
const __show2=__rt.when(()=>__rt.truthy(cell),()=>{
const __pick3=__rt.pick(cell,[{get:()=>row()},{get:()=>__rt.pyKey(column(),"key")}],()=>{
const __c4=TableCell({column:()=>column(),row:()=>row()});
return __c4;
});
return __pick3;
},()=>{
const __c5=TableCell({column:()=>column(),row:()=>row()});
return __c5;
});
__el1.appendChild(__show2);
return __el1;
}
function _TableEmpty(__props={}){
const text=__props.text;
const __el1=document.createElement("div");
__el1.className="flex flex-col items-center gap-3 px-4 py-14 text-center";
const __el2=document.createElement("span");
__el2.className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-b from-zinc-50 dark:from-zinc-800/50 to-zinc-100 dark:to-zinc-800 text-zinc-400 dark:text-zinc-500 ring-1 ring-inset ring-zinc-950/5 dark:ring-white/10";
const __c3=Icon({name:()=>"search",size:()=>"lg"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="text-sm font-medium text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(text());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function _TableFooter(__props={}){
const first=__props.first;
const last=__props.last;
const total=__props.total;
const page=__props.page;
const pages=__props.pages;
const on_page=__props.on_page;
const label=__props.label??(()=>"");
const __el1=document.createElement("div");
__el1.className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-950/[0.06] dark:border-white/10 px-5 py-3";
const __el2=document.createElement("span");
__el2.className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(((last()>first())?(__rt.str(first())+"–"+__rt.str(last())+" of "+__rt.str(total())):(__rt.str(last())+" of "+__rt.str(total()))));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="-my-1";
const __c5=Pagination({page:()=>page(),pages:()=>pages(),on_change:on_page,label:()=>(label()?(__rt.str(label())+" pages"):"Table pages")});
__el4.appendChild(__c5);
__el1.appendChild(__el4);
return __el1;
}
function TableCell(__props={}){
const column=__props.column;
const row=__props.row;
const className=__props.className??(()=>"");
const value=__rt.computed(()=>__rt.pyAt(row(),__rt.pyKey(column(),"key")));
const text=__rt.computed(()=>((value.get()===null)?"–":(__rt.truthy(__rt.pyGet(column(),"format",null))?__rt.pyCall(__rt.pyKey(column(),"format"),value.get()):__rt.str(value.get()))));
const __show1=__rt.when(()=>((value.get()===null)||(!__rt.truthy(__rt.or(__rt.pyGet(column(),"avatar",false),()=>__rt.pyGet(column(),"badge",null))))),()=>{
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",className()));
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(text.get());});
__el2.appendChild(__txt3);
return __el2;
},()=>{
const __show4=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"avatar",false)),()=>{
const __el5=document.createElement("div");
__el5.className="flex items-center gap-3";
const __c6=Avatar({name:()=>text.get(),size:()=>"sm"});
__el5.appendChild(__c6);
const __el7=document.createElement("span");
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(text.get());});
__el7.appendChild(__txt8);
__el5.appendChild(__el7);
return __el5;
},()=>{
const __c9=Badge({label:()=>text.get(),tone:()=>__rt.pyGet(__rt.pyKey(column(),"badge"),__rt.str(value.get()),"slate"),dot:()=>true,className:()=>className()});
return __c9;
});
return __show4;
});
return __show1;
}
function ChartCell(__props={}){
const column=__props.column;
const row=__props.row;
const className=__props.className??(()=>"");
const value=__rt.computed(()=>__rt.pyAt(row(),__rt.pyKey(column(),"key")));
const chart=__rt.computed(()=>__rt.pyGet(column(),"chart",""));
const listed=__rt.computed(()=>__rt.pyIsinstance(value.get(),["list"]));
const there=__rt.computed(()=>(listed.get()&&__rt.pyAny(__rt.list(value.get()).map((number)=>(number!==null)))));
const __show1=__rt.when(()=>((chart.get()==="progress")&&__rt.pyIsinstance(value.get(),["int","float"])),()=>{
const __c2=_CellProgress({value:()=>value.get(),most:()=>__rt.or(__rt.pyGet(column(),"max"),()=>100),column:()=>column(),className:()=>className()});
return __c2;
},()=>{
const __show3=__rt.when(()=>(there.get()&&((chart.get()==="line")||(chart.get()==="bars"))),()=>{
const __c4=_CellTrend({values:()=>value.get(),bars:()=>(chart.get()==="bars"),column:()=>column(),className:()=>className()});
return __c4;
},()=>{
const __c5=TableCell({column:()=>column(),row:()=>((listed.get()&&(!there.get()))?__rt.pyDictOf([__rt.pyKey(column(),"key"),null]):row()),className:()=>className()});
return __c5;
});
return __show3;
});
return __show1;
}
function _CellProgress(__props={}){
const value=__props.value;
const most=__props.most;
const column=__props.column;
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__el1.className="flex items-center gap-2.5";
const __el2=document.createElement("div");
__el2.className="h-2 w-16 shrink-0 overflow-hidden rounded-full bg-zinc-950/[0.08] dark:bg-white/[0.12] sm:w-23 forced-colors:border forced-colors:border-[color:CanvasText]";
__el2.setAttribute("aria-hidden","true");
const __el3=document.createElement("div");
__el3.className="h-full rounded-full bg-accent forced-colors:bg-[CanvasText]";
__rt.effect(()=>__rt.attr(__el3,"style",("width: "+__rt.str(__rt.pyRound(__rt.pyMul(__rt.pyMin(__rt.pyMax(__rt.pyDiv(value(),most()),0),1),100),1))+"%")));
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="tabular-nums";
const __show5=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"format")),()=>{
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyCall(__rt.pyKey(column(),"format"),value()));});
return __txt6;
},()=>{
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(__rt.pyRound(__rt.pyMul(__rt.pyDiv(value(),most()),100)))+"%");});
return __txt7;
});
__el4.appendChild(__show5);
__el1.appendChild(__el4);
return __el1;
}
function _CellTrend(__props={}){
const values=__props.values;
const bars=__props.bars;
const column=__props.column;
const className=__props.className??(()=>"");
const active=__rt.signal(-1);
const set_active=(v)=>active.set(v);
const count=__rt.computed(()=>__rt.len(values()));
const there=__rt.computed(()=>values().filter((value)=>(value!==null)));
const names=__rt.computed(()=>__rt.or(__rt.pyGet(column(),"points"),()=>[]));
const low=__rt.computed(()=>__rt.pyMin(0,__rt.pyMin(there.get())));
const high=__rt.computed(()=>__rt.or(__rt.pyMax(0,__rt.pyMax(there.get()),__rt.or(__rt.pyGet(column(),"max"),()=>0)),()=>(__rt.truthy(low.get())?0:1)));
const edge=__rt.computed(()=>(bars()?0:4));
const room=__rt.computed(()=>__rt.pyDiv(__rt.pySub(_CELL_CHART_HEIGHT,__rt.pyMul(2,edge.get())),__rt.pySub(high.get(),low.get())));
const zero=__rt.computed(()=>__rt.pyRound((edge.get()+__rt.pyMul(high.get(),room.get())),1));
const places=__rt.computed(()=>__rt.pyEnumerate(values()).map(([i,value])=>((value===null)?null:[__rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pyAdd(i,0.5),count.get()),100),2),__rt.pyRound((edge.get()+__rt.pyMul(__rt.pySub(high.get(),value),room.get())),1)])));
const last=__rt.computed(()=>__rt.pyMax(__rt.pyEnumerate(values()).filter(([i,value])=>(value!==null)).map(([i,value])=>i)));
const $values1=__rt.computed(()=>$block1());
const first_said=__rt.computed(()=>$values1.get().at(0));
const last_said=__rt.computed(()=>$values1.get().at(1));
function $block1(){
let first_said,last_said;
[first_said,last_said]=[_cell_said(column(),__rt.pyPosition(there.get(),0)),_cell_said(column(),__rt.pyPosition(there.get(),-1))];
return[first_said,last_said];
}
const __el1=document.createElement("div");
__el1.className="relative -my-1 flex w-20 outline-none sm:w-33";
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"aria-label",((__rt.len(there.get())>1)?("From "+__rt.str(first_said.get())+" to "+__rt.str(last_said.get())+", highest "+__rt.str(_cell_said(column(),__rt.pyMax(there.get())))+", lowest "+__rt.str(_cell_said(column(),__rt.pyMin(there.get())))):first_said.get())));
__rt.attr(__el1,"style",("height: "+__rt.str(_CELL_CHART_HEIGHT)+"px"));
__el1.setAttribute("tabindex","-1");
__el1.addEventListener("pointerleave",()=>set_active(-1));
__el1.addEventListener("focusout",()=>set_active(-1));
const __show2=__rt.when(()=>(!bars()),()=>{
const __el3=document.createElementNS("http://www.w3.org/2000/svg","svg");
__el3.setAttribute("class","absolute inset-0 size-full overflow-visible");
__el3.setAttribute("aria-hidden","true");
__rt.attr(__el3,"viewBox",("0 0 100 "+__rt.str(_CELL_CHART_HEIGHT)));
__el3.setAttribute("preserveAspectRatio","none");
const __el4=document.createElementNS("http://www.w3.org/2000/svg","path");
__el4.setAttribute("class","fill-accent opacity-10 forced-colors:hidden");
__rt.effect(()=>__rt.attr(__el4,"d",_cell_path(places.get(),zero.get(),true)));
__el3.appendChild(__el4);
const __el5=document.createElementNS("http://www.w3.org/2000/svg","path");
__el5.setAttribute("class","stroke-accent forced-colors:stroke-[CanvasText]");
__rt.effect(()=>__rt.attr(__el5,"d",_cell_path(places.get(),zero.get(),false)));
__el5.setAttribute("fill","none");
__el5.setAttribute("stroke-width","2");
__el5.setAttribute("stroke-linejoin","round");
__el5.setAttribute("stroke-linecap","round");
__el5.setAttribute("vector-effect","non-scaling-stroke");
__el3.appendChild(__el5);
return __el3;
},null);
__el1.appendChild(__show2);
const __list6=__rt.each(()=>__rt.pyEnumerate(values()),([i,value])=>__rt.str(i),(__item0)=>{
const __el7=document.createElement("div");
__el7.className="relative flex-1";
__el7.addEventListener("mouseenter",()=>set_active(__item0.get().at(0)));
__el7.addEventListener("click",()=>set_active(__item0.get().at(0)));
const __show8=__rt.when(()=>(bars()&&(__item0.get().at(1)!==null)),()=>{
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("absolute inset-x-0 forced-colors:bg-[CanvasText] "+__rt.str(((count.get()>24)?"mr-px ":"mr-[2px] "))+__rt.str(((__item0.get().at(1)>=0)?"rounded-t-[2px] bg-accent ":"rounded-b-[2px] bg-[#e5484d] "))+__rt.str((__rt.eq(active.get(),__item0.get().at(0))?"opacity-60":"")))));
__rt.effect(()=>__rt.attr(__el9,"style",("top: "+__rt.floatStr(__rt.pyRound(((__item0.get().at(1)>=0)?__rt.pySub(zero.get(),__rt.pyMax(__rt.pyMul(__item0.get().at(1),room.get()),1)):zero.get()),1))+"px; height: "+__rt.str(__rt.pyRound(__rt.pyMax(__rt.pyMul(__rt.pyAbs(__item0.get().at(1)),room.get()),1),1))+"px")));
return __el9;
},null);
__el7.appendChild(__show8);
return __el7;
});
__el1.appendChild(__list6);
const __show10=__rt.when(()=>(!bars()),()=>{
const __list11=__rt.each(()=>(((active.get()===-1)||__rt.eq(active.get(),last.get())||(!__rt.truthy(__rt.pyAt(places.get(),active.get()))))?[last.get()]:[last.get(),active.get()]),(i)=>("dot "+__rt.str(i)),(i)=>{
const __c12=_CellDot({place:()=>__rt.pyAt(places.get(),i.get())});
return __c12;
});
return __list11;
},null);
__el1.appendChild(__show10);
const __show13=__rt.when(()=>((active.get()>=0)&&(active.get()<count.get())),()=>{
const __el14=document.createElement("span");
__el14.className="pointer-events-none absolute bottom-full z-10 mb-1 rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white tabular-nums shadow-md dark:bg-zinc-100 dark:text-zinc-900 forced-colors:border";
__el14.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el14,"style",("left: "+__rt.floatStr(__rt.pyMul(__rt.pyDiv((active.get()+0.5),count.get()),100))+"%; transform: translateX("+__rt.str(_cell_shift(__rt.pyDiv((active.get()+0.5),count.get())))+")")));
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(__rt.pyAdd(((active.get()<__rt.len(names.get()))?(__rt.str(__rt.pyAt(names.get(),active.get()))+": "):""),_cell_said(column(),__rt.pyAt(values(),active.get()))));});
__el14.appendChild(__txt15);
return __el14;
},null);
__el1.appendChild(__show13);
return __el1;
}
function _CellDot(__props={}){
const place=__props.place;
const __el1=document.createElement("span");
__el1.className="pointer-events-none absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-white dark:ring-zinc-900 forced-colors:bg-[CanvasText]";
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("left: "+__rt.str(__rt.pyPosition(place(),0))+"%; top: "+__rt.str(__rt.pyPosition(place(),1))+"px")));
return __el1;
}
function DataTable(__props={}){
const url=__props.url;
const columns=__props.columns??(()=>null);
const label=__props.label??(()=>"");
const empty=__props.empty??(()=>"Nothing here yet");
const striped=__props.striped??(()=>false);
const cell=__props.cell??null;
const search=__props.search??(()=>false);
const download=__props.download??(()=>false);
const page_size=__props.page_size??(()=>50);
const headers=__props.headers??(()=>null);
const link=__props.link??(()=>false);
const hide_columns=__props.hide_columns??(()=>false);
const pick=__props.pick??(()=>"");
const actions=__props.actions??(()=>null);
const on_pick=__props.on_pick??null;
const on_act=__props.on_act??null;
const className=__props.className??(()=>"");
const kept=__rt.signal(({}));
const set_kept=(v)=>kept.set(v);
const __show1=__rt.when(()=>link(),()=>{
const __c2=_TableInLink({prefix:()=>((link()===true)?"":(__rt.str(link())+".")),url:()=>url(),columns:()=>columns(),label:()=>label(),empty:()=>empty(),striped:()=>striped(),cell:cell,search:()=>search(),download:()=>download(),page_size:()=>page_size(),headers:()=>headers(),hide_columns:()=>hide_columns(),pick:()=>pick(),actions:()=>actions(),on_pick:on_pick,on_act:on_act,className:()=>className()});
return __c2;
},()=>{
const __c3=_TableShown({showing:()=>kept.get(),on_show:(changes,again)=>set_kept(({...kept.get(),...changes})),linked:()=>false,url:()=>url(),columns:()=>columns(),label:()=>label(),empty:()=>empty(),striped:()=>striped(),cell:cell,search:()=>search(),download:()=>download(),page_size:()=>page_size(),headers:()=>headers(),hide_columns:()=>hide_columns(),pick:()=>pick(),actions:()=>actions(),on_pick:on_pick,on_act:on_act,className:()=>className()});
return __c3;
});
return __show1;
}
function _TableInLink(__props={}){
const prefix=__props.prefix;
const url=__props.url;
const columns=__props.columns;
const label=__props.label;
const empty=__props.empty;
const striped=__props.striped;
const cell=__props.cell;
const search=__props.search;
const download=__props.download;
const page_size=__props.page_size;
const headers=__props.headers;
const hide_columns=__props.hide_columns;
const pick=__props.pick;
const actions=__props.actions;
const on_pick=__props.on_pick;
const on_act=__props.on_act;
const className=__props.className??(()=>"");
const _=__rt.urlPath(false);
const query=__rt.urlQuery();
function show(changes,again){
let to;
to=_link_with(query.get(),__rt.pyDictFrom(__rt.list(changes).map((name)=>[__rt.pyAdd(prefix(),name),__rt.pyAt(changes,name)])));
if(__rt.truthy(again)){
__rt.navigate(to,true,false);
}else{
__rt.navigate(to,false,false);
}
return null;
}
const __c1=_TableShown({showing:()=>__rt.pyDictFrom(__rt.list(query.get()).filter((name)=>__rt.pyStartswith(name,prefix())).map((name)=>[__rt.pySlice(name,__rt.len(prefix()),null,null),__rt.pyAt(query.get(),name)])),on_show:show,linked:()=>true,url:()=>url(),columns:()=>columns(),label:()=>label(),empty:()=>empty(),striped:()=>striped(),cell:cell,search:()=>search(),download:()=>download(),page_size:()=>page_size(),headers:()=>headers(),hide_columns:()=>hide_columns(),pick:()=>pick(),actions:()=>actions(),on_pick:on_pick,on_act:on_act,className:()=>className()});
return __c1;
}
function _TableShown(__props={}){
const showing=__props.showing;
const on_show=__props.on_show;
const linked=__props.linked;
const url=__props.url;
const columns=__props.columns;
const label=__props.label;
const empty=__props.empty;
const striped=__props.striped;
const cell=__props.cell;
const search=__props.search;
const download=__props.download;
const page_size=__props.page_size;
const headers=__props.headers;
const hide_columns=__props.hide_columns;
const pick=__props.pick;
const actions=__props.actions;
const on_pick=__props.on_pick;
const on_act=__props.on_act;
const className=__props.className??(()=>"");
const opener=__rt.uniqueId("table-filters");
const chooser=__rt.uniqueId("table-columns");
const sort_by=__rt.computed(()=>__rt.pyGet(showing(),"sort",""));
const descending=__rt.computed(()=>(__rt.pyGet(showing(),"dir","")==="desc"));
const sought=__rt.computed(()=>__rt.pyGet(showing(),"search",""));
const filters=__rt.computed(()=>_shown_filters(showing(),__rt.or(columns(),()=>[])));
const filtering=__rt.signal(false);
const set_filtering=(v)=>filtering.set(v);
const source=__rt.computed(()=>(__rt.str(url())+" "+__rt.str(page_size())));
const turned_in=__rt.signal(source.get());
const set_turned_in=(v)=>turned_in.set(v);
const turned=__rt.computed(()=>__rt.pyGet(showing(),"page",""));
const page=__rt.computed(()=>((__rt.pyIsdecimal(turned.get())&&(linked()||(turned_in.get()===source.get())))?__rt.pyMax(1,__rt.pyInt(turned.get())):1));
const route=__rt.computed(()=>(url()+(__rt.contains(url(),"?")?"&":"?")));
const starts=__rt.computed(()=>__rt.list(__rt.or(columns(),()=>[])).filter((column)=>__rt.truthy(__rt.pyGet(column,"hidden"))).map((column)=>_choice_text(__rt.pyKey(column,"key"))));
const said=__rt.computed(()=>(hide_columns()?__rt.pyGet(showing(),"hide",""):""));
const hidden=__rt.computed(()=>((said.get()==="none")?[]:(__rt.truthy(said.get())?__rt.pySplit(said.get(),","):starts.get())));
const without=__rt.computed(()=>(__rt.truthy(hidden.get())?("&hide="+__rt.str(__rt.pyQuote(__rt.pyJoin(",",hidden.get()),""))):""));
const choosing=__rt.signal(false);
const set_choosing=(v)=>choosing.set(v);
const view=__rt.computed(()=>((__rt.truthy(sort_by.get())?("&sort="+__rt.str(__rt.pyQuote(sort_by.get(),""))+"&dir="+__rt.str((descending.get()?"desc":"asc"))):"")+(__rt.truthy(sought.get())?("&search="+__rt.str(__rt.pyQuote(sought.get(),""))+__rt.str(without.get())):"")+(__rt.truthy(filters.get())?("&filters="+__rt.str(__rt.pyQuote(__rt.pyJsonDumps(filters.get(),false,false,true,null,null,false),""))):"")));
const by=__rt.computed(()=>(pick()?("&pick="+__rt.str(__rt.pyQuote(pick(),""))):""));
const answer=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const own=__rt.computed(()=>__rt.pyDictFrom(__rt.list(__rt.or(columns(),()=>[])).map((column)=>[__rt.pyKey(column,"key"),column])));
const narrows=__rt.computed(()=>__rt.pyAny(__rt.list(__rt.or(columns(),()=>[])).map((column)=>__rt.and(__rt.pyGet(column,"filter"),()=>(__rt.pyKey(column,"filter")!=="chart")))));
const sent=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.list(__rt.pyKey(answer.get(),"columns")).map((column)=>__rt.pyKey(column,"key")):[]));
const every=__rt.computed(()=>(__rt.truthy(answer.get())?[...__rt.list(__rt.pyKey(answer.get(),"columns")).map((column)=>({...column,..._sent_as(__rt.pyKey(column,"type")),...(__rt.truthy(__rt.pyGet(__rt.pyGet(own.get(),__rt.pyKey(column,"key"),({})),"chart"))?({"align":"left"}):({})),...__rt.pyGet(own.get(),__rt.pyKey(column,"key"),({}))})),...__rt.list(__rt.or(columns(),()=>[])).filter((column)=>(!__rt.contains(sent.get(),__rt.pyKey(column,"key"))))]:[]));
const by_key=__rt.computed(()=>__rt.pyDictFrom(every.get().map((column)=>[__rt.pyKey(column,"key"),column])));
const shown=__rt.computed(()=>__rt.or(every.get().filter((column)=>(!__rt.contains(hidden.get(),_choice_text(__rt.pyKey(column,"key"))))),()=>every.get()));
const named=__rt.computed(()=>__rt.len(every.get().filter((column)=>__rt.truthy(__rt.pyKey(column,"label")))));
const seen=__rt.computed(()=>__rt.len(__rt.list(shown.get()).filter((column)=>__rt.truthy(__rt.pyKey(column,"label")))));
const filterable=__rt.computed(()=>every.get().filter((column)=>__rt.truthy(__rt.and(__rt.pyGet(column,"filter"),()=>__rt.and((__rt.pyKey(column,"filter")!=="chart"),()=>__rt.contains(sent.get(),__rt.pyKey(column,"key")))))));
const first=__rt.computed(()=>(__rt.truthy(answer.get())?(__rt.pyMul(__rt.pySub(__rt.pyKey(answer.get(),"page"),1),__rt.pyKey(answer.get(),"size"))+1):1));
const total=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.pyKey(answer.get(),"total"):0));
const nothing=__rt.computed(()=>(__rt.truthy(sought.get())?("No matches for “"+__rt.str(sought.get())+"”"):(__rt.truthy(filters.get())?"No matches":empty())));
const refused=__rt.computed(()=>_table_refused(error.get()));
const most=__rt.computed(()=>(__rt.truthy(__rt.and(answer.get(),()=>download()))?__rt.pyGet(answer.get(),"download",0):0));
const picks=__rt.signal(({"url":url(),"keys":[],"all":null}));
const set_picks=(v)=>picks.set(v);
const picked=__rt.computed(()=>(__rt.eq(__rt.pyKey(picks.get(),"url"),url())?__rt.pyKey(picks.get(),"keys"):[]));
const is_picked=__rt.computed(()=>__rt.pySetOf(picked.get()));
const here=__rt.computed(()=>(__rt.truthy(__rt.and(answer.get(),()=>pick()))?__rt.list(__rt.pyKey(answer.get(),"rows")).map((row)=>__rt.pyAt(row,pick())):[]));
const picked_here=__rt.computed(()=>__rt.len(here.get().filter((key)=>__rt.contains(is_picked.get(),key))));
const whole=__rt.computed(()=>((picked_here.get()>0)&&(picked_here.get()===__rt.len(here.get()))));
const narrowed=__rt.computed(()=>(__rt.truthy(__rt.or(sought.get(),()=>filters.get()))?(__rt.str(sought.get())+__rt.str((__rt.truthy(sought.get())?without.get():""))+" "+__rt.str(__rt.pyJsonDumps(filters.get(),false,true,true,null,null,false))):""));
const at_once=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.pyMin(total.get(),__rt.pyGet(answer.get(),"pick_all",0)):0));
const unfiltered=__rt.computed(()=>__rt.pyDictFrom(__rt.list(__rt.or(columns(),()=>[])).filter((column)=>__rt.truthy(__rt.pyGet(column,"filter"))).map((column)=>[_link_name(__rt.pyKey(column,"key")),""])));
const reload=__rt.fetchJson(()=>(__rt.str(route.get())+"size="+__rt.str(page_size())+__rt.str(view.get())+"&page="+__rt.str(page.get())+__rt.str(by.get())),answer,loading,error,{headers:()=>headers()});
function show(changes,typing){
set_turned_in(source.get());
on_show(({"page":"",...changes}),__rt.and(typing,()=>__rt.pyAll(__rt.list(changes).map((name)=>__rt.and(__rt.pyAt(changes,name),()=>__rt.pyGet(showing(),name))))));
return null;
}
function sort(key){
let again,stop;
again=__rt.eq(sort_by.get(),key);
stop=__rt.and(again,()=>descending.get());
show(({"sort":(__rt.truthy(stop)?"":key),"dir":(__rt.truthy(__rt.and(again,()=>(!__rt.truthy(stop))))?"desc":"")}),false);
return null;
}
function told(names,text){
return((__rt.eq(__rt.pySetOf(names),__rt.pySetOf(starts.get()))&&(!__rt.truthy(__rt.and(text,()=>starts.get()))))?"":(__rt.pyJoin(",",names)||"none"));
}
function seek(text){
show(({"search":text,...(__rt.truthy(starts.get())?({"hide":told(hidden.get(),text)}):({}))}),true);
return null;
}
function hide(keys){
let names,again;
names=__rt.list(keys).map((key)=>_choice_text(key));
again=((!__rt.eq(__rt.pySetOf(names),__rt.pySetOf(starts.get())))&&(!__rt.eq(__rt.pySetOf(hidden.get()),__rt.pySetOf(starts.get()))));
if(__rt.truthy(sought.get())){
show(({"hide":told(names,sought.get())}),again);
}else{
on_show(({"hide":told(names,"")}),again);
}
return null;
}
function show_all(){
hide([]);
__rt.focus(chooser);
return null;
}
function clear(){
show(unfiltered.get(),false);
__rt.focus(opener);
return null;
}
function start_over(){
show(({"sort":"","dir":"","search":"",...(__rt.truthy(starts.get())?({"hide":told(hidden.get(),"")}):({})),...unfiltered.get()}),false);
return null;
}
function choose(keys,every=null){
set_picks(({"url":url(),"keys":keys,"all":every}));
if(__rt.truthy(on_pick)){
on_pick(keys);
}
return null;
}
function choose_page(){
let gone;
if(whole.get()){
gone=__rt.pySetOf(here.get());
choose(__rt.list(picked.get()).filter((key)=>(!__rt.contains(gone,key))));
}else{
choose([...picked.get(),...here.get().filter((key)=>(!__rt.contains(is_picked.get(),key)))]);
}
return null;
}
function choose_all(keys){
choose([...picked.get(),...__rt.list(keys).filter((key)=>(!__rt.contains(is_picked.get(),key)))],narrowed.get());
return null;
}
function acted(sent){
let gone;
gone=__rt.pySetOf(sent);
choose(__rt.list(picked.get()).filter((key)=>(!__rt.contains(gone,key))));
reload();
if(__rt.truthy(on_act)){
on_act(sent);
}
return null;
}
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("relative overflow-clip rounded-2xl "+__rt.str(SURFACE)));
__rt.effect(()=>__rt.attr(__el1,"aria-busy",(loading.get()?"true":"false")));
const __el2=document.createElement("p");
__el2.className="sr-only";
__el2.setAttribute("role","status");
const __show3=__rt.when(()=>loading.get(),()=>{
const __txt4=document.createTextNode("Loading");
return __txt4;
},()=>{
const __show5=__rt.when(()=>__rt.truthy(__rt.or(error.get(),()=>(!__rt.truthy(answer.get())))),()=>{
const __txt6=document.createTextNode("");
return __txt6;
},()=>{
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str((__rt.truthy(total.get())?("Showing "+__rt.pyFormat(first.get(),",",false)+"–"+__rt.pyFormat(__rt.pySub((first.get()+__rt.len(__rt.pyKey(answer.get(),"rows"))),1),",",false)+" of "+__rt.pyFormat(total.get(),",",false)):nothing.get()));});
return __txt7;
});
return __show5;
});
__el2.appendChild(__show3);
__el1.appendChild(__el2);
const __show8=__rt.when(()=>__rt.truthy(__rt.and(__rt.or(search(),()=>__rt.or(narrows.get(),()=>__rt.or(hide_columns(),()=>most.get()))),()=>(!__rt.truthy(refused.get())))),()=>{
const __el9=document.createElement("div");
__el9.className="flex flex-wrap items-center gap-3 border-b border-zinc-950/[0.06] dark:border-white/10 p-3";
const __show10=__rt.when(()=>search(),()=>{
const __c11=_TableSearch({name:()=>(label()?("Search "+__rt.str(label())):"Search"),sought:()=>sought.get(),on_search:seek});
return __c11;
},null);
__el9.appendChild(__show10);
const __show12=__rt.when(()=>narrows.get(),()=>{
const __c13=Button({label:()=>(__rt.truthy(filters.get())?("Filters ("+__rt.str(__rt.len(filters.get()))+")"):"Filters"),on_click:()=>set_filtering((!filtering.get())),variant:()=>"secondary",disabled:()=>(!__rt.truthy(filterable.get())),end_icon:()=>(filtering.get()?"chevron-up":"chevron-down"),expanded:()=>filtering.get(),id:()=>opener});
return __c13;
},null);
__el9.appendChild(__show12);
const __show14=__rt.when(()=>hide_columns(),()=>{
const __c15=Button({label:()=>((seen.get()<named.get())?("Columns ("+__rt.str(seen.get())+" of "+__rt.str(named.get())+")"):"Columns"),on_click:()=>set_choosing((!choosing.get())),variant:()=>"secondary",disabled:()=>(!__rt.truthy(answer.get())),end_icon:()=>(choosing.get()?"chevron-up":"chevron-down"),expanded:()=>choosing.get(),id:()=>chooser});
return __c15;
},null);
__el9.appendChild(__show14);
const __show16=__rt.when(()=>__rt.truthy(most.get()),()=>{
const __c17=_TableDownload({url:()=>(__rt.str(route.get())+"format=csv"+__rt.str(view.get())+__rt.str((__rt.truthy(sought.get())?"":without.get()))),headers:()=>headers(),most:()=>most.get(),total:()=>total.get(),loading:()=>loading.get()});
return __c17;
},null);
__el9.appendChild(__show16);
return __el9;
},null);
__el1.appendChild(__show8);
const __show18=__rt.when(()=>__rt.truthy(__rt.and(filterable.get(),()=>(!__rt.truthy(refused.get())))),()=>{
const __el19=document.createElement("div");
__el19.className="border-b border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.02] p-4";
__rt.effect(()=>__rt.attr(__el19,"hidden",(!filtering.get())));
const __el20=document.createElement("div");
__el20.className="flex flex-wrap items-end gap-x-8 gap-y-5";
const __list21=__rt.each(()=>filterable.get(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c22=_TableFilter({column:()=>column.get(),value:()=>__rt.pyGet(filters.get(),__rt.pyKey(column.get(),"key")),text:()=>__rt.pyGet(showing(),_link_name(__rt.pyKey(column.get(),"key")),""),on_change:(text,typing)=>show(__rt.pyDictOf([_link_name(__rt.pyKey(column.get(),"key")),text]),typing)});
return __c22;
});
__el20.appendChild(__list21);
__el19.appendChild(__el20);
const __show23=__rt.when(()=>__rt.truthy(filters.get()),()=>{
const __el24=document.createElement("div");
__el24.className="-ml-3 mt-4";
const __c25=Button({label:()=>"Clear filters",on_click:clear,variant:()=>"ghost",size:()=>"sm"});
__el24.appendChild(__c25);
return __el24;
},null);
__el19.appendChild(__show23);
return __el19;
},null);
__el1.appendChild(__show18);
const __show26=__rt.when(()=>__rt.truthy(__rt.and(choosing.get(),()=>__rt.and(answer.get(),()=>(!__rt.truthy(refused.get()))))),()=>{
const __c27=_TableColumns({columns:()=>every.get(),showing:()=>__rt.list(shown.get()).map((column)=>__rt.pyKey(column,"key")),on_hide:hide,on_all:show_all});
return __c27;
},null);
__el1.appendChild(__show26);
const __show28=__rt.when(()=>__rt.truthy(error.get()),()=>{
const __el29=document.createElement("div");
__el29.className="p-4";
const __show30=__rt.when(()=>__rt.truthy(refused.get()),()=>{
const __c31=Alert({title:()=>refused.get(),tone:()=>"warning"});
return __c31;
},()=>{
const __c32=Alert({title:()=>"The rows didn't load",children:()=>{
const __el33=document.createElement("div");
__el33.className="flex flex-col items-start gap-3";
const __el34=document.createElement("p");
const __txt35=document.createTextNode("");
__rt.effect(()=>{__txt35.data=__rt.str(error.get());});
__el34.appendChild(__txt35);
__el33.appendChild(__el34);
const __el36=document.createElement("div");
__el36.className="flex flex-wrap gap-2";
const __c37=Button({label:()=>"Try again",on_click:reload,variant:()=>"secondary",size:()=>"sm"});
__el36.appendChild(__c37);
const __show38=__rt.when(()=>(linked()&&(view.get()||(page.get()>1))),()=>{
const __c39=Button({label:()=>"Start over",on_click:start_over,variant:()=>"ghost",size:()=>"sm"});
return __c39;
},null);
__el36.appendChild(__show38);
__el33.appendChild(__el36);
return __el33;
},tone:()=>"error"});
return __c32;
});
__el29.appendChild(__show30);
return __el29;
},null);
__el1.appendChild(__show28);
const __show40=__rt.when(()=>__rt.truthy(__rt.and(answer.get(),()=>(!__rt.truthy(refused.get())))),()=>{
const __el41=document.createElement("div");
__rt.effect(()=>__rt.attr(__el41,"class",("relative overflow-x-auto transition-opacity motion-reduce:transition-none "+__rt.str((loading.get()?"opacity-50 delay-200":"")))));
const __el42=document.createElement("table");
__rt.attr(__el42,"class",TABLE);
__rt.effect(()=>__rt.attr(__el42,"aria-label",(label()||null)));
const __el43=document.createElement("thead");
__rt.attr(__el43,"class",TABLE_HEAD);
const __el44=document.createElement("tr");
const __show45=__rt.when(()=>pick(),()=>{
const __el46=document.createElement("th");
__rt.attr(__el46,"class",_PICK_CELL);
__el46.setAttribute("scope","col");
const __c47=_PickBox({name:()=>"Pick every row on this page",on:()=>whole.get(),some:()=>((picked_here.get()>0)&&(!whole.get())),on_click:choose_page,disabled:()=>(!__rt.truthy(here.get()))});
__el46.appendChild(__c47);
return __el46;
},null);
__el44.appendChild(__show45);
const __list48=__rt.each(()=>shown.get(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c49=_TableHeader({column:()=>column.get(),order:()=>(__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?(descending.get()?"descending":"ascending"):""),on_sort:sort});
return __c49;
});
__el44.appendChild(__list48);
__el43.appendChild(__el44);
__el42.appendChild(__el43);
const __el50=document.createElement("tbody");
__rt.attr(__el50,"class",TABLE_BODY);
const __list51=__rt.each(()=>__rt.pyKey(answer.get(),"rows"),null,(row)=>{
const __el52=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el52,"class",((pick()&&__rt.contains(is_picked.get(),__rt.pyAt(row.get(),pick())))?"bg-accent/[0.07] transition-colors hover:bg-accent/[0.11] dark:bg-accent/[0.16] dark:hover:bg-accent/[0.22] ":(TABLE_ROW+(striped()?TABLE_STRIPE:"")))));
const __show53=__rt.when(()=>pick(),()=>{
const __el54=document.createElement("td");
__rt.attr(__el54,"class",_PICK_CELL);
const __c55=_PickBox({name:()=>("Pick "+__rt.str(__rt.pyAt(row.get(),pick()))),on:()=>__rt.contains(is_picked.get(),__rt.pyAt(row.get(),pick())),some:()=>false,on_click:()=>choose((__rt.contains(is_picked.get(),__rt.pyAt(row.get(),pick()))?__rt.list(picked.get()).filter((key)=>(!__rt.eq(key,__rt.pyAt(row.get(),pick())))):[...picked.get(),__rt.pyAt(row.get(),pick())]))});
__el54.appendChild(__c55);
return __el54;
},null);
__el52.appendChild(__show53);
const __list56=__rt.each(()=>shown.get(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c57=_TableData({column:()=>column.get(),row:()=>row.get(),first:()=>__rt.eq(__rt.pyKey(column.get(),"key"),__rt.pyKey(__rt.pyItem(shown.get(),0),"key")),cell:(row,key)=>{
const __given58=__rt.given(cell,[{get:()=>row.get()},{get:()=>key.get()}]);
const __build60=()=>{
const __c59=ChartCell({column:()=>__rt.pyAt(by_key.get(),key.get()),row:()=>row.get()});
return __c59;
};
const __build62=()=>{
const __c61=ChartCell({column:()=>__rt.pyAt(by_key.get(),key.get()),row:()=>row.get()});
return __c61;
};
return()=>(__rt.truthy(cell)?(__given58()??__build60):__build62);
}});
return __c57;
});
__el52.appendChild(__list56);
return __el52;
});
__el50.appendChild(__list51);
__el42.appendChild(__el50);
const __show63=__rt.when(()=>__rt.truthy(__rt.and(total.get(),()=>__rt.pyAny(__rt.list(shown.get()).map((column)=>__rt.contains(__rt.pyGet(answer.get(),"totals",({})),__rt.pyKey(column,"key")))))),()=>{
const __c64=_TableTotals({columns:()=>shown.get(),totals:()=>__rt.pyKey(answer.get(),"totals"),across:()=>(pick()?2:1)});
return __c64;
},null);
__el42.appendChild(__show63);
__el41.appendChild(__el42);
const __show65=__rt.when(()=>(!__rt.truthy(total.get())),()=>{
const __c66=_TableEmpty({text:()=>nothing.get()});
return __c66;
},null);
__el41.appendChild(__show65);
return __el41;
},()=>{
const __show67=__rt.when(()=>loading.get(),()=>{
const __el68=document.createElement("div");
__el68.className="flex justify-center py-14";
__el68.setAttribute("aria-hidden","true");
const __c69=Spinner({label:()=>"Loading"});
__el68.appendChild(__c69);
return __el68;
},null);
return __show67;
});
__el1.appendChild(__show40);
const __show70=__rt.when(()=>__rt.truthy(__rt.and(answer.get(),()=>__rt.and((!__rt.truthy(refused.get())),()=>__rt.pyGt(total.get(),__rt.pyKey(answer.get(),"size"))))),()=>{
const __c71=_TableFooter({first:()=>first.get(),last:()=>__rt.pySub((first.get()+__rt.len(__rt.pyKey(answer.get(),"rows"))),1),total:()=>(__rt.pyFormat(total.get(),",",false)),page:()=>(loading.get()?page.get():__rt.pyKey(answer.get(),"page")),pages:()=>__rt.pyFloordiv(__rt.pySub(__rt.pyAdd(total.get(),__rt.pyKey(answer.get(),"size")),1),__rt.pyKey(answer.get(),"size")),on_page:(number)=>show(({"page":((number>1)?__rt.str(number):"")}),false),label:()=>label()});
return __c71;
},null);
__el1.appendChild(__show70);
const __show72=__rt.when(()=>(pick()&&(!__rt.truthy(refused.get()))),()=>{
const __c73=_PickBar({picked:()=>picked.get(),away:()=>__rt.pySub(__rt.len(picked.get()),picked_here.get()),more:()=>((whole.get()&&(!loading.get())&&(at_once.get()>__rt.len(here.get()))&&(!__rt.eq(__rt.pyKey(picks.get(),"all"),narrowed.get())))?at_once.get():0),more_text:()=>((__rt.pyLt(at_once.get(),total.get())?("Pick the first "+__rt.pyFormat(at_once.get(),",",false)):("Pick all "+__rt.pyFormat(total.get(),",",false)))+(narrowed.get()?" that match":"")),url:()=>(__rt.str(route.get())+"format=keys"+__rt.str(view.get())+__rt.str(by.get())),headers:()=>headers(),actions:()=>__rt.or(actions(),()=>({})),on_all:choose_all,on_clear:()=>choose([]),on_done:acted});
return __c73;
},null);
__el1.appendChild(__show72);
return __el1;
}
function _PickBox(__props={}){
const name=__props.name;
const on=__props.on;
const some=__props.some;
const on_click=__props.on_click;
const disabled=__props.disabled??(()=>false);
const __el1=document.createElement("button");
__rt.attr(__el1,"class",("group -my-2.5 flex size-11 cursor-pointer items-center justify-center rounded-xl disabled:cursor-default disabled:opacity-50 "+__rt.str(ACCENT_RING)));
__el1.setAttribute("type","button");
__el1.setAttribute("role","checkbox");
__rt.effect(()=>__rt.attr(__el1,"aria-checked",(some()?"mixed":(on()?"true":"false"))));
__rt.effect(()=>__rt.attr(__el1,"aria-label",name()));
__rt.effect(()=>__rt.attr(__el1,"disabled",disabled()));
__el1.addEventListener("click",()=>{if(on_click)on_click();});
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",("flex size-[18px] items-center justify-center rounded-[6px] transition duration-150 motion-reduce:transition-none forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str(((on()||some())?BOX_ON:(__rt.str(BOX_OFF)+"group-hover:ring-accent/40"))))));
const __show3=__rt.when(()=>on(),()=>{
const __c4=Icon({name:()=>"check",size:()=>"sm"});
return __c4;
},()=>{
const __show5=__rt.when(()=>some(),()=>{
const __el6=document.createElement("span");
__el6.className="h-0.5 w-2.5 rounded-full bg-current";
return __el6;
},null);
return __show5;
});
__el2.appendChild(__show3);
__el1.appendChild(__el2);
return __el1;
}
function _PickBar(__props={}){
const picked=__props.picked;
const away=__props.away;
const more=__props.more;
const more_text=__props.more_text;
const url=__props.url;
const headers=__props.headers;
const actions=__props.actions;
const on_all=__props.on_all;
const on_clear=__props.on_clear;
const on_done=__props.on_done;
const spot=__rt.uniqueId("table-picked");
const said=__rt.signal("");
const set_said=(v)=>said.set(v);
const question=__rt.signal(({"name":"","of":[]}));
const set_question=(v)=>question.set(v);
const asking=__rt.computed(()=>(__rt.eq(__rt.pyKey(question.get(),"of"),picked())?__rt.pyKey(question.get(),"name"):""));
const count=__rt.computed(()=>(__rt.pyFormat(__rt.len(picked()),",",false)+" picked"));
function clear(){
on_clear();
__rt.focus(spot);
return null;
}
function ask(name){
set_question(({"name":name,"of":picked()}));
set_said("");
return null;
}
function done(sent,text){
on_done(sent);
set_said(text);
return null;
}
const __el1=document.createElement("div");
__el1.className="sticky bottom-0";
const __el2=document.createElement("p");
__el2.className="sr-only";
__rt.attr(__el2,"id",spot);
__el2.setAttribute("role","status");
__el2.setAttribute("tabindex","-1");
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str((said.get()||(__rt.truthy(picked())?count.get():"")));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="border-t border-zinc-950/[0.06] bg-white dark:border-white/10 dark:bg-zinc-900";
__rt.effect(()=>__rt.attr(__el4,"hidden",((!__rt.truthy(picked()))&&(!said.get()))));
const __el5=document.createElement("div");
__el5.className="flex min-h-14 flex-wrap items-center gap-x-1 gap-y-2 bg-accent/[0.07] py-2.5 pr-3 pl-5 dark:bg-accent/[0.16]";
const __show6=__rt.when(()=>said.get(),()=>{
const __c7=_PickSaid({text:()=>said.get(),on_over:()=>set_said("")});
return __c7;
},null);
__el5.appendChild(__show6);
const __show8=__rt.when(()=>__rt.truthy(picked()),()=>{
const __el9=document.createElement("p");
__el9.className="mr-2 text-sm text-zinc-600 tabular-nums dark:text-zinc-300";
__el9.setAttribute("aria-hidden","true");
const __el10=document.createElement("span");
__el10.className="font-semibold text-zinc-950 dark:text-zinc-50";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(count.get());});
__el10.appendChild(__txt11);
__el9.appendChild(__el10);
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str((away()?(", "+__rt.pyFormat(away(),",",false)+" not on this page"):""));});
__el9.appendChild(__txt12);
return __el9;
},null);
__el5.appendChild(__show8);
const __show13=__rt.when(()=>more(),()=>{
const __c14=_PickAll({text:()=>more_text(),url:()=>url(),headers:()=>headers(),spot:()=>spot,on_keys:on_all});
return __c14;
},null);
__el5.appendChild(__show13);
const __show15=__rt.when(()=>__rt.truthy(picked()),()=>{
const __c16=Button({label:()=>"Clear",on_click:clear,variant:()=>"ghost",size:()=>"sm"});
return __c16;
},null);
__el5.appendChild(__show15);
const __el17=document.createElement("div");
__el17.className="ml-auto flex flex-wrap items-center justify-end gap-2";
__rt.effect(()=>__rt.attr(__el17,"hidden",(!__rt.truthy(picked()))));
const __list18=__rt.each(()=>actions(),(name)=>name,(name)=>{
const __c19=_PickAction({name:()=>name.get(),action:()=>__rt.pyAt(actions(),name.get()),first:()=>__rt.eq(name.get(),__rt.pyPosition(__rt.list(actions()),0)),picked:()=>picked(),headers:()=>headers(),asking:()=>asking.get(),on_ask:ask,spot:()=>spot,on_done:done});
return __c19;
});
__el17.appendChild(__list18);
__el5.appendChild(__el17);
__el4.appendChild(__el5);
__el1.appendChild(__el4);
return __el1;
}
function _PickSaid(__props={}){
const text=__props.text;
const on_over=__props.on_over;
__rt.after(()=>8,()=>on_over());
const __el1=document.createElement("p");
__el1.className="mr-3 text-sm font-medium text-zinc-950 dark:text-zinc-50";
__el1.setAttribute("aria-hidden","true");
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(text());});
__el1.appendChild(__txt2);
return __el1;
}
function _PickAll(__props={}){
const text=__props.text;
const url=__props.url;
const headers=__props.headers;
const spot=__props.spot;
const on_keys=__props.on_keys;
const asked=__rt.signal(false);
const set_asked=(v)=>asked.set(v);
const answer=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const reload=__rt.fetchJson(()=>(asked.get()?url():null),answer,loading,error,{headers:()=>headers()});
function go(){
if(__rt.truthy(error.get())){
reload();
}
set_asked(true);
__rt.focus(spot());
return null;
}
const __el1=document.createElement("div");
__el1.className="contents";
const __c2=Button({label:()=>text(),on_click:go,variant:()=>"ghost",size:()=>"sm",loading:()=>loading.get()});
__el1.appendChild(__c2);
const __show3=__rt.when(()=>__rt.truthy(error.get()),()=>{
const __c4=_PickWrong({error:()=>error.get()});
return __c4;
},null);
__el1.appendChild(__show3);
const __show5=__rt.when(()=>__rt.truthy(answer.get()),()=>{
const __el6=document.createElement("div");
__el6.setAttribute("hidden","");
const __c7=_PickAnswer({on_answer:()=>on_keys(__rt.pyKey(answer.get(),"keys"))});
__el6.appendChild(__c7);
return __el6;
},null);
__el1.appendChild(__show5);
return __el1;
}
function _PickAnswer(__props={}){
const on_answer=__props.on_answer;
__rt.after(()=>0,()=>on_answer());
const __el1=document.createElement("span");
return __el1;
}
function _PickWrong(__props={}){
const error=__props.error;
const why=__rt.computed(()=>(__rt.pyIsdigit(__rt.pySlice(error(),null,1,null))?__rt.pyPosition(__rt.pySplit(error(),": ",1),-1):error()));
const __el1=document.createElement("p");
__el1.className="order-first basis-full text-right text-sm text-red-700 dark:text-red-400";
__el1.setAttribute("role","alert");
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(__rt.or(_table_refused(error()),()=>("That didn't work: "+__rt.str(why.get()))));});
__el1.appendChild(__txt2);
return __el1;
}
function _PickAction(__props={}){
const name=__props.name;
const action=__props.action;
const first=__props.first;
const picked=__props.picked;
const headers=__props.headers;
const asking=__props.asking;
const on_ask=__props.on_ask;
const spot=__props.spot;
const on_done=__props.on_done;
const opener=__rt.uniqueId("table-action");
const url=__rt.computed(()=>(__rt.pyIsinstance(action(),["dict"])?__rt.pyKey(action(),"url"):action()));
const question=__rt.computed(()=>(__rt.pyIsinstance(action(),["dict"])?__rt.pyGet(action(),"confirm",""):""));
const sent=__rt.signal([]);
const set_sent=(v)=>sent.set(v);
const sending=__rt.signal(false);
const error=__rt.signal(null);
const send=__rt.send("POST",()=>url.get(),sending,error,null,(answer)=>on_done(sent.get(),(__rt.truthy(__rt.and(__rt.pyIsinstance(answer,["str"]),()=>answer))?answer:(__rt.str(name())+": done for "+__rt.pyFormat(__rt.len(sent.get()),",",false)+" "+__rt.str(((__rt.len(sent.get())===1)?"row":"rows"))))),{headers:()=>headers()});
function go(){
on_ask("");
set_sent(picked());
send(picked());
__rt.focus(spot());
return null;
}
function ask(){
on_ask(name());
__rt.focus((__rt.str(opener)+"-no"));
return null;
}
function leave(){
on_ask("");
__rt.focus(opener);
return null;
}
const __el1=document.createElement("div");
__el1.className="contents";
__rt.effect(()=>__rt.attr(__el1,"hidden",((asking()!=="")&&(asking()!==name()))));
const __show2=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>__rt.and((asking()!==name()),()=>__rt.eq(sent.get(),picked())))),()=>{
const __c3=_PickWrong({error:()=>error.get()});
return __c3;
},null);
__el1.appendChild(__show2);
const __show4=__rt.when(()=>(asking()===name()),()=>{
const __el5=document.createElement("div");
__el5.className="flex flex-wrap items-center justify-end gap-2";
__el5.setAttribute("role","group");
__rt.attr(__el5,"aria-labelledby",(__rt.str(opener)+"-question"));
__el5.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);((key==="Escape")?leave():undefined);});
const __el6=document.createElement("span");
__el6.className="mr-1 text-sm font-medium text-zinc-950 dark:text-zinc-50";
__rt.attr(__el6,"id",(__rt.str(opener)+"-question"));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(question.get());});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __c8=Button({label:()=>"Cancel",on_click:leave,variant:()=>"secondary",size:()=>"sm",id:()=>(__rt.str(opener)+"-no")});
__el5.appendChild(__c8);
const __c9=Button({label:()=>name(),on_click:go,variant:()=>"danger",size:()=>"sm"});
__el5.appendChild(__c9);
return __el5;
},()=>{
const __c10=Button({label:()=>name(),on_click:()=>(__rt.truthy(question.get())?ask():go()),variant:()=>((first()&&(!__rt.truthy(question.get())))?"primary":"secondary"),size:()=>"sm",loading:()=>sending.get(),id:()=>opener});
return __c10;
});
__el1.appendChild(__show4);
return __el1;
}
function _TableTotals(__props={}){
const columns=__props.columns;
const totals=__props.totals;
const across=__props.across;
const first=__rt.computed(()=>__rt.pyPosition(columns(),0));
function text(column){
let value;
value=__rt.pyGet(totals(),__rt.pyKey(column,"key"));
return((value===null)?"–":(__rt.truthy(__rt.pyGet(column,"format"))?__rt.pyCall(__rt.pyKey(column,"format"),value):__rt.str(value)));
}
const __el1=document.createElement("tfoot");
__el1.className="border-t border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-800/40 font-semibold text-zinc-950 dark:text-zinc-50";
const __el2=document.createElement("tr");
const __el3=document.createElement("th");
__el3.className="px-5 py-3.5 text-left font-semibold whitespace-nowrap tabular-nums";
__el3.setAttribute("scope","row");
__rt.effect(()=>__rt.attr(__el3,"colspan",across()));
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str((__rt.contains(totals(),__rt.pyKey(first.get(),"key"))?("Total "+__rt.str(text(first.get()))):"Total"));});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __list5=__rt.each(()=>__rt.pySlice(columns(),1,null,null),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el6=document.createElement("td");
__rt.effect(()=>__rt.attr(__el6,"class",("px-5 py-3.5 whitespace-nowrap tabular-nums "+__rt.str(((__rt.pyGet(column.get(),"align","left")==="right")?"text-right":"")))));
const __show7=__rt.when(()=>__rt.contains(totals(),__rt.pyKey(column.get(),"key")),()=>{
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(text(column.get()));});
return __txt8;
},()=>{
const __txt9=document.createTextNode("");
return __txt9;
});
__el6.appendChild(__show7);
return __el6;
});
__el2.appendChild(__list5);
__el1.appendChild(__el2);
return __el1;
}
function _TableSearch(__props={}){
const name=__props.name;
const sought=__props.sought;
const on_search=__props.on_search;
const typed=__rt.signal(null);
const set_typed=(v)=>typed.set(v);
const now=__rt.computed(()=>((typed.get()===null)?sought():typed.get()));
function search(){
on_search(now.get());
set_typed(null);
return null;
}
const __el1=document.createElement("div");
__el1.className="min-w-48 max-w-xs flex-1 basis-48";
const __c2=TextField({value:()=>now.get(),on_input:set_typed,placeholder:()=>name(),type:()=>"search",icon:()=>"search",autocomplete:()=>"off"});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.setAttribute("hidden","");
const __list4=__rt.each(()=>[now.get()].filter((text)=>(!__rt.eq(text,sought()))),(text)=>text,(text)=>{
const __c5=_TableSearchWait({on_pause:search});
return __c5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
return __el1;
}
function _TableSearchWait(__props={}){
const on_pause=__props.on_pause;
__rt.after(()=>0.25,()=>on_pause());
const __el1=document.createElement("span");
return __el1;
}
function _TableColumns(__props={}){
const columns=__props.columns;
const showing=__props.showing;
const on_hide=__props.on_hide;
const on_all=__props.on_all;
const named=__rt.computed(()=>columns().filter((column)=>__rt.truthy(__rt.pyKey(column,"label"))));
const last=__rt.computed(()=>(__rt.len(named.get().filter((column)=>__rt.contains(showing(),__rt.pyKey(column,"key"))))===1));
const __el1=document.createElement("div");
__el1.className="flex flex-wrap items-center gap-2 border-b border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.02] p-4";
__el1.setAttribute("role","group");
__el1.setAttribute("aria-label","Columns that show");
const __list2=__rt.each(()=>named.get(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el3=document.createElement("button");
__rt.effect(()=>__rt.attr(__el3,"class",("inline-flex items-center gap-1.5 disabled:cursor-default disabled:opacity-60 "+__rt.str(_CHOICE)+__rt.str((__rt.contains(showing(),__rt.pyKey(column.get(),"key"))?_CHOICE_ON:_CHOICE_OFF)))));
__el3.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el3,"aria-pressed",(__rt.contains(showing(),__rt.pyKey(column.get(),"key"))?"true":"false")));
__rt.effect(()=>__rt.attr(__el3,"disabled",(last.get()&&__rt.contains(showing(),__rt.pyKey(column.get(),"key")))));
__el3.addEventListener("click",()=>on_hide(columns().filter((one)=>(__rt.contains(showing(),__rt.pyKey(one,"key"))===__rt.eq(__rt.pyKey(one,"key"),__rt.pyKey(column.get(),"key")))).map((one)=>__rt.pyKey(one,"key"))));
const __show4=__rt.when(()=>__rt.contains(showing(),__rt.pyKey(column.get(),"key")),()=>{
const __c5=Icon({name:()=>"check",size:()=>"sm"});
return __c5;
},null);
__el3.appendChild(__show4);
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyKey(column.get(),"label"));});
__el3.appendChild(__txt6);
return __el3;
});
__el1.appendChild(__list2);
const __show7=__rt.when(()=>(__rt.len(showing())<__rt.len(columns())),()=>{
const __c8=Button({label:()=>"Show all",on_click:on_all,variant:()=>"ghost",size:()=>"sm"});
return __c8;
},null);
__el1.appendChild(__show7);
return __el1;
}
function _TableFilter(__props={}){
const column=__props.column;
const value=__props.value;
const text=__props.text;
const on_change=__props.on_change;
const group=__rt.uniqueId("table-filter");
const name=__rt.computed(()=>__rt.or(__rt.pyKey(column(),"label"),()=>__rt.pyKey(column(),"key")));
const kind=__rt.computed(()=>__rt.pyKey(column(),"type"));
const choices=__rt.computed(()=>((__rt.pyKey(column(),"filter")!==true)?__rt.pyKey(column(),"filter"):((kind.get()==="bool")?[true,false]:[])));
const ranged=__rt.computed(()=>((!__rt.truthy(choices.get()))&&((kind.get()==="number")||(kind.get()==="date")||(kind.get()==="datetime"))));
const chosen=__rt.computed(()=>__rt.or(value(),()=>[]));
const __el1=document.createElement("div");
__el1.className="min-w-0";
const __show2=__rt.when(()=>ranged.get(),()=>{
const __c3=_TableRange({name:()=>name.get(),number:()=>(kind.get()==="number"),text:()=>text(),on_change:(now)=>on_change(now,true)});
return __c3;
},()=>{
const __el4=document.createElement("div");
__el4.className="flex flex-col gap-1.5";
__el4.setAttribute("role","group");
__rt.attr(__el4,"aria-labelledby",group);
const __el5=document.createElement("span");
__el5.className="text-sm font-medium text-zinc-800 dark:text-zinc-200";
__rt.attr(__el5,"id",group);
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(name.get());});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("div");
__el7.className="flex min-h-10 flex-wrap items-center gap-2";
const __list8=__rt.each(()=>choices.get(),null,(choice)=>{
const __el9=document.createElement("button");
__rt.effect(()=>__rt.attr(__el9,"class",(_CHOICE+(__rt.contains(chosen.get(),choice.get())?_CHOICE_ON:_CHOICE_OFF))));
__el9.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el9,"aria-pressed",(__rt.contains(chosen.get(),choice.get())?"true":"false")));
__el9.addEventListener("click",()=>on_change(__rt.pyJoin(",",__rt.list(choices.get()).filter((one)=>(__rt.contains(chosen.get(),one)!==__rt.eq(one,choice.get()))).map((one)=>_choice_text(one))),false));
const __show10=__rt.when(()=>(choice.get()===null),()=>{
const __txt11=document.createTextNode("No value");
return __txt11;
},()=>{
const __show12=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"format")),()=>{
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(__rt.pyCall(__rt.pyKey(column(),"format"),choice.get()));});
return __txt13;
},()=>{
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(choice.get());});
return __txt14;
});
return __show12;
});
__el9.appendChild(__show10);
return __el9;
});
__el7.appendChild(__list8);
const __show15=__rt.when(()=>(!__rt.truthy(choices.get())),()=>{
const __el16=document.createElement("p");
__el16.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt17=document.createTextNode("A text column needs its choices: \"filter\": [\"Open\", \"Paid\"]");
__el16.appendChild(__txt17);
return __el16;
},null);
__el7.appendChild(__show15);
__el4.appendChild(__el7);
return __el4;
});
__el1.appendChild(__show2);
return __el1;
}
function _TableRange(__props={}){
const name=__props.name;
const number=__props.number;
const text=__props.text;
const on_change=__props.on_change;
const typed=__rt.signal(null);
const set_typed=(v)=>typed.set(v);
const now=__rt.computed(()=>((typed.get()===null)?text():typed.get()));
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
const kind=__rt.computed(()=>(number()?"number":"date"));
const width=__rt.computed(()=>(number()?"w-32":"w-38"));
function $block1(){
let low,high;
[low,high]=__rt.pyUnpack((__rt.contains(now.get(),"..")?__rt.pySlice(__rt.pySplit(now.get(),".."),null,2,null):["",""]),2);
return[low,high];
}
function narrow(){
on_change(now.get());
set_typed(null);
return null;
}
function write(start,end){
set_typed((__rt.truthy(__rt.or(start,()=>end))?(__rt.str(start)+".."+__rt.str(end)):""));
return null;
}
const __el1=document.createElement("div");
__el1.className="flex flex-wrap items-end gap-3";
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",width.get()));
const __c3=TextField({value:()=>low.get(),on_input:(start)=>write(start,high.get()),label:()=>(__rt.str(name())+" from"),type:()=>kind.get()});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__rt.effect(()=>__rt.attr(__el4,"class",width.get()));
const __c5=TextField({value:()=>high.get(),on_input:(end)=>write(low.get(),end),label:()=>(__rt.str(name())+" to"),type:()=>kind.get()});
__el4.appendChild(__c5);
__el1.appendChild(__el4);
const __el6=document.createElement("div");
__el6.setAttribute("hidden","");
const __list7=__rt.each(()=>[now.get()].filter((one)=>(!__rt.eq(one,text()))),(one)=>one,(one)=>{
const __c8=_TableSearchWait({on_pause:narrow});
return __c8;
});
__el6.appendChild(__list7);
__el1.appendChild(__el6);
return __el1;
}
function _TableDownload(__props={}){
const url=__props.url;
const headers=__props.headers;
const most=__props.most;
const total=__props.total;
const loading=__props.loading;
const saving=__rt.signal(false);
const error=__rt.signal(null);
const save=__rt.send("GET",()=>url(),saving,error,null,null,{headers:()=>headers(),reading:(response)=>__rt.saveResponse(response,null)});
const __el1=document.createElement("div");
__el1.className="ml-auto flex flex-wrap items-center justify-end gap-3";
const __show2=__rt.when(()=>__rt.truthy(error.get()),()=>{
const __el3=document.createElement("span");
__el3.className="text-sm text-red-700 dark:text-red-400";
__el3.setAttribute("role","alert");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.or(_table_refused(error.get()),()=>("The download didn't work: "+__rt.str(error.get()))));});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __c5=Button({label:()=>((total()>most())?("Download first "+__rt.pyFormat(most(),",",false)+" rows"):"Download"),on_click:save,variant:()=>"secondary",disabled:()=>loading(),icon:()=>"download",loading:()=>saving.get()});
__el1.appendChild(__c5);
return __el1;
}
function _ChartAxis(__props={}){
const ticks=__props.ticks;
const height=__props.height;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
function $block1(){
let low,high;
[low,high]=[__rt.pyPosition(ticks(),0),__rt.pyPosition(ticks(),-1)];
return[low,high];
}
const __el1=document.createElement("div");
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; left: 0; right: 0; top: 0; height: "+__rt.str(height())+"px")));
const __list2=__rt.each(()=>ticks(),(tick)=>__rt.str(tick),(tick)=>{
const __el3=document.createElement("div");
__rt.effect(()=>__rt.attr(__el3,"style",("position: absolute; left: 0; right: 0; top: "+__rt.floatStr(__rt.pyRound(_chart_y(tick.get(),low.get(),high.get(),height()),1))+"px")));
const __el4=document.createElement("div");
__el4.className="bg-zinc-950/[0.06] dark:bg-white/[0.07] forced-colors:bg-[GrayText]";
__rt.attr(__el4,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: 0; height: 1px"));
__el3.appendChild(__el4);
const __el5=document.createElement("span");
__el5.className="text-[11px] leading-none text-zinc-500 dark:text-zinc-400 tabular-nums";
__rt.attr(__el5,"style",("position: absolute; left: 0; width: "+__rt.str(__rt.pySub(_CHART_GUTTER,8))+"px; top: -0.6em; text-align: right"));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(_chart_compact(tick.get(),prefix(),suffix()));});
__el5.appendChild(__txt6);
__el3.appendChild(__el5);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function _ChartXLabels(__props={}){
const labels=__props.labels;
const height=__props.height;
const every=__props.every;
const fit=__props.fit??(()=>false);
const count=__rt.computed(()=>__rt.len(labels()));
const shown=__rt.computed(()=>__rt.pyFloordiv(__rt.pySub((count.get()+every()),1),every()));
const __el1=document.createElement("div");
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: "+__rt.str((height()+8))+"px; height: 16px")));
const __list2=__rt.each(()=>__rt.pyRange(count.get()).filter((i)=>(__rt.pyMod(__rt.pySub(__rt.pySub(count.get(),1),i),every())===0)),(i)=>__rt.str(i),(i)=>{
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("text-[11px] leading-none text-zinc-500 dark:text-zinc-400"+__rt.str((((__rt.pyMod(__rt.pyFloordiv(__rt.pySub(__rt.pySub(count.get(),1),i.get()),every()),2)===1)&&(!fit()))?((shown.get()>4)?" @max-md:hidden":((shown.get()>2)?" @max-xs:hidden":"")):"")))));
__rt.effect(()=>__rt.attr(__el3,"style",(("position: absolute; left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i.get(),0.5),100),count.get()))+"%; top: 0; ")+(fit()?(("width: max-content; max-width: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(every(),100),count.get()),3))+"% - 4px); white-space: normal; text-align: center; line-height: 1.2; ")+("transform: "+__rt.str(((count.get()<=6)?"translateX(-50%)":_chart_shift(__rt.pyDiv(__rt.pyAdd(i.get(),0.5),count.get())))))):(("white-space: nowrap; transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(i.get(),0.5),count.get())))+"; ")+("max-width: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(every(),100),count.get()),3))+"% - 4px); overflow: hidden; text-overflow: ellipsis"))))));
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.pyAt(labels(),i.get()));});
__el3.appendChild(__txt4);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function _ChartHeader(__props={}){
const names=__props.names;
const showing_table=__props.showing_table;
const on_toggle=__props.on_toggle;
const fills=__props.fills??(()=>null);
const toggle=__props.toggle??(()=>"");
const clearable=__props.clearable??(()=>false);
const on_clear=__props.on_clear??null;
const title=__props.title??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex min-h-7 items-center justify-between gap-3"+__rt.str((title()?" mb-2":"")))));
const __show2=__rt.when(()=>title(),()=>{
const __el3=document.createElement("span");
__el3.className="min-w-0 text-sm font-semibold text-zinc-900 dark:text-zinc-100";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(title());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __el5=document.createElement("div");
__el5.className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400";
const __list6=__rt.each(()=>__rt.pyEnumerate(names()).filter(([i,name])=>(__rt.len(names())>1)).map(([i,name])=>[i,name]),([i,name])=>name,(__item0)=>{
const __el7=document.createElement("span");
__el7.className="inline-flex items-center gap-1.5";
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",("size-2.5 rounded-[3px] "+__rt.str((__rt.truthy(fills())?__rt.pyAt(fills(),__item0.get().at(0)):__rt.pyAt(_CHART_FILLS,__item0.get().at(0)))))));
__el8.setAttribute("aria-hidden","true");
__el7.appendChild(__el8);
const __el9=document.createElement("span");
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__item0.get().at(1));});
__el9.appendChild(__txt10);
__el7.appendChild(__el9);
return __el7;
});
__el5.appendChild(__list6);
__el1.appendChild(__el5);
const __show11=__rt.when(()=>clearable(),()=>{
const __el12=document.createElement("div");
__el12.className="ml-auto";
const __c13=Button({label:()=>"Clear",on_click:on_clear,variant:()=>"ghost",size:()=>"sm"});
__el12.appendChild(__c13);
return __el12;
},null);
__el1.appendChild(__show11);
const __c14=Button({label:()=>(showing_table()?"Chart":"Table"),on_click:on_toggle,variant:()=>"ghost",size:()=>"sm",id:()=>toggle()});
__el1.appendChild(__c14);
return __el1;
}
function _ChartTable(__props={}){
const rows=__props.rows;
const x=__props.x;
const keys=__props.keys;
const names=__props.names;
const label=__props.label;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const __c1=Table({columns:()=>[({"key":"_x","label":__rt.pyCapitalize(__rt.pyReplace(x(),"_"," ")),"sortable":false}),...__rt.pyEnumerate(names()).map(([i,name])=>({"key":("_"+__rt.str(i)),"label":name,"align":"right","sortable":false}))],rows:()=>rows().map((row)=>__rt.pyDictFrom([__rt.tuple(["_x",__rt.str(__rt.pyAt(row,x()))]),...__rt.pyEnumerate(keys()).map(([i,key])=>__rt.tuple([("_"+__rt.str(i)),_chart_number(__rt.pyAt(row,key),prefix(),suffix(),decimals())]))].map(([name,value])=>[name,value]))),label:()=>label()});
return __c1;
}
function _ChartTooltip(__props={}){
const row=__props.row;
const x=__props.x;
const keys=__props.keys;
const names=__props.names;
const at=__props.at;
const top=__props.top;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const fills=__props.fills??(()=>null);
const total=__props.total??(()=>"");
const side=__rt.computed(()=>((at()<60)?("left: calc("+__rt.str(at())+"% + 14px)"):("right: calc("+__rt.str(__rt.pySub(100,at()))+"% + 14px)")));
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("min-w-36 rounded-xl px-3 py-2 text-xs "+__rt.str(SURFACE)));
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; "+__rt.str(side.get())+"; top: "+__rt.str(__rt.pyMax(top(),0))+"px; z-index: 10; pointer-events: none")));
const __el2=document.createElement("div");
__el2.className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(__rt.pyAt(row(),x()));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __list4=__rt.each(()=>__rt.pyEnumerate(keys()),([i,key])=>key,(__item0)=>{
const __el5=document.createElement("div");
__el5.className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400";
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("size-2 shrink-0 rounded-[2px] "+__rt.str((__rt.truthy(fills())?__rt.pyAt(fills(),__item0.get().at(0)):__rt.pyAt(_CHART_FILLS,__item0.get().at(0)))))));
__el6.setAttribute("aria-hidden","true");
__el5.appendChild(__el6);
const __show7=__rt.when(()=>(__rt.len(keys())>1),()=>{
const __el8=document.createElement("span");
__el8.className="mr-3";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyAt(names(),__item0.get().at(0)));});
__el8.appendChild(__txt9);
return __el8;
},null);
__el5.appendChild(__show7);
const __el10=document.createElement("span");
__el10.className="ml-auto font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __show11=__rt.when(()=>__rt.pyIsinstance(__rt.pyAt(row(),__item0.get().at(1)),["str"]),()=>{
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyAt(row(),__item0.get().at(1)));});
return __txt12;
},()=>{
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(_chart_number(__rt.pyAt(row(),__item0.get().at(1)),prefix(),suffix(),decimals()));});
return __txt13;
});
__el10.appendChild(__show11);
__el5.appendChild(__el10);
return __el5;
});
__el1.appendChild(__list4);
const __show14=__rt.when(()=>total(),()=>{
const __el15=document.createElement("div");
__el15.className="mt-1 flex items-center gap-2 border-t border-zinc-950/[0.06] dark:border-white/10 pt-1 text-zinc-600 dark:text-zinc-400";
const __el16=document.createElement("span");
__el16.className="mr-3";
const __txt17=document.createTextNode("Total");
__el16.appendChild(__txt17);
__el15.appendChild(__el16);
const __el18=document.createElement("span");
__el18.className="ml-auto font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(total());});
__el18.appendChild(__txt19);
__el15.appendChild(__el18);
return __el15;
},null);
__el1.appendChild(__show14);
return __el1;
}
function _ChartPicks(__props={}){
const ids=__props.ids;
const said=__props.said;
const chosen=__props.chosen;
const active=__props.active;
const line=__props.line;
const on_point=__props.on_point;
const on_press=__props.on_press;
const stop=__rt.computed(()=>((active()>=0)?active():(__rt.truthy(chosen())?__rt.pyPosition(chosen(),0):0)));
const __el1=document.createElement("div");
const __list2=__rt.each(()=>__rt.pyEnumerate(said()),([i,words])=>__rt.str(i),(__item0)=>{
const __el3=document.createElement("button");
__el3.className="cursor-pointer rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-accent/50";
__rt.effect(()=>__rt.attr(__el3,"id",(__rt.str(ids())+"-"+__rt.str(__item0.get().at(0)))));
__el3.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el3,"aria-label",__item0.get().at(1)));
__rt.effect(()=>__rt.attr(__el3,"aria-pressed",(__rt.contains(chosen(),__item0.get().at(0))?"true":"false")));
__rt.effect(()=>__rt.attr(__el3,"tabindex",(__rt.eq(__item0.get().at(0),stop.get())?"0":"-1")));
__rt.effect(()=>__rt.attr(__el3,"style",("position: absolute; "+__rt.str((line()?("left: 0; right: 0; top: "+__rt.str(__rt.pyMul(__item0.get().at(0),line()))+"px; height: "+__rt.str(line())+"px"):("left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__item0.get().at(0),100),__rt.len(said())))+"%; width: "+__rt.floatStr(__rt.pyDiv(100,__rt.len(said())))+"%; top: 0; bottom: 0"))))));
__el3.addEventListener("mouseenter",()=>on_point(__item0.get().at(0)));
__el3.addEventListener("focus",()=>on_point(__item0.get().at(0)));
__el3.addEventListener("click",()=>on_press(__item0.get().at(0)));
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function BarChart(__props={}){
const rows=__props.rows;
const x=__props.x;
const y=__props.y;
const names=__props.names??(()=>null);
const stacked=__props.stacked??(()=>false);
const horizontal=__props.horizontal??(()=>false);
const sort=__props.sort??(()=>false);
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const label=__props.label??(()=>"");
const height=__props.height??(()=>240);
const empty=__props.empty??(()=>"No data yet");
const className=__props.className??(()=>"");
const picked=__props.picked??(()=>null);
const on_pick=__props.on_pick??null;
const title=__props.title??(()=>"");
const ids=__rt.uniqueId("bars");
const active=__rt.signal(-1);
const set_active=(v)=>active.set(v);
const showing_table=__rt.signal(false);
const set_showing_table=(v)=>showing_table.set(v);
const keys=__rt.computed(()=>__rt.pySlice((__rt.pyIsinstance(y(),["list"])?y():[y()]),null,(stacked()?6:4),null));
const titles=__rt.computed(()=>(__rt.truthy(names())?names():__rt.list(keys.get()).map((key)=>__rt.pyCapitalize(__rt.pyReplace(key,"_"," ")))));
const ordered=__rt.computed(()=>(sort()?__rt.sorted(rows(),((row)=>_chart_total(row,keys.get(),stacked())),true):rows()));
const count=__rt.computed(()=>__rt.len(ordered.get()));
const fills=__rt.computed(()=>(stacked()?_CHART_PARTS:_CHART_FILLS));
const totals=__rt.computed(()=>ordered.get().map((row)=>_chart_total(row,keys.get(),stacked())));
const values=__rt.computed(()=>(stacked()?totals.get():ordered.get().flatMap((row)=>__rt.list(keys.get()).map((key)=>__rt.pyAt(row,key)))));
const ticks=__rt.computed(()=>_chart_ticks(__rt.pyMin(0,__rt.pyMinBy([values.get()],null,true,0)),__rt.pyMax(0,__rt.pyMaxBy([values.get()],null,true,0))));
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
const pressable=__rt.computed(()=>(__rt.truthy(on_pick)?true:false));
const chosen=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).filter(([i,row])=>__rt.contains(__rt.or(picked(),()=>[]),__rt.pyAt(row,x()))).map(([i,row])=>i));
const highest=__rt.computed(()=>(count.get()?__rt.pyMaxBy([__rt.or(chosen.get(),()=>__rt.pyRange(count.get()))],((i)=>__rt.pyAt(totals.get(),i)),false,null):0));
const every=__rt.computed(()=>((count.get()<=8)?1:__rt.pyFloordiv((count.get()+5),6)));
const group=__rt.computed(()=>(stacked()?1:__rt.len(keys.get())));
const marks=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).flatMap(([i,row])=>__rt.pyRange(__rt.len(keys.get())).map((j)=>_chart_bar(i,j,row,keys.get(),stacked(),horizontal(),count.get(),low.get(),high.get(),height()))));
const track=__rt.computed(()=>((group.get()===1)?_CHART_ACROSS:(__rt.pyMul(group.get(),_CHART_ACROSS_GROUPED)+__rt.pyMul(__rt.pySub(group.get(),1),2))));
const line=__rt.computed(()=>(track.get()+14));
const noun=__rt.computed(()=>((group.get()===1)?"bars":"groups of bars"));
const keys_do=__rt.computed(()=>(pressable.get()?"The arrow keys go from one to the next, and Enter picks it.":"The arrow keys read each one."));
const name=__rt.computed(()=>(label()||title()));
const named=__rt.computed(()=>(name.get()?(__rt.str(name.get())+": "+__rt.str(count.get())+" "+__rt.str(noun.get())+". "+__rt.str(keys_do.get())):(__rt.str(count.get())+" "+__rt.str(noun.get())+". "+__rt.str(keys_do.get()))));
const summed=__rt.computed(()=>(stacked()&&(__rt.len(keys.get())>1)));
const shown_total=__rt.computed(()=>((summed.get()&&(active.get()>=0))?_chart_number(__rt.pyAt(totals.get(),active.get()),prefix(),suffix(),decimals()):""));
const said=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).map(([i,row])=>__rt.pyAdd(_chart_said(row,x(),keys.get(),titles.get(),prefix(),suffix(),decimals()),(summed.get()?(", total "+__rt.str(_chart_number(__rt.pyAt(totals.get(),i),prefix(),suffix(),decimals()))):""))));
function $block1(){
let low,high;
[low,high]=[__rt.pyItem(ticks.get(),0),__rt.pyItem(ticks.get(),-1)];
return[low,high];
}
function faded(i){
return((!__rt.eq(active.get(),i))&&(__rt.truthy(chosen.get())?(!__rt.contains(chosen.get(),i)):(active.get()>=0)));
}
function move(key){
let to;
to=_chart_move(key,active.get(),count.get());
if((!__rt.eq(to,active.get()))){
set_active(to);
if(pressable.get()){
__rt.focus((__rt.str(ids)+"-"+__rt.str(to)));
}
}
return null;
}
function press(i){
set_active(i);
on_pick((__rt.eq(chosen.get(),[i])?[]:[__rt.pyAt(__rt.pyAt(ordered.get(),i),x())]));
return null;
}
function clear(){
on_pick([]);
__rt.focus((__rt.str(ids)+"-table"));
return null;
}
const __show1=__rt.when(()=>(!count.get()),()=>{
const __el2=document.createElement("div");
__rt.attr(__el2,"class",("rounded-2xl px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400 "+__rt.str(SURFACE)));
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(empty());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
return __el2;
},()=>{
const __el5=document.createElement("div");
__el5.className="@container flex w-full flex-col gap-2";
const __c6=_ChartHeader({names:()=>titles.get(),showing_table:()=>showing_table.get(),on_toggle:()=>set_showing_table((!showing_table.get())),fills:()=>fills.get(),toggle:()=>(pressable.get()?(__rt.str(ids)+"-table"):""),clearable:()=>(pressable.get()&&__rt.truthy(picked())),on_clear:clear,title:()=>title()});
__el5.appendChild(__c6);
const __show7=__rt.when(()=>showing_table.get(),()=>{
const __c8=_ChartTable({rows:()=>ordered.get(),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),label:()=>name.get(),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals()});
return __c8;
},()=>{
const __show9=__rt.when(()=>horizontal(),()=>{
const __el10=document.createElement("div");
__el10.className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent/50";
__el10.setAttribute("role","group");
__rt.effect(()=>__rt.attr(__el10,"aria-label",named.get()));
__rt.effect(()=>__rt.attr(__el10,"tabindex",(pressable.get()?"-1":"0")));
__el10.setAttribute("style","position: relative");
__el10.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);if(move)move(__rt.value(__e));});
__el10.addEventListener("focus",()=>((active.get()<0)?set_active(0):undefined));
__el10.addEventListener("pointerleave",()=>set_active(-1));
__el10.addEventListener("focusout",()=>set_active(-1));
const __list11=__rt.each(()=>__rt.pyEnumerate(ordered.get()),([i,row])=>__rt.str(i),(__item1)=>{
const __el12=document.createElement("div");
__rt.effect(()=>__rt.attr(__el12,"class",("transition-opacity "+__rt.str((__rt.truthy(__rt.and((!__rt.truthy(chosen.get())),()=>faded(__item1.get().at(0))))?"opacity-45":"")))));
__el12.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el12,"style",("display: grid; grid-template-columns: minmax(3rem, min(9rem, 30%)) minmax(0, 1fr) auto; align-items: center; column-gap: 12px; height: "+__rt.str(line.get())+"px")));
__el12.addEventListener("mouseenter",()=>set_active(__item1.get().at(0)));
__el12.addEventListener("click",()=>set_active(__item1.get().at(0)));
const __el13=document.createElement("span");
__rt.effect(()=>__rt.attr(__el13,"class",("truncate text-sm "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"text-zinc-500 dark:text-zinc-400":"text-zinc-700 dark:text-zinc-300")))));
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyAt(__item1.get().at(1),x()));});
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __el15=document.createElement("div");
__rt.effect(()=>__rt.attr(__el15,"class",("transition-opacity "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"opacity-45":"")))));
__rt.effect(()=>__rt.attr(__el15,"style",("position: relative; height: "+__rt.str(track.get())+"px")));
const __list16=__rt.each(()=>marks.get().filter((mark)=>__rt.eq(__rt.pyKey(mark,"row"),__item1.get().at(0))),(mark)=>__rt.pyKey(mark,"key"),(mark)=>{
const __el17=document.createElement("div");
__rt.effect(()=>__rt.attr(__el17,"class",("forced-colors:bg-[CanvasText] "+__rt.str(__rt.pyAt(fills.get(),__rt.pyKey(mark.get(),"series"))))));
__rt.effect(()=>__rt.attr(__el17,"style",__rt.styleText(__rt.pyKey(mark.get(),"style"))));
return __el17;
});
__el15.appendChild(__list16);
__el12.appendChild(__el15);
const __el18=document.createElement("span");
__rt.effect(()=>__rt.attr(__el18,"class",("text-right text-sm font-semibold tabular-nums "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"text-zinc-500 dark:text-zinc-400":"text-zinc-900 dark:text-zinc-100")))));
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(_chart_number(__rt.pyAt(totals.get(),__item1.get().at(0)),prefix(),suffix(),decimals()));});
__el18.appendChild(__txt19);
__el12.appendChild(__el18);
return __el12;
});
__el10.appendChild(__list11);
const __show20=__rt.when(()=>pressable.get(),()=>{
const __c21=_ChartPicks({ids:()=>ids,said:()=>said.get(),chosen:()=>chosen.get(),active:()=>active.get(),line:()=>line.get(),on_point:set_active,on_press:press});
return __c21;
},null);
__el10.appendChild(__show20);
const __show22=__rt.when(()=>(active.get()>=0),()=>{
const __c23=_ChartTooltip({row:()=>__rt.pyAt(ordered.get(),active.get()),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),at:()=>99,top:()=>__rt.pySub((__rt.pyMul(active.get(),line.get())+line.get()),4),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals(),fills:()=>fills.get(),total:()=>shown_total.get()});
return __c23;
},null);
__el10.appendChild(__show22);
return __el10;
},()=>{
const __el24=document.createElement("div");
__rt.effect(()=>__rt.attr(__el24,"style",("position: relative; height: "+__rt.str((height()+28))+"px")));
const __c25=_ChartAxis({ticks:()=>ticks.get(),height:()=>height(),prefix:()=>prefix(),suffix:()=>suffix()});
__el24.appendChild(__c25);
const __el26=document.createElement("div");
__el26.className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent/50";
__el26.setAttribute("role","group");
__rt.effect(()=>__rt.attr(__el26,"aria-label",named.get()));
__rt.effect(()=>__rt.attr(__el26,"tabindex",(pressable.get()?"-1":"0")));
__rt.effect(()=>__rt.attr(__el26,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: 0; height: "+__rt.str(height())+"px")));
__el26.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);if(move)move(__rt.value(__e));});
__el26.addEventListener("focus",()=>((active.get()<0)?set_active(0):undefined));
__el26.addEventListener("pointerleave",()=>set_active(-1));
__el26.addEventListener("focusout",()=>set_active(-1));
const __list27=__rt.each(()=>marks.get(),(mark)=>__rt.pyKey(mark,"key"),(mark)=>{
const __el28=document.createElement("div");
__rt.effect(()=>__rt.attr(__el28,"class",("transition-opacity forced-colors:bg-[CanvasText] "+__rt.str(__rt.pyAt(fills.get(),__rt.pyKey(mark.get(),"series")))+__rt.str((__rt.truthy(faded(__rt.pyKey(mark.get(),"row")))?" opacity-45":"")))));
__el28.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el28,"style",__rt.styleText(__rt.pyKey(mark.get(),"style"))));
return __el28;
});
__el26.appendChild(__list27);
const __show29=__rt.when(()=>((__rt.pyAt(totals.get(),highest.get())>0)&&(active.get()<0)),()=>{
const __el30=document.createElement("span");
__el30.className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
__el30.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el30,"style",(("position: absolute; top: "+__rt.floatStr(__rt.pySub(__rt.pyRound(_chart_y(__rt.pyAt(totals.get(),highest.get()),low.get(),high.get(),height()),1),18))+"px; white-space: nowrap; ")+((group.get()===1)?("left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(highest.get(),0.5),100),count.get()))+"%; transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(highest.get(),0.5),count.get())))):("left: calc("+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(highest.get(),0.5),100),count.get()))+"% - "+__rt.floatStr(__rt.pyDiv(group.get(),2))+" * (min(24px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(60,__rt.pyMul(count.get(),group.get())),3))+"%) + 2px) + min(12px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(30,__rt.pyMul(count.get(),group.get())),3))+"%)); transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(highest.get(),0.5),count.get()))))))));
const __txt31=document.createTextNode("");
__rt.effect(()=>{__txt31.data=__rt.str(_chart_compact(__rt.pyAt(totals.get(),highest.get()),prefix(),suffix()));});
__el30.appendChild(__txt31);
return __el30;
},null);
__el26.appendChild(__show29);
const __list32=__rt.each(()=>__rt.pyRange(count.get()).filter((i)=>(!pressable.get())),(i)=>("hit-"+__rt.str(i)),(i)=>{
const __el33=document.createElement("div");
__el33.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el33,"style",("position: absolute; left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(i.get(),100),count.get()))+"%; width: "+__rt.floatStr(__rt.pyDiv(100,count.get()))+"%; top: 0; bottom: 0")));
__el33.addEventListener("mouseenter",()=>set_active(i.get()));
__el33.addEventListener("click",()=>set_active(i.get()));
return __el33;
});
__el26.appendChild(__list32);
const __show34=__rt.when(()=>pressable.get(),()=>{
const __c35=_ChartPicks({ids:()=>ids,said:()=>said.get(),chosen:()=>chosen.get(),active:()=>active.get(),line:()=>0,on_point:set_active,on_press:press});
return __c35;
},null);
__el26.appendChild(__show34);
const __show36=__rt.when(()=>(active.get()>=0),()=>{
const __c37=_ChartTooltip({row:()=>__rt.pyAt(ordered.get(),active.get()),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),at:()=>__rt.pyDiv(__rt.pyMul((active.get()+0.5),100),count.get()),top:()=>__rt.pySub(__rt.pyRound(_chart_y(__rt.pyMaxBy([[__rt.pyAt(totals.get(),active.get()),...__rt.list(keys.get()).map((key)=>__rt.pyAt(__rt.pyAt(ordered.get(),active.get()),key))]],null,true,0),low.get(),high.get(),height()),1),12),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals(),fills:()=>fills.get(),total:()=>shown_total.get()});
return __c37;
},null);
__el26.appendChild(__show36);
__el24.appendChild(__el26);
const __c38=_ChartXLabels({labels:()=>ordered.get().map((row)=>__rt.str(__rt.pyAt(row,x()))),height:()=>height(),every:()=>every.get()});
__el24.appendChild(__c38);
return __el24;
});
return __show9;
});
__el5.appendChild(__show7);
const __el39=document.createElement("div");
__el39.className="sr-only";
__el39.setAttribute("aria-live","polite");
const __txt40=document.createTextNode("");
__rt.effect(()=>{__txt40.data=__rt.str((((active.get()>=0)&&(!showing_table.get())&&(!pressable.get()))?__rt.pyAt(said.get(),active.get()):""));});
__el39.appendChild(__txt40);
__el5.appendChild(__el39);
return __el5;
});
return __show1;
}
function DataChart(__props={}){
const url=__props.url;
const x=__props.x;
const y=__props.y??(()=>"");
const by=__props.by??(()=>"");
const label=__props.label??(()=>"");
const horizontal=__props.horizontal??(()=>false);
const most=__props.most??(()=>0);
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const link=__props.link??(()=>"");
const height=__props.height??(()=>240);
const empty=__props.empty??(()=>"No data yet");
const headers=__props.headers??(()=>null);
const className=__props.className??(()=>"");
const _=__rt.urlPath(false);
const query=__rt.urlQuery();
const before=__rt.computed(()=>(link()?(__rt.str(link())+"."):""));
const words=__rt.computed(()=>__rt.pyDictFrom(__rt.list(query.get()).filter((name)=>__rt.pyStartswith(name,before.get())).map((name)=>[__rt.pySlice(name,__rt.len(before.get()),null,null),__rt.pyAt(query.get(),name)])));
const own=__rt.computed(()=>_link_name(x()));
const said=__rt.computed(()=>__rt.pyGet(words.get(),own.get(),""));
const view=__rt.computed(()=>__rt.pyJoin("&",__rt.sorted(words.get()).filter((name)=>__rt.truthy(__rt.and(__rt.pyAt(words.get(),name),()=>__rt.and((!__rt.contains([own.get(),"sort","dir","page"],name)),()=>__rt.or((name!=="hide"),()=>__rt.pyGet(words.get(),"search")))))).map((name)=>(__rt.str(__rt.pyQuotePlus(name,""))+"="+__rt.str(__rt.pyQuotePlus(__rt.pyAt(words.get(),name),","))))));
const asked=__rt.computed(()=>((__rt.str(url())+__rt.str((__rt.contains(url(),"?")?"&":"?"))+"format=chart&x="+__rt.str(__rt.pyQuote(x(),"")))+(y()?("&y="+__rt.str(__rt.pyQuote(y(),""))):"")+(by()?("&by="+__rt.str(by())):"")+(most()?("&size="+__rt.str(most())):"")+(view.get()?("&view="+__rt.str(__rt.pyQuote(view.get(),""))):"")));
const answer=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const refused=__rt.computed(()=>_table_refused(error.get()));
const rows=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.pyKey(answer.get(),"rows"):[]));
const step=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.pyGet(answer.get(),"by",""):""));
const number=__rt.computed(()=>(__rt.truthy(answer.get())?(__rt.pyKey(__rt.pyItem(__rt.pyKey(answer.get(),"columns"),0),"type")==="number"):false));
const years=__rt.computed(()=>(__rt.truthy(step.get())?(__rt.len(__rt.pySetOf(__rt.list(rows.get()).map((row)=>__rt.pySlice(__rt.pyKey(row,"x"),null,4,null))))>1):false));
const bars=__rt.computed(()=>__rt.list(rows.get()).map((row)=>__rt.pyDictOf([x(),_bar_name(__rt.pyKey(row,"x"),step.get(),years.get())],["_y",__rt.or(__rt.pyKey(row,"y"),()=>0)],["_word",(__rt.truthy(__rt.or(step.get(),()=>(number.get()&&(__rt.pyKey(row,"x")!==null))))?(__rt.str(__rt.pyKey(row,"x"))+".."+__rt.str((__rt.truthy(step.get())?__rt.pyKey(row,"to"):__rt.pyKey(row,"x")))):_choice_text(__rt.pyKey(row,"x")))])));
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
const chosen=__rt.computed(()=>__rt.pySplit(said.get(),","));
const picked=__rt.computed(()=>__rt.pyZip(bars.get(),rows.get()).filter(([bar,row])=>__rt.truthy(__rt.and(said.get(),()=>(__rt.truthy(step.get())?(((!__rt.truthy(low.get()))||__rt.pyGe(__rt.pyKey(row,"x"),low.get()))&&((!__rt.truthy(high.get()))||__rt.pyLe(__rt.pyKey(row,"to"),high.get()))):__rt.contains(chosen.get(),__rt.pyKey(bar,"_word")))))).map(([bar,row])=>__rt.pyAt(bar,x())));
const heads=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.list(__rt.pyKey(answer.get(),"columns")).map((column)=>__rt.pyKey(column,"label")):["",""]));
const amount=__rt.computed(()=>(y()?__rt.pyPosition(heads.get(),1):"Count"));
const total=__rt.computed(()=>(__rt.truthy(answer.get())?__rt.pyKey(answer.get(),"total"):0));
const reload=__rt.fetchJson(()=>asked.get(),answer,loading,error,{headers:()=>headers()});
function $block1(){
let low,high;
[low,high]=__rt.pyUnpack((__rt.contains(said.get(),"..")?__rt.pySlice(__rt.pySplit(said.get(),".."),null,2,null):[said.get(),said.get()]),2);
return[low,high];
}
function pick(names){
let now;
now=__rt.pyJoin(",",bars.get().filter((bar)=>__rt.contains(names,__rt.pyAt(bar,x()))).map((bar)=>__rt.pyKey(bar,"_word")));
__rt.navigate(_link_with(query.get(),__rt.pyDictOf([__rt.pyAdd(before.get(),own.get()),now],[(__rt.str(before.get())+"page"),""])),false,false);
return null;
}
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",className()));
__rt.effect(()=>__rt.attr(__el1,"aria-busy",(loading.get()?"true":"false")));
const __show2=__rt.when(()=>__rt.truthy(refused.get()),()=>{
const __c3=Alert({title:()=>refused.get(),tone:()=>"warning"});
return __c3;
},()=>{
const __show4=__rt.when(()=>__rt.truthy(error.get()),()=>{
const __c5=Alert({title:()=>"The chart didn't load",children:()=>{
const __el6=document.createElement("div");
__el6.className="flex flex-col items-start gap-3";
const __el7=document.createElement("p");
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(error.get());});
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __c9=Button({label:()=>"Try again",on_click:reload,variant:()=>"secondary",size:()=>"sm"});
__el6.appendChild(__c9);
return __el6;
},tone:()=>"error"});
return __c5;
},null);
return __show4;
});
__el1.appendChild(__show2);
const __show10=__rt.when(()=>__rt.truthy(__rt.and(answer.get(),()=>(!__rt.truthy(refused.get())))),()=>{
const __el11=document.createElement("div");
__rt.effect(()=>__rt.attr(__el11,"class",("transition-opacity motion-reduce:transition-none "+__rt.str((loading.get()?"opacity-50 delay-200":"")))));
const __c12=BarChart({rows:()=>bars.get(),x:()=>x(),y:()=>"_y",names:()=>[amount.get()],horizontal:()=>horizontal(),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals(),height:()=>height(),empty:()=>empty(),picked:()=>__rt.or(picked.get(),()=>(__rt.truthy(said.get())?[said.get()]:[])),on_pick:pick,title:()=>(label()||(__rt.str(amount.get())+" by "+__rt.str(__rt.or(step.get(),()=>__rt.pyLower(__rt.pyPosition(heads.get(),0))))))});
__el11.appendChild(__c12);
const __show13=__rt.when(()=>(total.get()>__rt.len(rows.get())),()=>{
const __el14=document.createElement("p");
__el14.className="mt-1 text-xs text-zinc-500 dark:text-zinc-400";
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str((__rt.truthy(step.get())?("The latest "+__rt.pyFormat(__rt.len(rows.get()),",",false)+" of "+__rt.pyFormat(total.get(),",",false)):("The "+__rt.pyFormat(__rt.len(rows.get()),",",false)+" largest of "+__rt.pyFormat(total.get(),",",false))));});
__el14.appendChild(__txt15);
return __el14;
},null);
__el11.appendChild(__show13);
return __el11;
},()=>{
const __show16=__rt.when(()=>loading.get(),()=>{
const __el17=document.createElement("div");
__el17.className="flex items-center justify-center";
__rt.effect(()=>__rt.attr(__el17,"style",("height: "+__rt.str((horizontal()?140:(height()+64)))+"px")));
__el17.setAttribute("aria-hidden","true");
const __c18=Spinner({label:()=>"Loading"});
__el17.appendChild(__c18);
return __el17;
},null);
return __show16;
});
__el1.appendChild(__show10);
return __el1;
}
return{ACCENT_RING,SURFACE,BOX_ON,BOX_OFF,ICONS,AVATAR_TONES,_MONTHS,_STEP,TABLE,TABLE_HEAD,TABLE_BODY,TABLE_ROW,TABLE_STRIPE,_CELL_CHART_HEIGHT,_PICK_CELL,_CHOICE,_CHOICE_ON,_CHOICE_OFF,_CHART_FILLS,_CHART_PARTS,_CHART_GUTTER,_CHART_ACROSS,_CHART_ACROSS_GROUPED,_calendar_short,_cell_said,_cell_path,_cell_shift,_link_name,_link_with,_choice_text,_range_end,_shown_filter,_shown_filters,_table_refused,_sent_as,_sent_date,_chart_number,_chart_compact,_chart_ticks,_chart_shift,_chart_y,_chart_said,_chart_move,_chart_total,_chart_bar,_bar_name,Icon,Spinner,Button,Badge,Avatar,TextField,Alert,Pagination,Table,_TableHeader,_TableData,_TableEmpty,_TableFooter,TableCell,ChartCell,_CellProgress,_CellTrend,_CellDot,DataTable,_TableInLink,_TableShown,_PickBox,_PickBar,_PickSaid,_PickAll,_PickAnswer,_PickWrong,_PickAction,_TableTotals,_TableSearch,_TableSearchWait,_TableColumns,_TableFilter,_TableRange,_TableDownload,_ChartAxis,_ChartXLabels,_ChartHeader,_ChartTable,_ChartTooltip,_ChartPicks,BarChart,DataChart};
})();
const __m_app=(()=>{
const DataChart=__m_spidder_ui.DataChart;
const DataTable=__m_spidder_ui.DataTable;
const pretend_sales=__rt.jsFunction(__js1);
function DataChartDemo(){
const __el1=document.createElement("div");
__el1.className="flex w-[46rem] max-w-full flex-col gap-8";
const __el2=document.createElement("div");
__el2.className="grid grid-cols-1 gap-8 sm:grid-cols-2";
const __c3=DataChart({url:()=>pretend_sales(),x:()=>"placed",y:()=>"total",by:()=>"month",label:()=>"Sales by month",prefix:()=>"$",link:()=>"sales",height:()=>180});
__el2.appendChild(__c3);
const __c4=DataChart({url:()=>pretend_sales(),x:()=>"status",y:()=>"total",label:()=>"Sales by status",horizontal:()=>true,prefix:()=>"$",link:()=>"sales"});
__el2.appendChild(__c4);
__el1.appendChild(__el2);
const __c5=DataTable({url:()=>pretend_sales(),columns:()=>[({"key":"placed","filter":true}),({"key":"customer","avatar":true}),({"key":"email","hidden":true}),({"key":"city","hidden":true}),({"key":"status","badge":({"Paid":"green","Open":"amber"}),"filter":["Open","Paid","Refunded",null]}),({"key":"total","format":((value)=>("$"+__rt.pyFormat(value,",.2f",false)))})],label:()=>"Sales",search:()=>true,page_size:()=>5,link:()=>"sales"});
__el1.appendChild(__c5);
return __el1;
}
return{pretend_sales,DataChartDemo};
})();
const __x_pretend_sales=__m_app.pretend_sales;
const __x_DataChartDemo=__m_app.DataChartDemo;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_pretend_sales as pretend_sales,__x_DataChartDemo as DataChartDemo,__x_mount as mount,__x_signal as signal,__x_effect as effect};
