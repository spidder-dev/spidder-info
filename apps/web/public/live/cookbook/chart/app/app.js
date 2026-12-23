import{drawChart as __js1}from"https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@eafa55e54820e2bc18e3065742016f71bdf5a37d/apps/web/spidder/cookbook/chart/chart.js";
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
function pick(builder,args,fallback){
if(typeof builder!=="function"){
throw pyError("TypeError",`'${typeName(builder)}' object is not callable`);
}
const choose=builder(...args);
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
return!group||!taken.has(variants+group);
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
function use(element,fn){
let cleanup=null;
const clean=()=>{
const done=cleanup;
cleanup=null;
if(typeof done==="function")untrack(done);
};
const owner=OWNER;
const alive=lifetime(clean);
queueMicrotask(()=>{
if(!alive())return;
const previous=OWNER;
OWNER=owner;
try{
effect(()=>{
clean();
cleanup=fn(element);
});
}finally{
OWNER=previous;
}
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
function pyUpper(text){
return receiver(text,"str","upper").toUpperCase();
}
function pyCapitalize(text){
receiver(text,"str","capitalize");
return text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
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
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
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
return{jsFunction,effect,attr,mergeClasses,str,pyGet,when,each,computed,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,uniqueId,pySub,pyEnumerate,eq,truthy,widgetKeys,value,pyAdd,focus,pyPosition,pyRange,pyAbs,signal,pyMax,pyFloordiv,pyMin,pyMul,sorted,pyKey,pick,pyFormat,pyRound,pyDiv,pySum,pyIndex,floatStr,pyCapitalize,list,use,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white ring-1 ring-zinc-950/[0.07] shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0"});
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("inline-flex items-center gap-2.5 text-sm text-zinc-500",className())));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("group/button relative isolate inline-flex w-fit shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden font-medium whitespace-nowrap transition duration-150 ease-out select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0 "+__rt.str(ACCENT_RING)+" "+__rt.str(((size()==="sm")?"h-8 rounded-lg px-3 text-xs ":((size()==="lg")?"h-11 rounded-xl px-5 text-base ":"h-9 rounded-lg px-3.5 text-sm ")))+__rt.str(((variant()==="secondary")?"bg-white text-zinc-800 ring-1 ring-zinc-950/10 shadow-[0_1px_2px_rgb(24_24_27/0.06)] hover:bg-zinc-50 hover:text-zinc-950 hover:ring-zinc-950/15 forced-colors:border":((variant()==="soft")?"bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10 hover:bg-accent/10 forced-colors:border":((variant()==="ghost")?"text-zinc-600 hover:bg-zinc-950/5 hover:text-zinc-950":((variant()==="beam")?"border border-transparent font-semibold text-zinc-900 animate-spidder-beam [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-200)_100%)_border-box] shadow-md shadow-accent/15 hover:shadow-lg hover:shadow-accent/20 motion-reduce:animate-none":((variant()==="danger")?("bg-red-600 bg-linear-to-b from-red-600 to-red-700 text-white ring-1 ring-red-700/70 inset-shadow-[0_1px_0_rgb(255_255_255/0.22)] shadow-[0_1px_2px_rgb(127_29_29/0.25),0_6px_16px_-6px_rgb(220_38_38/0.55)] hover:from-red-700 hover:to-red-800 forced-colors:border "+"before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"):"bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/30 forced-colors:border before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"))))))),className())));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset "+__rt.str(((tone()==="green")?"bg-emerald-50 text-emerald-700 ring-emerald-600/20":((tone()==="amber")?"bg-amber-50 text-amber-800 ring-amber-600/25":((tone()==="red")?"bg-red-50 text-red-700 ring-red-600/20":((tone()==="blue")?"bg-sky-50 text-sky-700 ring-sky-600/20":((tone()==="indigo")?"bg-indigo-50 text-indigo-700 ring-indigo-600/20":"bg-zinc-50 text-zinc-700 ring-zinc-500/20"))))))),className())));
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
__rt.effect(()=>__rt.attr(__el6,"class",("relative inline-flex size-1.5 rounded-full "+__rt.str(((tone()==="green")?"bg-emerald-500":((tone()==="amber")?"bg-amber-500":((tone()==="red")?"bg-red-500":((tone()==="blue")?"bg-sky-500":((tone()==="indigo")?"bg-indigo-500":"bg-zinc-400")))))))));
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white shadow-[0_1px_2px_rgb(24_24_27/0.15)] "+__rt.str(((size()==="sm")?"size-7 text-[11px] ":((size()==="lg")?"size-12 text-base ":"size-9 text-sm ")))+__rt.str(__rt.pyAt(AVATAR_TONES,tone.get()))),className())));
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"aria-label",name()));
__rt.effect(()=>__rt.attr(__el1,"title",name()));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(initials.get());});
__el1.appendChild(__txt2);
return __el1;
}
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
__rt.effect(()=>__rt.attr(__el2,"class",("group/switch relative mt-px inline-flex h-6 w-11 shrink-0 items-center "+__rt.str((disabled()?"cursor-not-allowed ":"cursor-pointer "))+"rounded-full p-0.5 transition-colors duration-200 ease-out motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+"forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:p-px "+__rt.str((checked()?"bg-accent inset-shadow-[0_1px_2px_rgb(0_0_0/0.25)] forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] justify-end":("bg-zinc-200 inset-shadow-[0_1px_2px_rgb(0_0_0/0.1)] justify-start"+__rt.str((disabled()?"":" hover:bg-zinc-300"))))))));
__rt.attr(__el2,"id",(__rt.str(switch$)+"-control"));
__el2.setAttribute("type","button");
__el2.setAttribute("role","switch");
__rt.effect(()=>__rt.attr(__el2,"aria-checked",(checked()?"true":"false")));
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()?label():null)));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",((description()&&label())?(__rt.str(switch$)+"-description"):null)));
__rt.effect(()=>__rt.attr(__el2,"disabled",disabled()));
__el2.addEventListener("click",()=>((!disabled())?on_change((!checked())):undefined));
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25),0_1px_1px_rgb(0_0_0/0.06)] transition-all duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none forced-colors:forced-color-adjust-none "+__rt.str((checked()?"forced-colors:bg-[color:Canvas]":"forced-colors:bg-[color:CanvasText]"))+__rt.str((disabled()?"":" group-active/switch:w-6")))));
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>label(),()=>{
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("flex flex-col gap-0.5 select-none "+__rt.str((disabled()?"cursor-not-allowed":"cursor-pointer")))));
const __el6=document.createElement("span");
__el6.className="text-sm font-medium text-zinc-900";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(label());});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __show8=__rt.when(()=>description(),()=>{
const __el9=document.createElement("span");
__el9.className="text-sm text-zinc-500";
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
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(((variant()==="underline")?"flex gap-2 border-b border-zinc-950/10":"inline-flex w-fit gap-1 rounded-xl bg-zinc-950/[0.04] p-1 ring-1 ring-inset ring-zinc-950/[0.04]"),className())));
__el2.setAttribute("role","tablist");
const __list3=__rt.each(()=>__rt.pyEnumerate(tabs()),([i,tab])=>tab,(__item1)=>{
const __el4=document.createElement("div");
__rt.effect(()=>__rt.attr(__el4,"class",("relative cursor-pointer text-sm font-medium transition duration-150 select-none motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+__rt.str(((variant()==="underline")?("mb-[-1px] rounded-t-md px-3 pt-1.5 pb-3 after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:transition "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"text-zinc-950 after:bg-accent forced-colors:after:forced-color-adjust-none forced-colors:after:h-1 forced-colors:after:bg-[color:CanvasText]":"text-zinc-600 after:bg-transparent hover:text-zinc-800 hover:after:bg-zinc-300"))):("rounded-lg px-3.5 py-1.5 "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"bg-white text-zinc-950 ring-1 ring-zinc-950/[0.06] forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas] shadow-[0_1px_2px_rgb(24_24_27/0.08),0_2px_6px_-2px_rgb(24_24_27/0.06)]":"text-zinc-600 hover:bg-white/60 hover:text-zinc-900"))))))));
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
__rt.effect(()=>__rt.attr(__el4,"class",(_STEP+ACCENT_RING+(first.get()?" cursor-not-allowed text-zinc-400":" text-zinc-700 hover:bg-zinc-950/[0.04] hover:text-zinc-950")+((variant()==="simple")?" pr-3 ring-1 ring-zinc-950/10 shadow-xs":""))));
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
__rt.effect(()=>__rt.attr(__el8,"class",("px-3 text-sm whitespace-nowrap text-zinc-500 tabular-nums "+__rt.str(((variant()==="simple")?"":"sm:hidden")))));
const __el9=document.createElement("span");
const __txt10=document.createTextNode("Page ");
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("span");
__el11.className="font-medium text-zinc-900";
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
__el19.className="grid w-6 place-items-center text-zinc-400";
__el19.setAttribute("aria-hidden","true");
const __txt20=document.createTextNode("…");
__el19.appendChild(__txt20);
return __el19;
},null);
__el17.appendChild(__show18);
const __el21=document.createElement("button");
__rt.effect(()=>__rt.attr(__el21,"class",("grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm tabular-nums transition duration-150 motion-reduce:transition-none "+__rt.str(ACCENT_RING)+__rt.str((__rt.eq(__item0.get().at(1),page())?" bg-accent bg-linear-to-b from-white/15 to-transparent font-semibold text-accent-contrast shadow-sm shadow-accent/25 ring-1 ring-accent-strong forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]":" font-medium text-zinc-600 hover:bg-zinc-950/[0.04] hover:text-zinc-950")))));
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
__rt.effect(()=>__rt.attr(__el24,"class",(_STEP+ACCENT_RING+(last.get()?" cursor-not-allowed text-zinc-400":" text-zinc-700 hover:bg-zinc-950/[0.04] hover:text-zinc-950")+((variant()==="simple")?" pl-3 ring-1 ring-zinc-950/10 shadow-xs":""))));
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
const shown=__rt.computed(()=>(sort_by.get()?__rt.sorted(rows(),((row)=>__rt.pyAt(row,sort_by.get())),descending.get()):rows()));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("relative overflow-x-auto rounded-2xl "+__rt.str(SURFACE)),className())));
const __el2=document.createElement("table");
__el2.className="w-full border-collapse text-left text-sm";
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()?label():null)));
const __el3=document.createElement("thead");
__el3.className="border-b border-zinc-950/[0.06] bg-zinc-50/80";
const __el4=document.createElement("tr");
const __list5=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el6=document.createElement("th");
__rt.effect(()=>__rt.attr(__el6,"class",("px-5 py-3 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase "+__rt.str(((__rt.pyGet(column.get(),"align","left")==="right")?"text-right":"text-left")))));
__el6.setAttribute("scope","col");
__rt.effect(()=>__rt.attr(__el6,"aria-sort",(__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?(descending.get()?"descending":"ascending"):null)));
const __show7=__rt.when(()=>__rt.truthy(__rt.pyGet(column.get(),"sortable",true)),()=>{
const __el8=document.createElement("button");
__rt.effect(()=>__rt.attr(__el8,"class",("group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 uppercase transition hover:text-zinc-950 "+__rt.str(ACCENT_RING)+" "+__rt.str((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?"text-zinc-950":"")))));
__el8.setAttribute("type","button");
__el8.addEventListener("click",()=>((!__rt.eq(sort_by.get(),__rt.pyKey(column.get(),"key")))?(set_sort_by(__rt.pyKey(column.get(),"key")),set_descending(false),set_page(1)):((!descending.get())?(set_descending(true),set_page(1)):(set_sort_by(""),set_descending(false),set_page(1)))));
const __el9=document.createElement("span");
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__rt.pyKey(column.get(),"label"));});
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("span");
__rt.effect(()=>__rt.attr(__el11,"class",("transition "+__rt.str((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?"opacity-100":"opacity-0 group-hover:opacity-50")))));
const __c12=Icon({name:()=>((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())&&(!descending.get()))?"chevron-up":"chevron-down"),size:()=>"sm"});
__el11.appendChild(__c12);
__el8.appendChild(__el11);
return __el8;
},()=>{
const __show13=__rt.when(()=>__rt.truthy(__rt.pyKey(column.get(),"label")),()=>{
const __el14=document.createElement("span");
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(__rt.pyKey(column.get(),"label"));});
__el14.appendChild(__txt15);
return __el14;
},()=>{
const __el16=document.createElement("span");
__el16.className="sr-only";
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str(__rt.pyKey(column.get(),"key"));});
__el16.appendChild(__txt17);
return __el16;
});
return __show13;
});
__el6.appendChild(__show7);
return __el6;
});
__el4.appendChild(__list5);
__el3.appendChild(__el4);
__el2.appendChild(__el3);
const __el18=document.createElement("tbody");
__el18.className="divide-y divide-zinc-950/[0.05]";
const __list19=__rt.each(()=>(page_size()?__rt.pySlice(shown.get(),start.get(),end.get(),null):shown.get()),null,(row)=>{
const __el20=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el20,"class",("transition-colors hover:bg-zinc-50/80 hover:shadow-[inset_3px_0_0_var(--color-accent)] "+__rt.str((striped()?"even:bg-zinc-50/60":"")))));
const __list21=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el22=document.createElement("td");
__rt.effect(()=>__rt.attr(__el22,"class",("px-5 py-3.5 whitespace-nowrap "+__rt.str(((__rt.pyGet(column.get(),"align","left")==="right")?"text-right text-zinc-700 tabular-nums":(__rt.eq(__rt.pyKey(column.get(),"key"),__rt.pyKey(__rt.pyPosition(columns(),0),"key"))?"font-medium text-zinc-950":"text-zinc-600"))))));
const __show23=__rt.when(()=>__rt.truthy(cell),()=>{
const __pick24=__rt.pick(cell,[{get:()=>row.get()},{get:()=>__rt.pyKey(column.get(),"key")}],()=>{
const __c25=TableCell({column:()=>column.get(),row:()=>row.get()});
return __c25;
});
return __pick24;
},()=>{
const __c26=TableCell({column:()=>column.get(),row:()=>row.get()});
return __c26;
});
__el22.appendChild(__show23);
return __el22;
});
__el20.appendChild(__list21);
return __el20;
});
__el18.appendChild(__list19);
__el2.appendChild(__el18);
__el1.appendChild(__el2);
const __show27=__rt.when(()=>(!__rt.truthy(shown.get())),()=>{
const __el28=document.createElement("div");
__el28.className="flex flex-col items-center gap-3 px-4 py-14 text-center";
const __el29=document.createElement("span");
__el29.className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-b from-zinc-50 to-zinc-100 text-zinc-400 ring-1 ring-inset ring-zinc-950/5";
const __c30=Icon({name:()=>"search",size:()=>"lg"});
__el29.appendChild(__c30);
__el28.appendChild(__el29);
const __el31=document.createElement("span");
__el31.className="text-sm font-medium text-zinc-500";
const __txt32=document.createTextNode("");
__rt.effect(()=>{__txt32.data=__rt.str(empty());});
__el31.appendChild(__txt32);
__el28.appendChild(__el31);
return __el28;
},null);
__el1.appendChild(__show27);
const __show33=__rt.when(()=>(pages.get()>1),()=>{
const __el34=document.createElement("div");
__el34.className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-950/[0.06] px-5 py-3";
const __el35=document.createElement("span");
__el35.className="text-sm text-zinc-500 tabular-nums";
const __txt36=document.createTextNode("");
__rt.effect(()=>{__txt36.data=__rt.str(((end.get()>(start.get()+1))?(__rt.str((start.get()+1))+"–"+__rt.str(end.get())+" of "+__rt.str(__rt.len(rows()))):(__rt.str(end.get())+" of "+__rt.str(__rt.len(rows())))));});
__el35.appendChild(__txt36);
__el34.appendChild(__el35);
const __el37=document.createElement("div");
__el37.className="-my-1";
const __c38=Pagination({page:()=>current.get(),pages:()=>pages.get(),on_change:set_page,label:()=>(label()?(__rt.str(label())+" pages"):"Table pages")});
__el37.appendChild(__c38);
__el34.appendChild(__el37);
return __el34;
},null);
__el1.appendChild(__show33);
return __el1;
}
function TableCell(__props={}){
const column=__props.column;
const row=__props.row;
const className=__props.className??(()=>"");
const __show1=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"avatar",false)),()=>{
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses("flex items-center gap-3",className())));
const __c3=Avatar({name:()=>__rt.str(__rt.pyAt(row(),__rt.pyKey(column(),"key"))),size:()=>"sm"});
__el2.appendChild(__c3);
const __el4=document.createElement("span");
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyAt(row(),__rt.pyKey(column(),"key")));});
__el4.appendChild(__txt5);
__el2.appendChild(__el4);
return __el2;
},()=>{
const __show6=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"badge",null)),()=>{
const __c7=Badge({label:()=>__rt.str(__rt.pyAt(row(),__rt.pyKey(column(),"key"))),tone:()=>__rt.pyGet(__rt.pyKey(column(),"badge"),__rt.str(__rt.pyAt(row(),__rt.pyKey(column(),"key"))),"slate"),dot:()=>true,className:()=>className()});
return __c7;
},()=>{
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",className()));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyAt(row(),__rt.pyKey(column(),"key")));});
__el8.appendChild(__txt9);
return __el8;
});
return __show6;
});
return __show1;
}
return{ACCENT_RING,SURFACE,ICONS,AVATAR_TONES,_STEP,Icon,Spinner,Button,Badge,Avatar,Switch,Tabs,Pagination,Table,TableCell};
})();
const __m_app=(()=>{
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const Switch=__m_spidder_ui.Switch;
const Table=__m_spidder_ui.Table;
const Tabs=__m_spidder_ui.Tabs;
const draw_chart=__rt.jsFunction(__js1);
const RANGES=({"7 days":({"labels":["Tue 15","Wed 16","Thu 17","Fri 18","Sat 19","Sun 20","Mon 21"],"current":[4400,4590,4520,4670,5070,5160,4260],"previous":[4200,4230,4260,4690,4880,4890,4440],"dates":"Dec 15 – 21","before":"the week before","per":"day"}),"30 days":({"labels":["Nov 22","Nov 23","Nov 24","Nov 25","Nov 26","Nov 27","Nov 28","Nov 29","Nov 30","Dec 1","Dec 2","Dec 3","Dec 4","Dec 5","Dec 6","Dec 7","Dec 8","Dec 9","Dec 10","Dec 11","Dec 12","Dec 13","Dec 14","Dec 15","Dec 16","Dec 17","Dec 18","Dec 19","Dec 20","Dec 21"],"current":[4240,3790,3770,3770,3960,5410,4590,4340,4590,3950,4330,4360,4600,5120,4890,4150,4200,4230,4260,4690,4880,4890,4440,4400,4590,4520,4670,5070,5160,4260],"previous":[3690,3880,3910,2900,3040,3150,3530,3570,4400,3880,3050,3210,3650,3730,3740,4280,3900,3600,3340,3480,3690,3880,4590,4020,3540,3480,3650,3910,4400,4480],"dates":"Nov 22 – Dec 21","before":"the 30 days before","per":"day"}),"12 months":({"labels":["Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"],"current":[114300,80300,76500,90300,90000,98500,98700,93500,99400,103000,113300,128500],"previous":[93800,64700,61900,71900,71200,78100,77700,72800,77600,78700,85500,101200],"dates":"Dec 2025 – Nov 2026","before":"the year before","per":"month"})});
function money(amount){
return("$"+__rt.pyFormat(amount,",",false));
}
function change(current,previous){
return __rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pySub(__rt.pySum(current),__rt.pySum(previous)),__rt.pySum(previous)),100),1);
}
function when(data,i){
return __rt.pyAdd(((__rt.pyKey(data,"per")==="month")?"in ":"on "),__rt.pyAt(__rt.pyKey(data,"labels"),i));
}
function peak(current){
return __rt.pyIndex(current,__rt.pyMax(current));
}
function describe(data){
let moved,way;
moved=change(__rt.pyKey(data,"current"),__rt.pyKey(data,"previous"));
way=((moved>=0)?"up":"down");
return("Revenue, "+__rt.str(__rt.pyKey(data,"dates"))+": "+__rt.str(money(__rt.pySum(__rt.pyKey(data,"current"))))+", "+__rt.str(way)+" "+__rt.floatStr(__rt.pyAbs(moved))+"% on "+__rt.str(__rt.pyKey(data,"before"))+". "+"Highest "+__rt.str(when(data,peak(__rt.pyKey(data,"current"))))+", "+__rt.str(money(__rt.pyMax(__rt.pyKey(data,"current"))))+".");
}
function Stat(__props={}){
const label=__props.label;
const value=__props.value;
const note=__props.note;
const __el1=document.createElement("div");
__el1.className="min-w-0 px-5 py-4 sm:px-6";
const __el2=document.createElement("p");
__el2.className="text-xs font-medium text-zinc-500";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(label());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-xl font-semibold tracking-tight text-zinc-950 tabular-nums";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(value());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="mt-0.5 truncate text-xs text-zinc-500";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(note());});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
return __el1;
}
function Key(__props={}){
const label=__props.label;
const dashed=__props.dashed;
const line=__rt.computed(()=>(dashed()?"border-t-2 border-dashed border-zinc-400":"border-t-2 border-zinc-900"));
const __el1=document.createElement("span");
__el1.className="inline-flex items-center gap-2 text-xs text-zinc-600";
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",("w-4 "+__rt.str(line.get()))));
__el1.appendChild(__el2);
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
__el1.appendChild(__el3);
return __el1;
}
function Revenue(){
const picked=__rt.signal("30 days");
const set_picked=(v)=>picked.set(v);
const compare=__rt.signal(false);
const set_compare=(v)=>compare.set(v);
const as_table=__rt.signal(false);
const set_as_table=(v)=>as_table.set(v);
const data=__rt.computed(()=>__rt.pyAt(RANGES,picked.get()));
const labels=__rt.computed(()=>__rt.pyKey(data.get(),"labels"));
const current=__rt.computed(()=>__rt.pyKey(data.get(),"current"));
const previous=__rt.computed(()=>(compare.get()?__rt.pyKey(data.get(),"previous"):[]));
const moved=__rt.computed(()=>change(current.get(),__rt.pyKey(data.get(),"previous")));
const columns=__rt.computed(()=>[({"key":"when","label":__rt.pyCapitalize(__rt.pyKey(data.get(),"per")),"sortable":false}),({"key":"current","label":"This period","align":"right"}),...(compare.get()?[({"key":"previous","label":"Period before","align":"right"})]:[])]);
const rows=__rt.computed(()=>__rt.pyRange(__rt.len(labels.get())).map((i)=>({"when":__rt.pyAt(labels.get(),i),"current":__rt.pyAt(current.get(),i),"previous":__rt.pyAt(__rt.pyKey(data.get(),"previous"),i)})));
const __el1=document.createElement("div");
__el1.className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07]";
const __el2=document.createElement("div");
__el2.className="px-5 pt-5 sm:px-6";
const __el3=document.createElement("h1");
__el3.className="text-base font-semibold tracking-tight text-zinc-950";
const __txt4=document.createTextNode("Revenue");
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("p");
__el5.className="mt-0.5 text-sm text-zinc-500";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=("Orbit store · "+__rt.str(__rt.pyKey(data.get(),"dates")));});
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
__el1.appendChild(__el2);
const __c7=Tabs({tabs:()=>__rt.list(RANGES),selected:()=>picked.get(),on_select:set_picked,content:()=>{
const __el8=document.createElement("div");
__el8.className="flex flex-col";
const __el9=document.createElement("div");
__el9.className="grid grid-cols-2 border-y border-zinc-100 sm:grid-cols-3 sm:divide-x sm:divide-zinc-100";
const __el10=document.createElement("div");
__el10.className="col-span-2 border-b border-zinc-100 px-5 py-4 sm:col-span-1 sm:border-b-0 sm:px-6";
const __el11=document.createElement("p");
__el11.className="text-xs font-medium text-zinc-500";
const __txt12=document.createTextNode("Total");
__el11.appendChild(__txt12);
__el10.appendChild(__el11);
const __el13=document.createElement("div");
__el13.className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1";
const __el14=document.createElement("span");
__el14.className="text-xl font-semibold tracking-tight text-zinc-950 tabular-nums";
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=__rt.str(money(__rt.pySum(current.get())));});
__el14.appendChild(__txt15);
__el13.appendChild(__el14);
const __el16=document.createElement("span");
__rt.effect(()=>__rt.attr(__el16,"class",("inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium "+__rt.str(((moved.get()>=0)?"bg-emerald-50 text-emerald-700":"bg-red-50 text-red-700")))));
const __c17=Icon({name:()=>((moved.get()>=0)?"trending-up":"trending-down"),size:()=>14});
__el16.appendChild(__c17);
const __el18=document.createElement("span");
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=(__rt.pyFormat(moved.get(),"+.1f",false,true)+"%");});
__el18.appendChild(__txt19);
__el16.appendChild(__el18);
__el13.appendChild(__el16);
__el10.appendChild(__el13);
const __el20=document.createElement("p");
__el20.className="mt-0.5 text-xs text-zinc-500";
const __txt21=document.createTextNode("");
__rt.effect(()=>{__txt21.data=("against "+__rt.str(__rt.pyKey(data.get(),"before")));});
__el20.appendChild(__txt21);
__el10.appendChild(__el20);
__el9.appendChild(__el10);
const __c22=Stat({label:()=>("Average a "+__rt.str(__rt.pyKey(data.get(),"per"))),value:()=>money(__rt.pyRound(__rt.pyDiv(__rt.pySum(current.get()),__rt.len(current.get())))),note:()=>("over "+__rt.str(__rt.len(current.get()))+" "+__rt.str(__rt.pyKey(data.get(),"per"))+"s")});
__el9.appendChild(__c22);
const __c23=Stat({label:()=>("Best "+__rt.str(__rt.pyKey(data.get(),"per"))),value:()=>money(__rt.pyMax(current.get())),note:()=>when(data.get(),peak(current.get()))});
__el9.appendChild(__c23);
__el8.appendChild(__el9);
const __el24=document.createElement("div");
__el24.className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-4 sm:px-6";
const __el25=document.createElement("div");
__el25.className="flex flex-wrap items-center gap-x-4 gap-y-1";
const __show26=__rt.when(()=>(!as_table.get()),()=>{
const __c27=Key({label:()=>"This period",dashed:()=>false});
return __c27;
},null);
__el25.appendChild(__show26);
const __show28=__rt.when(()=>(compare.get()&&(!as_table.get())),()=>{
const __c29=Key({label:()=>"Period before",dashed:()=>true});
return __c29;
},null);
__el25.appendChild(__show28);
__el24.appendChild(__el25);
const __c30=Switch({checked:()=>compare.get(),on_change:set_compare,label:()=>"Compare with the period before"});
__el24.appendChild(__c30);
__el8.appendChild(__el24);
const __show31=__rt.when(()=>(!as_table.get()),()=>{
const __el32=document.createElement("div");
__el32.className="px-3 pt-3 pb-2 sm:px-4";
const __show33=__rt.when(()=>(!as_table.get()),()=>{
const __el34=document.createElement("div");
__el34.className="relative h-64";
__el34.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el34,"aria-label",describe(data.get())));
__rt.use(__el34,(element)=>draw_chart(element,labels.get(),current.get(),previous.get(),"line"));
return __el34;
},null);
__el32.appendChild(__show33);
return __el32;
},null);
__el8.appendChild(__show31);
const __show35=__rt.when(()=>as_table.get(),()=>{
const __el36=document.createElement("div");
__el36.className="px-5 pt-4 pb-5 sm:px-6";
const __show37=__rt.when(()=>as_table.get(),()=>{
const __c38=Table({columns:()=>columns.get(),rows:()=>rows.get(),cell:(row,column)=>{
const __build41=()=>{
const __el39=document.createElement("span");
__el39.className="tabular-nums";
const __txt40=document.createTextNode("");
__rt.effect(()=>{__txt40.data=__rt.str(money(__rt.pyAt(row.get(),column.get())));});
__el39.appendChild(__txt40);
return __el39;
};
return()=>((column.get()!=="when")?__build41:null);
},label:()=>("Revenue, "+__rt.str(__rt.pyKey(data.get(),"dates"))),page_size:()=>5});
return __c38;
},null);
__el36.appendChild(__show37);
return __el36;
},null);
__el8.appendChild(__show35);
const __el42=document.createElement("div");
__el42.className="border-t border-zinc-100 px-3 py-2 sm:px-4";
const __c43=Button({label:()=>(as_table.get()?"Show as a chart":"Show as a table"),on_click:()=>set_as_table((!as_table.get())),variant:()=>"ghost",size:()=>"sm"});
__el42.appendChild(__c43);
__el8.appendChild(__el42);
return __el8;
},variant:()=>"pills",className:()=>"mx-5 mt-4 sm:mx-6"});
__el1.appendChild(__c7);
return __el1;
}
return{draw_chart,RANGES,money,change,when,peak,describe,Stat,Key,Revenue};
})();
const __x_draw_chart=__m_app.draw_chart;
const __x_RANGES=__m_app.RANGES;
const __x_money=__m_app.money;
const __x_change=__m_app.change;
const __x_when=__m_app.when;
const __x_peak=__m_app.peak;
const __x_describe=__m_app.describe;
const __x_Stat=__m_app.Stat;
const __x_Key=__m_app.Key;
const __x_Revenue=__m_app.Revenue;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_draw_chart as draw_chart,__x_RANGES as RANGES,__x_money as money,__x_change as change,__x_when as when,__x_peak as peak,__x_describe as describe,__x_Stat as Stat,__x_Key as Key,__x_Revenue as Revenue,__x_mount as mount,__x_signal as signal,__x_effect as effect};
