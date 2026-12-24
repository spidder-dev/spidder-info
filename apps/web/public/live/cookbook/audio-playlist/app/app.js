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
function value(event){
if(event.type==="keydown"||event.type==="keyup")return event.key;
const el=event.target;
if(el.type==="checkbox"||el.type==="radio")return el.checked;
if(el.type==="number"||el.type==="range")return el.value===""?null:Number(el.value);
return el.value;
}
function mediaPaused(el,paused){
if(truthy(paused)===el.paused)return;
if(truthy(paused)){
el.pause();
return;
}
const started=el.play();
if(!started)return;
started.catch((reason)=>{
if(reason.name!=="NotAllowedError")return;
console.warn(`spidder: the browser wouldn't start this ${el.tagName.toLowerCase()} before someone clicks on the page: start it from a button, or mute it`);
el.dispatchEvent(new CustomEvent("error",{detail:{blocked:true}}));
el.dispatchEvent(new Event("pause"));
});
}
function mediaSeek(el,seconds){
if(seconds===null||seconds===undefined||Number.isNaN(Number(seconds)))return;
if(Math.abs(el.currentTime-seconds)>0.25)el.currentTime=seconds;
}
function mediaVolume(el,volume){
el.volume=Math.min(1,Math.max(0,Number(volume)));
}
function media(event){
const el=event.currentTarget;
switch(event.type){
case"durationchange":
case"loadedmetadata":
return Number.isNaN(el.duration)?null:el.duration;
case"volumechange":
return el.volume;
case"ratechange":
return el.playbackRate;
case"progress":
return loadedTo(el);
default:
return el.currentTime;
}
}
function loadedTo(el){
const ranges=el.buffered;
for(let i=0;i<ranges.length;i++){
if(ranges.start(i)<=el.currentTime+0.5&&el.currentTime<=ranges.end(i))return ranges.end(i);
}
return ranges.length?ranges.end(ranges.length-1):0;
}
function mediaFailed(event){
const el=event.target;
if(el===event.currentTarget)return true;
if(el.tagName!=="SOURCE")return false;
const sources=event.currentTarget.querySelectorAll(":scope > source");
return sources[sources.length-1]===el;
}
function mediaError(event){
const el=event.currentTarget;
const what=el.tagName==="VIDEO"?"video":"audio";
if(event.detail&&event.detail.blocked){
return`The browser wouldn't start the ${what} before someone clicked on the page: start it from a button, or mute it.`;
}
const code=event.target===el&&el.error?el.error.code:4;
switch(code){
case 1:
return`Loading the ${what} was stopped.`;
case 2:
return`The ${what} stopped loading: the network failed.`;
case 3:
return`The ${what}'s file is damaged or can't be decoded.`;
default:
return`The ${what} can't be played: its file wasn't found, or its format isn't supported.`;
}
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
return{uniqueId,effect,attr,mergeClasses,str,when,computed,pyMul,pyDiv,pySub,pyMin,pyMax,floatStr,value,pyInt,pyFloordiv,pyFormat,pyMod,signal,pyAt,len,each,pyKey,appUrl,media,or,mediaFailed,mediaError,mediaPaused,mediaSeek,mediaVolume,pyFloat,pyEnumerate,eq,pyAdd,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const _THUMB="[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white dark:[&::-webkit-slider-thumb]:bg-zinc-900 [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 [&::-webkit-slider-thumb]:ease-[cubic-bezier(.34,1.56,.64,1)] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white dark:[&::-moz-range-thumb]:bg-zinc-900 [&::-moz-range-thumb]:transition-transform [&::-moz-range-thumb]:duration-150 [&::-moz-range-thumb]:ease-[cubic-bezier(.34,1.56,.64,1)] focus-visible:[&::-webkit-slider-thumb]:outline-3 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-accent/50 focus-visible:[&::-moz-range-thumb]:outline-3 focus-visible:[&::-moz-range-thumb]:outline-offset-2 focus-visible:[&::-moz-range-thumb]:outline-accent/50 motion-reduce:[&::-webkit-slider-thumb]:transition-none motion-reduce:[&::-moz-range-thumb]:transition-none forced-colors:[&::-webkit-slider-thumb]:forced-color-adjust-none forced-colors:[&::-webkit-slider-thumb]:bg-[color:Canvas] forced-colors:[&::-webkit-slider-thumb]:shadow-[0_0_0_2px_CanvasText] forced-colors:[&::-moz-range-thumb]:forced-color-adjust-none forced-colors:[&::-moz-range-thumb]:bg-[color:Canvas] forced-colors:[&::-moz-range-thumb]:shadow-[0_0_0_2px_CanvasText] ";
function Switch(__props={}){
const checked=__props.checked;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const description=__props.description??(()=>"");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const switch$=__rt.uniqueId("switch");
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("flex w-fit items-start gap-3"+__rt.str((disabled()?" cursor-not-allowed opacity-50":""))),className())));
__rt.attr(__el1,"for",(__rt.str(switch$)+"-control"));
const __el2=document.createElement("button");
__rt.effect(()=>__rt.attr(__el2,"class",("group/switch relative mt-px inline-flex h-6 w-11 shrink-0 items-center "+__rt.str((disabled()?"cursor-not-allowed ":"cursor-pointer "))+"rounded-full p-0.5 transition-colors duration-200 ease-out motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+"forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:p-px "+__rt.str((checked()?"bg-accent inset-shadow-[0_1px_2px_rgb(0_0_0/0.25)] forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] justify-end":("bg-zinc-200 dark:bg-zinc-700 inset-shadow-[0_1px_2px_rgb(0_0_0/0.1)] justify-start"+__rt.str((disabled()?"":" hover:bg-zinc-300 dark:hover:bg-zinc-600"))))))));
__rt.attr(__el2,"id",(__rt.str(switch$)+"-control"));
__el2.setAttribute("type","button");
__el2.setAttribute("role","switch");
__rt.effect(()=>__rt.attr(__el2,"aria-checked",(checked()?"true":"false")));
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()?label():null)));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",((description()&&label())?(__rt.str(switch$)+"-description"):null)));
__rt.effect(()=>__rt.attr(__el2,"disabled",disabled()));
__el2.addEventListener("click",()=>((!disabled())?on_change((!checked())):undefined));
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("h-5 w-5 rounded-full bg-white dark:bg-zinc-900 shadow-[0_1px_3px_rgb(0_0_0/0.25),0_1px_1px_rgb(0_0_0/0.06)] transition-all duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none forced-colors:forced-color-adjust-none "+__rt.str((checked()?"forced-colors:bg-[color:Canvas]":"forced-colors:bg-[color:CanvasText]"))+__rt.str((disabled()?"":" group-active/switch:w-6")))));
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>label(),()=>{
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("flex flex-col gap-0.5 select-none "+__rt.str((disabled()?"cursor-not-allowed":"cursor-pointer")))));
const __el6=document.createElement("span");
__el6.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(label());});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __show8=__rt.when(()=>description(),()=>{
const __el9=document.createElement("span");
__el9.className="text-sm text-zinc-500 dark:text-zinc-400";
__rt.attr(__el9,"id",(__rt.str(switch$)+"-description"));
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(description());});
__el9.appendChild(__txt10);
return __el9;
},null);
__el5.appendChild(__show8);
return __el5;
},null);
__el1.appendChild(__show4);
return __el1;
}
function Slider(__props={}){
const value=__props.value;
const on_input=__props.on_input;
const label=__props.label??(()=>"");
const min=__props.min??(()=>0);
const max=__props.max??(()=>100);
const step=__props.step??(()=>1);
const suffix=__props.suffix??(()=>"");
const variant=__props.variant??(()=>"default");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const slider=__rt.uniqueId("slider");
const thick=__rt.computed(()=>(variant()==="thick"));
const thumb=__rt.computed(()=>(thick.get()?24:18));
const part=__rt.computed(()=>((max()>min())?__rt.pyMul(__rt.pyDiv(__rt.pySub(__rt.pyMin(__rt.pyMax(value(),min()),max()),min()),__rt.pySub(max(),min())),100):0));
const reach=__rt.computed(()=>(thick.get()?__rt.pySub(thumb.get(),__rt.pyDiv(__rt.pyMul(part.get(),thumb.get()),100)):__rt.pySub(__rt.pyDiv(thumb.get(),2),__rt.pyDiv(__rt.pyMul(part.get(),thumb.get()),100))));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("flex w-full flex-col gap-2.5 "+__rt.str((disabled()?"opacity-50":""))),className())));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("label");
__el3.className="flex items-center justify-between text-sm";
__rt.attr(__el3,"for",slider);
const __el4=document.createElement("span");
__el4.className="font-medium text-zinc-800 dark:text-zinc-200";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(label());});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-zinc-500 dark:text-zinc-400 tabular-nums";
__el6.setAttribute("aria-hidden","true");
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(value())+__rt.str(suffix()));});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el8=document.createElement("div");
__rt.effect(()=>__rt.attr(__el8,"class",("relative flex items-center "+__rt.str((thick.get()?"h-6":"h-[18px]")))));
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("absolute inset-x-0 overflow-hidden rounded-full forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str((thick.get()?"h-6 bg-zinc-950/[0.06] dark:bg-white/[0.07] inset-shadow-[0_1px_2px_rgb(24_24_27/0.1)]":"h-1.5 bg-zinc-950/[0.08] dark:bg-white/10 inset-shadow-[0_1px_1px_rgb(24_24_27/0.08)]")))));
const __el10=document.createElement("div");
__el10.className="h-full rounded-full bg-accent bg-linear-to-b from-white/15 to-transparent forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:bg-none";
__rt.effect(()=>__rt.attr(__el10,"style",("width: calc("+__rt.str(part.get())+"% + "+__rt.floatStr(reach.get())+"px)")));
__el9.appendChild(__el10);
__el8.appendChild(__el9);
const __el11=document.createElement("input");
__rt.effect(()=>__rt.attr(__el11,"class",("relative m-0 w-full appearance-none bg-transparent focus:outline-none [&::-webkit-slider-runnable-track]:h-full [&::-moz-range-track]:h-full [&::-moz-range-track]:bg-transparent "+__rt.str(_THUMB)+__rt.str((disabled()?"cursor-not-allowed ":"cursor-grab active:cursor-grabbing "))+__rt.str((thick.get()?"h-6 [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-transparent [&::-webkit-slider-thumb]:bg-clip-padding [&::-webkit-slider-thumb]:shadow-[0_1px_3px_rgb(24_24_27/0.3)] [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-transparent [&::-moz-range-thumb]:bg-clip-padding [&::-moz-range-thumb]:shadow-[0_1px_3px_rgb(24_24_27/0.3)] ":"h-[18px] [&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgb(24_24_27/0.12),0_1px_3px_rgb(24_24_27/0.2)] [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgb(24_24_27/0.12),0_1px_3px_rgb(24_24_27/0.2)] "))+__rt.str((disabled()?"":"hover:[&::-webkit-slider-thumb]:scale-110 hover:[&::-moz-range-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-95 active:[&::-moz-range-thumb]:scale-95")))));
__el11.setAttribute("type","range");
__rt.attr(__el11,"id",slider);
__rt.effect(()=>__rt.attr(__el11,"min",min()));
__rt.effect(()=>__rt.attr(__el11,"max",max()));
__rt.effect(()=>__rt.attr(__el11,"step",step()));
__rt.effect(()=>__rt.attr(__el11,"value",value()));
__rt.effect(()=>__rt.attr(__el11,"disabled",disabled()));
__rt.effect(()=>__rt.attr(__el11,"aria-label",(label()?label():null)));
__rt.effect(()=>__rt.attr(__el11,"aria-valuetext",(__rt.str(value())+__rt.str(suffix()))));
__el11.addEventListener("input",(__e)=>{if(on_input)on_input(__rt.value(__e));});
__el8.appendChild(__el11);
__el1.appendChild(__el8);
return __el1;
}
return{ACCENT_RING,_THUMB,Switch,Slider};
})();
const __m_app=(()=>{
const Slider=__m_spidder_ui.Slider;
const Switch=__m_spidder_ui.Switch;
const MEDIA="https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@c210337e883e083f1863066828ab781e01f89fbd/apps/web/public/media";
const TRACKS=[({"id":"morning","title":"Morning","notes":"C, E, G and C","seconds":12}),({"id":"drift","title":"Drift","notes":"G, B, D and F","seconds":15}),({"id":"pulse","title":"Pulse","notes":"E, A, B and G sharp","seconds":10})];
const RESTART_AFTER=3.0;
function clock(seconds){
let whole;
whole=__rt.pyInt(seconds);
return(__rt.str(__rt.pyFloordiv(whole,60))+":"+__rt.pyFormat(__rt.pyMod(whole,60),"02d",false));
}
const PLAY="M8 5.5v13l10.5-6.5z";
const PAUSE="M7 5h3v14H7zM14 5h3v14h-3z";
const PREVIOUS="M6 6h2v12H6zM9.5 12 18 18V6z";
const NEXT="M16 6h2v12h-2zM6 18l8.5-6L6 6z";
function Icon(__props={}){
const d=__props.d;
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__el1.setAttribute("class","size-5");
__el1.setAttribute("viewBox","0 0 24 24");
__el1.setAttribute("aria-hidden","true");
const __el2=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.effect(()=>__rt.attr(__el2,"d",d()));
__el2.setAttribute("fill","currentColor");
__el1.appendChild(__el2);
return __el1;
}
function AudioPlaylist(){
const current=__rt.signal(0);
const set_current=(v)=>current.set(v);
const playing=__rt.signal(false);
const set_playing=(v)=>playing.set(v);
const at=__rt.signal(0.0);
const set_at=(v)=>at.set(v);
const length=__rt.signal(0.0);
const set_length=(v)=>length.set(v);
const volume=__rt.signal(0.8);
const set_volume=(v)=>volume.set(v);
const repeat=__rt.signal(false);
const set_repeat=(v)=>repeat.set(v);
const problem=__rt.signal("");
const set_problem=(v)=>problem.set(v);
const track=__rt.computed(()=>__rt.pyAt(TRACKS,current.get()));
const last=__rt.computed(()=>__rt.pySub(__rt.len(TRACKS),1));
const control=__rt.computed(()=>"grid size-10 cursor-pointer place-items-center rounded-full text-zinc-700 dark:text-zinc-300 transition hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 disabled:cursor-not-allowed disabled:opacity-40");
function play(index){
set_current(index);
set_at(0.0);
set_length(0.0);
set_problem("");
set_playing(true);
return null;
}
function previous(){
if(((at.get()>RESTART_AFTER)||(current.get()===0))){
set_at(0.0);
}else{
play(__rt.pySub(current.get(),1));
}
return null;
}
function ended(){
if((current.get()<last.get())){
play((current.get()+1));
}else if(repeat.get()){
play(0);
}else{
set_playing(false);
set_current(0);
set_at(0.0);
}
return null;
}
const __el1=document.createElement("section");
__el1.className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 p-5 shadow-sm ring-1 ring-zinc-950/[0.06] dark:ring-white/10";
const __el2=document.createElement("div");
const __list3=__rt.each(()=>[track.get()],(t)=>__rt.pyKey(t,"id"),(t)=>{
const __el4=document.createElement("audio");
__rt.effect(()=>__rt.attr(__el4,"src",__rt.appUrl((__rt.str(MEDIA)+"/"+__rt.str(__rt.pyKey(t.get(),"id"))+".mp3"))));
__el4.setAttribute("preload","metadata");
__el4.addEventListener("play",()=>set_playing(true));
__el4.addEventListener("pause",()=>set_playing(false));
__el4.addEventListener("timeupdate",(__e)=>{if(set_at)set_at(__rt.media(__e));});
__el4.addEventListener("loadedmetadata",(__e)=>{const seconds=__rt.media(__e);set_length(__rt.or(seconds,()=>0.0));});
__el4.addEventListener("ended",()=>{if(ended)ended();});
__el4.addEventListener("error",(__e)=>{if(!__rt.mediaFailed(__e))return;if(set_problem)set_problem(__rt.mediaError(__e));},true);
__rt.effect(()=>__rt.mediaPaused(__el4,(!playing.get())));
__rt.effect(()=>__rt.mediaSeek(__el4,at.get()));
__rt.effect(()=>__rt.mediaVolume(__el4,volume.get()));
return __el4;
});
__el2.appendChild(__list3);
__el1.appendChild(__el2);
const __el5=document.createElement("p");
__el5.className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str((playing.get()?"Now playing":"Paused"));});
__el5.appendChild(__txt6);
__el1.appendChild(__el5);
const __el7=document.createElement("h2");
__el7.className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(__rt.pyKey(track.get(),"title"));});
__el7.appendChild(__txt8);
__el1.appendChild(__el7);
const __el9=document.createElement("p");
__el9.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=(__rt.str(__rt.pyKey(track.get(),"notes"))+" · track "+__rt.str((current.get()+1))+" of "+__rt.str(__rt.len(TRACKS)));});
__el9.appendChild(__txt10);
__el1.appendChild(__el9);
const __show11=__rt.when(()=>problem.get(),()=>{
const __el12=document.createElement("p");
__el12.className="mt-3 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300";
__el12.setAttribute("role","alert");
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(problem.get());});
__el12.appendChild(__txt13);
return __el12;
},null);
__el1.appendChild(__show11);
const __el14=document.createElement("div");
__el14.className="mt-4 flex items-center gap-3";
const __el15=document.createElement("input");
__el15.className="w-full cursor-pointer accent-zinc-900 dark:accent-zinc-100";
__el15.setAttribute("type","range");
__el15.setAttribute("min","0");
__rt.effect(()=>__rt.attr(__el15,"max",length.get()));
__el15.setAttribute("step","0.1");
__rt.effect(()=>__rt.attr(__el15,"value",at.get()));
__el15.setAttribute("aria-label","Position");
__rt.effect(()=>__rt.attr(__el15,"aria-valuetext",(__rt.str(clock(at.get()))+" of "+__rt.str(clock(length.get())))));
__el15.addEventListener("input",(__e)=>{const moved=__rt.value(__e);set_at(__rt.pyFloat(moved));});
__el14.appendChild(__el15);
const __el16=document.createElement("span");
__el16.className="shrink-0 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=(__rt.str(clock(at.get()))+" / "+__rt.str(clock(length.get())));});
__el16.appendChild(__txt17);
__el14.appendChild(__el16);
__el1.appendChild(__el14);
const __el18=document.createElement("div");
__el18.className="mt-3 flex items-center justify-center gap-2";
const __el19=document.createElement("button");
__rt.effect(()=>__rt.attr(__el19,"class",control.get()));
__el19.setAttribute("aria-label","Previous");
__el19.addEventListener("click",()=>{if(previous)previous();});
const __c20=Icon({d:()=>PREVIOUS});
__el19.appendChild(__c20);
__el18.appendChild(__el19);
const __el21=document.createElement("button");
__el21.className="grid size-12 cursor-pointer place-items-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 transition hover:bg-zinc-700 dark:hover:bg-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100";
__rt.effect(()=>__rt.attr(__el21,"aria-label",(playing.get()?"Pause":"Play")));
__el21.addEventListener("click",()=>set_playing((!playing.get())));
const __c22=Icon({d:()=>(playing.get()?PAUSE:PLAY)});
__el21.appendChild(__c22);
__el18.appendChild(__el21);
const __el23=document.createElement("button");
__rt.effect(()=>__rt.attr(__el23,"class",control.get()));
__el23.setAttribute("aria-label","Next");
__rt.effect(()=>__rt.attr(__el23,"disabled",((current.get()===last.get())&&(!repeat.get()))));
__el23.addEventListener("click",()=>play(((current.get()===last.get())?0:(current.get()+1))));
const __c24=Icon({d:()=>NEXT});
__el23.appendChild(__c24);
__el18.appendChild(__el23);
__el1.appendChild(__el18);
const __el25=document.createElement("div");
__el25.className="mt-4 flex items-end justify-between gap-4";
const __c26=Slider({value:()=>__rt.pyMul(volume.get(),100),on_input:(level)=>set_volume(__rt.pyDiv(level,100)),label:()=>"Volume",max:()=>100,step:()=>5,suffix:()=>"%",className:()=>"w-40"});
__el25.appendChild(__c26);
const __c27=Switch({checked:()=>repeat.get(),on_change:set_repeat,label:()=>"Repeat"});
__el25.appendChild(__c27);
__el1.appendChild(__el25);
const __el28=document.createElement("ol");
__el28.className="mt-5 grid gap-1 border-t border-zinc-100 dark:border-zinc-800 pt-4";
const __list29=__rt.each(()=>__rt.pyEnumerate(TRACKS),([index,t])=>__rt.pyKey(t,"id"),(__item0)=>{
const __el30=document.createElement("li");
const __el31=document.createElement("button");
__rt.effect(()=>__rt.attr(__el31,"class",("flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 "+__rt.str((__rt.eq(__item0.get().at(0),current.get())?"bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100":"text-zinc-700 dark:text-zinc-300")))));
__rt.effect(()=>__rt.attr(__el31,"aria-label",(__rt.str(__rt.pyKey(__item0.get().at(1),"title"))+", "+__rt.str(clock(__rt.pyKey(__item0.get().at(1),"seconds"))))));
__rt.effect(()=>__rt.attr(__el31,"aria-current",(__rt.eq(__item0.get().at(0),current.get())?"true":null)));
__el31.addEventListener("click",()=>play(__item0.get().at(0)));
const __el32=document.createElement("span");
__el32.className="w-4 font-mono text-xs text-zinc-400 dark:text-zinc-500";
const __txt33=document.createTextNode("");
__rt.effect(()=>{__txt33.data=__rt.str(__rt.pyAdd(__item0.get().at(0),1));});
__el32.appendChild(__txt33);
__el31.appendChild(__el32);
const __el34=document.createElement("span");
__el34.className="flex-1 font-medium";
const __txt35=document.createTextNode("");
__rt.effect(()=>{__txt35.data=__rt.str(__rt.pyKey(__item0.get().at(1),"title"));});
__el34.appendChild(__txt35);
__el31.appendChild(__el34);
const __el36=document.createElement("span");
__el36.className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt37=document.createTextNode("");
__rt.effect(()=>{__txt37.data=__rt.str(clock(__rt.pyKey(__item0.get().at(1),"seconds")));});
__el36.appendChild(__txt37);
__el31.appendChild(__el36);
__el30.appendChild(__el31);
return __el30;
});
__el28.appendChild(__list29);
__el1.appendChild(__el28);
return __el1;
}
return{MEDIA,TRACKS,RESTART_AFTER,clock,PLAY,PAUSE,PREVIOUS,NEXT,Icon,AudioPlaylist};
})();
const __x_MEDIA=__m_app.MEDIA;
const __x_TRACKS=__m_app.TRACKS;
const __x_RESTART_AFTER=__m_app.RESTART_AFTER;
const __x_clock=__m_app.clock;
const __x_PLAY=__m_app.PLAY;
const __x_PAUSE=__m_app.PAUSE;
const __x_PREVIOUS=__m_app.PREVIOUS;
const __x_NEXT=__m_app.NEXT;
const __x_Icon=__m_app.Icon;
const __x_AudioPlaylist=__m_app.AudioPlaylist;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_MEDIA as MEDIA,__x_TRACKS as TRACKS,__x_RESTART_AFTER as RESTART_AFTER,__x_clock as clock,__x_PLAY as PLAY,__x_PAUSE as PAUSE,__x_PREVIOUS as PREVIOUS,__x_NEXT as NEXT,__x_Icon as Icon,__x_AudioPlaylist as AudioPlaylist,__x_mount as mount,__x_signal as signal,__x_effect as effect};
