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
return{effect,attr,mergeClasses,str,pyGet,when,each,computed,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,uniqueId,value,truthy,pyStartswith,signal,send,pyKey,pyPosition,contains,focus,pyStrip,and,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const BOX_ON="bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]";
const BOX_OFF="bg-white dark:bg-zinc-900 text-transparent ring-1 ring-zinc-950/15 dark:ring-white/[0.21] shadow-[0_1px_2px_rgb(24_24_27/0.05)] ";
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
__rt.effect(()=>__rt.attr(__el9,"class",__rt.mergeClasses(("h-10 w-full rounded-lg bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-950 dark:text-zinc-50 shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset transition duration-150 forced-colors:border placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-4 focus:outline-offset-0 "+__rt.str((icon()?"pl-9.5 ":""))+__rt.str((error()?"ring-red-300 dark:ring-red-500/50 focus:ring-red-500 focus:outline-red-500/15":"ring-zinc-950/12 dark:ring-white/[0.17] hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:ring-accent focus:outline-accent/10"))),className())));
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
function Checkbox(__props={}){
const checked=__props.checked;
const on_change=__props.on_change;
const label=__props.label;
const description=__props.description??(()=>"");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const box=__rt.uniqueId("checkbox");
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("group flex w-fit items-start gap-3 select-none "+__rt.str((disabled()?"cursor-not-allowed opacity-50":"cursor-pointer"))),className())));
const __el2=document.createElement("input");
__el2.className="peer sr-only";
__el2.setAttribute("type","checkbox");
__rt.effect(()=>__rt.attr(__el2,"checked",checked()));
__rt.effect(()=>__rt.attr(__el2,"aria-label",label()));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",(description()?(__rt.str(box)+"-description"):null)));
__rt.effect(()=>__rt.attr(__el2,"disabled",disabled()));
__el2.addEventListener("change",(__e)=>{if(on_change)on_change(__rt.value(__e));});
__el1.appendChild(__el2);
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("mt-px flex size-[18px] shrink-0 items-center justify-center rounded-[6px] transition duration-150 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent/50 motion-reduce:transition-none forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str((disabled()?"":"group-active:scale-90 "))+__rt.str((checked()?BOX_ON:(BOX_OFF+(disabled()?"":"group-hover:ring-accent/40")))))));
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("transition duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] "+__rt.str((checked()?"scale-100 rotate-0 opacity-100":"scale-0 -rotate-45 opacity-0")))));
const __c5=Icon({name:()=>"check",size:()=>"sm"});
__el4.appendChild(__c5);
__el3.appendChild(__el4);
__el1.appendChild(__el3);
const __el6=document.createElement("span");
__el6.className="flex flex-col gap-0.5";
const __el7=document.createElement("span");
__el7.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(label());});
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __show9=__rt.when(()=>description(),()=>{
const __el10=document.createElement("span");
__el10.className="text-sm text-zinc-500 dark:text-zinc-400";
__rt.attr(__el10,"id",(__rt.str(box)+"-description"));
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(description());});
__el10.appendChild(__txt11);
return __el10;
},null);
__el6.appendChild(__show9);
__el1.appendChild(__el6);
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("relative flex gap-3.5 overflow-hidden rounded-xl bg-white dark:bg-zinc-900 p-4 text-sm ring-1 shadow-[0_1px_2px_rgb(24_24_27/0.04)] forced-colors:border "+__rt.str(((tone()==="success")?"bg-linear-to-r from-emerald-50 dark:from-emerald-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-emerald-600/15 dark:ring-emerald-400/25":((tone()==="warning")?"bg-linear-to-r from-amber-50 dark:from-amber-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-amber-600/20 dark:ring-amber-400/30":((tone()==="error")?"bg-linear-to-r from-red-50 dark:from-red-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-red-600/15 dark:ring-red-400/25":"bg-linear-to-r from-sky-50 dark:from-sky-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-sky-600/15 dark:ring-sky-400/25"))))),className())));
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
return{ACCENT_RING,BOX_ON,BOX_OFF,ICONS,AVATAR_TONES,Icon,Spinner,Button,Avatar,TextField,Checkbox,Alert};
})();
const __m_app=(()=>{
const Alert=__m_spidder_ui.Alert;
const Avatar=__m_spidder_ui.Avatar;
const Button=__m_spidder_ui.Button;
const Checkbox=__m_spidder_ui.Checkbox;
const Icon=__m_spidder_ui.Icon;
const TextField=__m_spidder_ui.TextField;
const DEMO=({"email":"ada@example.com","password":"analytical"});
const PANEL="rounded-2xl bg-white dark:bg-zinc-900 p-6 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10 sm:p-8";
function problem(error){
if(__rt.pyStartswith(error,"401")){
return"That email and password don't match. Check them and try again.";
}
if(__rt.pyStartswith(error,"429")){
return"Too many tries. Wait a minute, then try again.";
}
return("Couldn't reach the server ("+__rt.str(error)+"). Try again in a moment.");
}
function Stat(__props={}){
const label=__props.label;
const value=__props.value;
const icon=__props.icon;
const __el1=document.createElement("div");
__el1.className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4";
const __el2=document.createElement("div");
__el2.className="flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400";
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __c5=Icon({name:()=>icon(),className:()=>"text-zinc-400 dark:text-zinc-500"});
__el2.appendChild(__c5);
__el1.appendChild(__el2);
const __el6=document.createElement("p");
__el6.className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(value());});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
return __el1;
}
function Dashboard(__props={}){
const account=__props.account;
const heading=__props.heading;
const on_signed_out=__props.on_signed_out;
const leaving=__rt.signal(false);
const leave_error=__rt.signal(null);
const leave=__rt.send("POST",()=>"/api/logout",leaving,leave_error,null,(answer)=>on_signed_out(),null);
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("flex w-full max-w-md flex-col gap-5 "+__rt.str(PANEL)));
const __el2=document.createElement("div");
__el2.className="flex items-center gap-3";
const __c3=Avatar({name:()=>__rt.pyKey(account(),"name"),className:()=>"bg-none bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shadow-none"});
__el2.appendChild(__c3);
const __el4=document.createElement("div");
__el4.className="min-w-0 flex-1";
const __el5=document.createElement("h2");
__el5.className="truncate text-base font-semibold text-zinc-950 dark:text-zinc-50 outline-none";
__rt.effect(()=>__rt.attr(__el5,"id",heading()));
__el5.setAttribute("tabindex","-1");
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=("Welcome back, "+__rt.str(__rt.pyPosition(__rt.pySplit(__rt.pyKey(account(),"name")," "),0)));});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("p");
__el7.className="truncate text-sm text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(__rt.pyKey(account(),"email"));});
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
__el2.appendChild(__el4);
const __c9=Button({label:()=>"Sign out",on_click:()=>leave(),variant:()=>"secondary",size:()=>"sm",icon:()=>"log-out",loading:()=>leaving.get()});
__el2.appendChild(__c9);
__el1.appendChild(__el2);
const __el10=document.createElement("div");
__el10.className="grid grid-cols-2 gap-3";
const __c11=Stat({label:()=>"Due today",value:()=>__rt.pyKey(account(),"tasks_due"),icon:()=>"clock"});
__el10.appendChild(__c11);
const __c12=Stat({label:()=>"Unread",value:()=>__rt.pyKey(account(),"unread"),icon:()=>"mail"});
__el10.appendChild(__c12);
__el1.appendChild(__el10);
const __el13=document.createElement("p");
__el13.className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400";
const __el14=document.createElement("span");
__el14.className="size-1.5 rounded-full bg-emerald-500";
__el13.appendChild(__el14);
const __el15=document.createElement("span");
const __txt16=document.createTextNode("Signed in on this device just now");
__el15.appendChild(__txt16);
__el13.appendChild(__el15);
__el1.appendChild(__el13);
const __show17=__rt.when(()=>__rt.truthy(leave_error.get()),()=>{
const __c18=Alert({title:()=>"Couldn't sign you out",content:()=>{
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=(__rt.str(leave_error.get())+". Try again.");});
return __txt19;
},tone:()=>"error"});
return __c18;
},null);
__el1.appendChild(__show17);
return __el1;
}
function Demo(__props={}){
const on_use=__props.on_use;
const __el1=document.createElement("div");
__el1.className="mt-6 flex flex-col items-center gap-3";
const __el2=document.createElement("p");
__el2.className="text-center text-sm text-zinc-500 dark:text-zinc-400";
const __el3=document.createElement("span");
const __txt4=document.createTextNode("Try ");
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("code");
__el5.className="rounded-md bg-white dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-950/10 dark:ring-white/[0.14]";
const __txt6=document.createTextNode(__rt.str(__rt.pyKey(DEMO,"email")));
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
const __el7=document.createElement("span");
const __txt8=document.createTextNode(" with ");
__el7.appendChild(__txt8);
__el2.appendChild(__el7);
const __el9=document.createElement("code");
__el9.className="rounded-md bg-white dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-950/10 dark:ring-white/[0.14]";
const __txt10=document.createTextNode(__rt.str(__rt.pyKey(DEMO,"password")));
__el9.appendChild(__txt10);
__el2.appendChild(__el9);
__el1.appendChild(__el2);
const __c11=Button({label:()=>"Use demo account",on_click:on_use,variant:()=>"secondary",size:()=>"sm",icon:()=>"user"});
__el1.appendChild(__c11);
return __el1;
}
function Login(){
const ids=__rt.uniqueId("login");
const account=__rt.signal(null);
const set_account=(v)=>account.set(v);
const email=__rt.signal("");
const set_email=(v)=>email.set(v);
const password=__rt.signal("");
const set_password=(v)=>password.set(v);
const show=__rt.signal(false);
const set_show=(v)=>show.set(v);
const tried=__rt.signal(false);
const set_tried=(v)=>tried.set(v);
const signing_in=__rt.signal(false);
const error=__rt.signal(null);
const email_error=__rt.computed(()=>(__rt.contains(email.get(),"@")?"":"Enter the email you signed up with."));
const password_error=__rt.computed(()=>(password.get()?"":"Enter your password."));
const send=__rt.send("POST",()=>"/api/login",signing_in,error,null,(answer)=>signed_in(answer),null);
function signed_in(answer){
set_password("");
set_show(false);
set_tried(false);
set_account(answer);
__rt.focus((__rt.str(ids)+"-welcome"));
return null;
}
function use_demo(){
set_email(__rt.pyKey(DEMO,"email"));
set_password(__rt.pyKey(DEMO,"password"));
set_tried(false);
__rt.focus((__rt.str(ids)+"-submit"));
return null;
}
function signed_out(){
set_account(null);
__rt.focus((__rt.str(ids)+"-password"));
return null;
}
function submit(){
set_tried(true);
if(((!email_error.get())&&(!password_error.get()))){
send(({"email":__rt.pyStrip(email.get()),"password":password.get()}));
}
return null;
}
const __show1=__rt.when(()=>__rt.truthy(account.get()),()=>{
const __c2=Dashboard({account:()=>account.get(),heading:()=>(__rt.str(ids)+"-welcome"),on_signed_out:signed_out});
return __c2;
},()=>{
const __el3=document.createElement("div");
__el3.className="w-full max-w-sm";
const __el4=document.createElement("div");
__el4.className="mb-8 flex flex-col items-center text-center";
const __el5=document.createElement("span");
__el5.className="grid size-10 place-items-center rounded-xl bg-zinc-900 dark:bg-zinc-100 text-base font-semibold text-white dark:text-zinc-900 shadow-sm";
__el5.setAttribute("aria-hidden","true");
const __txt6=document.createTextNode("O");
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("h1");
__el7.className="mt-5 text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt8=document.createTextNode("Sign in to Orbit");
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
const __el9=document.createElement("p");
__el9.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt10=document.createTextNode("Welcome back. Enter your details to continue.");
__el9.appendChild(__txt10);
__el4.appendChild(__el9);
__el3.appendChild(__el4);
const __el11=document.createElement("form");
__rt.attr(__el11,"class",("flex flex-col gap-4 "+__rt.str(PANEL)));
__el11.addEventListener("submit",(__e)=>{__e.preventDefault();if(submit)submit();});
const __c12=TextField({value:()=>email.get(),on_input:set_email,label:()=>"Email",type:()=>"email",error:()=>(tried.get()?email_error.get():""),autocomplete:()=>"username"});
__el11.appendChild(__c12);
const __c13=TextField({value:()=>password.get(),on_input:set_password,label:()=>"Password",type:()=>(show.get()?"text":"password"),error:()=>(tried.get()?password_error.get():""),id:()=>(__rt.str(ids)+"-password"),autocomplete:()=>"current-password"});
__el11.appendChild(__c13);
const __c14=Checkbox({checked:()=>show.get(),on_change:set_show,label:()=>"Show password"});
__el11.appendChild(__c14);
const __show15=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>(!signing_in.get()))),()=>{
const __c16=Alert({title:()=>"Couldn't sign you in",content:()=>{
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str(problem(error.get()));});
return __txt17;
},tone:()=>"error"});
return __c16;
},null);
__el11.appendChild(__show15);
const __c18=Button({label:()=>(signing_in.get()?"Signing in…":"Sign in"),type:()=>"submit",loading:()=>signing_in.get(),className:()=>"w-full",id:()=>(__rt.str(ids)+"-submit")});
__el11.appendChild(__c18);
__el3.appendChild(__el11);
const __c19=Demo({on_use:use_demo});
__el3.appendChild(__c19);
return __el3;
});
return __show1;
}
return{DEMO,PANEL,problem,Stat,Dashboard,Demo,Login};
})();
const __x_DEMO=__m_app.DEMO;
const __x_PANEL=__m_app.PANEL;
const __x_problem=__m_app.problem;
const __x_Stat=__m_app.Stat;
const __x_Dashboard=__m_app.Dashboard;
const __x_Demo=__m_app.Demo;
const __x_Login=__m_app.Login;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_DEMO as DEMO,__x_PANEL as PANEL,__x_problem as problem,__x_Stat as Stat,__x_Dashboard as Dashboard,__x_Demo as Demo,__x_Login as Login,__x_mount as mount,__x_signal as signal,__x_effect as effect};
