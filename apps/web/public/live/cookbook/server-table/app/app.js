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
function mergeClasses(ours,yours){
const theirs=String(yours??"").split(/\s+/).filter(Boolean);
if(!theirs.length)return String(ours??"");
const taken=new Set();
for(const cls of theirs){
const[variants,group]=classGroup(cls);
if(!group)continue;
taken.add(variants+group);
for(const narrower of CLASS_COVERS[group]??[])taken.add(variants+narrower);
}
const kept=String(ours??"").split(/\s+/).filter((cls)=>{
if(!cls)return false;
const[variants,group]=classGroup(cls);
if(!group)return true;
if(taken.has(variants+group))return false;
const anyTheme=variants.replace(/(^|:)dark:/g,"$1");
return anyTheme===variants||!taken.has(anyTheme+group);
});
return[...kept,...theirs].join(" ");
}
const CLASS_COVERS={
p:["px","py","pt","pr","pb","pl","ps","pe"],
px:["pl","pr","ps","pe"],
py:["pt","pb"],
m:["mx","my","mt","mr","mb","ml","ms","me"],
mx:["ml","mr","ms","me"],
my:["mt","mb"],
size:["w","h"],
inset:["inset-x","inset-y","top","right","bottom","left"],
"inset-x":["left","right"],
"inset-y":["top","bottom"],
gap:["gap-x","gap-y"],
rounded:["rounded-t","rounded-r","rounded-b","rounded-l","rounded-tl","rounded-tr","rounded-br","rounded-bl"],
"border-w":["border-x-w","border-y-w","border-t-w","border-r-w","border-b-w","border-l-w"],
};
const SINGLE_CLASSES={
display:"block inline-block inline flex inline-flex grid inline-grid hidden contents table table-row table-cell flow-root",
position:"static fixed absolute relative sticky",
"text-transform":"uppercase lowercase capitalize normal-case",
"font-style":"italic not-italic",
"text-decoration":"underline overline line-through no-underline",
visibility:"visible invisible collapse",
"flex-direction":"flex-row flex-row-reverse flex-col flex-col-reverse",
"flex-wrap":"flex-wrap flex-wrap-reverse flex-nowrap",
"sr-only":"sr-only not-sr-only",
};
const SINGLE=new Map(
Object.entries(SINGLE_CLASSES).flatMap(([group,names])=>names.split(" ").map((name)=>[name,group])),
);
const COLOURED=["inset-shadow","inset-ring","from","via","to","text","bg","border","ring","shadow","outline","divide","fill","stroke","decoration","accent","caret","placeholder"];
const HUES="slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const COLOUR=new RegExp(`^(inherit|current|transparent|black|white|(${HUES})-\\d+|accent(-[a-z]+)?)(/.+)?$|^\\[(#|rgb|hsl|oklch|oklab|color|var\\(--color)`);
const TEXT_SIZE=/^(xs|sm|base|lg|[2-9]?xl|\[\d.*(px|rem|em)\])(\/.+)?$/;
const FONT_WEIGHT=/^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$/;
function classGroup(cls){
let depth=0;
let cut=0;
for(let i=0;i<cls.length;i++){
if(cls[i]==="[")depth++;
else if(cls[i]==="]")depth--;
else if(cls[i]===":"&&depth===0)cut=i+1;
}
const variants=cls.slice(0,cut);
const utility=cls.slice(cut).replace(/^!|!$/g,"").replace(/^-/,"");
if(!utility)return[variants,null];
if(SINGLE.has(utility))return[variants,SINGLE.get(utility)];
for(const family of COLOURED){
if(utility!==family&&!utility.startsWith(family+"-"))continue;
const value=utility.slice(family.length+1);
if(COLOUR.test(value))return[variants,`${family}-color`];
if(family==="text"){
if(TEXT_SIZE.test(value))return[variants,"text-size"];
if(/^(left|center|right|justify|start|end)$/.test(value))return[variants,"text-align"];
return[variants,`text-${value.split("-")[0]}`];
}
if(family==="bg"){
if(/^(linear|radial|conic|none)|^\[.*gradient/.test(value))return[variants,"bg-image"];
if(/^(size|cover|contain|auto)/.test(value))return[variants,"bg-size"];
if(/^(fixed|local|scroll|clip|origin|repeat|no-repeat|center|top|bottom|left|right)/.test(value)){
return[variants,`bg-${value.split("-")[0]}`];
}
return[variants,"bg-color"];
}
if(family==="border"||family==="outline"){
if(/^(solid|dashed|dotted|double|hidden|none)$/.test(value))return[variants,`${family}-style`];
if(family==="outline"&&value.startsWith("offset"))return[variants,"outline-offset"];
const side=family==="border"?value.match(/^([xytrblse])(-|$)/):null;
return[variants,side?`border-${side[1]}-w`:`${family}-w`];
}
if(family==="ring"||family==="inset-ring"){
if(value==="inset")return[variants,"ring-inset"];
if(value.startsWith("offset"))return[variants,`${family}-offset`];
return[variants,`${family}-w`];
}
if(family==="shadow"||family==="inset-shadow")return[variants,`${family}-size`];
return[variants,`${family}-${value.split("-")[0]}`];
}
if(utility.startsWith("font-")){
return[variants,FONT_WEIGHT.test(utility.slice(5))?"font-weight":"font-family"];
}
const name=utility
.replace(/-\[.*\]$/,"")
.replace(/-(\d+(\.\d+)?|\d+\/\d+|px|full|screen|auto|fit|min|max|dvh|svh|lvh|none|xs|sm|md|lg|[2-9]?xl|base|prose)$/,"")
.replace(/-(normal|tight|tighter|snug|relaxed|loose|wide|wider|widest|nowrap|pre|pre-line|pre-wrap|break-spaces|hidden|visible|scroll|clip|pointer|default|wait|text|move|not-allowed|in|out|in-out|linear|start|end|center|between|around|evenly|stretch|baseline)$/,"");
return[variants,name];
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
function retrying(attempt,options,signal){
const times=Math.max(0,Math.floor(Number(untrack(options.retries))||0));
const again=(tried,response)=>{
const asked=response&&response.headers.get("retry-after");
const seconds=asked&&/^\d+$/.test(asked.trim())?Math.min(Number(asked),30):0.5*2**tried;
return new Promise((resolve,reject)=>{
const stop=()=>{
clearTimeout(id);
reject(new DOMException("Aborted","AbortError"));
};
const id=setTimeout(()=>{
signal.removeEventListener("abort",stop);
resolve();
},seconds*1000);
if(signal.aborted)stop();
else signal.addEventListener("abort",stop,{once:true});
}).then(()=>go(tried+1));
};
const go=(tried)=>
attempt().then(
(response)=>(tried<times&&RETRY_STATUSES.includes(response.status)?again(tried,response):response),
(failure)=>{
if(tried>=times||failure.name==="AbortError")throw failure;
return again(tried,null);
},
);
return go(0);
}
const RETRY_STATUSES=[408,429,500,502,503,504];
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
throw pyError("TypeError",`unsupported operand type(s) for +: '${typeOf(a)}' and '${typeOf(b)}'`);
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
function pyMod(a,b){
if(typeof a==="string"){
throw pyError("TypeError","`%` formatting of strings is not supported: use an f-string");
}
const[x,y]=operands("%",a,b);
if(y===0){
const message=isInt(a)&&isInt(b)?"integer modulo by zero":"float modulo";
throw pyError("ZeroDivisionError",message);
}
let r=x%y;
if(r!==0&&r<0!==y<0)r+=y;
return r;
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
function extreme(name,args,better){
const items=args.length===1?toList(args[0]):args;
if(items.length===0)throw pyError("ValueError",`${name}() arg is an empty sequence`);
return items.reduce((best,item)=>(better(compare(item,best))?item:best));
}
function pyMin(...args){
return extreme("min",args,(order)=>order<0);
}
function pyAbs(value){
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
function pyLower(text){
return receiver(text,"str","lower").toLowerCase();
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
return{effect,attr,mergeClasses,str,pyGet,when,each,uniqueId,computed,pySub,len,pyEnumerate,eq,truthy,widgetKeys,value,pyAt,pyMod,pyAdd,focus,pyPosition,pyRange,pyAbs,pyFormat,pyDiv,pyUnpack,pySplit,pyInt,pyKey,signal,fetchJson,pyLower,retrying,pyMul,pyMin,and,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const _STEP="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition duration-150 select-none motion-reduce:transition-none ";
function Icon(__props={}){
const name=__props.name;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("shrink-0 "+__rt.str(((size()==="sm")?"size-3.5":((size()==="lg")?"size-5":"size-4")))),className())));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("inline-flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400",className())));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("block bg-[linear-gradient(90deg,var(--color-zinc-100)_0%,var(--color-zinc-200)_50%,var(--color-zinc-100)_100%)] dark:bg-[linear-gradient(90deg,var(--color-zinc-800)_0%,var(--color-zinc-700)_50%,var(--color-zinc-800)_100%)] bg-size-[200%_100%] animate-spidder-shimmer motion-reduce:animate-none "+__rt.str((round()?"rounded-full":"rounded-md"))),className())));
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("width: "+__rt.str(width())+"; height: "+__rt.str(height()))));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("group/button relative isolate inline-flex w-fit shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden font-medium whitespace-nowrap transition duration-150 ease-out select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0 "+__rt.str(ACCENT_RING)+" "+__rt.str(((size()==="sm")?"h-8 rounded-lg px-3 text-xs ":((size()==="lg")?"h-11 rounded-xl px-5 text-base ":"h-9 rounded-lg px-3.5 text-sm ")))+__rt.str(((variant()==="secondary")?"bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_1px_2px_rgb(24_24_27/0.06)] hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-50 hover:ring-zinc-950/15 dark:hover:ring-white/[0.21] forced-colors:border":((variant()==="soft")?"bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10 hover:bg-accent/10 forced-colors:border":((variant()==="ghost")?"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-zinc-50":((variant()==="beam")?"border border-transparent font-semibold text-zinc-900 dark:text-zinc-100 animate-spidder-beam [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-200)_100%)_border-box] dark:[background:linear-gradient(var(--color-zinc-900),var(--color-zinc-900))_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-700)_0%,var(--color-zinc-700)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-700)_100%)_border-box] shadow-md shadow-accent/15 hover:shadow-lg hover:shadow-accent/20 motion-reduce:animate-none":((variant()==="danger")?("bg-red-600 bg-linear-to-b from-red-600 to-red-700 text-white ring-1 ring-red-700/70 inset-shadow-[0_1px_0_rgb(255_255_255/0.22)] shadow-[0_1px_2px_rgb(127_29_29/0.25),0_6px_16px_-6px_rgb(220_38_38/0.55)] hover:from-red-700 hover:to-red-800 forced-colors:border "+"before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"):"bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/30 forced-colors:border before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"))))))),className())));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset "+__rt.str(((tone()==="green")?"bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-600/20 dark:ring-emerald-400/30":((tone()==="amber")?"bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 ring-amber-600/25 dark:ring-amber-400/35":((tone()==="red")?"bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 ring-red-600/20 dark:ring-red-400/30":((tone()==="blue")?"bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-600/20 dark:ring-sky-400/30":((tone()==="indigo")?"bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-indigo-600/20 dark:ring-indigo-400/30":"bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 ring-zinc-500/20"))))))),className())));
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
function Tabs(__props={}){
const tabs=__props.tabs;
const selected=__props.selected;
const on_select=__props.on_select;
const content=__props.content??null;
const variant=__props.variant??(()=>"pills");
const className=__props.className??(()=>"");
const children=__props.children??null;
const row=__rt.uniqueId("tabs");
const last=__rt.computed(()=>__rt.pySub(__rt.len(tabs()),1));
const at=__rt.computed(()=>__rt.pyEnumerate(tabs()).filter(([i,tab])=>__rt.eq(tab,selected())).map(([i,tab])=>i));
const __el1=document.createElement("div");
__el1.className="flex flex-col gap-4";
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(((variant()==="underline")?"flex gap-2 border-b border-zinc-950/10 dark:border-white/[0.14]":"inline-flex w-fit gap-1 rounded-xl bg-zinc-950/[0.04] dark:bg-white/5 p-1 ring-1 ring-inset ring-zinc-950/[0.04] dark:ring-white/10"),className())));
__el2.setAttribute("role","tablist");
const __list3=__rt.each(()=>__rt.pyEnumerate(tabs()),([i,tab])=>tab,(__item1)=>{
const __el4=document.createElement("div");
__rt.effect(()=>__rt.attr(__el4,"class",("relative cursor-pointer text-sm font-medium transition duration-150 select-none motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+__rt.str(((variant()==="underline")?("mb-[-1px] rounded-t-md px-3 pt-1.5 pb-3 after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:transition "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"text-zinc-950 dark:text-zinc-50 after:bg-accent forced-colors:after:forced-color-adjust-none forced-colors:after:h-1 forced-colors:after:bg-[color:CanvasText]":"text-zinc-600 dark:text-zinc-400 after:bg-transparent hover:text-zinc-800 dark:hover:text-zinc-200 hover:after:bg-zinc-300 dark:hover:after:bg-zinc-600"))):("rounded-lg px-3.5 py-1.5 "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 ring-1 ring-zinc-950/[0.06] dark:ring-white/10 forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas] shadow-[0_1px_2px_rgb(24_24_27/0.08),0_2px_6px_-2px_rgb(24_24_27/0.06)]":"text-zinc-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-zinc-900/60 hover:text-zinc-900 dark:hover:text-zinc-100"))))))));
__rt.effect(()=>__rt.attr(__el4,"id",(__rt.str(row)+"-"+__rt.str(__item1.get().at(0)))));
__el4.setAttribute("role","tab");
__rt.effect(()=>__rt.attr(__el4,"aria-selected",(__rt.eq(__item1.get().at(1),selected())?"true":"false")));
__rt.effect(()=>__rt.attr(__el4,"aria-controls",(__rt.eq(__item1.get().at(1),selected())?(__rt.str(row)+"-panel"):null)));
__rt.effect(()=>__rt.attr(__el4,"tabindex",((__rt.eq(__item1.get().at(1),selected())||((__item1.get().at(0)===0)&&(!__rt.truthy(at.get()))))?"0":"-1")));
__el4.addEventListener("click",()=>on_select(__item1.get().at(1)));
__el4.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);((key==="ArrowRight")?(on_select(__rt.pyAt(tabs(),__rt.pyMod(__rt.pyAdd(__item1.get().at(0),1),__rt.len(tabs())))),__rt.focus((__rt.str(row)+"-"+__rt.str(__rt.pyMod(__rt.pyAdd(__item1.get().at(0),1),__rt.len(tabs())))))):((key==="ArrowLeft")?(on_select(__rt.pyAt(tabs(),__rt.pyMod(__rt.pySub(__item1.get().at(0),1),__rt.len(tabs())))),__rt.focus((__rt.str(row)+"-"+__rt.str(__rt.pyMod(__rt.pySub(__item1.get().at(0),1),__rt.len(tabs())))))):((key==="Home")?(on_select(__rt.pyPosition(tabs(),0)),__rt.focus((__rt.str(row)+"-0"))):((key==="End")?(on_select(__rt.pyAt(tabs(),last.get())),__rt.focus((__rt.str(row)+"-"+__rt.str(last.get())))):undefined))));});
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__item1.get().at(1));});
__el4.appendChild(__txt5);
return __el4;
});
__el2.appendChild(__list3);
__el1.appendChild(__el2);
const __el6=document.createElement("div");
__rt.attr(__el6,"class",("rounded-lg empty:hidden "+__rt.str(ACCENT_RING)));
__rt.attr(__el6,"id",(__rt.str(row)+"-panel"));
__el6.setAttribute("role","tabpanel");
__rt.effect(()=>__rt.attr(__el6,"aria-labelledby",(__rt.truthy(at.get())?(__rt.str(row)+"-"+__rt.str(__rt.pyPosition(at.get(),0))):null)));
__el6.setAttribute("tabindex","0");
const __slot7=content?content():document.createDocumentFragment();
__el6.appendChild(__slot7);
const __slot8=children?children():document.createDocumentFragment();
__el6.appendChild(__slot8);
__el1.appendChild(__el6);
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("flex",className())));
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
return{ACCENT_RING,ICONS,_STEP,Icon,Spinner,Skeleton,Button,Badge,Tabs,Pagination};
})();
const __m_app=(()=>{
const Badge=__m_spidder_ui.Badge;
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const Pagination=__m_spidder_ui.Pagination;
const Skeleton=__m_spidder_ui.Skeleton;
const Tabs=__m_spidder_ui.Tabs;
const FILTERS=["All","Paid","Open","Overdue","Draft"];
const TONES=({"Paid":"green","Open":"blue","Overdue":"red","Draft":"slate"});
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PAGE_SIZE=8;
function money(cents){
return("$"+__rt.pyFormat(__rt.pyDiv(cents,100),",.2f",false,true));
}
function short_date(iso){
let year,month,day;
[year,month,day]=__rt.pyUnpack(__rt.pySplit(iso,"-"),3);
return(__rt.str(__rt.pyAt(MONTHS,__rt.pySub(__rt.pyInt(month),1)))+" "+__rt.str(__rt.pyInt(day))+", "+__rt.str(year));
}
function next_sort(current,key){
return(__rt.eq(current,key)?("-"+__rt.str(key)):key);
}
function direction(current,key){
if(__rt.eq(current,key)){
return"ascending";
}
if(__rt.eq(current,("-"+__rt.str(key)))){
return"descending";
}
return"none";
}
function SortHeader(__props={}){
const label=__props.label;
const column=__props.column;
const sort=__props.sort;
const on_sort=__props.on_sort;
const align=__props.align??(()=>"left");
const extra=__props.extra??(()=>"");
const sorted_as=__rt.computed(()=>direction(sort(),column()));
const __el1=document.createElement("th");
__rt.effect(()=>__rt.attr(__el1,"class",("px-3 py-2.5 font-medium first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6 "+__rt.str(((align()==="right")?"text-right ":"text-left "))+__rt.str(extra()))));
__el1.setAttribute("scope","col");
__rt.effect(()=>__rt.attr(__el1,"aria-sort",sorted_as.get()));
const __el2=document.createElement("button");
__rt.effect(()=>__rt.attr(__el2,"class",("-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-3 focus-visible:outline-zinc-950/20 dark:focus-visible:outline-white/[0.28] "+__rt.str(((sorted_as.get()!=="none")?"text-zinc-900 dark:text-zinc-100":"")))));
__el2.setAttribute("type","button");
__el2.addEventListener("click",()=>on_sort(column()));
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(label());});
__el2.appendChild(__txt3);
const __c4=Icon({name:()=>((sorted_as.get()==="ascending")?"chevron-up":((sorted_as.get()==="descending")?"chevron-down":"chevrons-up-down")),size:()=>"sm",className:()=>((sorted_as.get()!=="none")?"":"text-zinc-400 dark:text-zinc-500")});
__el2.appendChild(__c4);
__el1.appendChild(__el2);
return __el1;
}
function InvoiceRow(__props={}){
const invoice=__props.invoice;
const __el1=document.createElement("tr");
__el1.className="border-t border-zinc-100 dark:border-zinc-800";
const __el2=document.createElement("td");
__el2.className="py-3 pr-3 pl-5 sm:pl-6";
const __el3=document.createElement("p");
__el3.className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.pyKey(invoice(),"customer"));});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("div");
__el5.className="mt-0.5 flex items-center gap-2";
const __el6=document.createElement("span");
__el6.className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(invoice(),"number"));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __el8=document.createElement("span");
__el8.className="sm:hidden";
const __c9=Badge({label:()=>__rt.pyKey(invoice(),"status"),tone:()=>__rt.pyGet(TONES,__rt.pyKey(invoice(),"status"),"slate"),dot:()=>true});
__el8.appendChild(__c9);
__el5.appendChild(__el8);
__el2.appendChild(__el5);
__el1.appendChild(__el2);
const __el10=document.createElement("td");
__el10.className="hidden px-3 py-3 sm:table-cell";
const __c11=Badge({label:()=>__rt.pyKey(invoice(),"status"),tone:()=>__rt.pyGet(TONES,__rt.pyKey(invoice(),"status"),"slate"),dot:()=>true});
__el10.appendChild(__c11);
__el1.appendChild(__el10);
const __el12=document.createElement("td");
__el12.className="hidden px-3 py-3 text-sm whitespace-nowrap text-zinc-600 dark:text-zinc-400 tabular-nums sm:table-cell";
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(short_date(__rt.pyKey(invoice(),"issued")));});
__el12.appendChild(__txt13);
__el1.appendChild(__el12);
const __el14=document.createElement("td");
__el14.className="py-3 pr-5 pl-3 text-right text-sm font-medium whitespace-nowrap text-zinc-900 dark:text-zinc-100 tabular-nums sm:pr-6";
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(money(__rt.pyKey(invoice(),"amount")));});
__el14.appendChild(__txt15);
__el1.appendChild(__el14);
return __el1;
}
function LoadingRow(){
const __el1=document.createElement("tr");
__el1.className="border-t border-zinc-100 dark:border-zinc-800";
const __el2=document.createElement("td");
__el2.className="py-3.5 pr-3 pl-5 sm:pl-6";
const __c3=Skeleton({width:()=>"8rem"});
__el2.appendChild(__c3);
const __c4=Skeleton({width:()=>"4rem",height:()=>"0.75rem",className:()=>"mt-2"});
__el2.appendChild(__c4);
__el1.appendChild(__el2);
const __el5=document.createElement("td");
__el5.className="hidden px-3 sm:table-cell";
const __c6=Skeleton({width:()=>"4rem",height:()=>"1.25rem",className:()=>"rounded-full"});
__el5.appendChild(__c6);
__el1.appendChild(__el5);
const __el7=document.createElement("td");
__el7.className="hidden px-3 sm:table-cell";
const __c8=Skeleton({width:()=>"5rem"});
__el7.appendChild(__c8);
__el1.appendChild(__el7);
const __el9=document.createElement("td");
__el9.className="pr-5 pl-3 sm:pr-6";
const __c10=Skeleton({width:()=>"4.5rem",className:()=>"ml-auto"});
__el9.appendChild(__c10);
__el1.appendChild(__el9);
return __el1;
}
function Invoices(){
const status=__rt.signal("All");
const set_status=(v)=>status.set(v);
const sort=__rt.signal("-issued");
const set_sort=(v)=>sort.set(v);
const page=__rt.signal(1);
const set_page=(v)=>page.set(v);
const answer=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const summary=__rt.computed(()=>$block1());
const reload=__rt.fetchJson(()=>("/api/invoices?status="+__rt.str(__rt.pyLower(status.get()))+"&sort="+__rt.str(sort.get())+"&page="+__rt.str(page.get())),answer,loading,error,{retries:()=>1,retrying:__rt.retrying});
function $block1(){
let summary,first,last;
if((answer.get()===null)){
summary="Loading invoices…";
}else if((__rt.pyKey(answer.get(),"total")===0)){
summary="No invoices";
}else{
first=(__rt.pyMul(__rt.pySub(__rt.pyKey(answer.get(),"page"),1),PAGE_SIZE)+1);
last=__rt.pyMin(__rt.pyMul(__rt.pyKey(answer.get(),"page"),PAGE_SIZE),__rt.pyKey(answer.get(),"total"));
summary=(__rt.str(first)+"–"+__rt.str(last)+" of "+__rt.str(__rt.pyKey(answer.get(),"total"))+" invoices");
}
return summary;
}
function sort_by(key){
set_sort(next_sort(sort.get(),key));
set_page(1);
return null;
}
function show(chosen){
set_status(chosen);
set_page(1);
return null;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("div");
__el2.className="flex flex-col gap-4 px-5 pt-5 pb-4 sm:flex-row sm:items-end sm:justify-between sm:px-6";
const __el3=document.createElement("div");
const __el4=document.createElement("h1");
__el4.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("Invoices");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400 tabular-nums";
__el6.setAttribute("aria-live","polite");
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(((loading.get()&&(answer.get()!==null))?"Loading…":summary.get()));});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el2.appendChild(__el3);
const __el8=document.createElement("div");
__el8.className="-mx-1 overflow-x-auto px-1";
const __c9=Tabs({tabs:()=>FILTERS,selected:()=>status.get(),on_select:show});
__el8.appendChild(__c9);
__el2.appendChild(__el8);
__el1.appendChild(__el2);
const __show10=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>(answer.get()!==null))),()=>{
const __el11=document.createElement("div");
__el11.className="mx-5 mb-4 flex items-center justify-between gap-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-500/30 sm:mx-6";
__el11.setAttribute("role","alert");
const __el12=document.createElement("span");
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=("Couldn't load page "+__rt.str(page.get())+" ("+__rt.str(error.get())+").");});
__el12.appendChild(__txt13);
__el11.appendChild(__el12);
const __c14=Button({label:()=>"Try again",on_click:reload,variant:()=>"ghost",size:()=>"sm"});
__el11.appendChild(__c14);
return __el11;
},null);
__el1.appendChild(__show10);
const __show15=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>(answer.get()===null))),()=>{
const __el16=document.createElement("div");
__el16.className="flex flex-col items-center gap-2 border-t border-zinc-100 dark:border-zinc-800 px-6 py-14 text-center";
__el16.setAttribute("role","alert");
const __el17=document.createElement("span");
__el17.className="mb-1 grid size-10 place-items-center rounded-full bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400";
const __c18=Icon({name:()=>"error",size:()=>"lg"});
__el17.appendChild(__c18);
__el16.appendChild(__el17);
const __el19=document.createElement("p");
__el19.className="text-sm font-semibold text-zinc-900 dark:text-zinc-100";
const __txt20=document.createTextNode("Couldn't load the invoices");
__el19.appendChild(__txt20);
__el16.appendChild(__el19);
const __el21=document.createElement("p");
__el21.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt22=document.createTextNode("");
__rt.effect(()=>{__txt22.data=__rt.str(error.get());});
__el21.appendChild(__txt22);
__el16.appendChild(__el21);
const __c23=Button({label:()=>"Try again",on_click:reload,variant:()=>"secondary",size:()=>"sm",loading:()=>loading.get(),className:()=>"mt-3"});
__el16.appendChild(__c23);
return __el16;
},()=>{
const __el24=document.createElement("div");
__el24.className="overflow-x-auto";
const __el25=document.createElement("table");
__el25.className="w-full table-fixed text-left";
__el25.setAttribute("aria-label","Invoices");
__rt.effect(()=>__rt.attr(__el25,"aria-busy",(loading.get()?"true":"false")));
const __el26=document.createElement("thead");
__el26.className="bg-zinc-50/80 dark:bg-zinc-800/40 text-xs text-zinc-500 dark:text-zinc-400";
const __el27=document.createElement("tr");
const __c28=SortHeader({label:()=>"Customer",column:()=>"customer",sort:()=>sort.get(),on_sort:sort_by});
__el27.appendChild(__c28);
const __el29=document.createElement("th");
__el29.className="hidden w-28 px-3 py-2.5 text-left font-medium sm:table-cell";
__el29.setAttribute("scope","col");
const __txt30=document.createTextNode("Status");
__el29.appendChild(__txt30);
__el27.appendChild(__el29);
const __c31=SortHeader({label:()=>"Issued",column:()=>"issued",sort:()=>sort.get(),on_sort:sort_by,extra:()=>"hidden w-36 sm:table-cell"});
__el27.appendChild(__c31);
const __c32=SortHeader({label:()=>"Amount",column:()=>"amount",sort:()=>sort.get(),on_sort:sort_by,align:()=>"right",extra:()=>"w-28 sm:w-32"});
__el27.appendChild(__c32);
__el26.appendChild(__el27);
__el25.appendChild(__el26);
const __show33=__rt.when(()=>(answer.get()===null),()=>{
const __el34=document.createElement("tbody");
__el34.setAttribute("aria-hidden","true");
const __list35=__rt.each(()=>__rt.pyRange(PAGE_SIZE),(n)=>__rt.str(n),(n)=>{
const __c36=LoadingRow();
return __c36;
});
__el34.appendChild(__list35);
return __el34;
},()=>{
const __el37=document.createElement("tbody");
__rt.effect(()=>__rt.attr(__el37,"class",("transition-opacity "+__rt.str((loading.get()?"opacity-50":"")))));
const __list38=__rt.each(()=>__rt.pyKey(answer.get(),"rows"),(invoice)=>__rt.pyKey(invoice,"number"),(invoice)=>{
const __c39=InvoiceRow({invoice:()=>invoice.get()});
return __c39;
});
__el37.appendChild(__list38);
return __el37;
});
__el25.appendChild(__show33);
__el24.appendChild(__el25);
const __show40=__rt.when(()=>((answer.get()!==null)&&(__rt.pyKey(answer.get(),"total")===0)),()=>{
const __el41=document.createElement("p");
__el41.className="border-t border-zinc-100 dark:border-zinc-800 px-6 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400";
const __txt42=document.createTextNode("");
__rt.effect(()=>{__txt42.data=__rt.str(((status.get()!=="All")?("No "+__rt.str(__rt.pyLower(status.get()))+" invoices."):"No invoices yet."));});
__el41.appendChild(__txt42);
return __el41;
},null);
__el24.appendChild(__show40);
return __el24;
});
__el1.appendChild(__show15);
const __show43=__rt.when(()=>((answer.get()!==null)&&(__rt.pyKey(answer.get(),"pages")>1)),()=>{
const __el44=document.createElement("div");
__el44.className="flex justify-center border-t border-zinc-100 dark:border-zinc-800 px-5 py-3 sm:justify-end sm:px-6";
const __c45=Pagination({page:()=>page.get(),pages:()=>__rt.pyKey(answer.get(),"pages"),on_change:set_page,label:()=>"Invoice pages"});
__el44.appendChild(__c45);
return __el44;
},null);
__el1.appendChild(__show43);
return __el1;
}
return{FILTERS,TONES,MONTHS,PAGE_SIZE,money,short_date,next_sort,direction,SortHeader,InvoiceRow,LoadingRow,Invoices};
})();
const __x_FILTERS=__m_app.FILTERS;
const __x_TONES=__m_app.TONES;
const __x_MONTHS=__m_app.MONTHS;
const __x_PAGE_SIZE=__m_app.PAGE_SIZE;
const __x_money=__m_app.money;
const __x_short_date=__m_app.short_date;
const __x_next_sort=__m_app.next_sort;
const __x_direction=__m_app.direction;
const __x_SortHeader=__m_app.SortHeader;
const __x_InvoiceRow=__m_app.InvoiceRow;
const __x_LoadingRow=__m_app.LoadingRow;
const __x_Invoices=__m_app.Invoices;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_FILTERS as FILTERS,__x_TONES as TONES,__x_MONTHS as MONTHS,__x_PAGE_SIZE as PAGE_SIZE,__x_money as money,__x_short_date as short_date,__x_next_sort as next_sort,__x_direction as direction,__x_SortHeader as SortHeader,__x_InvoiceRow as InvoiceRow,__x_LoadingRow as LoadingRow,__x_Invoices as Invoices,__x_mount as mount,__x_signal as signal,__x_effect as effect};
