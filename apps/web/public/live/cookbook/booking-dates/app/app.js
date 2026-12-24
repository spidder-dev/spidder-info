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
function pyAttr(value,name){
if(isRecord(value)&&value[RECORD].fields.includes(name))return value[name];
throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${name}'`);
}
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
if(isRecord(a)&&a[RECORD].compare?.(a,b)!==undefined)return a[RECORD].compare(a,b);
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
function receiver(value,kind,method){
const ok=kind==="str"?typeof value==="string":kind==="set"?isSet(value):isDict(value);
if(!ok){
throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${method}'`);
}
return value;
}
function pyLower(text){
return receiver(text,"str","lower").toLowerCase();
}
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
const DT_MONTH_DAYS=[0,31,28,31,30,31,30,31,31,30,31,30,31];
const DT_DAYS_BEFORE=[-1,0,31,59,90,120,151,181,212,243,273,304,334];
const DT_DAY_NAMES=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const DT_MONTH_NAMES=["","January","February","March","April","May","June","July","August","September","October","November","December"];
const dtLeap=(year)=>year%4===0&&(year%100!==0||year%400===0);
const dtMonthDays=(year,month)=>(month===2&&dtLeap(year)?29:DT_MONTH_DAYS[month]);
const dtPad=(n,width=2)=>String(n).padStart(width,"0");
function dtOrdinal(year,month,day){
const y=year-1;
return y*365+Math.floor(y/4)-Math.floor(y/100)+Math.floor(y/400)+
DT_DAYS_BEFORE[month]+(month>2&&dtLeap(year)?1:0)+day;
}
function dtFromOrdinal(n){
n-=1;
const n400=Math.floor(n/146097);
n%=146097;
const n100=Math.floor(n/36524);
n%=36524;
const n4=Math.floor(n/1461);
n%=1461;
const n1=Math.floor(n/365);
n%=365;
const year=n400*400+1+n100*100+n4*4+n1;
if(n1===4||n100===4)return[year-1,12,31];
const leap=n1===3&&(n4!==24||n100===3);
let month=(n+50)>>5;
let before=DT_DAYS_BEFORE[month]+(month>2&&leap?1:0);
if(before>n){
month-=1;
before-=DT_MONTH_DAYS[month]+(month===2&&leap?1:0);
}
return[year,month,n-before+1];
}
const dtInt=(value)=>integer(value);
function dtCheckDate(year,month,day){
[year,month,day]=[dtInt(year),dtInt(month),dtInt(day)];
if(year<1||year>9999)throw pyError("ValueError",`year must be in 1..9999, not ${year}`);
if(month<1||month>12)throw pyError("ValueError",`month must be in 1..12, not ${month}`);
const last=dtMonthDays(year,month);
if(day<1||day>last){
throw pyError("ValueError",`day ${day} must be in range 1..${last} for month ${month} in year ${year}`);
}
return[year,month,day];
}
function dtClass(name,fields,hooks){
const made=class{};
Object.defineProperty(made,"name",{value:`datetime.${name}`});
made.prototype[RECORD]={fields,short:name,...hooks};
made.prototype[NOT_DICT]="record";
return made;
}
const dtNew=(cls,values)=>Object.freeze(Object.assign(new cls(),values));
function dtRatio(x){
if(Number.isInteger(x))return[BigInt(x),1n];
if(!Number.isFinite(x))throw pyError("ValueError","cannot convert float NaN to integer");
let[mantissa,scale]=[x,1n];
while(!Number.isInteger(mantissa)){
mantissa*=2;
scale*=2n;
}
return[BigInt(mantissa),scale];
}
function dtRound(num,den){
if(den<0n)[num,den]=[-num,-den];
let q=num/den;
let r=num%den;
if(r<0n)[q,r]=[q-1n,r+den];
if(2n*r>den||(2n*r===den&&q%2n!==0n))q+=1n;
return q;
}
function dtDelta(micros){
const days=micros>=0n?micros/86400000000n:-((-micros+86399999999n)/86400000000n);
const rest=Number(micros-days*86400000000n);
if(days>999999999n||days<-999999999n){
throw pyError("OverflowError",`days=${days}; must have magnitude <= 999999999`);
}
return dtNew(DtTimedelta,{days:Number(days),seconds:Math.floor(rest/1000000),microseconds:rest%1000000});
}
const dtMicros=(delta)=>BigInt(delta.days)*86400000000n+BigInt(delta.seconds*1000000+delta.microseconds);
const dtQuotient=(a,b)=>Number(a/b)+Number(a%b)/Number(b);
const isDtDelta=(value)=>value instanceof DtTimedelta;
function pyDtTimedelta(days=0,seconds=0,microseconds=0,milliseconds=0,minutes=0,hours=0,weeks=0){
const parts=[[days,86400000000n,"days"],[seconds,1000000n,"seconds"],[microseconds,1n,"microseconds"],
[milliseconds,1000n,"milliseconds"],[minutes,60000000n,"minutes"],[hours,3600000000n,"hours"],[weeks,604800000000n,"weeks"]];
let[num,den]=[0n,1n];
for(const[value,unit,name]of parts){
if(!isNum(value))throw pyError("TypeError",`unsupported type for timedelta ${name} component: ${typeOf(value)}`);
const[n,d]=dtRatio(Number(value));
[num,den]=[num*d+n*unit*den,den*d];
}
return dtDelta(dtRound(num,den));
}
function dtDeltaText(delta,forStr){
if(!forStr){
const shown=[["days",delta.days],["seconds",delta.seconds],["microseconds",delta.microseconds]]
.filter(([,value])=>value).map(([name,value])=>`${name}=${value}`);
return`datetime.timedelta(${shown.join(", ") || "0"})`;
}
const clock=`${Math.floor(delta.seconds / 3600)}:${dtPad(Math.floor(delta.seconds / 60) % 60)}:${dtPad(delta.seconds % 60)}`;
const fraction=delta.microseconds?"."+dtPad(delta.microseconds,6):"";
const days=delta.days?`${delta.days} day${Math.abs(delta.days) === 1 ? "" : "s"}, `:"";
return days+clock+fraction;
}
function dtDeltaOperate(symbol,delta,other,reflected){
const micros=dtMicros(delta);
const zero=()=>pyError("ZeroDivisionError","division by zero");
if(symbol==="neg")return dtDelta(-micros);
if(symbol==="abs")return micros<0n?dtDelta(-micros):delta;
if(isDtDelta(other)){
const theirs=dtMicros(other);
const[a,b]=reflected?[theirs,micros]:[micros,theirs];
if(symbol==="+")return dtDelta(a+b);
if(symbol==="-")return dtDelta(a-b);
if(b===0n&&(symbol==="/"||symbol==="//"||symbol==="%"))throw zero();
if(symbol==="/")return dtQuotient(a,b);
if(symbol==="//")return Number(a/b-(a%b!==0n&&(a<0n)!==(b<0n)?1n:0n));
if(symbol==="%")return dtDelta(((a%b)+b)%b);
return undefined;
}
if(symbol==="*"&&(typeof other==="string"||Array.isArray(other))){
throw pyError("TypeError",`can't multiply sequence by non-int of type 'datetime.timedelta'`);
}
if(!isNum(other))return undefined;
if(symbol==="*"){
const[n,d]=dtRatio(Number(other));
return dtDelta(dtRound(micros*n,d));
}
if(reflected)return undefined;
if(symbol==="/"||(symbol==="//"&&isInt(other))){
if(Number(other)===0)throw zero();
const[n,d]=dtRatio(Number(other));
if(symbol==="/")return dtDelta(dtRound(micros*d,n));
const q=micros/n;
return dtDelta(q-(micros%n!==0n&&(micros<0n)!==(n<0n)?1n:0n));
}
return undefined;
}
const DtTimedelta=dtClass("timedelta",["days","seconds","microseconds"],{
text:dtDeltaText,
bool:(delta)=>Boolean(delta.days||delta.seconds||delta.microseconds),
compare:(a,b)=>(isDtDelta(b)?Number(dtMicros(a)-dtMicros(b)):undefined),
hash:(delta)=>String(dtMicros(delta)),
operate:dtDeltaOperate,
format:(delta,spec)=>(spec===""?dtDeltaText(delta,true):undefined),
methods:{
},
});
function dtOffsetText(micros,colon=":",utcName=false){
if(utcName&&micros===0)return"UTC";
const sign=micros<0?"-":"+";
let rest=Math.abs(micros);
const hours=Math.floor(rest/3600e6);
rest-=hours*3600e6;
const minutes=Math.floor(rest/60e6);
rest-=minutes*60e6;
const seconds=Math.floor(rest/1e6);
const fraction=rest-seconds*1e6;
let text=sign+dtPad(hours)+colon+dtPad(minutes);
if(seconds||fraction)text+=colon+dtPad(seconds);
if(fraction)text+="."+dtPad(fraction,6);
return(utcName?"UTC":"")+text;
}
const isDtDate=(value)=>value instanceof DtDate;
const dtDayOf=(value)=>dtOrdinal(value.year,value.month,value.day);
function dtDateFrom(ordinal){
if(ordinal<1||ordinal>3652059)throw pyError("OverflowError","date value out of range");
const[year,month,day]=dtFromOrdinal(ordinal);
return dtNew(DtDate,{year,month,day});
}
const dtDateText=(value)=>`${dtPad(value.year, 4)}-${dtPad(value.month)}-${dtPad(value.day)}`;
function dtIso(value){
let year=value.year;
const firstMonday=(y)=>{
const first=dtOrdinal(y,1,1);
const weekday=(first+6)%7;
let monday=first-weekday;
if(weekday>3)monday+=7;
return monday;
};
const today=dtDayOf(value);
let week1=firstMonday(year);
let[week,day]=[Math.floor((today-week1)/7),(today-week1)%7];
if(today<week1){
year-=1;
week1=firstMonday(year);
[week,day]=[Math.floor((today-week1)/7),(today-week1)%7];
}else if(week>=52&&today>=firstMonday(year+1)){
year+=1;
week=0;
}
return[year,week+1,((today+6)%7)+1];
}
function dtStrftime(value,format){
if(typeof format!=="string")throw pyError("TypeError",`strftime() argument 1 must be str, not ${typeOf(format)}`);
const type=value[RECORD].short;
const date=type==="time"?{year:1900,month:1,day:1}:value;
const clock=type==="date"?{hour:0,minute:0,second:0,microsecond:0,tzinfo:null}:value;
const ordinal=dtOrdinal(date.year,date.month,date.day);
const weekday=(ordinal+6)%7;
const yday=ordinal-dtOrdinal(date.year,1,1);
const hour12=clock.hour%12||12;
const iso=()=>dtIso(date);
const offset=clock.tzinfo?clock[RECORD].offsetOf(clock):null;
const codes={
a:()=>DT_DAY_NAMES[weekday].slice(0,3),
A:()=>DT_DAY_NAMES[weekday],
w:()=>String((weekday+1)%7),
u:()=>String(weekday+1),
d:()=>dtPad(date.day),
e:()=>String(date.day).padStart(2," "),
b:()=>DT_MONTH_NAMES[date.month].slice(0,3),
h:()=>DT_MONTH_NAMES[date.month].slice(0,3),
B:()=>DT_MONTH_NAMES[date.month],
m:()=>dtPad(date.month),
y:()=>dtPad(date.year%100),
Y:()=>dtPad(date.year,4),
C:()=>dtPad(Math.floor(date.year/100)),
G:()=>dtPad(iso()[0],4),
g:()=>dtPad(iso()[0]%100),
V:()=>dtPad(iso()[1]),
j:()=>dtPad(yday+1,3),
U:()=>dtPad(Math.floor((yday+7-((weekday+1)%7))/7)),
W:()=>dtPad(Math.floor((yday+7-weekday)/7)),
H:()=>dtPad(clock.hour),
k:()=>String(clock.hour).padStart(2," "),
I:()=>dtPad(hour12),
l:()=>String(hour12).padStart(2," "),
p:()=>(clock.hour<12?"AM":"PM"),
M:()=>dtPad(clock.minute),
S:()=>dtPad(clock.second),
f:()=>dtPad(clock.microsecond,6),
z:()=>(offset===null?"":dtOffsetText(offset,"")),
Z:()=>(clock.tzinfo?clock[RECORD].nameOf(clock)??"":""),
c:()=>run("%a %b %e %H:%M:%S ")+date.year,
x:()=>run("%m/%d/%y"),
D:()=>run("%m/%d/%y"),
X:()=>run("%H:%M:%S"),
T:()=>run("%H:%M:%S"),
F:()=>run("%Y-%m-%d"),
R:()=>run("%H:%M"),
r:()=>run("%I:%M:%S %p"),
n:()=>"\n",
t:()=>"\t",
"%":()=>"%",
};
const run=(text)=>
text.replace(/%(:z|.)/gs,(whole,code)=>
code===":z"?(offset===null?"":dtOffsetText(offset)):Object.hasOwn(codes,code)?codes[code]():whole,
);
return run(format);
}
function dtArgs(name,args,named,params){
if(args.length>params.length){
throw pyError("TypeError",`${name}() takes at most ${params.length} argument${params.length === 1 ? "" : "s"} (${args.length} given)`);
}
return params.map(([param,fallback],i)=>{
if(i<args.length){
if(Object.hasOwn(named,param))throw pyError("TypeError",`argument for ${name}() given by name ('${param}') and position (${i + 1})`);
return args[i];
}
if(Object.hasOwn(named,param))return named[param];
if(fallback===undefined)throw pyError("TypeError",`${name}() missing required argument '${param}' (pos ${i + 1})`);
return fallback;
});
}
const DT_DATE_FIELDS=["year","month","day"];
const DtDate=dtClass("date",DT_DATE_FIELDS,{
text:(value,forStr)=>(forStr?dtDateText(value):`datetime.date(${value.year}, ${value.month}, ${value.day})`),
compare:(a,b)=>(isDtDate(b)?dtDayOf(a)-dtDayOf(b):undefined),
hash:(value)=>"d"+dtDayOf(value),
operate:(symbol,value,other,reflected)=>{
if(isDtDelta(other)&&(symbol==="+"||(symbol==="-"&&!reflected))){
return dtDateFrom(dtDayOf(value)+(symbol==="+"?other.days:-other.days));
}
if(symbol==="-"&&isDtDate(other)&&!reflected)return pyDtTimedelta(dtDayOf(value)-dtDayOf(other));
return undefined;
},
format:(value,spec)=>(spec===""?dtDateText(value):dtStrftime(value,spec)),
methods:{
isoformat:(value,args,named)=>(dtArgs("isoformat",args,named,[]),dtDateText(value)),
weekday:(value)=>(dtDayOf(value)+6)%7,
},
});
function pyDtDate(year,month,day){
[year,month,day]=dtCheckDate(year,month,day);
return dtNew(DtDate,{year,month,day});
}
function pyDtToday(){
const at=new Date(Date.now());
return pyDtDate(at.getFullYear(),at.getMonth()+1,at.getDate());
}
function pyDtDateFromisoformat(text){
if(typeof text!=="string")throw pyError("TypeError",`fromisoformat: argument must be str`);
return dtIsoDate(text)??dtBadIso(text);
}
const dtBadIso=(text)=>{
throw pyError("ValueError",`Invalid isoformat string: ${repr(text)}`);
};
function dtIsoDate(text){
let found=/^(\d{4})-?W(\d\d)(?:-?([1-7]))?$/.exec(text);
if(found){
const[year,week,day]=[Number(found[1]),Number(found[2]),Number(found[3]??1)];
const first=dtOrdinal(year,1,1);
const weekday=(first+6)%7;
const monday=first-weekday+(weekday>3?7:0);
const lastWeek=dtIso({year,month:12,day:28})[1];
if(week<1||week>lastWeek)throw pyError("ValueError",`Invalid week: ${week}`);
return dtDateFrom(monday+(week-1)*7+day-1);
}
found=/^(\d{4})-(\d\d)-(\d\d)$/.exec(text)??/^(\d{4})(\d\d)(\d\d)$/.exec(text);
return found?pyDtDate(Number(found[1]),Number(found[2]),Number(found[3])):null;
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
return{truthy,pyMethod,pyMod,pyAdd,pyDtDateFromisoformat,pySub,pyDtTimedelta,pyRange,pyAttr,pyFloordiv,pyDtDate,pyMin,str,pyAt,pyInt,pySlice,effect,attr,mergeClasses,pyGet,when,each,uniqueId,computed,pyDtToday,signal,eq,focus,pyLower,pyMul,widgetKeys,value,contains,tuple,pyFormat,and,len,pyMax,pyPosition,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const _WEEKDAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const _MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
function _calendar_back(day,monday_first){
return(__rt.truthy(monday_first)?__rt.pyMethod(day,"weekday",[],({})):__rt.pyMod(__rt.pyAdd(__rt.pyMethod(day,"weekday",[],({})),1),7));
}
function _calendar_days(month,monday_first){
let first,start;
first=__rt.pyDtDateFromisoformat(month);
start=__rt.pySub(first,__rt.pyDtTimedelta(_calendar_back(first,monday_first),0,0,0,0,0,0));
return __rt.pyRange(42).map((i)=>__rt.pyMethod(__rt.pyAdd(start,__rt.pyDtTimedelta(i,0,0,0,0,0,0)),"isoformat",[],({})));
}
function _calendar_move(day,days){
return __rt.pyMethod(__rt.pyAdd(__rt.pyDtDateFromisoformat(day),__rt.pyDtTimedelta(days,0,0,0,0,0,0)),"isoformat",[],({}));
}
function _calendar_move_months(day,months){
let d,index,year,month,following,length;
d=__rt.pyDtDateFromisoformat(day);
index=__rt.pyAdd(__rt.pySub(__rt.pyAttr(d,"month"),1),months);
year=__rt.pyAdd(__rt.pyAttr(d,"year"),__rt.pyFloordiv(index,12));
month=__rt.pyAdd(__rt.pyMod(index,12),1);
following=((month===12)?__rt.pyDtDate(__rt.pyAdd(year,1),1,1):__rt.pyDtDate(year,__rt.pyAdd(month,1),1));
length=__rt.pyAttr(__rt.pySub(following,__rt.pyDtDate(year,month,1)),"days");
return __rt.pyMethod(__rt.pyDtDate(year,month,__rt.pyMin(__rt.pyAttr(d,"day"),length)),"isoformat",[],({}));
}
function _calendar_week_edge(day,monday_first,end){
let d,start;
d=__rt.pyDtDateFromisoformat(day);
start=__rt.pySub(d,__rt.pyDtTimedelta(_calendar_back(d,monday_first),0,0,0,0,0,0));
return __rt.pyMethod(__rt.pyAdd(start,__rt.pyDtTimedelta((__rt.truthy(end)?6:0),0,0,0,0,0,0)),"isoformat",[],({}));
}
function _calendar_target(day,key,monday_first){
if((key==="ArrowRight")){
return _calendar_move(day,1);
}
if((key==="ArrowLeft")){
return _calendar_move(day,-1);
}
if((key==="ArrowDown")){
return _calendar_move(day,7);
}
if((key==="ArrowUp")){
return _calendar_move(day,-7);
}
if((key==="Home")){
return _calendar_week_edge(day,monday_first,false);
}
if((key==="End")){
return _calendar_week_edge(day,monday_first,true);
}
if((key==="PageUp")){
return _calendar_move_months(day,-1);
}
if((key==="PageDown")){
return _calendar_move_months(day,1);
}
return"";
}
function _calendar_title(month){
return(__rt.str(__rt.pyAt(_MONTHS,__rt.pySub(__rt.pyInt(__rt.pySlice(month,5,7,null)),1)))+" "+__rt.str(__rt.pySlice(month,null,4,null)));
}
function _calendar_short(day){
return(__rt.str(__rt.pyInt(__rt.pySlice(day,8,null,null)))+" "+__rt.str(__rt.pySlice(__rt.pyAt(_MONTHS,__rt.pySub(__rt.pyInt(__rt.pySlice(day,5,7,null)),1)),null,3,null))+" "+__rt.str(__rt.pySlice(day,null,4,null)));
}
function _calendar_long(day){
let weekday;
weekday=__rt.pyAt(_WEEKDAYS,__rt.pyMethod(__rt.pyDtDateFromisoformat(day),"weekday",[],({})));
return(__rt.str(weekday)+", "+__rt.str(__rt.pyInt(__rt.pySlice(day,8,null,null)))+" "+__rt.str(__rt.pyAt(_MONTHS,__rt.pySub(__rt.pyInt(__rt.pySlice(day,5,7,null)),1)))+" "+__rt.str(__rt.pySlice(day,null,4,null)));
}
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
function DatePicker(__props={}){
const value=__props.value;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const placeholder=__props.placeholder??(()=>"Pick a date");
const min=__props.min??(()=>"");
const max=__props.max??(()=>"");
const monday_first=__props.monday_first??(()=>false);
const variant=__props.variant??(()=>"popover");
const className=__props.className??(()=>"");
const calendar=__rt.uniqueId("calendar");
const popover=__rt.computed(()=>(variant()==="popover"));
const today=__rt.computed(()=>__rt.pyMethod(__rt.pyDtToday(),"isoformat",[],({})));
const start=__rt.computed(()=>(value()?value():today.get()));
const open=__rt.signal(false);
const set_open=(v)=>open.set(v);
const month=__rt.signal((__rt.str(__rt.pySlice(start.get(),null,8,null))+"01"));
const set_month=(v)=>month.set(v);
const focused=__rt.signal(start.get());
const set_focused=(v)=>focused.set(v);
const armed=__rt.signal(false);
const set_armed=(v)=>armed.set(v);
const days=__rt.computed(()=>_calendar_days(month.get(),monday_first()));
const reach=__rt.computed(()=>(__rt.eq(__rt.pySlice(focused.get(),null,7,null),__rt.pySlice(month.get(),null,7,null))?focused.get():month.get()));
const names=__rt.computed(()=>(monday_first()?_WEEKDAYS:[...__rt.pySlice(_WEEKDAYS,6,null,null),...__rt.pySlice(_WEEKDAYS,null,6,null)]));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("relative flex w-fit flex-col gap-1.5",className())));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("span");
__el3.className="text-sm font-medium text-zinc-800 dark:text-zinc-200";
__rt.attr(__el3,"id",(__rt.str(calendar)+"-label"));
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __show5=__rt.when(()=>popover.get(),()=>{
const __el6=document.createElement("button");
__rt.attr(__el6,"class",("flex h-10 w-64 items-center gap-2.5 rounded-lg bg-white dark:bg-zinc-900 px-3 text-left text-sm shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-zinc-950/12 dark:ring-white/[0.17] ring-inset transition hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] forced-colors:border "+__rt.str(ACCENT_RING)));
__rt.attr(__el6,"id",(__rt.str(calendar)+"-trigger"));
__el6.setAttribute("type","button");
__el6.setAttribute("aria-haspopup","dialog");
__rt.effect(()=>__rt.attr(__el6,"aria-expanded",(open.get()?"true":"false")));
__rt.effect(()=>__rt.attr(__el6,"aria-labelledby",(label()?(__rt.str(calendar)+"-label "+__rt.str(calendar)+"-trigger"):null)));
__el6.addEventListener("click",()=>(set_month((__rt.str(__rt.pySlice(start.get(),null,8,null))+"01")),set_focused(start.get()),set_open((!open.get())),__rt.focus((__rt.str(calendar)+"-"+__rt.str(start.get())))));
const __el7=document.createElement("span");
__el7.className="text-zinc-400 dark:text-zinc-500";
const __c8=Icon({name:()=>"calendar",size:()=>"sm"});
__el7.appendChild(__c8);
__el6.appendChild(__el7);
const __el9=document.createElement("span");
__rt.effect(()=>__rt.attr(__el9,"class",(value()?"text-zinc-950 dark:text-zinc-50":"text-zinc-500 dark:text-zinc-400")));
const __show10=__rt.when(()=>value(),()=>{
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(_calendar_short(value()));});
return __txt11;
},()=>{
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(placeholder());});
return __txt12;
});
__el9.appendChild(__show10);
__el6.appendChild(__el9);
return __el6;
},null);
__el1.appendChild(__show5);
const __show13=__rt.when(()=>(popover.get()&&open.get()),()=>{
const __el14=document.createElement("div");
__el14.className="fixed inset-0 z-40";
__el14.addEventListener("click",()=>set_open(false));
return __el14;
},null);
__el1.appendChild(__show13);
const __show15=__rt.when(()=>(open.get()||(!popover.get())),()=>{
const __el16=document.createElement("div");
__rt.effect(()=>__rt.attr(__el16,"class",("flex w-fit flex-col gap-3 rounded-2xl p-3 forced-colors:border "+__rt.str((popover.get()?"absolute top-full left-0 z-50 mt-2 bg-white/95 dark:bg-zinc-900/95 ring-1 ring-zinc-950/[0.08] dark:ring-white/[0.11] backdrop-blur-xl shadow-[0_2px_6px_rgb(24_24_27/0.05),0_16px_40px_-12px_rgb(24_24_27/0.25)] transition duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] starting:-translate-y-1 starting:scale-95 starting:opacity-0 origin-top-left motion-reduce:transition-none":SURFACE)))));
__rt.effect(()=>__rt.attr(__el16,"role",(popover.get()?"dialog":"group")));
__rt.effect(()=>__rt.attr(__el16,"aria-label",("Choose "+__rt.str((label()?__rt.pyLower(label()):"a date")))));
const __el17=document.createElement("div");
__el17.className="flex items-center justify-between gap-2 px-1";
const __el18=document.createElement("button");
__rt.attr(__el18,"class",("grid size-8 place-items-center rounded-lg text-zinc-500 dark:text-zinc-400 transition hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-zinc-100 "+__rt.str(ACCENT_RING)));
__el18.setAttribute("type","button");
__el18.setAttribute("aria-label","Previous month");
__el18.addEventListener("click",()=>set_month(_calendar_move_months(month.get(),-1)));
const __c19=Icon({name:()=>"chevron-left",size:()=>"sm"});
__el18.appendChild(__c19);
__el17.appendChild(__el18);
const __el20=document.createElement("span");
__el20.className="text-sm font-semibold text-zinc-950 dark:text-zinc-50";
__rt.attr(__el20,"id",(__rt.str(calendar)+"-title"));
__el20.setAttribute("aria-live","polite");
const __txt21=document.createTextNode("");
__rt.effect(()=>{__txt21.data=__rt.str(_calendar_title(month.get()));});
__el20.appendChild(__txt21);
__el17.appendChild(__el20);
const __el22=document.createElement("button");
__rt.attr(__el22,"class",("grid size-8 place-items-center rounded-lg text-zinc-500 dark:text-zinc-400 transition hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-zinc-100 "+__rt.str(ACCENT_RING)));
__el22.setAttribute("type","button");
__el22.setAttribute("aria-label","Next month");
__el22.addEventListener("click",()=>set_month(_calendar_move_months(month.get(),1)));
const __c23=Icon({name:()=>"chevron-right",size:()=>"sm"});
__el22.appendChild(__c23);
__el17.appendChild(__el22);
__el16.appendChild(__el17);
const __el24=document.createElement("div");
__el24.className="flex flex-col gap-1";
__el24.setAttribute("role","grid");
__rt.attr(__el24,"aria-labelledby",(__rt.str(calendar)+"-title"));
const __el25=document.createElement("div");
__el25.className="grid grid-cols-7";
__el25.setAttribute("role","row");
const __list26=__rt.each(()=>names.get(),null,(name)=>{
const __el27=document.createElement("div");
__el27.className="grid h-8 place-items-center text-[11px] font-medium text-zinc-500 dark:text-zinc-400";
__el27.setAttribute("role","columnheader");
__rt.effect(()=>__rt.attr(__el27,"aria-label",name.get()));
const __el28=document.createElement("span");
const __txt29=document.createTextNode("");
__rt.effect(()=>{__txt29.data=__rt.str(__rt.pySlice(name.get(),null,2,null));});
__el28.appendChild(__txt29);
__el27.appendChild(__el28);
return __el27;
});
__el25.appendChild(__list26);
__el24.appendChild(__el25);
const __list30=__rt.each(()=>__rt.pyRange(6),null,(row)=>{
const __el31=document.createElement("div");
__el31.className="grid grid-cols-7 gap-y-1";
__el31.setAttribute("role","row");
const __list32=__rt.each(()=>__rt.pySlice(days.get(),__rt.pyMul(row.get(),7),(__rt.pyMul(row.get(),7)+7),null),(day)=>day,(day)=>{
const __el33=document.createElement("div");
__rt.effect(()=>__rt.attr(__el33,"class",("relative grid size-9 place-items-center rounded-lg max-[22rem]:size-8 text-sm tabular-nums transition duration-100 select-none motion-reduce:transition-none "+__rt.str(ACCENT_RING)+__rt.str((((min()&&(day.get()<min()))||(max()&&(day.get()>max())))?" cursor-not-allowed text-zinc-300 line-through":(__rt.eq(day.get(),value())?" cursor-pointer bg-accent bg-linear-to-b from-white/15 to-transparent font-semibold text-accent-contrast shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]":(" cursor-pointer hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] "+__rt.str((__rt.eq(__rt.pySlice(day.get(),null,7,null),__rt.pySlice(month.get(),null,7,null))?"text-zinc-950 dark:text-zinc-50":"text-zinc-500 dark:text-zinc-400"))+__rt.str((__rt.eq(day.get(),today.get())?" font-semibold":"")))))))));
__rt.effect(()=>__rt.attr(__el33,"id",(__rt.str(calendar)+"-"+__rt.str(day.get()))));
__el33.setAttribute("role","gridcell");
__rt.effect(()=>__rt.attr(__el33,"tabindex",(__rt.eq(day.get(),reach.get())?"0":"-1")));
__rt.effect(()=>__rt.attr(__el33,"aria-label",_calendar_long(day.get())));
__rt.effect(()=>__rt.attr(__el33,"aria-selected",(__rt.eq(day.get(),value())?"true":"false")));
__rt.effect(()=>__rt.attr(__el33,"aria-current",(__rt.eq(day.get(),today.get())?"date":null)));
__rt.effect(()=>__rt.attr(__el33,"aria-disabled",(((min()&&(day.get()<min()))||(max()&&(day.get()>max())))?"true":null)));
__el33.addEventListener("click",()=>((!((min()&&(day.get()<min()))||(max()&&(day.get()>max()))))?(set_focused(day.get()),on_change(day.get()),set_open(false),__rt.focus((popover.get()?(__rt.str(calendar)+"-trigger"):(__rt.str(calendar)+"-"+__rt.str(day.get()))))):undefined));
__el33.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);(__rt.truthy(_calendar_target(day.get(),key,monday_first()))?(set_focused(_calendar_target(day.get(),key,monday_first())),set_month((__rt.str(__rt.pySlice(_calendar_target(day.get(),key,monday_first()),null,8,null))+"01")),__rt.focus((__rt.str(calendar)+"-"+__rt.str(_calendar_target(day.get(),key,monday_first()))))):(((key==="Enter")||(key===" "))?set_armed(true):(((key==="Escape")&&popover.get())?(set_open(false),__rt.focus((__rt.str(calendar)+"-trigger"))):undefined)));});
__el33.addEventListener("keyup",(__e)=>{const key=__rt.value(__e);((((key==="Enter")||(key===" "))&&armed.get()&&(!((min()&&(day.get()<min()))||(max()&&(day.get()>max())))))?(set_armed(false),set_focused(day.get()),on_change(day.get()),set_open(false),__rt.focus((popover.get()?(__rt.str(calendar)+"-trigger"):(__rt.str(calendar)+"-"+__rt.str(day.get()))))):undefined);});
const __el34=document.createElement("span");
__el34.setAttribute("aria-hidden","true");
const __txt35=document.createTextNode("");
__rt.effect(()=>{__txt35.data=__rt.str(__rt.pyInt(__rt.pySlice(day.get(),8,null,null)));});
__el34.appendChild(__txt35);
__el33.appendChild(__el34);
const __show36=__rt.when(()=>__rt.eq(day.get(),today.get()),()=>{
const __el37=document.createElement("span");
__rt.effect(()=>__rt.attr(__el37,"class",("absolute bottom-1 size-1 rounded-full "+__rt.str((__rt.eq(day.get(),value())?"bg-accent-contrast":"bg-accent")))));
__el37.setAttribute("aria-hidden","true");
return __el37;
},null);
__el33.appendChild(__show36);
return __el33;
});
__el31.appendChild(__list32);
return __el31;
});
__el24.appendChild(__list30);
__el16.appendChild(__el24);
return __el16;
},null);
__el1.appendChild(__show15);
return __el1;
}
return{ACCENT_RING,SURFACE,ICONS,_WEEKDAYS,_MONTHS,_calendar_back,_calendar_days,_calendar_move,_calendar_move_months,_calendar_week_edge,_calendar_target,_calendar_title,_calendar_short,_calendar_long,Icon,Spinner,Button,Alert,DatePicker};
})();
const __m_app=(()=>{
const Alert=__m_spidder_ui.Alert;
const Button=__m_spidder_ui.Button;
const DatePicker=__m_spidder_ui.DatePicker;
const Icon=__m_spidder_ui.Icon;
const WEEKNIGHT=185;
const WEEKEND=225;
const CLEANING=60;
const MIN_NIGHTS=2;
const MAX_NIGHTS=14;
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function plus(day,days){
return __rt.pyMethod(__rt.pyAdd(__rt.pyDtDateFromisoformat(day),__rt.pyDtTimedelta(days,0,0,0,0,0,0)),"isoformat",[],({}));
}
function nights_between(start,end){
return __rt.pyAttr(__rt.pySub(__rt.pyDtDateFromisoformat(end),__rt.pyDtDateFromisoformat(start)),"days");
}
function short(day){
return(__rt.str(__rt.pyAt(DAYS,__rt.pyMethod(__rt.pyDtDateFromisoformat(day),"weekday",[],({}))))+" "+__rt.str(__rt.pyInt(__rt.pySlice(day,8,null,null)))+" "+__rt.str(__rt.pyAt(MONTHS,__rt.pySub(__rt.pyInt(__rt.pySlice(day,5,7,null)),1))));
}
function is_weekend(night){
return __rt.contains(__rt.tuple([4,5]),__rt.pyMethod(__rt.pyDtDateFromisoformat(night),"weekday",[],({})));
}
function dollars(amount){
return("$"+__rt.pyFormat(amount,",",false));
}
function Line(__props={}){
const label=__props.label;
const amount=__props.amount;
const strong=__props.strong??(()=>false);
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex items-baseline justify-between gap-4 "+__rt.str((strong()?"text-base font-semibold text-zinc-950 dark:text-zinc-50":"text-sm text-zinc-600 dark:text-zinc-400")))));
const __el2=document.createElement("span");
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(label());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="tabular-nums";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(amount());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function Booking(){
const today=__rt.computed(()=>__rt.pyMethod(__rt.pyDtToday(),"isoformat",[],({})));
const taken=__rt.computed(()=>[plus(today.get(),12),plus(today.get(),13)]);
const check_in=__rt.signal(plus(today.get(),7));
const set_check_in=(v)=>check_in.set(v);
const check_out=__rt.signal(plus(today.get(),10));
const set_check_out=(v)=>check_out.set(v);
const moved=__rt.signal("");
const set_moved=(v)=>moved.set(v);
const booked=__rt.signal(false);
const set_booked=(v)=>booked.set(v);
const nights=__rt.computed(()=>(__rt.truthy(__rt.and(check_in.get(),()=>check_out.get()))?nights_between(check_in.get(),check_out.get()):0));
const stay=__rt.computed(()=>__rt.pyRange(nights.get()).map((n)=>plus(check_in.get(),n)));
const weekends=__rt.computed(()=>__rt.len(stay.get().filter((night)=>__rt.truthy(is_weekend(night)))));
const clash=__rt.computed(()=>stay.get().filter((night)=>__rt.contains(taken.get(),night)));
const total=__rt.computed(()=>(__rt.pyMul(__rt.pySub(nights.get(),weekends.get()),WEEKNIGHT)+__rt.pyMul(weekends.get(),WEEKEND)+CLEANING));
function pick_check_in(day){
let keep;
set_check_in(day);
if(__rt.truthy(__rt.and(check_out.get(),()=>(!((MIN_NIGHTS<=nights_between(day,check_out.get()))&&(nights_between(day,check_out.get())<=MAX_NIGHTS)))))){
keep=__rt.pyMin(__rt.pyMax(nights.get(),MIN_NIGHTS),MAX_NIGHTS);
set_check_out(plus(day,keep));
set_moved(("Check-out moved to "+__rt.str(short(plus(day,keep)))+", to keep your "+__rt.str(keep)+" nights."));
}else{
set_moved("");
}
return null;
}
function pick_check_out(day){
set_check_out(day);
set_moved("");
return null;
}
const __el1=document.createElement("div");
__el1.className="grid w-full max-w-3xl rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10 md:grid-cols-[1fr_20rem]";
const __el2=document.createElement("div");
__el2.className="flex flex-col gap-4 p-5 sm:p-6";
const __el3=document.createElement("div");
__el3.className="flex h-32 items-end gap-2 rounded-xl bg-[#dfe4d8] p-3 md:h-40";
__el3.setAttribute("aria-hidden","true");
const __el4=document.createElement("span");
__el4.className="h-14 w-20 rounded-lg bg-[#b9c4ad] md:h-20";
__el3.appendChild(__el4);
const __el5=document.createElement("span");
__el5.className="h-9 w-12 rounded-lg bg-[#c9b79c] md:h-12";
__el3.appendChild(__el5);
__el2.appendChild(__el3);
const __el6=document.createElement("div");
const __el7=document.createElement("h1");
__el7.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt8=document.createTextNode("Fernhill Cabin");
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("p");
__el9.className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400";
const __txt10=document.createTextNode("Windermere, Lake District · Sleeps 4");
__el9.appendChild(__txt10);
__el6.appendChild(__el9);
__el2.appendChild(__el6);
const __el11=document.createElement("p");
__el11.className="text-sm leading-6 text-zinc-600 dark:text-zinc-400";
const __txt12=document.createTextNode("A timber cabin above the lake, with a wood stove, a deck facing west and a footpath down to the water.");
__el11.appendChild(__txt12);
__el2.appendChild(__el11);
const __el13=document.createElement("ul");
__el13.className="flex flex-col gap-2 text-sm text-zinc-600 dark:text-zinc-400";
const __el14=document.createElement("li");
__el14.className="flex items-center gap-2";
const __el15=document.createElement("span");
__el15.className="text-zinc-400 dark:text-zinc-500";
const __c16=Icon({name:()=>"clock",size:()=>"sm"});
__el15.appendChild(__c16);
__el14.appendChild(__el15);
const __el17=document.createElement("span");
const __txt18=document.createTextNode("Check-in from 3 pm, check-out by 10 am");
__el17.appendChild(__txt18);
__el14.appendChild(__el17);
__el13.appendChild(__el14);
const __el19=document.createElement("li");
__el19.className="flex items-center gap-2";
const __el20=document.createElement("span");
__el20.className="text-zinc-400 dark:text-zinc-500";
const __c21=Icon({name:()=>"calendar",size:()=>"sm"});
__el20.appendChild(__c21);
__el19.appendChild(__el20);
const __el22=document.createElement("span");
const __txt23=document.createTextNode((__rt.str(MIN_NIGHTS)+" to "+__rt.str(MAX_NIGHTS)+" nights"));
__el22.appendChild(__txt23);
__el19.appendChild(__el22);
__el13.appendChild(__el19);
const __el24=document.createElement("li");
__el24.className="flex items-center gap-2";
const __el25=document.createElement("span");
__el25.className="text-zinc-400 dark:text-zinc-500";
const __c26=Icon({name:()=>"info",size:()=>"sm"});
__el25.appendChild(__c26);
__el24.appendChild(__el25);
const __el27=document.createElement("span");
const __txt28=document.createTextNode("");
__rt.effect(()=>{__txt28.data=("Booked on the nights of "+__rt.str(short(__rt.pyPosition(taken.get(),0)))+" and "+__rt.str(short(__rt.pyPosition(taken.get(),1))));});
__el27.appendChild(__txt28);
__el24.appendChild(__el27);
__el13.appendChild(__el24);
__el2.appendChild(__el13);
__el1.appendChild(__el2);
const __el29=document.createElement("div");
__el29.className="flex flex-col gap-5 border-t border-zinc-100 dark:border-zinc-800 p-5 sm:p-6 md:border-t-0 md:border-l";
const __el30=document.createElement("h2");
__el30.className="text-sm text-zinc-500 dark:text-zinc-400";
const __el31=document.createElement("span");
__el31.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt32=document.createTextNode(__rt.str(dollars(WEEKNIGHT)));
__el31.appendChild(__txt32);
__el30.appendChild(__el31);
const __el33=document.createElement("span");
const __txt34=document.createTextNode(" a night");
__el33.appendChild(__txt34);
__el30.appendChild(__el33);
__el29.appendChild(__el30);
const __show35=__rt.when(()=>booked.get(),()=>{
const __el36=document.createElement("div");
__el36.className="flex flex-col items-start gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-200";
__el36.setAttribute("role","status");
const __el37=document.createElement("span");
__el37.className="flex items-center gap-2 font-medium";
const __c38=Icon({name:()=>"check",size:()=>"sm"});
__el37.appendChild(__c38);
const __el39=document.createElement("span");
const __txt40=document.createTextNode("You're booked");
__el39.appendChild(__txt40);
__el37.appendChild(__el39);
__el36.appendChild(__el37);
const __el41=document.createElement("p");
const __txt42=document.createTextNode("");
__rt.effect(()=>{__txt42.data=(__rt.str(short(check_in.get()))+" to "+__rt.str(short(check_out.get()))+", "+__rt.str(nights.get())+" nights, "+__rt.str(dollars(total.get()))+".");});
__el41.appendChild(__txt42);
__el36.appendChild(__el41);
const __c43=Button({label:()=>"Book other dates",on_click:()=>set_booked(false),variant:()=>"secondary",size:()=>"sm"});
__el36.appendChild(__c43);
return __el36;
},()=>{
const __el44=document.createElement("div");
__el44.className="flex flex-col gap-5";
const __el45=document.createElement("div");
__el45.className="flex flex-col gap-4";
const __c46=DatePicker({value:()=>check_in.get(),on_change:pick_check_in,label:()=>"Check-in",min:()=>today.get(),max:()=>plus(today.get(),365),monday_first:()=>true});
__el45.appendChild(__c46);
const __c47=DatePicker({value:()=>check_out.get(),on_change:pick_check_out,label:()=>"Check-out",min:()=>plus(check_in.get(),MIN_NIGHTS),max:()=>plus(check_in.get(),MAX_NIGHTS),monday_first:()=>true});
__el45.appendChild(__c47);
const __el48=document.createElement("p");
__el48.className="-mt-2 text-xs text-zinc-500 dark:text-zinc-400 empty:hidden";
__el48.setAttribute("aria-live","polite");
const __txt49=document.createTextNode("");
__rt.effect(()=>{__txt49.data=__rt.str(moved.get());});
__el48.appendChild(__txt49);
__el45.appendChild(__el48);
__el44.appendChild(__el45);
const __show50=__rt.when(()=>__rt.truthy(clash.get()),()=>{
const __c51=Alert({title:()=>("The "+__rt.str(short(__rt.pyPosition(clash.get(),0)))+" night is already booked. Pick dates around it."),tone:()=>"error"});
return __c51;
},()=>{
const __el52=document.createElement("div");
__el52.className="flex flex-col gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-4";
const __show53=__rt.when(()=>__rt.truthy(__rt.pySub(nights.get(),weekends.get())),()=>{
const __c54=Line({label:()=>(__rt.str(__rt.pySub(nights.get(),weekends.get()))+" "+__rt.str(((__rt.pySub(nights.get(),weekends.get())===1)?"weeknight":"weeknights"))+" × "+__rt.str(dollars(WEEKNIGHT))),amount:()=>dollars(__rt.pyMul(__rt.pySub(nights.get(),weekends.get()),WEEKNIGHT))});
return __c54;
},null);
__el52.appendChild(__show53);
const __show55=__rt.when(()=>weekends.get(),()=>{
const __c56=Line({label:()=>(__rt.str(weekends.get())+" weekend "+__rt.str(((weekends.get()===1)?"night":"nights"))+" × "+__rt.str(dollars(WEEKEND))),amount:()=>dollars(__rt.pyMul(weekends.get(),WEEKEND))});
return __c56;
},null);
__el52.appendChild(__show55);
const __c57=Line({label:()=>"Cleaning",amount:()=>dollars(CLEANING)});
__el52.appendChild(__c57);
const __el58=document.createElement("div");
__el58.className="mt-2 border-t border-zinc-100 dark:border-zinc-800 pt-3";
const __c59=Line({label:()=>("Total for "+__rt.str(nights.get())+" nights"),amount:()=>dollars(total.get()),strong:()=>true});
__el58.appendChild(__c59);
__el52.appendChild(__el58);
return __el52;
});
__el44.appendChild(__show50);
const __c60=Button({label:()=>"Reserve",on_click:()=>set_booked(true),disabled:()=>(__rt.len(clash.get())>0),className:()=>"w-full"});
__el44.appendChild(__c60);
return __el44;
});
__el29.appendChild(__show35);
__el1.appendChild(__el29);
return __el1;
}
return{WEEKNIGHT,WEEKEND,CLEANING,MIN_NIGHTS,MAX_NIGHTS,DAYS,MONTHS,plus,nights_between,short,is_weekend,dollars,Line,Booking};
})();
const __x_WEEKNIGHT=__m_app.WEEKNIGHT;
const __x_WEEKEND=__m_app.WEEKEND;
const __x_CLEANING=__m_app.CLEANING;
const __x_MIN_NIGHTS=__m_app.MIN_NIGHTS;
const __x_MAX_NIGHTS=__m_app.MAX_NIGHTS;
const __x_DAYS=__m_app.DAYS;
const __x_MONTHS=__m_app.MONTHS;
const __x_plus=__m_app.plus;
const __x_nights_between=__m_app.nights_between;
const __x_short=__m_app.short;
const __x_is_weekend=__m_app.is_weekend;
const __x_dollars=__m_app.dollars;
const __x_Line=__m_app.Line;
const __x_Booking=__m_app.Booking;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_WEEKNIGHT as WEEKNIGHT,__x_WEEKEND as WEEKEND,__x_CLEANING as CLEANING,__x_MIN_NIGHTS as MIN_NIGHTS,__x_MAX_NIGHTS as MAX_NIGHTS,__x_DAYS as DAYS,__x_MONTHS as MONTHS,__x_plus as plus,__x_nights_between as nights_between,__x_short as short,__x_is_weekend as is_weekend,__x_dollars as dollars,__x_Line as Line,__x_Booking as Booking,__x_mount as mount,__x_signal as signal,__x_effect as effect};
