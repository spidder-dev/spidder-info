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
addEventListener("popstate",(event)=>{
leaveEntry();
ENTRY=event.state?.spidder??newEntry();
readLocation();
restoreScroll(location.hash);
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
let ENTRY=null;
let SCROLLS=new Map();
let ENTRIES_MADE=0;
const MAX_SCROLLS=50;
function newEntry(){
return`${Date.now().toString(36)}.${ENTRIES_MADE++}`;
}
function startHistory(){
if("scrollRestoration"in history)history.scrollRestoration="manual";
try{
SCROLLS=new Map(JSON.parse(sessionStorage.getItem("spidder-scroll")??"[]"));
}catch{
SCROLLS=new Map();
}
ENTRY=history.state?.spidder;
if(!ENTRY){
ENTRY=newEntry();
history.replaceState({...history.state,spidder:ENTRY},"");
}else if(SCROLLS.has(ENTRY)){
restoreScroll(location.hash);
}
addEventListener("pagehide",()=>{
leaveEntry();
try{
sessionStorage.setItem("spidder-scroll",JSON.stringify([...SCROLLS]));
}catch{
}
});
}
function leaveEntry(){
SCROLLS.delete(ENTRY);
SCROLLS.set(ENTRY,[scrollX,scrollY]);
if(SCROLLS.size>MAX_SCROLLS)SCROLLS.delete(SCROLLS.keys().next().value);
}
function restoreScroll(hash,saved=true){
queueMicrotask(()=>{
let target=null;
try{
target=hash&&document.getElementById(decodeURIComponent(hash.slice(1)));
}catch{
target=null;
}
const position=saved&&SCROLLS.get(ENTRY);
if(position)scrollTo(position[0],position[1]);
else if(target)target.scrollIntoView();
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
if(scroll)restoreScroll(target.hash,false);
return;
}
if(replace){
history.replaceState({...history.state,spidder:ENTRY},"",next);
readLocation();
return;
}
leaveEntry();
ENTRY=newEntry();
history.pushState({spidder:ENTRY},"",next);
readLocation();
if(scroll)restoreScroll(target.hash,false);
}
function router(routes,notFound,failed=null){
PAGED=true;
const table=routes.map(([pattern,build])=>[
pattern.split("/").filter(Boolean).map((part)=>(part.startsWith("<")?{param:part.slice(1,-1)}:part)),
build,
]);
const anchor=document.createComment("");
const fragment=document.createDocumentFragment();
fragment.appendChild(anchor);
let shown;
let params={};
const outer=CATCHER;
let nodes=[];
let disposePage=null;
const clear=()=>{
if(disposePage)disposePage();
for(const node of nodes)node.remove();
nodes=[];
disposePage=null;
};
if(OWNER){
OWNER.push(()=>{
clear();
anchor.remove();
});
}
const show=(build,values,catcher)=>{
params={};
for(const name in values)params[name]=signal(values[name]);
const previous=CATCHER;
CATCHER=catcher;
let built;
try{
built=scope(()=>build((name)=>params[name].get()));
}finally{
CATCHER=previous;
}
const[node,dispose]=built;
nodes=node.nodeType===11?[...node.childNodes]:[node];
disposePage=dispose;
anchor.parentNode.insertBefore(node,anchor);
};
let page=0;
const fail=(error)=>{
const which=page;
queueMicrotask(()=>{
if(which!==page||shown===-2)return;
page++;
shown=-2;
untrack(()=>{
clear();
if(failed)show(failed,{message:errorMessage(error)},outer);
});
});
};
effect(()=>{
const current=urlSignals().get();
const[index,values]=current===null?[-1,{}]:matchRoute(table,current);
if(index===shown){
page++;
for(const name in values)params[name].set(values[name]);
return;
}
shown=index;
page++;
untrack(()=>{
clear();
const build=index===-1?notFound:table[index][1];
if(!build)return;
try{
show(build,values,fail);
}catch(error){
report(error);
fail(error);
}
});
});
return fragment;
}
function errorMessage(error){
if(error instanceof Error)return error.message?`${error.name}: ${error.message}`:error.name;
return String(error);
}
function matchRoute(table,path){
let parts;
try{
parts=path.split("/").filter(Boolean).map(decodeURIComponent);
}catch{
return[-1,{}];
}
let best=-1;
let bestRank="";
let bestValues={};
table.forEach(([segments],index)=>{
if(segments.length!==parts.length)return;
const values={};
let rank="";
for(let i=0;i<segments.length;i++){
const segment=segments[i];
if(typeof segment==="string"){
if(segment!==parts[i])return;
rank+="1";
}else{
values[segment.param]=parts[i];
rank+="0";
}
}
if(best===-1||rank>bestRank){
best=index;
bestRank=rank;
bestValues=values;
}
});
return[best,bestValues];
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
function value(event){
if(event.type==="keydown"||event.type==="keyup")return event.key;
const el=event.target;
if(el.type==="checkbox"||el.type==="radio")return el.checked;
if(el.type==="number"||el.type==="range")return el.value===""?null:Number(el.value);
return el.value;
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
throw pyError("TypeError",`unhashable type: '${typeOf(value)}'`);
}
function keyName(key){
if(typeof key==="string")return key;
return"\0";
}
function dictEntries(dict){
return Object.entries(dict);
}
const isSet=(value)=>value instanceof PySet;
function set(items){
return new PySet(items);
}
const TUPLE=Symbol("tuple");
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
:isDict(value)
?"dict"
:{string:"str",number:"int",boolean:"bool"}[typeof value]??typeof value;
function truthy(value){
if(Array.isArray(value)||typeof value==="string")return value.length>0;
if(isSet(value))return value.size>0;
if(isRecord(value))return true;
if(isDict(value))return Object.keys(value).length>0;
return Boolean(value);
}
function eq(a,b){
if(a===b)return true;
if(Array.isArray(a)){
return Array.isArray(b)&&isTuple(a)===isTuple(b)&&a.length===b.length&&a.every((x,i)=>eq(x,b[i]));
}
if(isRecord(a)){
return isRecord(b)&&Object.getPrototypeOf(a)===Object.getPrototypeOf(b)&&
a[RECORD].fields.every((field)=>eq(a[field],b[field]));
}
if(isSet(a))return isSet(b)&&a.size===b.size&&a.values().every((item)=>b.has(item));
if(isDict(a)){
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
function seek(iterator,test){
for(let step=iterator.next();!step.done;step=iterator.next()){
if(test(step.value))return true;
}
return false;
}
function toList(value){
if(Array.isArray(value))return value;
if(isSet(value))return value.values();
if(typeof value==="string")return[...value];
if(isDict(value))return Object.keys(value);
if(isIterator(value))return[...value];
throw new TypeError(`'${typeName(value)}' object is not iterable`);
}
function str(value){
if(value===true)return"True";
if(value===false)return"False";
if(value===null||value===undefined)return"None";
if(Array.isArray(value)||isDict(value)||isSet(value)||isRecord(value))return repr(value);
if(typeof value==="number"){
if(!Number.isFinite(value))return value>0?"inf":value<0?"-inf":"nan";
if(value%1&&Math.abs(value)<1e-4)return value.toExponential().replace(/e-(\d)$/,"e-0$1");
}
return String(value);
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
const fields=value[RECORD].fields.map((field)=>`${field}=${repr(value[field])}`);
return`${typeOf(value)}(${fields.join(", ")})`;
}
if(isSet(value))return value.size===0?"set()":"{"+value.values().map(repr).join(", ")+"}";
if(Array.isArray(value))return"["+value.map(repr).join(", ")+"]";
if(isDict(value)){
return"{"+Object.entries(value).map(([k,v])=>`${repr(k)}: ${repr(v)}`).join(", ")+"}";
}
return str(value);
}
function pyError(name,message){
const error=new Error(message);
error.name=name;
return error;
}
const isInt=(value)=>typeof value==="boolean"||Number.isInteger(value);
const typeOf=(value)=>
typeof value==="number"&&!Number.isInteger(value)?"float":typeName(value);
function receiver(value,kind,method){
const ok=kind==="str"?typeof value==="string":kind==="set"?isSet(value):isDict(value);
if(!ok){
throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${method}'`);
}
return value;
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
function pyUrlencode(query,doseq=false,safe=""){
let pairs;
if(isDict(query)){
pairs=dictEntries(query);
}else{
let valid;
try{
valid=len(query)===0||Array.isArray(pyAt(query,0));
}catch{
valid=false;
}
if(!valid)throw pyError("TypeError","not a valid non-string sequence or mapping object");
pairs=toList(query).map((pair)=>{
const items=toList(pair);
if(items.length!==2){
throw pyError(
"ValueError",
items.length<2
?`not enough values to unpack (expected 2, got ${items.length})`
:`too many values to unpack (expected 2, got ${items.length})`,
);
}
return items;
});
}
const encode=(value)=>pyQuotePlus(str(value),safe);
const out=[];
for(const[key,value]of pairs){
const k=encode(key);
if(!truthy(doseq)||typeof value==="string"){
out.push(k+"="+encode(value));
continue;
}
let items;
try{
len(value);
items=toList(value);
}catch{
items=[value];
}
for(const item of items)out.push(k+"="+encode(item));
}
return out.join("&");
}
function position(items,index,problem){
if(!isInt(index)){
throw pyError("TypeError",`list indices must be integers or slices, not ${typeOf(index)}`);
}
const at=Number(index)<0?items.length+Number(index):Number(index);
if(at<0||at>=items.length)throw pyError("IndexError",problem);
return at;
}
function sequence(value,what){
if(typeof value==="string"||Array.isArray(value))return value;
throw pyError("TypeError",`'${typeOf(value)}' object is not ${what}`);
}
function pyAt(base,index){
if(isDict(base)){
const name=keyName(index);
if(Object.hasOwn(base,name))return base[name];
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
return{eq,pyKey,truthy,pyPosition,appUrl,each,effect,attr,str,signal,computed,navigate,value,urlPath,urlQuery,pyGet,contains,pyUrlencode,len,pyStartswith,router,mount};
})();
const __m_pages=(()=>{
const PEOPLE=[({"id":"ada","name":"Ada Lovelace","role":"Mathematician","next":"grace"}),({"id":"grace","name":"Grace Hopper","role":"Rear admiral","next":"alan"}),({"id":"alan","name":"Alan Turing","role":"Logician","next":"katherine"}),({"id":"katherine","name":"Katherine Johnson","role":"Mathematician","next":"edsger"}),({"id":"edsger","name":"Edsger Dijkstra","role":"Computer scientist","next":"barbara"}),({"id":"barbara","name":"Barbara Liskov","role":"Computer scientist","next":"donald"}),({"id":"donald","name":"Donald Knuth","role":"Author","next":"margaret"}),({"id":"margaret","name":"Margaret Hamilton","role":"Engineer","next":"dennis"}),({"id":"dennis","name":"Dennis Ritchie","role":"Systems programmer","next":"frances"}),({"id":"frances","name":"Frances Allen","role":"Compiler pioneer","next":"john"}),({"id":"john","name":"John Backus","role":"Language designer","next":"radia"}),({"id":"radia","name":"Radia Perlman","role":"Network engineer","next":"ada"})];
function find(id){
let found;
found=PEOPLE.filter((person)=>__rt.eq(__rt.pyKey(person,"id"),id));
return(__rt.truthy(found)?__rt.pyPosition(found,0):null);
}
function Home(){
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("The team");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-2 text-zinc-400";
const __txt5=document.createTextNode("Twelve people, one page each. Every link here changes the page without reloading it.");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("a");
__el6.className="mt-4 inline-block text-red-400 underline";
__el6.setAttribute("href",__rt.appUrl("/people"));
const __txt7=document.createTextNode("See everyone");
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
return __el1;
}
function People(){
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Everyone");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("a");
__el4.className="mt-2 inline-block text-sm text-red-400 underline";
__el4.setAttribute("href",__rt.appUrl("/people/new"));
const __txt5=document.createTextNode("Add someone");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("ul");
__el6.className="mt-4 flex flex-col gap-1";
const __list7=__rt.each(()=>PEOPLE,(person)=>__rt.pyKey(person,"id"),(person)=>{
const __el8=document.createElement("li");
const __el9=document.createElement("a");
__el9.className="flex justify-between rounded-lg border border-white/10 px-3 py-3 hover:bg-white/5";
__rt.effect(()=>__rt.attr(__el9,"href",__rt.appUrl(("/people/"+__rt.str(__rt.pyKey(person.get(),"id"))))));
const __el10=document.createElement("span");
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__rt.pyKey(person.get(),"name"));});
__el10.appendChild(__txt11);
__el9.appendChild(__el10);
const __el12=document.createElement("span");
__el12.className="text-xs text-zinc-500";
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(__rt.pyKey(person.get(),"role"));});
__el12.appendChild(__txt13);
__el9.appendChild(__el12);
__el8.appendChild(__el9);
return __el8;
});
__el6.appendChild(__list7);
__el1.appendChild(__el6);
return __el1;
}
function Person(__props={}){
const id=__props.id;
const waves=__rt.signal(0);
const set_waves=(v)=>waves.set(v);
const person=__rt.computed(()=>find(id()));
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str((__rt.truthy(person.get())?__rt.pyKey(person.get(),"name"):("No one called "+__rt.str(id()))));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str((__rt.truthy(person.get())?__rt.pyKey(person.get(),"role"):"Check the address."));});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("button");
__el6.className="mt-4 rounded-lg border border-white/15 px-3 py-1.5 text-sm";
__el6.addEventListener("click",()=>set_waves((waves.get()+1)));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=("Wave ("+__rt.str(waves.get())+")");});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
const __el8=document.createElement("div");
__el8.className="mt-6 flex gap-4 text-sm";
const __el9=document.createElement("a");
__el9.className="text-red-400 underline";
__rt.effect(()=>__rt.attr(__el9,"href",__rt.appUrl((__rt.truthy(person.get())?("/people/"+__rt.str(__rt.pyKey(person.get(),"next"))):"/people"))));
const __txt10=document.createTextNode("Next person");
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("button");
__el11.className="text-zinc-400 underline";
__el11.addEventListener("click",()=>__rt.navigate("/people"));
const __txt12=document.createTextNode("Back to everyone");
__el11.appendChild(__txt12);
__el8.appendChild(__el11);
__el1.appendChild(__el8);
return __el1;
}
function NewPerson(){
const name=__rt.signal("");
const set_name=(v)=>name.set(v);
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Add someone");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("input");
__el4.className="mt-4 w-full rounded-lg border border-white/15 bg-transparent px-3 py-2";
__rt.effect(()=>__rt.attr(__el4,"value",name.get()));
__el4.setAttribute("placeholder","Name");
__el4.addEventListener("input",(__e)=>{const text=__rt.value(__e);set_name(text);});
__el1.appendChild(__el4);
const __el5=document.createElement("button");
__el5.className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white";
__el5.addEventListener("click",()=>__rt.navigate("/people"));
const __txt6=document.createTextNode("Save");
__el5.appendChild(__txt6);
__el1.appendChild(__el5);
return __el1;
}
function Search(){
const _=__rt.urlPath(false);
const query=__rt.urlQuery();
const q=__rt.computed(()=>__rt.pyGet(query.get(),"q",""));
const found=__rt.computed(()=>PEOPLE.filter((person)=>__rt.contains(__rt.pyKey(person,"name"),q.get())));
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Search");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("input");
__el4.className="mt-4 w-full rounded-lg border border-white/15 bg-transparent px-3 py-2";
__rt.effect(()=>__rt.attr(__el4,"value",q.get()));
__el4.setAttribute("placeholder","Type a name");
__el4.addEventListener("input",(__e)=>{const text=__rt.value(__e);__rt.navigate(("?"+__rt.str(__rt.pyUrlencode(({"q":text}),false,""))),true);});
__el1.appendChild(__el4);
const __el5=document.createElement("ul");
__el5.className="mt-3 flex flex-col gap-1 text-sm";
const __list6=__rt.each(()=>found.get(),(person)=>__rt.pyKey(person,"id"),(person)=>{
const __el7=document.createElement("li");
const __el8=document.createElement("a");
__el8.className="underline";
__rt.effect(()=>__rt.attr(__el8,"href",__rt.appUrl(("/people/"+__rt.str(__rt.pyKey(person.get(),"id"))))));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(person.get(),"name"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
return __el7;
});
__el5.appendChild(__list6);
__el1.appendChild(__el5);
const __el10=document.createElement("p");
__el10.className="mt-2 text-xs text-zinc-500";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=(__rt.str(__rt.len(found.get()))+" of "+__rt.str(__rt.len(PEOPLE)));});
__el10.appendChild(__txt11);
__el1.appendChild(__el10);
return __el1;
}
function NotFound(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Nothing here");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-2 text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=("There is no page at "+__rt.str(path.get())+".");});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("button");
__el6.className="mt-4 text-red-400 underline";
__el6.addEventListener("click",()=>__rt.navigate("/"));
const __txt7=document.createTextNode("Go home");
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
return __el1;
}
function NavLink(__props={}){
const label=__props.label;
const to=__props.to;
const path=__rt.urlPath();
const _=__rt.urlQuery();
const here=__rt.computed(()=>((path.get()===to())||((to()!=="/")&&__rt.pyStartswith(path.get(),(__rt.str(to())+"/")))));
const __el1=document.createElement("a");
__rt.effect(()=>__rt.attr(__el1,"class",(here.get()?"font-semibold text-white":"text-zinc-400")));
__rt.effect(()=>__rt.attr(__el1,"href",__rt.appUrl(to())));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(label());});
__el1.appendChild(__txt2);
return __el1;
}
function App(){
const __el1=document.createElement("div");
__el1.className="min-h-screen bg-zinc-950 p-5 text-zinc-100";
const __el2=document.createElement("nav");
__el2.className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm";
const __c3=NavLink({label:()=>"Home",to:()=>"/"});
__el2.appendChild(__c3);
const __c4=NavLink({label:()=>"People",to:()=>"/people"});
__el2.appendChild(__c4);
const __c5=NavLink({label:()=>"Search",to:()=>"/search"});
__el2.appendChild(__c5);
const __el6=document.createElement("a");
__el6.className="ml-auto text-zinc-500";
__el6.setAttribute("href","https://github.com/spidder-dev/spidder");
__el6.setAttribute("target","_blank");
const __txt7=document.createTextNode("spidder on GitHub");
__el6.appendChild(__txt7);
__el2.appendChild(__el6);
__el1.appendChild(__el2);
const __router8=__rt.router([
["/",(__p)=>Home()],
["/people",(__p)=>People()],
["/people/\u003cid>",(__p)=>Person({id:()=>__p("id")})],
["/people/new",(__p)=>NewPerson()],
["/search",(__p)=>Search()],
],(__p)=>NotFound());
__el1.appendChild(__router8);
return __el1;
}
return{PEOPLE,find,Home,People,Person,NewPerson,Search,NotFound,NavLink,App};
})();
const __x_PEOPLE=__m_pages.PEOPLE;
const __x_find=__m_pages.find;
const __x_Home=__m_pages.Home;
const __x_People=__m_pages.People;
const __x_Person=__m_pages.Person;
const __x_NewPerson=__m_pages.NewPerson;
const __x_Search=__m_pages.Search;
const __x_NotFound=__m_pages.NotFound;
const __x_NavLink=__m_pages.NavLink;
const __x_App=__m_pages.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_PEOPLE as PEOPLE,__x_find as find,__x_Home as Home,__x_People as People,__x_Person as Person,__x_NewPerson as NewPerson,__x_Search as Search,__x_NotFound as NotFound,__x_NavLink as NavLink,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
