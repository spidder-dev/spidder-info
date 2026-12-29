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
function mergeDict(target,source){
return Object.assign(target,source);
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
function iterate(value){
if(Array.isArray(value))return value;
return isIterator(value)?{[Symbol.iterator]:()=>({next:()=>value.next()})}:toList(value);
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
function pyBitOr(a,b){
if(isSet(a)&&isSet(b))return new PySet([...a.values(),...b.values()]);
if(isDict(a)&&isDict(b))return mergeDict(mergeDict({},a),b);
return bits("|",a,b,(x,y)=>x|y);
}
function bits(symbol,a,b,op){
if(!isInt(a)||!isInt(b)){
throw pyError("TypeError",`unsupported operand type(s) for ${symbol}: '${typeOf(a)}' and '${typeOf(b)}'`);
}
return Number(op(BigInt(Number(a)),BigInt(Number(b))));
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
function pyEndswith(text,suffix){
receiver(text,"str","endswith");
return affixes(suffix,"endswith").some((item)=>text.endsWith(item));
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
function pyIndex(value,item,start,end){
if(Array.isArray(value)){
const[from,to]=strBounds(value.length,start,end);
for(let i=from;i<to;i++)if(eq(value[i],item))return i;
const kind=isTuple(value)?"tuple":"list";
throw pyError("ValueError",`${kind}.index(x): x not in ${kind}`);
}
receiver(value,"str","index");
const area=strArea(value,start,end,strArg(item,"index"));
const at=area?area.part.indexOf(item):-1;
if(at<0)throw pyError("ValueError","substring not found");
return area.from+at;
}
const strCharacters=(pattern)=>(text,method)=>pattern.test(receiver(text,"str",method));
const strIsAlnum=strCharacters(/^[\p{L}\p{N}]+$/u);
const pyIsalnum=(text)=>strIsAlnum(text,"isalnum");
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function pyItems(dict){
return dictEntries(receiver(dict,"dict","items")).map(tuple);
}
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
return{effect,attr,mergeClasses,str,pyGet,when,each,uniqueId,computed,value,pyIsinstance,pyEnumerate,eq,pyKey,or,truthy,iterate,pyStrip,pyLower,pyIsalnum,pyAdd,and,pyEndswith,len,pyAll,list,pyIndex,pyAt,pyMul,pySub,signal,pyPosition,set,contains,focus,pyItems,pyBitOr,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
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
function RadioGroup(__props={}){
const options=__props.options;
const value=__props.value;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const variant=__props.variant??(()=>"list");
const columns=__props.columns??(()=>1);
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const group=__rt.uniqueId("radio");
const items=__rt.computed(()=>options().map((option)=>(__rt.pyIsinstance(option,["str"])?({"value":option,"label":option}):option)));
const cards=__rt.computed(()=>(variant()==="cards"));
const __el1=document.createElement("fieldset");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("flex min-w-0 flex-col gap-3",className())));
__rt.effect(()=>__rt.attr(__el1,"disabled",disabled()));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("legend");
__el3.className="mb-3 text-sm font-medium text-zinc-800 dark:text-zinc-200";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("grid gap-3 "+__rt.str(((cards.get()&&(columns()===2))?"sm:grid-cols-2":((cards.get()&&(columns()>=3))?"sm:grid-cols-3":""))))));
const __list6=__rt.each(()=>__rt.pyEnumerate(items.get()),null,(__item1)=>{
const __c7=_RadioChoice({group:()=>group,i:()=>__item1.get().at(0),item:()=>__item1.get().at(1),picked:()=>__rt.eq(__rt.pyKey(__item1.get().at(1),"value"),value()),cards:()=>cards.get(),off:()=>__rt.or(disabled(),()=>__rt.pyGet(__item1.get().at(1),"disabled",false)),on_change:on_change});
return __c7;
});
__el5.appendChild(__list6);
__el1.appendChild(__el5);
return __el1;
}
function _RadioChoice(__props={}){
const group=__props.group;
const i=__props.i;
const item=__props.item;
const picked=__props.picked;
const cards=__props.cards;
const off=__props.off;
const on_change=__props.on_change;
const description=__rt.computed(()=>__rt.pyGet(item(),"description",""));
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",("group relative flex items-start gap-3 select-none "+__rt.str((off()?"cursor-not-allowed opacity-50 ":"cursor-pointer "))+__rt.str((cards()?("rounded-xl p-4 ring-1 transition duration-150 motion-reduce:transition-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent/50 forced-colors:border "+__rt.str((picked()?"bg-accent-soft ring-2 ring-accent forced-colors:border-[color:Highlight] ":("bg-white dark:bg-zinc-900 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_1px_2px_rgb(24_24_27/0.05)] "+__rt.str((off()?"":"hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] hover:shadow-sm ")))))):"")))));
const __el2=document.createElement("input");
__el2.className="peer sr-only";
__el2.setAttribute("type","radio");
__rt.effect(()=>__rt.attr(__el2,"name",group()));
__rt.effect(()=>__rt.attr(__el2,"value",__rt.pyKey(item(),"value")));
__rt.effect(()=>__rt.attr(__el2,"checked",picked()));
__rt.effect(()=>__rt.attr(__el2,"disabled",off()));
__rt.effect(()=>__rt.attr(__el2,"aria-label",__rt.pyKey(item(),"label")));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",(__rt.truthy(description.get())?(__rt.str(group())+"-"+__rt.str(i())+"-description"):null)));
__el2.addEventListener("change",(__e)=>{const _=__rt.value(__e);on_change(__rt.pyKey(item(),"value"));});
__el1.appendChild(__el2);
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full transition duration-150 motion-reduce:transition-none forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str((cards()?"order-last ml-auto ":"peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent/50 "))+__rt.str((off()?"":"group-active:scale-90 "))+__rt.str((picked()?"bg-accent bg-linear-to-b from-white/15 to-transparent ring-1 ring-accent-strong shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText]":("bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/15 dark:ring-white/[0.21] shadow-[0_1px_2px_rgb(24_24_27/0.05)] "+__rt.str((off()?"":"group-hover:ring-accent/40"))))))));
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("size-1.5 rounded-full bg-white dark:bg-zinc-900 transition duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] forced-colors:bg-[color:Canvas] "+__rt.str((picked()?"scale-100 opacity-100":"scale-0 opacity-0")))));
__el3.appendChild(__el4);
__el1.appendChild(__el3);
const __el5=document.createElement("span");
__el5.className="flex min-w-0 flex-col gap-0.5";
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("text-sm font-medium "+__rt.str(((cards()&&picked())?"text-accent-ink":"text-zinc-900 dark:text-zinc-100")))));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(item(),"label"));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __show8=__rt.when(()=>__rt.truthy(description.get()),()=>{
const __el9=document.createElement("span");
__rt.effect(()=>__rt.attr(__el9,"class",("text-sm "+__rt.str(((cards()&&picked())?"text-zinc-600 dark:text-zinc-400":"text-zinc-500 dark:text-zinc-400")))));
__rt.effect(()=>__rt.attr(__el9,"id",(__rt.str(group())+"-"+__rt.str(i())+"-description")));
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(description.get());});
__el9.appendChild(__txt10);
return __el9;
},null);
__el5.appendChild(__show8);
__el1.appendChild(__el5);
return __el1;
}
function Select(__props={}){
const value=__props.value;
const options=__props.options;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const placeholder=__props.placeholder??(()=>"");
const className=__props.className??(()=>"");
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
const __el6=document.createElement("select");
__rt.effect(()=>__rt.attr(__el6,"class",__rt.mergeClasses(("h-10 w-full cursor-pointer appearance-none rounded-lg bg-white dark:bg-zinc-900 pr-9 pl-3 text-sm "+__rt.str(((placeholder()&&(value()===""))?"text-zinc-500 dark:text-zinc-400 ":"text-zinc-950 dark:text-zinc-50 "))+"shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset ring-zinc-950/12 dark:ring-white/[0.17] transition duration-150 hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:outline-4 focus:outline-offset-0 focus:outline-accent/10 focus:ring-accent forced-colors:border"),className())));
__rt.effect(()=>__rt.attr(__el6,"aria-label",(label()?label():null)));
__el6.addEventListener("change",(__e)=>{if(on_change)on_change(__rt.value(__e));});
const __show7=__rt.when(()=>placeholder(),()=>{
const __el8=document.createElement("option");
__el8.setAttribute("value","");
__el8.setAttribute("disabled","");
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(placeholder());});
__el8.appendChild(__txt9);
return __el8;
},null);
__el6.appendChild(__show7);
const __list10=__rt.each(()=>options(),(choice)=>choice,(choice)=>{
const __el11=document.createElement("option");
__rt.effect(()=>__rt.attr(__el11,"value",choice.get()));
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(choice.get());});
__el11.appendChild(__txt12);
return __el11;
});
__el6.appendChild(__list10);
__rt.effect(()=>__rt.attr(__el6,"value",value()));
__el5.appendChild(__el6);
const __el13=document.createElement("span");
__el13.className="pointer-events-none absolute right-2.5 text-zinc-400 dark:text-zinc-500 transition-colors group-focus-within/field:text-accent-ink";
const __c14=Icon({name:()=>"chevrons-up-down"});
__el13.appendChild(__c14);
__el5.appendChild(__el13);
__el1.appendChild(__el5);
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
return{ACCENT_RING,ICONS,Icon,Spinner,Button,TextField,RadioGroup,_RadioChoice,Select,Alert};
})();
const __m_app=(()=>{
const Alert=__m_spidder_ui.Alert;
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const RadioGroup=__m_spidder_ui.RadioGroup;
const Select=__m_spidder_ui.Select;
const TextField=__m_spidder_ui.TextField;
const STEPS=["Workspace","Plan","Review"];
const SIZES=["Just me","2 to 5","6 to 20","21 to 100","More than 100"];
const PLANS=[({"value":"starter","label":"Starter","description":"Up to 5 people. Free, for good."}),({"value":"team","label":"Team","description":"Up to 100 people, guests and timelines. $8 a person each month."}),({"value":"business","label":"Business","description":"No limit on people, single sign-on and an audit log. $15 a person each month."})];
const PRICES=({"starter":0,"team":8,"business":15});
const PANEL="rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
function slug(name){
let out,char;
out="";
for(char of __rt.iterate(__rt.pyStrip(__rt.pyLower(name)))){
if(__rt.pyIsalnum(char)){
out=__rt.pyAdd(out,char);
}else if(__rt.truthy(__rt.and(out,()=>(!__rt.pyEndswith(out,"-"))))){
out=(__rt.str(out)+"-");
}
}
return __rt.pyStrip(out,"-");
}
function name_error(name){
return(__rt.pyStrip(name)?"":"Give your workspace a name.");
}
function address_error(address){
if((__rt.len(address)<3)){
return"Use at least 3 characters.";
}
if(((!__rt.pyAll(__rt.list(address).map((char)=>(__rt.pyIsalnum(char)||(char==="-")))))||(!__rt.eq(address,__rt.pyLower(address))))){
return"Use lowercase letters, numbers and dashes.";
}
return"";
}
function plan_error(plan,size){
if(((plan==="starter")&&(__rt.pyIndex(SIZES,size)>1))){
return("Starter is for up to 5 people, and you said "+__rt.str(__rt.pyLower(size))+". Pick Team or Business, or change the team size.");
}
return"";
}
function price(plan,yearly){
if((__rt.pyAt(PRICES,plan)===0)){
return"Free";
}
if(__rt.truthy(yearly)){
return("$"+__rt.str(__rt.pyMul(__rt.pyAt(PRICES,plan),10))+" a person each year, two months free");
}
return("$"+__rt.str(__rt.pyAt(PRICES,plan))+" a person each month");
}
function Steps(__props={}){
const current=__props.current;
const __el1=document.createElement("ol");
__el1.className="flex items-center gap-2";
__el1.setAttribute("aria-label","Progress");
const __list2=__rt.each(()=>__rt.pyEnumerate(STEPS),([i,title])=>title,(__item0)=>{
const __el3=document.createElement("li");
__rt.effect(()=>__rt.attr(__el3,"class",("flex items-center gap-2 "+__rt.str(((__item0.get().at(0)<__rt.pySub(__rt.len(STEPS),1))?"flex-1":"")))));
__rt.effect(()=>__rt.attr(__el3,"aria-current",(__rt.eq(__item0.get().at(0),current())?"step":null)));
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold "+__rt.str(((__item0.get().at(0)<current())?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900":(__rt.eq(__item0.get().at(0),current())?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 ring-4 ring-zinc-900/10 dark:ring-white/10":"bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 ring-1 ring-inset ring-zinc-300 dark:ring-zinc-700"))))));
const __show5=__rt.when(()=>(__item0.get().at(0)<current()),()=>{
const __c6=Icon({name:()=>"check",size:()=>"sm"});
return __c6;
},()=>{
const __el7=document.createElement("span");
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(__rt.pyAdd(__item0.get().at(0),1));});
__el7.appendChild(__txt8);
return __el7;
});
__el4.appendChild(__show5);
__el3.appendChild(__el4);
const __el9=document.createElement("span");
__rt.effect(()=>__rt.attr(__el9,"class",("text-sm "+__rt.str((__rt.eq(__item0.get().at(0),current())?"font-medium text-zinc-950 dark:text-zinc-50":"hidden text-zinc-500 dark:text-zinc-400 sm:inline")))));
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__item0.get().at(1));});
__el9.appendChild(__txt10);
__el3.appendChild(__el9);
const __el11=document.createElement("span");
__el11.className="sr-only";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(((__item0.get().at(0)<current())?"(done)":""));});
__el11.appendChild(__txt12);
__el3.appendChild(__el11);
const __show13=__rt.when(()=>(__item0.get().at(0)<__rt.pySub(__rt.len(STEPS),1)),()=>{
const __el14=document.createElement("span");
__rt.effect(()=>__rt.attr(__el14,"class",("mx-1 h-px flex-1 "+__rt.str(((__item0.get().at(0)<current())?"bg-zinc-900 dark:bg-zinc-100":"bg-zinc-200 dark:bg-zinc-700")))));
__el14.setAttribute("aria-hidden","true");
return __el14;
},null);
__el3.appendChild(__show13);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function Row(__props={}){
const term=__props.term;
const value=__props.value;
const step=__props.step;
const on_edit=__props.on_edit;
const __el1=document.createElement("div");
__el1.className="flex items-start justify-between gap-4 py-3";
const __el2=document.createElement("div");
__el2.className="min-w-0";
const __el3=document.createElement("dt");
__el3.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(term());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("dd");
__el5.className="mt-0.5 text-sm font-medium break-words text-zinc-950 dark:text-zinc-50";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(value());});
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
__el1.appendChild(__el2);
const __el7=document.createElement("button");
__el7.className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100";
__el7.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el7,"aria-label",("Edit "+__rt.str(__rt.pyLower(term())))));
__el7.addEventListener("click",()=>on_edit(step()));
const __txt8=document.createTextNode("Edit");
__el7.appendChild(__txt8);
__el1.appendChild(__el7);
return __el1;
}
function Done(__props={}){
const name=__props.name;
const address=__props.address;
const on_restart=__props.on_restart;
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("flex flex-col items-center px-6 py-14 text-center sm:px-10 "+__rt.str(PANEL)));
const __el2=document.createElement("div");
__el2.className="grid size-12 place-items-center rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 ring-8 ring-zinc-100 dark:ring-zinc-800";
const __c3=Icon({name:()=>"check",size:()=>"lg"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("h2");
__el4.className="mt-6 text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=(__rt.str(__rt.pyStrip(name()))+" is ready");});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400";
const __el7=document.createElement("span");
const __txt8=document.createTextNode("Your team can find it at ");
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("span");
__el9.className="font-medium text-zinc-950 dark:text-zinc-50";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=("orbit.app/"+__rt.str(address()));});
__el9.appendChild(__txt10);
__el6.appendChild(__el9);
const __el11=document.createElement("span");
const __txt12=document.createTextNode(".");
__el11.appendChild(__txt12);
__el6.appendChild(__el11);
__el1.appendChild(__el6);
const __c13=Button({label:()=>"Set up another",on_click:on_restart,variant:()=>"secondary",className:()=>"mt-8"});
__el1.appendChild(__c13);
return __el1;
}
function NewWorkspace(){
const ids=__rt.uniqueId("workspace");
const step=__rt.signal(0);
const set_step=(v)=>step.set(v);
const name=__rt.signal("");
const set_name=(v)=>name.set(v);
const address=__rt.signal("");
const set_address=(v)=>address.set(v);
const edited=__rt.signal(false);
const set_edited=(v)=>edited.set(v);
const size=__rt.signal(__rt.pyPosition(SIZES,1));
const set_size=(v)=>size.set(v);
const plan=__rt.signal("team");
const set_plan=(v)=>plan.set(v);
const yearly=__rt.signal(false);
const set_yearly=(v)=>yearly.set(v);
const tried=__rt.signal(__rt.set([]));
const set_tried=(v)=>tried.set(v);
const done=__rt.signal(false);
const set_done=(v)=>done.set(v);
const url=__rt.computed(()=>(edited.get()?address.get():slug(name.get())));
const errors=__rt.computed(()=>[({"name":name_error(name.get()),"address":address_error(url.get())}),({"plan":plan_error(plan.get(),size.get())}),({})]);
const shown=__rt.computed(()=>(__rt.contains(tried.get(),step.get())?__rt.pyAt(errors.get(),step.get()):({})));
function go(to){
set_step(to);
__rt.focus((__rt.str(ids)+"-heading"));
return null;
}
function type_address(text){
set_address(text);
set_edited(true);
return null;
}
function next_step(){
let problems;
problems=__rt.pyItems(__rt.pyAt(errors.get(),step.get())).filter(([field,error])=>__rt.truthy(error)).map(([field,error])=>field);
if(__rt.truthy(problems)){
set_tried(__rt.pyBitOr(tried.get(),__rt.set([step.get()])));
__rt.focus((__rt.str(ids)+"-"+__rt.str(__rt.pyPosition(problems,0))));
}else if((step.get()===__rt.pySub(__rt.len(STEPS),1))){
set_done(true);
__rt.focus((__rt.str(ids)+"-done"));
}else{
go((step.get()+1));
}
return null;
}
function restart(){
set_name("");
set_address("");
set_edited(false);
set_size(__rt.pyPosition(SIZES,1));
set_plan("team");
set_yearly(false);
set_tried(__rt.set([]));
set_done(false);
go(0);
return null;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-xl";
const __show2=__rt.when(()=>done.get(),()=>{
const __el3=document.createElement("div");
__el3.className="outline-none";
__rt.attr(__el3,"id",(__rt.str(ids)+"-done"));
__el3.setAttribute("tabindex","-1");
const __c4=Done({name:()=>name.get(),address:()=>url.get(),on_restart:restart});
__el3.appendChild(__c4);
return __el3;
},()=>{
const __el5=document.createElement("form");
__rt.attr(__el5,"class",PANEL);
__el5.addEventListener("submit",(__e)=>{__e.preventDefault();if(next_step)next_step();});
const __el6=document.createElement("div");
__el6.className="border-b border-zinc-100 dark:border-zinc-800 px-6 pt-6 pb-5 sm:px-8";
const __el7=document.createElement("p");
__el7.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("New workspace");
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("h1");
__el9.className="mt-0.5 text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt10=document.createTextNode("Set up your team's home in Orbit");
__el9.appendChild(__txt10);
__el6.appendChild(__el9);
const __el11=document.createElement("div");
__el11.className="mt-5";
const __c12=Steps({current:()=>step.get()});
__el11.appendChild(__c12);
__el6.appendChild(__el11);
__el5.appendChild(__el6);
const __el13=document.createElement("div");
__el13.className="flex flex-col gap-5 px-6 py-6 sm:px-8";
const __el14=document.createElement("h2");
__el14.className="text-base font-semibold text-zinc-950 dark:text-zinc-50 outline-none";
__rt.attr(__el14,"id",(__rt.str(ids)+"-heading"));
__el14.setAttribute("tabindex","-1");
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(__rt.pyAt(["Name your workspace","Pick a plan","Check and create"],step.get()));});
__el14.appendChild(__txt15);
__el13.appendChild(__el14);
const __show16=__rt.when(()=>(step.get()===0),()=>{
const __el17=document.createElement("div");
__el17.className="flex flex-col gap-5";
const __c18=TextField({value:()=>name.get(),on_input:set_name,label:()=>"Workspace name",placeholder:()=>"Acme Inc.",hint:()=>"Usually your company's or team's name.",error:()=>__rt.pyGet(shown.get(),"name",""),id:()=>(__rt.str(ids)+"-name"),autocomplete:()=>"organization"});
__el17.appendChild(__c18);
const __c19=TextField({value:()=>url.get(),on_input:type_address,label:()=>"Web address",placeholder:()=>"acme",hint:()=>(__rt.truthy(url.get())?("orbit.app/"+__rt.str(url.get())):"Made from the name until you change it."),error:()=>__rt.pyGet(shown.get(),"address",""),id:()=>(__rt.str(ids)+"-address"),autocomplete:()=>"off"});
__el17.appendChild(__c19);
const __c20=Select({value:()=>size.get(),options:()=>SIZES,on_change:set_size,label:()=>"How many people will use it?"});
__el17.appendChild(__c20);
return __el17;
},()=>{
const __show21=__rt.when(()=>(step.get()===1),()=>{
const __el22=document.createElement("div");
__el22.className="flex flex-col gap-5";
const __c23=RadioGroup({options:()=>PLANS,value:()=>plan.get(),on_change:set_plan,label:()=>"Plan",variant:()=>"cards"});
__el22.appendChild(__c23);
const __el24=document.createElement("div");
__el24.className="flex items-center justify-between rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3";
const __el25=document.createElement("p");
const __el26=document.createElement("span");
__el26.className="block text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt27=document.createTextNode("Pay yearly");
__el26.appendChild(__txt27);
__el25.appendChild(__el26);
const __el28=document.createElement("span");
__el28.className="block text-xs text-zinc-500 dark:text-zinc-400";
const __txt29=document.createTextNode("Two months free.");
__el28.appendChild(__txt29);
__el25.appendChild(__el28);
__el24.appendChild(__el25);
const __el30=document.createElement("div");
__el30.className="flex rounded-lg bg-white dark:bg-zinc-900 p-0.5 ring-1 ring-zinc-950/10 dark:ring-white/[0.14]";
__el30.setAttribute("role","group");
__el30.setAttribute("aria-label","Billing");
const __list31=__rt.each(()=>["Monthly","Yearly"],(choice)=>choice,(choice)=>{
const __el32=document.createElement("button");
__rt.effect(()=>__rt.attr(__el32,"class",("rounded-md px-3 py-1 text-sm font-medium "+__rt.str(((yearly.get()===(choice.get()==="Yearly"))?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900":"text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50")))));
__el32.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el32,"aria-pressed",((yearly.get()===(choice.get()==="Yearly"))?"true":"false")));
__el32.addEventListener("click",()=>set_yearly((choice.get()==="Yearly")));
const __txt33=document.createTextNode("");
__rt.effect(()=>{__txt33.data=__rt.str(choice.get());});
__el32.appendChild(__txt33);
return __el32;
});
__el30.appendChild(__list31);
__el24.appendChild(__el30);
__el22.appendChild(__el24);
const __show34=__rt.when(()=>__rt.truthy(__rt.pyGet(shown.get(),"plan","")),()=>{
const __el35=document.createElement("div");
__el35.className="outline-none";
__rt.attr(__el35,"id",(__rt.str(ids)+"-plan"));
__el35.setAttribute("tabindex","-1");
const __c36=Alert({title:()=>"This plan is too small",content:()=>{
const __txt37=document.createTextNode("");
__rt.effect(()=>{__txt37.data=__rt.str(__rt.pyKey(shown.get(),"plan"));});
return __txt37;
},tone:()=>"error"});
__el35.appendChild(__c36);
return __el35;
},null);
__el22.appendChild(__show34);
return __el22;
},()=>{
const __el38=document.createElement("dl");
__el38.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 px-4";
const __c39=Row({term:()=>"Workspace name",value:()=>__rt.pyStrip(name.get()),step:()=>0,on_edit:go});
__el38.appendChild(__c39);
const __c40=Row({term:()=>"Web address",value:()=>("orbit.app/"+__rt.str(url.get())),step:()=>0,on_edit:go});
__el38.appendChild(__c40);
const __c41=Row({term:()=>"Team size",value:()=>size.get(),step:()=>0,on_edit:go});
__el38.appendChild(__c41);
const __c42=Row({term:()=>"Plan",value:()=>__rt.pyPosition(PLANS.filter((choice)=>__rt.eq(__rt.pyKey(choice,"value"),plan.get())).map((choice)=>__rt.pyKey(choice,"label")),0),step:()=>1,on_edit:go});
__el38.appendChild(__c42);
const __c43=Row({term:()=>"Price",value:()=>price(plan.get(),yearly.get()),step:()=>1,on_edit:go});
__el38.appendChild(__c43);
return __el38;
});
return __show21;
});
__el13.appendChild(__show16);
__el5.appendChild(__el13);
const __el44=document.createElement("div");
__el44.className="flex items-center justify-between gap-3 rounded-b-2xl border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/35 px-6 py-4 sm:px-8";
const __show45=__rt.when(()=>(step.get()>0),()=>{
const __c46=Button({label:()=>"Back",on_click:()=>go(__rt.pySub(step.get(),1)),variant:()=>"ghost",icon:()=>"chevron-left"});
return __c46;
},()=>{
const __el47=document.createElement("p");
__el47.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt48=document.createTextNode(("Step 1 of "+__rt.str(__rt.len(STEPS))));
__el47.appendChild(__txt48);
return __el47;
});
__el44.appendChild(__show45);
const __c49=Button({label:()=>((step.get()===__rt.pySub(__rt.len(STEPS),1))?"Create workspace":"Next"),type:()=>"submit",end_icon:()=>((step.get()===__rt.pySub(__rt.len(STEPS),1))?"":"chevron-right")});
__el44.appendChild(__c49);
__el5.appendChild(__el44);
return __el5;
});
__el1.appendChild(__show2);
return __el1;
}
return{STEPS,SIZES,PLANS,PRICES,PANEL,slug,name_error,address_error,plan_error,price,Steps,Row,Done,NewWorkspace};
})();
const __x_STEPS=__m_app.STEPS;
const __x_SIZES=__m_app.SIZES;
const __x_PLANS=__m_app.PLANS;
const __x_PRICES=__m_app.PRICES;
const __x_PANEL=__m_app.PANEL;
const __x_slug=__m_app.slug;
const __x_name_error=__m_app.name_error;
const __x_address_error=__m_app.address_error;
const __x_plan_error=__m_app.plan_error;
const __x_price=__m_app.price;
const __x_Steps=__m_app.Steps;
const __x_Row=__m_app.Row;
const __x_Done=__m_app.Done;
const __x_NewWorkspace=__m_app.NewWorkspace;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_STEPS as STEPS,__x_SIZES as SIZES,__x_PLANS as PLANS,__x_PRICES as PRICES,__x_PANEL as PANEL,__x_slug as slug,__x_name_error as name_error,__x_address_error as address_error,__x_plan_error as plan_error,__x_price as price,__x_Steps as Steps,__x_Row as Row,__x_Done as Done,__x_NewWorkspace as NewWorkspace,__x_mount as mount,__x_signal as signal,__x_effect as effect};
