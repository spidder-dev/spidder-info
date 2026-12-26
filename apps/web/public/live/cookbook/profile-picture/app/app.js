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
const NAV_KEYS=new Set([
"ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"," ","Enter",
]);
function widgetKeys(event){
if(event.target===event.currentTarget&&NAV_KEYS.has(event.key))event.preventDefault();
}
function every(seconds,fn){
let id=null;
const alive=lifetime(()=>clearInterval(id));
queueMicrotask(()=>{
if(alive())id=setInterval(()=>untrack(fn),untrack(seconds)*1000);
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
const init=requestInit(null,options,controller.signal);
const attempt=()=>fetch(target,init);
(options&&options.retrying?options.retrying(attempt,options,init.signal):attempt())
.then(readResponse)
.then((value)=>{
if(request!==latest)return;
data.set(value);
loading.set(false);
})
.catch((failure)=>{
if(request!==latest||failure.name==="AbortError")return;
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
const failed=(failure)=>{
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
.then((options&&options.reading)||readResponse)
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
function fileBody(body,init,named){
if(body[FILE]){
init.body=body[FILE];
if(!named)init.headers["Content-Type"]=body[FILE].type||"application/octet-stream";
return true;
}
if(!isDict(body)||!Object.values(body).some(holdsFile))return false;
init.body=formData(body);
return true;
}
function holdsFile(value){
return Array.isArray(value)?value.some(holdsFile):Boolean(value&&value[FILE]);
}
function formData(body){
const data=new FormData();
const add=(key,value)=>{
if(value&&value[FILE])data.append(key,value[FILE],value.name);
else data.append(key,str(value));
};
for(const[key,value]of Object.entries(body)){
if(Array.isArray(value))value.forEach((item)=>add(key,item));
else add(key,value);
}
return data;
}
function xhrFetch(url,init,progress){
return new Promise((resolve,reject)=>{
const request=new XMLHttpRequest();
request.open(init.method||"GET",url);
for(const[key,value]of Object.entries(init.headers))request.setRequestHeader(key,value);
if(init.credentials==="include")request.withCredentials=true;
request.upload.onprogress=(event)=>{
if(event.lengthComputable)progress.set(Math.floor((event.loaded/event.total)*100));
};
request.onload=()=>{
const headers=new Headers();
const type=request.getResponseHeader("content-type");
if(type)headers.set("content-type",type);
const empty=[204,205,304].includes(request.status);
resolve(new Response(empty?null:request.responseText,{status:request.status,statusText:request.statusText,headers}));
};
request.onerror=()=>reject(new TypeError("Failed to send"));
init.signal.addEventListener("abort",()=>{
request.abort();
reject(new DOMException("Aborted","AbortError"));
});
request.send(init.body??null);
});
}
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
const FILE=Symbol("file");
function files(event){
return picked(event.target.files);
}
function dropped(event){
return picked(event.dataTransfer?event.dataTransfer.files:[]);
}
function picked(list){
FILE_BODY=fileBody;
return[...list].map((file)=>({name:file.name,size:file.size,type:file.type,[FILE]:file}));
}
let DROP_ZONES=0;
function dropZone(element){
const allow=(event)=>{
event.preventDefault();
if(event.dataTransfer)event.dataTransfer.dropEffect="copy";
};
element.addEventListener("dragenter",allow);
element.addEventListener("dragover",allow);
element.addEventListener("drop",()=>{element.dragDepth=0;});
if(DROP_ZONES++===0){
window.addEventListener("dragover",refuseDrop);
window.addEventListener("drop",refuseDrop);
}
if(OWNER)OWNER.push(()=>{
if(--DROP_ZONES===0){
window.removeEventListener("dragover",refuseDrop);
window.removeEventListener("drop",refuseDrop);
}
});
}
function refuseDrop(event){
if(event.defaultPrevented||!event.dataTransfer||![...event.dataTransfer.types].includes("Files"))return;
event.preventDefault();
event.dataTransfer.dropEffect="none";
}
function dragEdge(event){
const element=event.currentTarget;
const depth=Math.max(0,(element.dragDepth||0)+(event.type==="dragenter"?1:-1));
element.dragDepth=depth;
return event.type==="dragenter"?depth===1:depth===0;
}
function preview(file){
const node=CURRENT;
const blob=file?file[FILE]:null;
if(file&&!blob)throw new TypeError("preview() takes a picked file, from a file input's on_change");
if(!node)return blob?URL.createObjectURL(blob):null;
if(!node.preview){
node.preview={blob:null,url:null};
const slot=node.preview;
if(OWNER)OWNER.push(()=>slot.url&&URL.revokeObjectURL(slot.url));
}
const slot=node.preview;
if(slot.blob!==blob){
if(slot.url)URL.revokeObjectURL(slot.url);
slot.blob=blob;
slot.url=blob?URL.createObjectURL(blob):null;
}
return slot.url;
}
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
const isSet=(value)=>value instanceof PySet;
function set(items){
return new PySet(items);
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
function and(value,rest){
return truthy(value)?rest():value;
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
function list(value){
return[...toList(value)];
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
function pySub(a,b){
if(isSet(a)&&isSet(b))return new PySet(a.values().filter((item)=>!b.has(item)));
const[x,y]=operands("-",a,b);
return x-y;
}
function pyMul(a,b){
if(isNum(a)&&isNum(b))return Number(a)*Number(b);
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
const[x,y]=operands("/",a,b);
if(y===0)throw pyError("ZeroDivisionError","division by zero");
return x/y;
}
function integer(value){
if(!isInt(value)){
throw pyError("TypeError",`'${typeOf(value)}' object cannot be interpreted as an integer`);
}
return Number(value);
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
throw pyError(
"TypeError",
`'<' not supported between instances of '${typeOf(a)}' and '${typeOf(b)}'`,
);
}
function pyLt(a,b){
if(isSet(a)&&isSet(b))return a.size<b.size&&subset(a,b);
return compare(a,b)<0;
}
function pyGt(a,b){
if(isSet(a)&&isSet(b))return pyLt(b,a);
return compare(a,b)>0;
}
const subset=(a,b)=>a.values().every((item)=>b.has(item));
function extreme(name,args,better){
const items=args.length===1?toList(args[0]):args;
if(items.length===0)throw pyError("ValueError",`${name}() arg is an empty sequence`);
return items.reduce((best,item)=>(better(compare(item,best))?item:best));
}
function pyMin(...args){
return extreme("min",args,(order)=>order<0);
}
function pyMax(...args){
return extreme("max",args,(order)=>order>0);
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
const WHITESPACE=" \t\n\r\x0b\x0c\x1c\x1d\x1e\x1f\x85\xa0              　";
function stripChars(text,chars,method,start,end){
receiver(text,"str",method);
const set=chars===undefined||chars===null?WHITESPACE:strArg(chars,method);
let i=0;
let j=text.length;
if(start)while(i<j&&set.includes(text[i]))i++;
if(end)while(j>i&&set.includes(text[j-1]))j--;
return text.slice(i,j);
}
function pyStrip(text,chars){
return stripChars(text,chars,"strip",true,true);
}
function pySplit(text,separator=null,limit=-1){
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
function pyEndswith(text,suffix){
receiver(text,"str","endswith");
return affixes(suffix,"endswith").some((item)=>text.endsWith(item));
}
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function sendable(key,value){
if(isSet(value)||isRecord(value)){
throw pyError("TypeError",`Object of type ${typeOf(value)} is not JSON serializable`);
}
return value;
}
function pyItem(base,index){
if(isDict(base))return pyAt(base,index);
const value=base.at(index);
return value!==undefined?value:pyAt(base,index);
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
return{pyDiv,str,pyFormat,eq,pyInt,pySplit,pyKey,truthy,and,len,pyPosition,pySlice,pyUpper,pyStartswith,pyLower,pyStrip,list,pyEndswith,pyGt,pyItem,effect,attr,pyGet,when,each,computed,pyMin,pyMax,pyRound,signal,pyMul,every,pySub,widgetKeys,value,floatStr,appUrl,preview,dropZone,dragEdge,dropped,files,tuple,pyJoin,fetchJson,send,xhrFetch,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
function file_size_label(size){
let kb,mb;
kb=__rt.pyDiv(size,1000);
mb=__rt.pyDiv(kb,1000);
return((size<1000)?(__rt.str(size)+" B"):((kb<999.5)?(__rt.pyFormat(kb,".0f",false,true)+" KB"):((mb<999.5)?(((mb>=10)||__rt.eq(mb,__rt.pyInt(mb)))?(__rt.pyFormat(mb,".0f",false,true)+" MB"):(__rt.pyFormat(mb,".1f",false,true)+" MB")):(__rt.pyFormat(__rt.pyDiv(mb,1000),".1f",false,true)+" GB"))));
}
function file_extension(file){
let parts;
parts=__rt.pySplit(__rt.pyKey(file,"name"),".");
return(__rt.truthy(__rt.and((__rt.len(parts)>1),()=>__rt.pyPosition(parts,-1)))?__rt.pySlice(__rt.pyUpper(__rt.pyPosition(parts,-1)),null,4,null):"FILE");
}
function file_is_image(file){
return __rt.pyStartswith(__rt.pyKey(file,"type"),"image/");
}
function file_problem(file,accept,max_size){
let name,kind,wanted,matches;
name=__rt.pyLower(__rt.pyKey(file,"name"));
kind=__rt.pyLower(__rt.pyKey(file,"type"));
wanted=__rt.pySplit(accept,",").filter((entry)=>__rt.pyStrip(entry)).map((entry)=>__rt.pyLower(__rt.pyStrip(entry)));
matches=__rt.list(wanted).filter((entry)=>(__rt.pyStartswith(entry,".")?__rt.pyEndswith(name,entry):(__rt.pyEndswith(entry,"/*")?__rt.pyStartswith(kind,__rt.pySlice(entry,null,-1,null)):__rt.eq(kind,entry))));
return(__rt.truthy(__rt.and(wanted,()=>(!__rt.truthy(matches))))?"it isn't an accepted type":(__rt.truthy(__rt.and(max_size,()=>__rt.pyGt(__rt.pyKey(file,"size"),max_size)))?("it's larger than "+__rt.str(file_size_label(max_size))):""));
}
function file_turned_away(chosen,accept,max_size){
let problem;
problem=(__rt.truthy(chosen)?file_problem(__rt.pyItem(chosen,0),accept,max_size):"");
return(__rt.truthy(problem)?(__rt.str(__rt.pyKey(__rt.pyItem(chosen,0),"name"))+" can't be used: "+__rt.str(problem)+"."):"");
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
function Skeleton(__props={}){
const width=__props.width??(()=>"100%");
const height=__props.height??(()=>"1rem");
const round=__props.round??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",("block bg-[linear-gradient(90deg,var(--color-zinc-100)_0%,var(--color-zinc-200)_50%,var(--color-zinc-100)_100%)] dark:bg-[linear-gradient(90deg,var(--color-zinc-800)_0%,var(--color-zinc-700)_50%,var(--color-zinc-800)_100%)] bg-size-[200%_100%] animate-spidder-shimmer motion-reduce:animate-none "+__rt.str((round()?"rounded-full":"rounded-md")))));
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("width: "+__rt.str(width())+"; height: "+__rt.str(height()))));
return __el1;
}
function Progress(__props={}){
const value=__props.value;
const label=__props.label??(()=>"");
const tone=__props.tone??(()=>"accent");
const className=__props.className??(()=>"");
const shown=__rt.computed(()=>__rt.pyMin(__rt.pyMax(value(),0),100));
const __el1=document.createElement("div");
__el1.className="flex w-full flex-col gap-2";
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("div");
__el3.className="flex items-center justify-between text-sm";
const __el4=document.createElement("span");
__el4.className="font-medium text-zinc-800 dark:text-zinc-200";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(label());});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(__rt.pyRound(shown.get()))+"%");});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el8=document.createElement("div");
__el8.className="relative h-2 w-full overflow-hidden rounded-full bg-zinc-950/[0.06] dark:bg-white/[0.07] inset-shadow-[0_1px_2px_rgb(24_24_27/0.08)] forced-colors:border forced-colors:border-[color:CanvasText]";
__el8.setAttribute("role","progressbar");
__rt.effect(()=>__rt.attr(__el8,"aria-label",(label()?label():"Progress")));
__el8.setAttribute("aria-valuemin","0");
__el8.setAttribute("aria-valuemax","100");
__rt.effect(()=>__rt.attr(__el8,"aria-valuenow",__rt.str(__rt.pyRound(shown.get()))));
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:bg-none "+__rt.str(((tone()==="green")?"bg-linear-to-r from-emerald-400 to-teal-500":"bg-accent")))));
__rt.effect(()=>__rt.attr(__el9,"style",("width: "+__rt.str(shown.get())+"%")));
const __el10=document.createElement("span");
__el10.className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.4),transparent)] bg-size-[200%_100%] animate-spidder-shimmer motion-reduce:hidden forced-colors:hidden";
__el9.appendChild(__el10);
__el8.appendChild(__el9);
__el1.appendChild(__el8);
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
function Toast(__props={}){
const message=__props.message;
const on_close=__props.on_close;
const seconds=__props.seconds??(()=>5);
const tone=__props.tone??(()=>"info");
const title=__props.title??(()=>"");
const className=__props.className??(()=>"");
const left=__rt.signal(__rt.pyRound(__rt.pyMul(seconds(),10)));
const set_left=(v)=>left.set(v);
const hovered=__rt.signal(false);
const set_hovered=(v)=>hovered.set(v);
const focused=__rt.signal(false);
const set_focused=(v)=>focused.set(v);
__rt.every(()=>0.1,()=>(((!hovered.get())&&(!focused.get()))?((left.get()<=1)?on_close():set_left(__rt.pySub(left.get(),1))):undefined));
const __el1=document.createElement("div");
__el1.className="fixed right-6 bottom-6 z-50 flex w-84 items-start gap-3 overflow-hidden rounded-2xl bg-zinc-900/95 p-4 text-sm text-white ring-1 ring-white/10 backdrop-blur-md shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] starting:translate-y-4 starting:scale-95 starting:opacity-0 motion-reduce:transition-none forced-colors:border";
__el1.setAttribute("role","status");
__el1.addEventListener("mouseenter",()=>set_hovered(true));
__el1.addEventListener("mouseleave",()=>set_hovered(false));
__el1.addEventListener("focusin",()=>set_focused(true));
__el1.addEventListener("focusout",()=>set_focused(false));
__el1.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);((key==="Escape")?on_close():undefined);});
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",("flex size-7 shrink-0 items-center justify-center rounded-full ring-1 "+__rt.str(((tone()==="success")?"bg-emerald-400/15 text-emerald-400 ring-emerald-400/30":((tone()==="error")?"bg-red-400/15 text-red-400 ring-red-400/30":"bg-white/10 text-zinc-200 ring-white/20"))))));
const __c3=Icon({name:()=>((tone()==="success")?"check":((tone()==="error")?"x":"info")),size:()=>"sm"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="flex flex-1 flex-col gap-0.5 pt-0.5";
const __show5=__rt.when(()=>title(),()=>{
const __el6=document.createElement("span");
__el6.className="font-semibold text-white";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(title());});
__el6.appendChild(__txt7);
return __el6;
},null);
__el4.appendChild(__show5);
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",(title()?"text-zinc-400":"font-medium text-white")));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(message());});
__el8.appendChild(__txt9);
__el4.appendChild(__el8);
__el1.appendChild(__el4);
const __el10=document.createElement("button");
__rt.attr(__el10,"class",("-m-1 cursor-pointer rounded-md p-1 text-zinc-500 transition hover:bg-white/10 hover:text-white "+__rt.str(ACCENT_RING)));
__el10.setAttribute("type","button");
__el10.setAttribute("aria-label","Close");
__el10.addEventListener("click",()=>{if(on_close)on_close();});
const __c11=Icon({name:()=>"x"});
__el10.appendChild(__c11);
__el1.appendChild(__el10);
const __el12=document.createElement("div");
__rt.effect(()=>__rt.attr(__el12,"class",("absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform duration-100 ease-linear "+__rt.str(((tone()==="success")?"bg-linear-to-r from-emerald-400 to-teal-300":((tone()==="error")?"bg-linear-to-r from-red-400 to-rose-300":"bg-linear-to-r from-white/70 to-white/30"))))));
__rt.effect(()=>__rt.attr(__el12,"style",("transform: scaleX("+__rt.floatStr(__rt.pyDiv(left.get(),__rt.pyRound(__rt.pyMul(seconds(),10))))+")")));
__el1.appendChild(__el12);
return __el1;
}
function FileThumbnail(__props={}){
const file=__props.file;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",(__rt.str(((size()==="fill")?"size-full":"size-11 rounded-lg"))+" relative flex shrink-0 items-center justify-center overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset "+__rt.str((__rt.truthy(file_is_image(file()))?"bg-zinc-100 dark:bg-zinc-800 after:ring-zinc-950/5 dark:after:ring-white/10":"bg-accent-soft text-accent-ink after:ring-accent/10")))));
const __show2=__rt.when(()=>__rt.truthy(file_is_image(file())),()=>{
const __el3=document.createElement("img");
__el3.className="size-full object-cover";
__rt.effect(()=>__rt.attr(__el3,"src",__rt.appUrl(__rt.preview(file()))));
__el3.setAttribute("alt","");
return __el3;
},()=>{
const __c4=_FileIcon({name:()=>"file",classes:()=>((size()==="fill")?"size-7 stroke-[1.5]":"size-5 stroke-[1.5]")});
return __c4;
});
__el1.appendChild(__show2);
const __show5=__rt.when(()=>__rt.truthy(file_is_image(file())),null,()=>{
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("absolute rounded-[4px] bg-accent px-1 font-semibold tracking-wide text-accent-contrast shadow-sm shadow-accent/30 "+__rt.str(((size()==="fill")?"bottom-[calc(50%-1.6rem)] text-[10px] leading-4":"bottom-1 text-[8px] leading-3")))));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(file_extension(file()));});
__el6.appendChild(__txt7);
return __el6;
});
__el1.appendChild(__show5);
return __el1;
}
function _FileDropArea(__props={}){
const action=__props.action;
const rest=__props.rest;
const hint=__props.hint;
const over=__props.over;
const compact=__props.compact;
const invalid=__props.invalid;
const disabled=__props.disabled;
const children=__props.children??null;
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("relative flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed text-center transition duration-200 ease-out motion-reduce:transition-none "+__rt.str((compact()?"px-5 py-5 sm:flex-row sm:gap-4 sm:text-left ":"px-6 py-9 "))+__rt.str((disabled()?"cursor-not-allowed border-zinc-950/10 dark:border-white/[0.14] bg-zinc-50 dark:bg-zinc-800/50 opacity-60":(over()?"border-accent bg-accent-soft shadow-[0_0_0_4px] shadow-accent/10":(invalid()?"border-red-300 dark:border-red-500/50 bg-red-50/40 dark:bg-red-500/5 hover:border-red-400":"border-zinc-950/15 dark:border-white/[0.21] bg-zinc-50/60 dark:bg-zinc-800/30 hover:border-accent/50 hover:bg-accent-soft/60")))))));
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",("pointer-events-none relative flex shrink-0 items-center justify-center rounded-full transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none "+__rt.str((compact()?"size-10 ":"size-12 "))+__rt.str((over()?"-translate-y-1 scale-110 bg-accent text-accent-contrast shadow-lg shadow-accent/30":("bg-white dark:bg-zinc-900 text-accent-ink shadow-[0_1px_2px_rgb(24_24_27/0.06)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10 "+__rt.str((disabled()?"":"group-hover/drop:-translate-y-0.5"))))))));
const __c3=Icon({name:()=>"upload",size:()=>"lg"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="pointer-events-none flex flex-col gap-1";
const __el5=document.createElement("span");
__el5.className="text-sm text-zinc-600 dark:text-zinc-400";
const __show6=__rt.when(()=>over(),()=>{
const __el7=document.createElement("span");
__el7.className="font-semibold text-accent-ink";
const __txt8=document.createTextNode("Drop to add");
__el7.appendChild(__txt8);
return __el7;
},()=>{
const __el9=document.createElement("span");
const __show10=__rt.when(()=>action(),()=>{
const __el11=document.createElement("span");
__el11.className="font-semibold text-accent-ink";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(action());});
__el11.appendChild(__txt12);
return __el11;
},null);
__el9.appendChild(__show10);
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str((action()?(" "+__rt.str(rest())):rest()));});
__el9.appendChild(__txt13);
return __el9;
});
__el5.appendChild(__show6);
__el4.appendChild(__el5);
const __show14=__rt.when(()=>hint(),()=>{
const __el15=document.createElement("span");
__el15.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt16=document.createTextNode("");
__rt.effect(()=>{__txt16.data=__rt.str(hint());});
__el15.appendChild(__txt16);
return __el15;
},null);
__el4.appendChild(__show14);
__el1.appendChild(__el4);
const __slot17=children?children():document.createDocumentFragment();
__el1.appendChild(__slot17);
return __el1;
}
function _FileIcon(__props={}){
const name=__props.name;
const classes=__props.classes;
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el1,"class",("shrink-0 "+__rt.str(classes()))));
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
function _FileMessage(__props={}){
const text=__props.text;
const className=__props.className??(()=>"");
const __el1=document.createElement("span");
__el1.className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400";
__el1.setAttribute("role","alert");
const __c2=_FileIcon({name:()=>"error",classes:()=>"size-3.5 mt-px"});
__el1.appendChild(__c2);
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(text());});
__el3.appendChild(__txt4);
__el1.appendChild(__el3);
return __el1;
}
function FilePicker(__props={}){
const file=__props.file;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const accept=__props.accept??(()=>"");
const hint=__props.hint??(()=>"");
const max_size=__props.max_size??(()=>0);
const uploading=__props.uploading??(()=>false);
const progress=__props.progress??(()=>0);
const error=__props.error??(()=>"");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const over=__rt.signal(false);
const set_over=(v)=>over.set(v);
const turned_away=__rt.signal("");
const set_turned_away=(v)=>turned_away.set(v);
const locked=__rt.computed(()=>(disabled()||uploading()));
const message=__rt.computed(()=>(error()||turned_away.get()));
const picks=__rt.signal(0);
const set_picks=(v)=>picks.set(v);
const __el1=document.createElement("div");
__el1.className="flex w-full min-w-0 flex-col gap-2";
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("span");
__el3.className="text-sm font-medium text-zinc-800 dark:text-zinc-200";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __show5=__rt.when(()=>(!__rt.truthy(file())),()=>{
const __el6=document.createElement("label");
__rt.effect(()=>__rt.attr(__el6,"class",("group/drop block rounded-2xl has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent/50 "+__rt.str((locked.get()?"":"cursor-pointer")))));
__rt.dropZone(__el6);
__el6.addEventListener("dragenter",(__e)=>{if(!__rt.dragEdge(__e))return;set_over((!locked.get()));});
__el6.addEventListener("dragleave",(__e)=>{if(!__rt.dragEdge(__e))return;set_over(false);});
__el6.addEventListener("drop",(__e)=>{__e.preventDefault();const dropped=__rt.dropped(__e);(set_over(false),set_turned_away(file_turned_away(dropped,accept(),max_size())),(__rt.truthy(__rt.and(dropped,()=>__rt.and((!locked.get()),()=>(!__rt.truthy(file_problem(__rt.pyPosition(dropped,0),accept(),max_size()))))))?on_change(__rt.pyPosition(dropped,0)):undefined));});
const __c7=_FileDropArea({action:()=>"Choose a file",rest:()=>"or drag it here",hint:()=>hint(),over:()=>over.get(),compact:()=>false,invalid:()=>__rt.truthy(message.get()),disabled:()=>locked.get(),children:()=>{
const __list8=__rt.each(()=>[picks.get()],(n)=>__rt.str(n),(n)=>{
const __el9=document.createElement("input");
__el9.className="sr-only";
__el9.setAttribute("type","file");
__rt.effect(()=>__rt.attr(__el9,"accept",accept()));
__rt.effect(()=>__rt.attr(__el9,"disabled",locked.get()));
__rt.effect(()=>__rt.attr(__el9,"aria-label",(label()?label():"Choose a file")));
__rt.effect(()=>__rt.attr(__el9,"aria-invalid",(message.get()?"true":null)));
__el9.addEventListener("change",(__e)=>{const chosen=__rt.files(__e);(set_picks((picks.get()+1)),set_turned_away(file_turned_away(chosen,accept(),max_size())),(__rt.truthy(__rt.and(chosen,()=>(!__rt.truthy(file_problem(__rt.pyPosition(chosen,0),accept(),max_size())))))?on_change(__rt.pyPosition(chosen,0)):undefined));});
return __el9;
});
return __list8;
}});
__el6.appendChild(__c7);
return __el6;
},()=>{
const __el10=document.createElement("div");
__rt.effect(()=>__rt.attr(__el10,"class",(__rt.str(SURFACE)+" group/card flex items-center gap-3 rounded-2xl p-2.5 pr-3 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none "+__rt.str((over.get()?"ring-accent! shadow-[0_0_0_4px] shadow-accent/10!":"")))));
__rt.dropZone(__el10);
__el10.addEventListener("dragenter",(__e)=>{if(!__rt.dragEdge(__e))return;set_over((!locked.get()));});
__el10.addEventListener("dragleave",(__e)=>{if(!__rt.dragEdge(__e))return;set_over(false);});
__el10.addEventListener("drop",(__e)=>{__e.preventDefault();const dropped=__rt.dropped(__e);(set_over(false),set_turned_away(file_turned_away(dropped,accept(),max_size())),(__rt.truthy(__rt.and(dropped,()=>__rt.and((!locked.get()),()=>(!__rt.truthy(file_problem(__rt.pyPosition(dropped,0),accept(),max_size()))))))?on_change(__rt.pyPosition(dropped,0)):undefined));});
const __c11=FileThumbnail({file:()=>file()});
__el10.appendChild(__c11);
const __el12=document.createElement("div");
__el12.className="flex min-w-0 flex-1 flex-col gap-0.5 contain-inline-size";
const __el13=document.createElement("span");
__el13.className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100";
__rt.effect(()=>__rt.attr(__el13,"title",__rt.pyKey(file(),"name")));
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyKey(file(),"name"));});
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __show15=__rt.when(()=>uploading(),()=>{
const __el16=document.createElement("span");
__el16.className="flex flex-col gap-1.5 pt-0.5";
const __el17=document.createElement("span");
__el17.className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt18=document.createTextNode("");
__rt.effect(()=>{__txt18.data=("Uploading… "+__rt.str(__rt.pyRound(__rt.pyMin(__rt.pyMax(progress(),0),100)))+"%");});
__el17.appendChild(__txt18);
__el16.appendChild(__el17);
const __el19=document.createElement("span");
__el19.className="block [&_[role=progressbar]]:h-1";
const __c20=Progress({value:()=>progress()});
__el19.appendChild(__c20);
__el16.appendChild(__el19);
return __el16;
},()=>{
const __el21=document.createElement("span");
__el21.className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400";
const __el22=document.createElement("span");
__el22.className="tabular-nums";
const __txt23=document.createTextNode("");
__rt.effect(()=>{__txt23.data=__rt.str(file_size_label(__rt.pyKey(file(),"size")));});
__el22.appendChild(__txt23);
__el21.appendChild(__el22);
const __el24=document.createElement("span");
__el24.setAttribute("aria-hidden","true");
const __txt25=document.createTextNode("·");
__el24.appendChild(__txt25);
__el21.appendChild(__el24);
const __el26=document.createElement("span");
const __show27=__rt.when(()=>(file_extension(file())!=="FILE"),()=>{
const __txt28=document.createTextNode("");
__rt.effect(()=>{__txt28.data=__rt.str(file_extension(file()));});
return __txt28;
},()=>{
const __txt29=document.createTextNode("File");
return __txt29;
});
__el26.appendChild(__show27);
__el21.appendChild(__el26);
return __el21;
});
__el12.appendChild(__show15);
__el10.appendChild(__el12);
const __el30=document.createElement("label");
__rt.effect(()=>__rt.attr(__el30,"class",("relative inline-flex h-8 shrink-0 items-center rounded-lg px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] transition duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent/50 "+__rt.str((locked.get()?"pointer-events-none opacity-40":"cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-50")))));
const __txt31=document.createTextNode("Replace");
__el30.appendChild(__txt31);
const __el32=document.createElement("input");
__el32.className="sr-only";
__el32.setAttribute("type","file");
__rt.effect(()=>__rt.attr(__el32,"accept",accept()));
__rt.effect(()=>__rt.attr(__el32,"disabled",locked.get()));
__rt.effect(()=>__rt.attr(__el32,"aria-label",("Replace "+__rt.str(__rt.pyKey(file(),"name")))));
__el32.addEventListener("change",(__e)=>{const chosen=__rt.files(__e);(set_turned_away(file_turned_away(chosen,accept(),max_size())),(__rt.truthy(__rt.and(chosen,()=>(!__rt.truthy(file_problem(__rt.pyPosition(chosen,0),accept(),max_size())))))?on_change(__rt.pyPosition(chosen,0)):undefined));});
__el30.appendChild(__el32);
__el10.appendChild(__el30);
const __el33=document.createElement("button");
__rt.attr(__el33,"class",("flex size-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 transition duration-150 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 disabled:pointer-events-none disabled:opacity-40 "+__rt.str(ACCENT_RING)));
__el33.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el33,"aria-label",("Remove "+__rt.str(__rt.pyKey(file(),"name")))));
__rt.effect(()=>__rt.attr(__el33,"disabled",locked.get()));
__el33.addEventListener("click",()=>(set_turned_away(""),on_change(null)));
const __c34=Icon({name:()=>"x"});
__el33.appendChild(__c34);
__el10.appendChild(__el33);
return __el10;
});
__el1.appendChild(__show5);
const __show35=__rt.when(()=>message.get(),()=>{
const __c36=_FileMessage({text:()=>message.get()});
return __c36;
},null);
__el1.appendChild(__show35);
return __el1;
}
return{ACCENT_RING,SURFACE,ICONS,file_size_label,file_extension,file_is_image,file_problem,file_turned_away,Icon,Spinner,Skeleton,Progress,Button,Toast,FileThumbnail,_FileDropArea,_FileIcon,_FileMessage,FilePicker};
})();
const __m_app=(()=>{
const Button=__m_spidder_ui.Button;
const FilePicker=__m_spidder_ui.FilePicker;
const Skeleton=__m_spidder_ui.Skeleton;
const Toast=__m_spidder_ui.Toast;
const TYPES="image/png,image/jpeg,image/webp";
const LIMIT=5000000;
const COMMENTS=[__rt.tuple(["Beacon","Paging works now. The quiet hours still page me at 3 am, though.","2h"]),__rt.tuple(["Compass","Can search include archived projects? I keep looking for old specs.","Yesterday"])];
function initials(name){
return __rt.pyUpper(__rt.pyJoin("",__rt.pySlice(__rt.pySplit(name).map((word)=>__rt.pyItem(word,0)),null,2,null)));
}
function problem(error){
if(__rt.pyStartswith(error,"413")){
return"That picture is over 5 MB. Pick a smaller one.";
}
if(__rt.pyStartswith(error,"415")){
return"That file isn't a PNG, JPG or WebP picture.";
}
return("The picture didn't upload ("+__rt.str(error)+"). Try again.");
}
function Picture(__props={}){
const url=__props.url;
const name=__props.name;
const size=__props.size??(()=>"size-8");
const text=__props.text??(()=>"text-xs");
const __show1=__rt.when(()=>url(),()=>{
const __el2=document.createElement("img");
__rt.effect(()=>__rt.attr(__el2,"class",(__rt.str(size())+" shrink-0 rounded-full object-cover ring-1 ring-zinc-950/10 dark:ring-white/[0.14]")));
__rt.effect(()=>__rt.attr(__el2,"src",__rt.appUrl(url())));
__el2.setAttribute("alt","");
return __el2;
},()=>{
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",(__rt.str(size())+" "+__rt.str(text())+" grid shrink-0 place-items-center rounded-full bg-zinc-100 dark:bg-zinc-800 font-medium text-zinc-700 dark:text-zinc-300")));
__el3.setAttribute("aria-hidden","true");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(initials(name()));});
__el3.appendChild(__txt4);
return __el3;
});
return __show1;
}
function Settings(){
const me=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const picked=__rt.signal(null);
const set_picked=(v)=>picked.set(v);
const saves=__rt.signal(0);
const set_saves=(v)=>saves.set(v);
const toast_open=__rt.signal(false);
const set_toast_open=(v)=>toast_open.set(v);
const uploading=__rt.signal(false);
const upload_error=__rt.signal(null);
const answer=__rt.signal(null);
const progress=__rt.signal(0);
const removing=__rt.signal(false);
const remove_error=__rt.signal(null);
const showing=__rt.computed(()=>(__rt.truthy(picked.get())?__rt.preview(picked.get()):(__rt.truthy(me.get())?__rt.pyKey(me.get(),"picture"):null)));
const reload=__rt.fetchJson(()=>"/api/me",me,loading,error);
const upload=__rt.send("POST",()=>"/api/me/picture",uploading,upload_error,answer,saved,null,progress,__rt.xhrFetch);
const remove=__rt.send("DELETE",()=>"/api/me/picture",removing,remove_error,null,(gone)=>reload(),null);
function saved(answer){
set_picked(null);
set_saves((saves.get()+1));
set_toast_open(true);
reload();
return null;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-2xl overflow-hidden rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("header");
__el2.className="border-b border-zinc-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900";
const __el3=document.createElement("div");
__el3.className="flex h-14 items-center justify-between px-5 sm:px-6";
const __el4=document.createElement("span");
__el4.className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("Orbit");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __show6=__rt.when(()=>__rt.truthy(me.get()),()=>{
const __el7=document.createElement("div");
__el7.className="flex items-center gap-2.5";
const __el8=document.createElement("span");
__el8.className="hidden text-sm text-zinc-600 dark:text-zinc-400 sm:inline";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(me.get(),"name"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __c10=Picture({url:()=>__rt.pyKey(me.get(),"picture"),name:()=>__rt.pyKey(me.get(),"name")});
__el7.appendChild(__c10);
return __el7;
},()=>{
const __c11=Skeleton({width:()=>"2rem",height:()=>"2rem",round:()=>true});
return __c11;
});
__el3.appendChild(__show6);
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el12=document.createElement("main");
__el12.className="flex flex-col gap-5 px-5 py-6 sm:px-6";
const __el13=document.createElement("h1");
__el13.className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt14=document.createTextNode("Profile");
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __show15=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>(me.get()===null))),()=>{
const __el16=document.createElement("div");
__el16.className="flex items-center justify-between gap-3 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300 ring-1 ring-red-200 dark:ring-red-500/30";
__el16.setAttribute("role","alert");
const __el17=document.createElement("span");
const __txt18=document.createTextNode("");
__rt.effect(()=>{__txt18.data=("Couldn't load your profile ("+__rt.str(error.get())+").");});
__el17.appendChild(__txt18);
__el16.appendChild(__el17);
const __c19=Button({label:()=>"Try again",on_click:reload,variant:()=>"ghost",size:()=>"sm",loading:()=>loading.get()});
__el16.appendChild(__c19);
return __el16;
},null);
__el12.appendChild(__show15);
const __el20=document.createElement("div");
__el20.className="rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-[0_1px_2px_rgb(24_24_27/0.04)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10 sm:p-6";
const __el21=document.createElement("h2");
__el21.className="text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt22=document.createTextNode("Picture");
__el21.appendChild(__txt22);
__el20.appendChild(__el21);
const __el23=document.createElement("p");
__el23.className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400";
const __txt24=document.createTextNode("Shown next to your name across the workspace.");
__el23.appendChild(__txt24);
__el20.appendChild(__el23);
const __el25=document.createElement("div");
__el25.className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start";
const __el26=document.createElement("div");
__el26.className="flex flex-col items-center gap-2";
const __show27=__rt.when(()=>__rt.truthy(me.get()),()=>{
const __c28=Picture({url:()=>showing.get(),name:()=>__rt.pyKey(me.get(),"name"),size:()=>"size-24",text:()=>"text-2xl"});
return __c28;
},()=>{
const __c29=Skeleton({width:()=>"6rem",height:()=>"6rem",round:()=>true});
return __c29;
});
__el26.appendChild(__show27);
const __el30=document.createElement("span");
__el30.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt31=document.createTextNode("");
__rt.effect(()=>{__txt31.data=__rt.str((__rt.truthy(picked.get())?"Preview":"Current"));});
__el30.appendChild(__txt31);
__el26.appendChild(__el30);
__el25.appendChild(__el26);
const __el32=document.createElement("div");
__el32.className="flex min-w-0 flex-1 flex-col gap-3";
const __c33=FilePicker({file:()=>picked.get(),on_change:set_picked,label:()=>"New picture",accept:()=>TYPES,hint:()=>"PNG, JPG or WebP, up to 5 MB",max_size:()=>LIMIT,uploading:()=>uploading.get(),progress:()=>progress.get(),error:()=>(__rt.truthy(upload_error.get())?problem(upload_error.get()):"")});
__el32.appendChild(__c33);
const __el34=document.createElement("div");
__el34.className="flex flex-wrap justify-end gap-2";
const __show35=__rt.when(()=>__rt.truthy(__rt.and(me.get(),()=>__rt.and(__rt.pyKey(me.get(),"picture"),()=>(!__rt.truthy(picked.get()))))),()=>{
const __c36=Button({label:()=>"Remove picture",on_click:()=>remove(),variant:()=>"ghost",size:()=>"sm",loading:()=>removing.get()});
return __c36;
},null);
__el34.appendChild(__show35);
const __show37=__rt.when(()=>__rt.truthy(picked.get()),()=>{
const __c38=Button({label:()=>"Cancel",on_click:()=>set_picked(null),variant:()=>"ghost",size:()=>"sm",disabled:()=>uploading.get()});
return __c38;
},null);
__el34.appendChild(__show37);
const __show39=__rt.when(()=>__rt.truthy(picked.get()),()=>{
const __c40=Button({label:()=>"Save picture",on_click:()=>upload(({"picture":picked.get()})),size:()=>"sm",loading:()=>uploading.get()});
return __c40;
},null);
__el34.appendChild(__show39);
__el32.appendChild(__el34);
const __show41=__rt.when(()=>__rt.truthy(remove_error.get()),()=>{
const __el42=document.createElement("p");
__el42.className="text-xs text-red-600 dark:text-red-400";
__el42.setAttribute("role","alert");
const __txt43=document.createTextNode("");
__rt.effect(()=>{__txt43.data=("Couldn't remove it ("+__rt.str(remove_error.get())+").");});
__el42.appendChild(__txt43);
return __el42;
},null);
__el32.appendChild(__show41);
__el25.appendChild(__el32);
__el20.appendChild(__el25);
__el12.appendChild(__el20);
const __el44=document.createElement("div");
__el44.className="rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el45=document.createElement("h2");
__el45.className="px-5 pt-5 pb-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50 sm:px-6";
const __txt46=document.createTextNode("Your recent comments");
__el45.appendChild(__txt46);
__el44.appendChild(__el45);
const __el47=document.createElement("ul");
__el47.className="divide-y divide-zinc-100 dark:divide-zinc-800";
const __list48=__rt.each(()=>COMMENTS,([project,text,when])=>project,(__item0)=>{
const __el49=document.createElement("li");
__el49.className="flex gap-3 px-5 py-3.5 sm:px-6";
const __show50=__rt.when(()=>__rt.truthy(me.get()),()=>{
const __c51=Picture({url:()=>__rt.pyKey(me.get(),"picture"),name:()=>__rt.pyKey(me.get(),"name")});
return __c51;
},()=>{
const __c52=Skeleton({width:()=>"2rem",height:()=>"2rem",round:()=>true});
return __c52;
});
__el49.appendChild(__show50);
const __el53=document.createElement("div");
__el53.className="min-w-0";
const __el54=document.createElement("p");
__el54.className="text-xs text-zinc-500 dark:text-zinc-400";
const __el55=document.createElement("span");
__el55.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt56=document.createTextNode("");
__rt.effect(()=>{__txt56.data=__rt.str((__rt.truthy(me.get())?__rt.pyKey(me.get(),"name"):"You"));});
__el55.appendChild(__txt56);
__el54.appendChild(__el55);
const __txt57=document.createTextNode("");
__rt.effect(()=>{__txt57.data=(" on "+__rt.str(__item0.get().at(0))+" · "+__rt.str(__item0.get().at(2)));});
__el54.appendChild(__txt57);
__el53.appendChild(__el54);
const __el58=document.createElement("p");
__el58.className="mt-0.5 text-sm text-zinc-700 dark:text-zinc-300";
const __txt59=document.createTextNode("");
__rt.effect(()=>{__txt59.data=__rt.str(__item0.get().at(1));});
__el58.appendChild(__txt59);
__el53.appendChild(__el58);
__el49.appendChild(__el53);
return __el49;
});
__el47.appendChild(__list48);
__el44.appendChild(__el47);
__el12.appendChild(__el44);
__el1.appendChild(__el12);
const __el60=document.createElement("div");
const __list61=__rt.each(()=>(toast_open.get()?[saves.get()]:[]),(n)=>n,(n)=>{
const __c62=Toast({message:()=>"It shows next to your name across the workspace.",on_close:()=>set_toast_open(false),tone:()=>"success",title:()=>"Picture saved"});
return __c62;
});
__el60.appendChild(__list61);
__el1.appendChild(__el60);
return __el1;
}
return{TYPES,LIMIT,COMMENTS,initials,problem,Picture,Settings};
})();
const __x_TYPES=__m_app.TYPES;
const __x_LIMIT=__m_app.LIMIT;
const __x_COMMENTS=__m_app.COMMENTS;
const __x_initials=__m_app.initials;
const __x_problem=__m_app.problem;
const __x_Picture=__m_app.Picture;
const __x_Settings=__m_app.Settings;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_TYPES as TYPES,__x_LIMIT as LIMIT,__x_COMMENTS as COMMENTS,__x_initials as initials,__x_problem as problem,__x_Picture as Picture,__x_Settings as Settings,__x_mount as mount,__x_signal as signal,__x_effect as effect};
