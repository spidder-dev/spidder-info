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
function modal(el){
const previous=document.activeElement;
queueMicrotask(()=>{
if(el.isConnected&&!el.open)el.showModal();
});
if(OWNER)OWNER.push(()=>queueMicrotask(()=>giveFocusBack(previous,el)));
}
function focusSoon(el){
const previous=document.activeElement;
queueMicrotask(()=>{
if(el.isConnected)el.focus();
});
if(OWNER)OWNER.push(()=>giveFocusBack(previous,el));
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
function giveFocusBack(previous,el){
const active=document.activeElement;
const lost=!active||active===document.body||el.contains(active);
if(lost&&previous&&previous!==document.body&&previous.isConnected)previous.focus();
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
const KEYS=Symbol("keys");
function keyName(key){
if(typeof key==="string")return key;
return"\0"+hashKey(key);
return"\0";
}
function keyUnder(dict,name){
if(name.charCodeAt(0)!==0)return name;
const table=dict[KEYS];
return table?.has(name)?table.get(name):unhash(name.slice(1));
}
function unhash(code){
if(code==="N")return null;
if(code.startsWith("n:"))return Number(code.slice(2));
if(code.startsWith("s:"))return code.slice(2);
if(code.startsWith("t:"))return tuple(JSON.parse(code.slice(2)).map(unhash));
return code;
}
function putItem(dict,name,key,value){
if(name.charCodeAt(0)===0&&!Object.hasOwn(dict,name)){
let table=dict[KEYS];
if(!table)dict[KEYS]=table=new Map();
else if(table.has(name)&&table.get(name)!==key)dict[KEYS]=table=new Map(table);
table.set(name,key);
}
dict[name]=value;
}
function setItem(dict,key,value){
if(typeof key==="string")dict[key]=value;
else putItem(dict,"\0"+hashKey(key),key,value);
}
function dictKeys(dict){
if(dict[KEYS])return Object.keys(dict).map((name)=>keyUnder(dict,name));
return Object.keys(dict);
}
function dictEntries(dict){
if(dict[KEYS])return Object.keys(dict).map((name)=>[keyUnder(dict,name),dict[name]]);
return Object.entries(dict);
}
function mergeDict(target,source){
if(source[KEYS])return Object.keys(source).reduce((dict,name)=>(putItem(dict,name,keyUnder(source,name),source[name]),dict),target);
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
if(isDict(value)&&value[KEYS])return dictKeys(value);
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
if(value[KEYS])return"{"+dictEntries(value).map(([k,v])=>`${repr(k)}: ${repr(v)}`).join(", ")+"}";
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
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function pyDictFrom(pairs){
const dict={};
for(const[key,value]of pairs)setItem(dict,key,value);
return dict;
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
return{effect,attr,mergeClasses,str,pyGet,when,each,signal,pyRound,pyMul,every,pySub,widgetKeys,value,floatStr,pyDiv,uniqueId,modal,focusSoon,pyKey,truthy,pyAt,set,computed,len,pyDictFrom,eq,pyBitOr,contains,pyAdd,focus,mount};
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
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("fixed right-6 bottom-6 z-50 flex w-84 items-start gap-3 overflow-hidden rounded-2xl bg-zinc-900/95 p-4 text-sm text-white ring-1 ring-white/10 backdrop-blur-md shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] starting:translate-y-4 starting:scale-95 starting:opacity-0 motion-reduce:transition-none forced-colors:border",className())));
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
function Dialog(__props={}){
const title=__props.title;
const on_close=__props.on_close;
const content=__props.content??null;
const children=__props.children??null;
const description=__props.description??(()=>"");
const size=__props.size??(()=>"md");
const icon=__props.icon??(()=>"");
const tone=__props.tone??(()=>"default");
const className=__props.className??(()=>"");
const window$=__rt.uniqueId("dialog");
const __el1=document.createElement("dialog");
__el1.className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0 backdrop:bg-transparent";
__rt.modal(__el1);
__rt.attr(__el1,"aria-labelledby",(__rt.str(window$)+"-title"));
__rt.effect(()=>__rt.attr(__el1,"aria-describedby",(description()?(__rt.str(window$)+"-description"):null)));
__el1.addEventListener("close",()=>{if(on_close)on_close();});
const __el2=document.createElement("div");
__el2.className="fixed inset-0 bg-zinc-950/40 dark:bg-black/60 backdrop-blur-sm transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none";
__el2.addEventListener("click",()=>{if(on_close)on_close();});
__el1.appendChild(__el2);
const __el3=document.createElement("div");
__el3.className="pointer-events-none relative flex min-h-full items-center justify-center p-4";
const __el4=document.createElement("div");
__rt.effect(()=>__rt.attr(__el4,"class",__rt.mergeClasses(("pointer-events-auto relative flex w-full flex-col gap-6 rounded-2xl bg-white dark:bg-zinc-900 p-6 focus:outline-none ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_24px_64px_-16px_rgb(24_24_27/0.4)] forced-colors:border transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] starting:translate-y-3 starting:scale-95 starting:opacity-0 motion-reduce:transition-none "+__rt.str(((size()==="sm")?"max-w-sm":((size()==="lg")?"max-w-2xl":"max-w-md")))),className())));
__el4.setAttribute("tabindex","-1");
__el4.setAttribute("autofocus","");
__rt.focusSoon(__el4);
const __el5=document.createElement("div");
__el5.className="flex items-start gap-4 pr-8";
const __show6=__rt.when(()=>icon(),()=>{
const __el7=document.createElement("span");
__rt.effect(()=>__rt.attr(__el7,"class",("flex size-10 shrink-0 items-center justify-center rounded-full ring-8 "+__rt.str(((tone()==="danger")?"bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400 ring-red-50 dark:ring-red-500/10":"bg-accent-soft text-accent-ink ring-accent/5")))));
const __c8=Icon({name:()=>icon(),size:()=>"lg"});
__el7.appendChild(__c8);
return __el7;
},null);
__el5.appendChild(__show6);
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("flex flex-col gap-1.5 "+__rt.str((icon()?"pt-1":"")))));
const __el10=document.createElement("h2");
__el10.className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
__rt.attr(__el10,"id",(__rt.str(window$)+"-title"));
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(title());});
__el10.appendChild(__txt11);
__el9.appendChild(__el10);
const __show12=__rt.when(()=>description(),()=>{
const __el13=document.createElement("p");
__el13.className="text-sm/6 text-zinc-500 dark:text-zinc-400";
__rt.attr(__el13,"id",(__rt.str(window$)+"-description"));
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(description());});
__el13.appendChild(__txt14);
return __el13;
},null);
__el9.appendChild(__show12);
__el5.appendChild(__el9);
__el4.appendChild(__el5);
const __el15=document.createElement("button");
__rt.attr(__el15,"class",("absolute top-4 right-4 cursor-pointer rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 transition hover:rotate-90 hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-700 dark:hover:text-zinc-300 motion-reduce:hover:rotate-0 "+__rt.str(ACCENT_RING)));
__el15.setAttribute("type","button");
__el15.setAttribute("aria-label","Close");
__el15.addEventListener("click",()=>{if(on_close)on_close();});
const __c16=Icon({name:()=>"x"});
__el15.appendChild(__c16);
__el4.appendChild(__el15);
const __el17=document.createElement("div");
__el17.className="text-sm text-zinc-700 dark:text-zinc-300";
const __slot18=content?content():document.createDocumentFragment();
__el17.appendChild(__slot18);
const __slot19=children?children():document.createDocumentFragment();
__el17.appendChild(__slot19);
__el4.appendChild(__el17);
__el3.appendChild(__el4);
__el1.appendChild(__el3);
return __el1;
}
return{ACCENT_RING,ICONS,Icon,Spinner,Button,Badge,Toast,Dialog};
})();
const __m_app=(()=>{
const Badge=__m_spidder_ui.Badge;
const Button=__m_spidder_ui.Button;
const Dialog=__m_spidder_ui.Dialog;
const Icon=__m_spidder_ui.Icon;
const Toast=__m_spidder_ui.Toast;
const TICKETS=[({"id":481,"subject":"Can't reset my password","customer":"Ada Lovelace","status":"Open","owner":"","updated":"2 min ago"}),({"id":480,"subject":"Invoice shows the wrong VAT number","customer":"Grace Hopper","status":"Open","owner":"","updated":"18 min ago"}),({"id":479,"subject":"Export to CSV times out","customer":"Alan Turing","status":"Pending","owner":"Sam","updated":"1 hour ago"}),({"id":478,"subject":"Add a second admin to our plan","customer":"Katherine Johnson","status":"Open","owner":"","updated":"3 hours ago"}),({"id":477,"subject":"Dark mode on the mobile app?","customer":"Margaret Hamilton","status":"Pending","owner":"Sam","updated":"Yesterday"}),({"id":476,"subject":"Webhook retries after a 500","customer":"Linus Torvalds","status":"Closed","owner":"Priya","updated":"Yesterday"})];
const TONES=({"Open":"blue","Pending":"amber","Closed":"slate"});
const ME="You";
const BOX="grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-[5px] ring-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ";
function SelectAll(__props={}){
const checked=__props.checked;
const on_toggle=__props.on_toggle;
const __el1=document.createElement("button");
__rt.effect(()=>__rt.attr(__el1,"class",(BOX+((checked()!=="false")?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 ring-zinc-900 dark:ring-zinc-100":"bg-white dark:bg-zinc-900 ring-zinc-300 dark:ring-zinc-700 hover:ring-zinc-400 dark:hover:ring-zinc-500"))));
__el1.setAttribute("type","button");
__el1.setAttribute("role","checkbox");
__rt.effect(()=>__rt.attr(__el1,"aria-checked",checked()));
__el1.setAttribute("aria-label","Select all tickets");
__el1.addEventListener("click",()=>{if(on_toggle)on_toggle();});
const __show2=__rt.when(()=>(checked()!=="false"),()=>{
const __c3=Icon({name:()=>((checked()==="true")?"check":"minus"),size:()=>"sm"});
return __c3;
},null);
__el1.appendChild(__show2);
return __el1;
}
function TicketRow(__props={}){
const ticket=__props.ticket;
const picked=__props.picked;
const on_pick=__props.on_pick;
const __el1=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el1,"class",("transition-colors "+__rt.str((picked()?"bg-zinc-50 dark:bg-zinc-800/50":"hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30")))));
const __el2=document.createElement("td");
__el2.className="w-12 py-3 pr-1 pl-5 align-top sm:pl-6";
const __el3=document.createElement("input");
__el3.className="mt-0.5 size-[18px] cursor-pointer accent-zinc-900 dark:accent-zinc-100";
__el3.setAttribute("type","checkbox");
__rt.effect(()=>__rt.attr(__el3,"checked",picked()));
__rt.effect(()=>__rt.attr(__el3,"aria-label",("Select “"+__rt.str(__rt.pyKey(ticket(),"subject"))+"”")));
__el3.addEventListener("change",(__e)=>{if(on_pick)on_pick(__rt.value(__e));});
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el4=document.createElement("td");
__el4.className="py-3 pr-3";
const __el5=document.createElement("p");
__el5.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyKey(ticket(),"subject"));});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("p");
__el7.className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=("#"+__rt.str(__rt.pyKey(ticket(),"id"))+" · "+__rt.str(__rt.pyKey(ticket(),"customer")));});
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
__el1.appendChild(__el4);
const __el9=document.createElement("td");
__el9.className="hidden py-3 pr-3 text-sm text-zinc-600 dark:text-zinc-400 sm:table-cell";
const __show10=__rt.when(()=>__rt.truthy(__rt.pyKey(ticket(),"owner")),()=>{
const __el11=document.createElement("span");
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyKey(ticket(),"owner"));});
__el11.appendChild(__txt12);
return __el11;
},()=>{
const __el13=document.createElement("span");
__el13.className="text-zinc-500 dark:text-zinc-400";
const __txt14=document.createTextNode("Unassigned");
__el13.appendChild(__txt14);
return __el13;
});
__el9.appendChild(__show10);
__el1.appendChild(__el9);
const __el15=document.createElement("td");
__el15.className="py-3 pr-5 text-right sm:pr-6";
const __c16=Badge({label:()=>__rt.pyKey(ticket(),"status"),tone:()=>__rt.pyAt(TONES,__rt.pyKey(ticket(),"status")),dot:()=>true});
__el15.appendChild(__c16);
__el1.appendChild(__el15);
return __el1;
}
function Inbox(){
const tickets=__rt.signal(TICKETS);
const set_tickets=(v)=>tickets.set(v);
const selected=__rt.signal(__rt.set([]));
const set_selected=(v)=>selected.set(v);
const confirming=__rt.signal(false);
const set_confirming=(v)=>confirming.set(v);
const done=__rt.signal(({"n":0,"text":""}));
const set_done=(v)=>done.set(v);
const count=__rt.computed(()=>__rt.len(selected.get()));
const picked_words=__rt.computed(()=>(__rt.str(count.get())+" "+__rt.str(((count.get()===1)?"ticket":"tickets"))));
const waiting=__rt.computed(()=>__rt.pyDictFrom(["Open","Pending"].map((status)=>[status,__rt.len(tickets.get().filter((t)=>__rt.eq(__rt.pyKey(t,"status"),status)))])));
const everything=__rt.computed(()=>__rt.set(tickets.get().map((ticket)=>__rt.pyKey(ticket,"id"))));
const all_state=__rt.computed(()=>((count.get()===0)?"false":(__rt.eq(selected.get(),everything.get())?"true":"mixed")));
function pick(id,on){
set_selected((__rt.truthy(on)?__rt.pyBitOr(selected.get(),__rt.set([id])):__rt.pySub(selected.get(),__rt.set([id]))));
return null;
}
function toggle_all(){
set_selected(((all_state.get()==="true")?__rt.set([]):everything.get()));
return null;
}
function update(changes,said){
let text;
text=(__rt.str(picked_words.get())+" "+__rt.str(said)+".");
set_tickets(tickets.get().map((ticket)=>(__rt.contains(selected.get(),__rt.pyKey(ticket,"id"))?({...ticket,...changes}):ticket)));
set_selected(__rt.set([]));
set_done(({"n":__rt.pyAdd(__rt.pyKey(done.get(),"n"),1),"text":text}));
return null;
}
function delete$(){
let text;
text=(__rt.str(picked_words.get())+" deleted.");
set_tickets(tickets.get().filter((ticket)=>(!__rt.contains(selected.get(),__rt.pyKey(ticket,"id")))));
set_selected(__rt.set([]));
set_confirming(false);
set_done(({"n":__rt.pyAdd(__rt.pyKey(done.get(),"n"),1),"text":text}));
__rt.focus("inbox-title");
return null;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("div");
__el2.className="flex min-h-[4.75rem] items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 px-5 py-3 sm:px-6";
const __show3=__rt.when(()=>count.get(),()=>{
const __el4=document.createElement("div");
__el4.className="flex flex-1 flex-wrap items-center gap-2";
const __el5=document.createElement("span");
__el5.className="mr-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=(__rt.str(count.get())+" selected");});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __c7=Button({label:()=>"Close",on_click:()=>update(({"status":"Closed"}),"closed"),variant:()=>"secondary",size:()=>"sm",icon:()=>"check"});
__el4.appendChild(__c7);
const __c8=Button({label:()=>"Assign to me",on_click:()=>update(({"owner":ME}),"assigned to you"),variant:()=>"secondary",size:()=>"sm",icon:()=>"user"});
__el4.appendChild(__c8);
const __c9=Button({label:()=>"Delete",on_click:()=>set_confirming(true),variant:()=>"secondary",size:()=>"sm",icon:()=>"trash",className:()=>"text-red-600 dark:text-red-400"});
__el4.appendChild(__c9);
const __c10=Button({label:()=>"Clear",on_click:()=>set_selected(__rt.set([])),variant:()=>"ghost",size:()=>"sm",className:()=>"ml-auto"});
__el4.appendChild(__c10);
return __el4;
},()=>{
const __el11=document.createElement("div");
__el11.className="flex-1";
const __el12=document.createElement("h1");
__el12.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 outline-none";
__el12.setAttribute("id","inbox-title");
__el12.setAttribute("tabindex","-1");
const __txt13=document.createTextNode("Inbox");
__el12.appendChild(__txt13);
__el11.appendChild(__el12);
const __el14=document.createElement("p");
__el14.className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400";
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=(__rt.str(__rt.pyKey(waiting.get(),"Open"))+" open · "+__rt.str(__rt.pyKey(waiting.get(),"Pending"))+" pending");});
__el14.appendChild(__txt15);
__el11.appendChild(__el14);
return __el11;
});
__el2.appendChild(__show3);
__el1.appendChild(__el2);
const __el16=document.createElement("table");
__el16.className="w-full border-collapse";
const __el17=document.createElement("thead");
__el17.className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/35 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400";
const __el18=document.createElement("tr");
const __el19=document.createElement("th");
__el19.className="w-12 py-2.5 pr-1 pl-5 sm:pl-6";
const __c20=SelectAll({checked:()=>all_state.get(),on_toggle:toggle_all});
__el19.appendChild(__c20);
__el18.appendChild(__el19);
const __el21=document.createElement("th");
__el21.className="py-2.5 pr-3 font-medium";
const __txt22=document.createTextNode("Ticket");
__el21.appendChild(__txt22);
__el18.appendChild(__el21);
const __el23=document.createElement("th");
__el23.className="hidden py-2.5 pr-3 font-medium sm:table-cell";
const __txt24=document.createTextNode("Owner");
__el23.appendChild(__txt24);
__el18.appendChild(__el23);
const __el25=document.createElement("th");
__el25.className="py-2.5 pr-5 text-right font-medium sm:pr-6";
const __txt26=document.createTextNode("Status");
__el25.appendChild(__txt26);
__el18.appendChild(__el25);
__el17.appendChild(__el18);
__el16.appendChild(__el17);
const __el27=document.createElement("tbody");
__el27.className="divide-y divide-zinc-100 dark:divide-zinc-800";
const __list28=__rt.each(()=>tickets.get(),(ticket)=>__rt.pyKey(ticket,"id"),(ticket)=>{
const __c29=TicketRow({ticket:()=>ticket.get(),picked:()=>__rt.contains(selected.get(),__rt.pyKey(ticket.get(),"id")),on_pick:(on)=>pick(__rt.pyKey(ticket.get(),"id"),on)});
return __c29;
});
__el27.appendChild(__list28);
__el16.appendChild(__el27);
__el1.appendChild(__el16);
const __show30=__rt.when(()=>(!__rt.truthy(tickets.get())),()=>{
const __el31=document.createElement("p");
__el31.className="px-6 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400";
const __txt32=document.createTextNode("No tickets. Nice work.");
__el31.appendChild(__txt32);
return __el31;
},null);
__el1.appendChild(__show30);
const __el33=document.createElement("span");
__el33.className="sr-only";
__el33.setAttribute("aria-live","polite");
const __txt34=document.createTextNode("");
__rt.effect(()=>{__txt34.data=__rt.str((count.get()?(__rt.str(count.get())+" selected"):""));});
__el33.appendChild(__txt34);
__el1.appendChild(__el33);
const __show35=__rt.when(()=>confirming.get(),()=>{
const __c36=Dialog({title:()=>("Delete "+__rt.str(count.get())+" "+__rt.str(((count.get()===1)?"ticket":"tickets"))+"?"),on_close:()=>set_confirming(false),content:()=>{
const __el37=document.createElement("div");
__el37.className="flex justify-end gap-2";
const __c38=Button({label:()=>"Cancel",on_click:()=>set_confirming(false),variant:()=>"secondary"});
__el37.appendChild(__c38);
const __c39=Button({label:()=>"Delete",on_click:delete$,variant:()=>"danger"});
__el37.appendChild(__c39);
return __el37;
},description:()=>"They go for good, with their replies. This can't be undone.",size:()=>"sm",icon:()=>"trash",tone:()=>"danger"});
return __c36;
},null);
__el1.appendChild(__show35);
const __el40=document.createElement("div");
const __list41=__rt.each(()=>(__rt.truthy(__rt.pyKey(done.get(),"text"))?[done.get()]:[]),(note)=>__rt.pyKey(note,"n"),(note)=>{
const __c42=Toast({message:()=>__rt.pyKey(note.get(),"text"),on_close:()=>set_done(({"n":__rt.pyKey(done.get(),"n"),"text":""})),tone:()=>"success"});
return __c42;
});
__el40.appendChild(__list41);
__el1.appendChild(__el40);
return __el1;
}
return{TICKETS,TONES,ME,BOX,SelectAll,TicketRow,Inbox};
})();
const __x_TICKETS=__m_app.TICKETS;
const __x_TONES=__m_app.TONES;
const __x_ME=__m_app.ME;
const __x_BOX=__m_app.BOX;
const __x_SelectAll=__m_app.SelectAll;
const __x_TicketRow=__m_app.TicketRow;
const __x_Inbox=__m_app.Inbox;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_TICKETS as TICKETS,__x_TONES as TONES,__x_ME as ME,__x_BOX as BOX,__x_SelectAll as SelectAll,__x_TicketRow as TicketRow,__x_Inbox as Inbox,__x_mount as mount,__x_signal as signal,__x_effect as effect};
