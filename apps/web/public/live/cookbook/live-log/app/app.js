import{copyText as __js1}from"https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/copy-to-clipboard/clipboard.js";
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
function focus(id){
queueMicrotask(function focusNow(){
if(flushing)return queueMicrotask(focusNow);
document.getElementById(str(id))?.focus();
});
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
function streamJsonl(response,show){
const items=[];
let rest="";
let number=0;
const add=(piece,done)=>{
const lines=(rest+piece).split("\n");
rest=done?"":lines.pop();
const before=items.length;
for(const line of lines){
number++;
if(!line.trim())continue;
try{
items.push(JSON.parse(line));
}catch{
throw new Error(`Line ${number} of the answer is not JSON`);
}
}
return items.length>before;
};
return readPieces(response,show,add,()=>[...items]);
}
let NEXT_FRAME=(write)=>requestAnimationFrame(write);
function readPieces(response,show,add,sofar){
if(!response.ok||!response.body)return readResponse(response).then(sofar);
const reader=response.body.getReader();
const decoder=new TextDecoder();
let frame=0;
const write=()=>{
frame=0;
show(sofar());
};
const lost=(failure)=>{
throw failure.name==="AbortError"?failure:new Error("The connection was lost before the end of the answer");
};
const read=async()=>{
try{
for(;;){
const{done,value}=await reader.read().catch(lost);
const news=add(decoder.decode(value,{stream:!done}),done);
if(done)return sofar();
if(news&&document.hidden)show(sofar());
else if(news)frame||=NEXT_FRAME(write);
}
}catch(failure){
if(failure.name!=="AbortError")show(sofar());
throw failure;
}finally{
cancelAnimationFrame(frame);
}
};
return read();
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
function scrolled(event){
return event.currentTarget.scrollTop;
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
function or(value,rest){
return truthy(value)?value:rest();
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
function list(value){
return[...toList(value)];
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
function pyFloordiv(a,b){
const[x,y]=operands("//",a,b);
if(y===0){
const message=isInt(a)&&isInt(b)
?"integer division or modulo by zero"
:"float floor division by zero";
throw pyError("ZeroDivisionError",message);
}
return Math.floor(x/y);
}
function unary(symbol,value){
if(!isNum(value)){
throw pyError("TypeError",`bad operand type for unary ${symbol}: '${typeOf(value)}'`);
}
return Number(value);
}
function pyNeg(value){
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
function pyMax(...args){
return extreme("max",args,(order)=>order>0);
}
function pySum(iterable,start=0){
if(typeof start==="string"){
throw pyError("TypeError","sum() can't sum strings [use ''.join(seq) instead]");
}
return toList(iterable).reduce((total,item)=>{
if(Array.isArray(total)&&Array.isArray(item))return[...total,...item];
const[x,y]=operands("+",total,item);
return x+y;
},start);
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
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function pyItems(dict){
return dictEntries(receiver(dict,"dict","items")).map(tuple);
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
return{jsFunction,effect,attr,str,pyGet,when,each,tuple,len,list,contains,pyKey,truthy,pyFloordiv,pyItem,pySub,pyRange,eq,and,signal,computed,pyItems,pyAt,pySlice,pyJoin,pyPosition,or,pyGt,pyNeg,pyLower,pyStrip,pyMax,fetchJson,streamJsonl,focus,every,pySum,pyRound,pyDiv,pyMul,value,scrolled,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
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
return{ACCENT_RING,ICONS,Icon,Spinner,Button};
})();
const __m_app=(()=>{
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const copy_text=__rt.jsFunction(__js1);
const LIMIT=500;
const RETRY=3;
const BARS=30;
const SECONDS=2;
const LEVELS=[__rt.tuple(["All",""]),__rt.tuple(["Warnings","WARN"]),__rt.tuple(["Errors","ERROR"])];
const DOTS=({"WARN":"bg-amber-500","ERROR":"bg-red-500"});
const ROWS=({"INFO":"border-transparent hover:bg-zinc-950/[0.03] dark:hover:bg-white/[0.04]","WARN":"border-amber-500 bg-amber-50 dark:bg-amber-500/10","ERROR":"border-red-500 bg-red-50 dark:bg-red-500/10"});
const WORDS=({"INFO":"text-zinc-500 dark:text-zinc-400","WARN":"font-medium text-amber-700 dark:text-amber-300","ERROR":"font-medium text-red-700 dark:text-red-400"});
function count(lines,level){
return __rt.len(__rt.list(lines).filter((line)=>__rt.contains(__rt.tuple(["",__rt.pyKey(line,"level")]),level)));
}
function bars(lines){
let now,recent;
now=(__rt.truthy(lines)?__rt.pyFloordiv(__rt.pyKey(__rt.pyItem(lines,-1),"at"),SECONDS):0);
recent=__rt.list(lines).filter((line)=>(__rt.pySub(now,__rt.pyFloordiv(__rt.pyKey(line,"at"),SECONDS))<BARS)).map((line)=>__rt.tuple([__rt.pySub(now,__rt.pyFloordiv(__rt.pyKey(line,"at"),SECONDS)),(__rt.pyKey(line,"level")==="ERROR")]));
return __rt.pyRange(__rt.pySub(BARS,1),-1,-1).map((ago)=>({"ago":ago,"lines":__rt.len(__rt.list(recent).filter(([a,error])=>__rt.eq(a,ago)).map(([a,error])=>1)),"errors":__rt.len(__rt.list(recent).filter(([a,error])=>__rt.truthy(__rt.and(__rt.eq(a,ago),()=>error))).map(([a,error])=>1))}));
}
function LogLine(__props={}){
const line=__props.line;
const open=__rt.signal(false);
const set_open=(v)=>open.set(v);
const copied=__rt.signal(({}));
const set_copied=(v)=>copied.set(v);
const details=__rt.computed(()=>__rt.pyItems(__rt.pyKey(line(),"details")).map(([name,value])=>(__rt.str(name)+": "+__rt.str(value))));
const __el1=document.createElement("li");
__rt.effect(()=>__rt.attr(__el1,"class",("flow-root border-l-3 "+__rt.str(__rt.pyAt(ROWS,__rt.pyKey(line(),"level"))))));
const __el2=document.createElement("button");
__el2.className="flex w-full cursor-pointer gap-3 py-1 pr-4 pl-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:pl-4.5";
__el2.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el2,"aria-expanded",(open.get()?"true":"false")));
__el2.addEventListener("click",()=>set_open((!open.get())));
const __el3=document.createElement("span");
__el3.className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.pySlice(__rt.pyKey(line(),"time"),null,8,null));});
__el3.appendChild(__txt4);
const __el5=document.createElement("span");
__el5.className="hidden sm:inline";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pySlice(__rt.pyKey(line(),"time"),8,null,null));});
__el5.appendChild(__txt6);
__el3.appendChild(__el5);
__el2.appendChild(__el3);
const __txt7=document.createTextNode(" ");
__el2.appendChild(__txt7);
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",("w-10 shrink-0 "+__rt.str(__rt.pyAt(WORDS,__rt.pyKey(line(),"level"))))));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(line(),"level"));});
__el8.appendChild(__txt9);
__el2.appendChild(__el8);
const __txt10=document.createTextNode(" ");
__el2.appendChild(__txt10);
const __el11=document.createElement("span");
__el11.className="hidden w-12 shrink-0 text-zinc-500 dark:text-zinc-400 sm:inline";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyKey(line(),"service"));});
__el11.appendChild(__txt12);
__el2.appendChild(__el11);
const __txt13=document.createTextNode(" ");
__el2.appendChild(__txt13);
const __el14=document.createElement("span");
__rt.effect(()=>__rt.attr(__el14,"class",("min-w-0 flex-1 text-zinc-900 dark:text-zinc-100 "+__rt.str((open.get()?"break-words":"truncate")))));
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(__rt.pyKey(line(),"message"));});
__el14.appendChild(__txt15);
__el2.appendChild(__el14);
__el1.appendChild(__el2);
const __show16=__rt.when(()=>open.get(),()=>{
const __el17=document.createElement("div");
__el17.className="mt-0.5 mr-4 mb-2 ml-3.5 flex gap-2 rounded-lg bg-white dark:bg-zinc-950/60 py-2 pr-2 pl-3 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 sm:ml-24";
const __el18=document.createElement("div");
__el18.className="min-w-0 flex-1 text-zinc-700 dark:text-zinc-300";
const __list19=__rt.each(()=>details.get(),(detail)=>detail,(detail)=>{
const __el20=document.createElement("p");
__el20.className="break-words";
const __txt21=document.createTextNode("");
__rt.effect(()=>{__txt21.data=__rt.str(detail.get());});
__el20.appendChild(__txt21);
return __el20;
});
__el18.appendChild(__list19);
__el17.appendChild(__el18);
const __el22=document.createElement("button");
__el22.className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-zinc-950/5 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-accent";
__el22.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el22,"aria-label",(__rt.truthy(__rt.pyGet(copied.get(),"ok"))?"Copied":"Copy this line")));
__rt.effect(()=>__rt.attr(__el22,"title",((__rt.pyGet(copied.get(),"ok")===false)?"Your browser didn't allow it":null)));
__el22.addEventListener("click",()=>copy_text(__rt.pyJoin("\n",[(__rt.str(__rt.pyKey(line(),"time"))+" "+__rt.str(__rt.pyKey(line(),"level"))+" "+__rt.str(__rt.pyKey(line(),"service"))+" "+__rt.str(__rt.pyKey(line(),"message"))),...details.get()]),({}),set_copied));
const __c23=Icon({name:()=>(__rt.truthy(__rt.pyGet(copied.get(),"ok"))?"check":"copy"),size:()=>"sm"});
__el22.appendChild(__c23);
__el17.appendChild(__el22);
return __el17;
},null);
__el1.appendChild(__show16);
return __el1;
}
function Log(){
const kept=__rt.signal([]);
const set_kept=(v)=>kept.set(v);
const after=__rt.signal(0);
const set_after=(v)=>after.set(v);
const fresh=__rt.signal([]);
const connected=__rt.signal(true);
const error=__rt.signal(null);
const waited=__rt.signal(0);
const set_waited=(v)=>waited.set(v);
const newest_kept=__rt.computed(()=>(__rt.truthy(kept.get())?__rt.pyKey(__rt.pyPosition(kept.get(),-1),"id"):0));
const lines=__rt.computed(()=>__rt.pySlice([...kept.get(),...__rt.list(__rt.or(fresh.get(),()=>[])).filter((line)=>__rt.pyGt(__rt.pyKey(line,"id"),newest_kept.get()))],__rt.pyNeg(LIMIT),null,null));
const newest=__rt.computed(()=>(__rt.truthy(lines.get())?__rt.pyKey(__rt.pyPosition(lines.get(),-1),"id"):0));
const held=__rt.signal(null);
const set_held=(v)=>held.set(v);
const by_scroll=__rt.signal(false);
const set_by_scroll=(v)=>by_scroll.set(v);
const paused=__rt.computed(()=>(held.get()!==null));
const shown=__rt.computed(()=>((held.get()!==null)?held.get():lines.get()));
const last_shown=__rt.computed(()=>(__rt.truthy(shown.get())?__rt.pyKey(__rt.pyItem(shown.get(),-1),"id"):0));
const waiting=__rt.computed(()=>__rt.len(lines.get().filter((line)=>__rt.pyGt(__rt.pyKey(line,"id"),last_shown.get()))));
const level=__rt.signal("");
const set_level=(v)=>level.set(v);
const query=__rt.signal("");
const set_query=(v)=>query.set(v);
const words=__rt.computed(()=>__rt.pyLower(__rt.pyStrip(query.get())));
const matches=__rt.computed(()=>__rt.list(shown.get()).filter((line)=>(__rt.contains(__rt.tuple(["",__rt.pyKey(line,"level")]),level.get())&&((words.get()==="")||__rt.contains(__rt.pyLower((__rt.str(__rt.pyKey(line,"service"))+" "+__rt.str(__rt.pyKey(line,"message")))),words.get())))));
const $values1=__rt.computed(()=>$block1());
const status=__rt.computed(()=>$values1.get().at(0));
const dot=__rt.computed(()=>$values1.get().at(1));
const chart=__rt.computed(()=>bars(shown.get()));
const tallest=__rt.computed(()=>__rt.pyMax([...__rt.list(chart.get()).map((bar)=>__rt.pyKey(bar,"lines")),1]));
const reload=__rt.fetchJson(()=>("/api/logs?after="+__rt.str(after.get())),fresh,connected,error,{reading:__rt.streamJsonl,empty:[]});
function $block1(){
let status,dot;
if(__rt.truthy(error.get())){
[status,dot]=[("Connection lost. Trying again in "+__rt.str(__rt.pySub(RETRY,waited.get()))+"s"),"bg-red-500"];
}else if(paused.get()){
[status,dot]=["Paused","bg-amber-500"];
}else if(__rt.truthy(__rt.and(connected.get(),()=>fresh.get()))){
[status,dot]=["Live","bg-emerald-500"];
}else{
[status,dot]=["Connecting…","bg-zinc-400"];
}
return[status,dot];
}
function connect(){
set_waited(0);
if(__rt.eq(newest.get(),after.get())){
reload();
}else{
set_kept(lines.get());
set_after(newest.get());
}
return null;
}
function tick(){
if(((!connected.get())&&((!__rt.truthy(error.get()))||((waited.get()+1)>=RETRY)))){
connect();
}else if((!connected.get())){
set_waited((waited.get()+1));
}
return null;
}
function pause(scrolled){
set_by_scroll(scrolled);
set_held(lines.get());
return null;
}
function resume(){
set_held(null);
__rt.focus("newest");
return null;
}
function scrolled(top){
if(((top<-30)&&(!paused.get()))){
pause(true);
}else if(((top>-5)&&paused.get()&&by_scroll.get())){
set_held(null);
}
return null;
}
__rt.every(()=>1,()=>tick());
const __el1=document.createElement("div");
__el1.className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("header");
__el2.className="flex items-center gap-3 px-4 pt-4 pb-3 sm:px-5";
const __el3=document.createElement("h1");
__el3.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt4=document.createTextNode("Server log");
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("p");
__el5.className="min-w-0 flex-1 text-xs text-zinc-500 dark:text-zinc-400";
__el5.setAttribute("role","status");
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("mr-2 inline-block size-2 rounded-full ring-3 ring-zinc-950/5 dark:ring-white/10 "+__rt.str(dot.get()))));
__el6.setAttribute("aria-hidden","true");
__el5.appendChild(__el6);
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(status.get());});
__el5.appendChild(__txt7);
__el2.appendChild(__el5);
const __c8=Button({label:()=>(paused.get()?"Resume":"Pause"),on_click:()=>(paused.get()?resume():pause(false)),variant:()=>"secondary",size:()=>"sm",icon:()=>(paused.get()?"play":"pause")});
__el2.appendChild(__c8);
__el1.appendChild(__el2);
const __el9=document.createElement("div");
__el9.className="flex h-10 items-end gap-0.5 px-4 sm:px-5";
__el9.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el9,"aria-label",("The last minute: "+__rt.str(__rt.pySum(__rt.list(chart.get()).map((bar)=>__rt.pyKey(bar,"lines"))))+" lines, "+__rt.str(__rt.pySum(__rt.list(chart.get()).map((bar)=>__rt.pyKey(bar,"errors"))))+" of them errors")));
const __list10=__rt.each(()=>chart.get(),(bar)=>__rt.pyKey(bar,"ago"),(bar)=>{
const __el11=document.createElement("div");
__el11.className="flex flex-1 flex-col justify-end gap-px";
const __el12=document.createElement("div");
__el12.className="rounded-xs bg-red-500";
__rt.effect(()=>__rt.attr(__el12,"style",("height:"+__rt.str(__rt.pyRound(__rt.pyDiv(__rt.pyMul(36,__rt.pyKey(bar.get(),"errors")),tallest.get())))+"px")));
__el11.appendChild(__el12);
const __el13=document.createElement("div");
__el13.className="rounded-xs bg-zinc-300 dark:bg-zinc-700";
__rt.effect(()=>__rt.attr(__el13,"style",("height:"+__rt.str(__rt.pyRound(__rt.pyDiv(__rt.pyMul(36,__rt.pySub(__rt.pyKey(bar.get(),"lines"),__rt.pyKey(bar.get(),"errors"))),tallest.get())))+"px")));
__el11.appendChild(__el13);
return __el11;
});
__el9.appendChild(__list10);
__el1.appendChild(__el9);
const __el14=document.createElement("div");
__el14.className="flex flex-wrap items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 px-4 py-3 sm:px-5";
const __list15=__rt.each(()=>LEVELS,([name,value])=>name,(__item0)=>{
const __el16=document.createElement("button");
__rt.effect(()=>__rt.attr(__el16,"class",("inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent "+__rt.str((__rt.eq(level.get(),__item0.get().at(1))?"bg-accent text-accent-contrast ring-transparent":"text-zinc-700 dark:text-zinc-300 ring-zinc-950/12 dark:ring-white/15 hover:bg-zinc-950/5 dark:hover:bg-white/5")))));
__el16.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el16,"aria-pressed",(__rt.eq(level.get(),__item0.get().at(1))?"true":"false")));
__el16.addEventListener("click",()=>set_level(__item0.get().at(1)));
const __show17=__rt.when(()=>__rt.truthy(__item0.get().at(1)),()=>{
const __el18=document.createElement("span");
__rt.effect(()=>__rt.attr(__el18,"class",("size-1.5 rounded-full "+__rt.str(__rt.pyAt(DOTS,__item0.get().at(1))))));
__el18.setAttribute("aria-hidden","true");
return __el18;
},null);
__el16.appendChild(__show17);
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=(__rt.str(__item0.get().at(0))+" ");});
__el16.appendChild(__txt19);
const __el20=document.createElement("span");
__el20.className="tabular-nums opacity-65";
const __txt21=document.createTextNode("");
__rt.effect(()=>{__txt21.data=__rt.str(count(shown.get(),__item0.get().at(1)));});
__el20.appendChild(__txt21);
__el16.appendChild(__el20);
return __el16;
});
__el14.appendChild(__list15);
const __el22=document.createElement("div");
__el22.className="relative min-w-40 flex-1";
const __el23=document.createElement("span");
__el23.className="pointer-events-none absolute top-2 left-2.5 text-zinc-400 dark:text-zinc-500";
const __c24=Icon({name:()=>"search",size:()=>"sm"});
__el23.appendChild(__c24);
__el22.appendChild(__el23);
const __el25=document.createElement("input");
__el25.className="h-8 w-full rounded-lg bg-white dark:bg-zinc-900 pr-3 pl-8 text-base sm:text-xs text-zinc-950 dark:text-zinc-50 ring-1 ring-inset ring-zinc-950/12 dark:ring-white/15 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-2 focus:outline-accent";
__el25.setAttribute("type","search");
__rt.effect(()=>__rt.attr(__el25,"value",query.get()));
__el25.setAttribute("placeholder","Search");
__el25.setAttribute("aria-label","Search the log");
__el25.addEventListener("input",(__e)=>{if(set_query)set_query(__rt.value(__e));});
__el22.appendChild(__el25);
__el14.appendChild(__el22);
__el1.appendChild(__el14);
const __el26=document.createElement("div");
__el26.className="relative";
const __el27=document.createElement("div");
__el27.className="flex h-80 flex-col-reverse overflow-y-auto font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
__el27.setAttribute("tabindex","0");
__el27.setAttribute("role","region");
__el27.setAttribute("aria-label","Log lines");
__el27.addEventListener("scroll",(__e)=>{if(scrolled)scrolled(__rt.scrolled(__e));});
const __el28=document.createElement("div");
const __show29=__rt.when(()=>__rt.truthy(matches.get()),()=>{
const __el30=document.createElement("ul");
const __list31=__rt.each(()=>matches.get(),(line)=>__rt.pyKey(line,"id"),(line)=>{
const __c32=LogLine({line:()=>line.get()});
return __c32;
});
__el30.appendChild(__list31);
return __el30;
},()=>{
const __el33=document.createElement("p");
__el33.className="px-5 py-12 text-center font-sans text-sm text-zinc-500 dark:text-zinc-400";
const __txt34=document.createTextNode("");
__rt.effect(()=>{__txt34.data=__rt.str(((!__rt.truthy(shown.get()))?"Waiting for the first line…":"No lines match."));});
__el33.appendChild(__txt34);
return __el33;
});
__el28.appendChild(__show29);
const __el35=document.createElement("div");
__el35.className="h-2 outline-none";
__el35.setAttribute("id","newest");
__el35.setAttribute("tabindex","-1");
__el28.appendChild(__el35);
__el27.appendChild(__el28);
__el26.appendChild(__el27);
const __show36=__rt.when(()=>(paused.get()&&(waiting.get()>0)),()=>{
const __el37=document.createElement("button");
__el37.className="absolute bottom-3 left-1/2 inline-flex h-8 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-medium text-accent-contrast shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
__el37.setAttribute("type","button");
__el37.addEventListener("click",()=>{if(resume)resume();});
const __c38=Icon({name:()=>"chevron-down",size:()=>"sm"});
__el37.appendChild(__c38);
const __txt39=document.createTextNode("");
__rt.effect(()=>{__txt39.data=(__rt.str(waiting.get())+" new "+__rt.str(((waiting.get()===1)?"line":"lines")));});
__el37.appendChild(__txt39);
return __el37;
},null);
__el26.appendChild(__show36);
__el1.appendChild(__el26);
return __el1;
}
return{copy_text,LIMIT,RETRY,BARS,SECONDS,LEVELS,DOTS,ROWS,WORDS,count,bars,LogLine,Log};
})();
const __x_copy_text=__m_app.copy_text;
const __x_LIMIT=__m_app.LIMIT;
const __x_RETRY=__m_app.RETRY;
const __x_BARS=__m_app.BARS;
const __x_SECONDS=__m_app.SECONDS;
const __x_LEVELS=__m_app.LEVELS;
const __x_DOTS=__m_app.DOTS;
const __x_ROWS=__m_app.ROWS;
const __x_WORDS=__m_app.WORDS;
const __x_count=__m_app.count;
const __x_bars=__m_app.bars;
const __x_LogLine=__m_app.LogLine;
const __x_Log=__m_app.Log;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_copy_text as copy_text,__x_LIMIT as LIMIT,__x_RETRY as RETRY,__x_BARS as BARS,__x_SECONDS as SECONDS,__x_LEVELS as LEVELS,__x_DOTS as DOTS,__x_ROWS as ROWS,__x_WORDS as WORDS,__x_count as count,__x_bars as bars,__x_LogLine as LogLine,__x_Log as Log,__x_mount as mount,__x_signal as signal,__x_effect as effect};
