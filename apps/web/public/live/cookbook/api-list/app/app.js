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
function pyFind(text,part,start,end){
receiver(text,"str","find");
strArg(part,"find");
if(start===undefined&&end===undefined)return text.indexOf(part);
const area=strArea(text,start,end,part);
const at=area?area.part.indexOf(part):-1;
return at<0?-1:area.from+at;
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
return{effect,attr,mergeClasses,str,pyGet,when,each,computed,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,pyFormat,pyDiv,pySum,pyKey,tuple,signal,fetchJson,retrying,truthy,and,pyRange,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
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
function Avatar(__props={}){
const name=__props.name;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const initials=__rt.computed(()=>__rt.pyUpper(__rt.pyJoin("",__rt.pySlice(__rt.pySplit(name()).map((part)=>__rt.pyItem(part,0)),null,2,null))));
const letters=__rt.computed(()=>"ABCDEFGHIJKLMNOPQRSTUVWXYZ");
const tone=__rt.computed(()=>__rt.pyMod((__rt.pyFind(letters.get(),__rt.pySlice(initials.get(),null,1,null))+__rt.pyFind(letters.get(),__rt.pySlice(initials.get(),-1,null,null))+__rt.len(name())),6));
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-zinc-950 shadow-[0_1px_2px_rgb(24_24_27/0.15)] "+__rt.str(((size()==="sm")?"size-7 text-[11px] ":((size()==="lg")?"size-12 text-base ":"size-9 text-sm ")))+__rt.str(__rt.pyAt(AVATAR_TONES,tone.get()))),className())));
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"aria-label",name()));
__rt.effect(()=>__rt.attr(__el1,"title",name()));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(initials.get());});
__el1.appendChild(__txt2);
return __el1;
}
return{ACCENT_RING,ICONS,AVATAR_TONES,Icon,Spinner,Skeleton,Button,Badge,Avatar};
})();
const __m_app=(()=>{
const Avatar=__m_spidder_ui.Avatar;
const Badge=__m_spidder_ui.Badge;
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const Skeleton=__m_spidder_ui.Skeleton;
const TONES=({"Paid":"green","Pending":"amber","Refunded":"slate"});
function money(cents){
return("$"+__rt.pyFormat(__rt.pyDiv(cents,100),",.2f",false,true));
}
function Summary(__props={}){
const orders=__props.orders;
const paid=__rt.computed(()=>__rt.pySum(orders().filter((order)=>(__rt.pyKey(order,"status")==="Paid")).map((order)=>__rt.pyKey(order,"total"))));
const pending=__rt.computed(()=>__rt.len(orders().filter((order)=>(__rt.pyKey(order,"status")==="Pending"))));
const __el1=document.createElement("div");
__el1.className="grid grid-cols-3 divide-x divide-zinc-100 dark:divide-zinc-800 border-b border-zinc-100 dark:border-zinc-800";
const __list2=__rt.each(()=>[__rt.tuple(["Paid",money(paid.get())]),__rt.tuple(["Orders",__rt.str(__rt.len(orders()))]),__rt.tuple(["Pending",__rt.str(pending.get())])],([label,value])=>label,(__item0)=>{
const __el3=document.createElement("div");
__el3.className="px-5 py-4 sm:px-6";
const __el4=document.createElement("p");
__el4.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__item0.get().at(0));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="mt-1 text-lg font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50 sm:text-xl";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__item0.get().at(1));});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function OrderRow(__props={}){
const order=__props.order;
const __el1=document.createElement("li");
__el1.className="flex items-center gap-3 px-5 py-3 sm:px-6";
const __c2=Avatar({name:()=>__rt.pyKey(order(),"customer"),size:()=>"sm",className:()=>"bg-none bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shadow-none"});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.className="min-w-0 flex-1";
const __el4=document.createElement("p");
__el4.className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyKey(order(),"customer"));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=("#"+__rt.str(__rt.pyKey(order(),"id"))+" · "+__rt.str(__rt.pyKey(order(),"placed")));});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el1.appendChild(__el3);
const __el8=document.createElement("div");
__el8.className="flex flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-4";
const __el9=document.createElement("span");
__el9.className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100 sm:w-20 sm:text-right";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(money(__rt.pyKey(order(),"total")));});
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __c11=Badge({label:()=>__rt.pyKey(order(),"status"),tone:()=>__rt.pyGet(TONES,__rt.pyKey(order(),"status"),"slate"),dot:()=>true});
__el8.appendChild(__c11);
__el1.appendChild(__el8);
return __el1;
}
function LoadingRow(){
const __el1=document.createElement("li");
__el1.className="flex items-center gap-3 px-5 py-3.5 sm:px-6";
const __c2=Skeleton({width:()=>"2rem",height:()=>"2rem",round:()=>true});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.className="flex flex-1 flex-col gap-2";
const __c4=Skeleton({width:()=>"40%"});
__el3.appendChild(__c4);
const __c5=Skeleton({width:()=>"25%",height:()=>"0.75rem"});
__el3.appendChild(__c5);
__el1.appendChild(__el3);
const __c6=Skeleton({width:()=>"3.5rem"});
__el1.appendChild(__c6);
return __el1;
}
function Orders(){
const orders=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const phase=__rt.computed(()=>$block1());
const status=__rt.computed(()=>$block2());
const reload=__rt.fetchJson(()=>"/api/orders",orders,loading,error,{retries:()=>2,retrying:__rt.retrying});
function $block1(){
let phase;
if((orders.get()===null)){
phase=(__rt.truthy(__rt.and(error.get(),()=>(!loading.get())))?"failed":"loading");
}else{
phase=(__rt.truthy(orders.get())?"list":"empty");
}
return phase;
}
function $block2(){
let status;
if((loading.get()&&(orders.get()===null))){
status="Loading orders…";
}else if(loading.get()){
status="Refreshing…";
}else if(__rt.truthy(__rt.and(error.get(),()=>(orders.get()!==null)))){
status=("Couldn't refresh ("+__rt.str(error.get())+"). Showing the list from before.");
}else if((orders.get()!==null)){
status=(__rt.str(__rt.len(orders.get()))+" orders");
}else{
status="";
}
return status;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("div");
__el2.className="flex items-start justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 px-5 py-5 sm:px-6";
const __el3=document.createElement("div");
__el3.className="min-w-0";
const __el4=document.createElement("h1");
__el4.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("Recent orders");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__rt.effect(()=>__rt.attr(__el6,"class",("mt-0.5 text-sm "+__rt.str((__rt.truthy(error.get())?"text-amber-700 dark:text-amber-300":"text-zinc-500 dark:text-zinc-400")))));
__el6.setAttribute("aria-live","polite");
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(status.get());});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el2.appendChild(__el3);
const __c8=Button({label:()=>"Refresh",on_click:reload,variant:()=>"secondary",size:()=>"sm",loading:()=>loading.get()});
__el2.appendChild(__c8);
__el1.appendChild(__el2);
const __show9=__rt.when(()=>(phase.get()==="list"),()=>{
const __c10=Summary({orders:()=>orders.get()});
return __c10;
},null);
__el1.appendChild(__show9);
const __show11=__rt.when(()=>(phase.get()==="loading"),()=>{
const __el12=document.createElement("ul");
__el12.className="divide-y divide-zinc-100 dark:divide-zinc-800";
__el12.setAttribute("aria-hidden","true");
const __list13=__rt.each(()=>__rt.pyRange(5),(n)=>__rt.str(n),(n)=>{
const __c14=LoadingRow();
return __c14;
});
__el12.appendChild(__list13);
return __el12;
},()=>{
const __show15=__rt.when(()=>(phase.get()==="failed"),()=>{
const __el16=document.createElement("div");
__el16.className="flex flex-col items-center gap-2 px-6 py-14 text-center";
__el16.setAttribute("role","alert");
const __el17=document.createElement("span");
__el17.className="mb-1 grid size-10 place-items-center rounded-full bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400";
const __c18=Icon({name:()=>"error",size:()=>"lg"});
__el17.appendChild(__c18);
__el16.appendChild(__el17);
const __el19=document.createElement("p");
__el19.className="text-sm font-semibold text-zinc-900 dark:text-zinc-100";
const __txt20=document.createTextNode("Couldn't load the orders");
__el19.appendChild(__txt20);
__el16.appendChild(__el19);
const __el21=document.createElement("p");
__el21.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt22=document.createTextNode("");
__rt.effect(()=>{__txt22.data=__rt.str(error.get());});
__el21.appendChild(__txt22);
__el16.appendChild(__el21);
const __c23=Button({label:()=>"Try again",on_click:reload,variant:()=>"secondary",size:()=>"sm",className:()=>"mt-3"});
__el16.appendChild(__c23);
return __el16;
},()=>{
const __show24=__rt.when(()=>(phase.get()==="empty"),()=>{
const __el25=document.createElement("p");
__el25.className="px-6 py-14 text-center text-sm text-zinc-500 dark:text-zinc-400";
const __txt26=document.createTextNode("No orders yet.");
__el25.appendChild(__txt26);
return __el25;
},()=>{
const __el27=document.createElement("ul");
__el27.className="divide-y divide-zinc-100 dark:divide-zinc-800";
const __list28=__rt.each(()=>orders.get(),(order)=>__rt.pyKey(order,"id"),(order)=>{
const __c29=OrderRow({order:()=>order.get()});
return __c29;
});
__el27.appendChild(__list28);
return __el27;
});
return __show24;
});
return __show15;
});
__el1.appendChild(__show11);
return __el1;
}
return{TONES,money,Summary,OrderRow,LoadingRow,Orders};
})();
const __x_TONES=__m_app.TONES;
const __x_money=__m_app.money;
const __x_Summary=__m_app.Summary;
const __x_OrderRow=__m_app.OrderRow;
const __x_LoadingRow=__m_app.LoadingRow;
const __x_Orders=__m_app.Orders;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_TONES as TONES,__x_money as money,__x_Summary as Summary,__x_OrderRow as OrderRow,__x_LoadingRow as LoadingRow,__x_Orders as Orders,__x_mount as mount,__x_signal as signal,__x_effect as effect};
