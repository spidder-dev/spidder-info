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
function pySub(a,b){
if(isSet(a)&&isSet(b))return new PySet(a.values().filter((item)=>!b.has(item)));
const[x,y]=operands("-",a,b);
return x-y;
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
function pyPosition(base,index){
const value=base.at(index);
return value!==undefined?value:pyAt(base,index);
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
return{effect,attr,str,pyGet,when,each,uniqueId,computed,value,pySub,len,pyEnumerate,eq,truthy,widgetKeys,pyAt,pyMod,pyAdd,focus,pyPosition,signal,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const BOX_ON="bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]";
const BOX_OFF="bg-white dark:bg-zinc-900 text-transparent ring-1 ring-zinc-950/15 dark:ring-white/[0.21] shadow-[0_1px_2px_rgb(24_24_27/0.05)] ";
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
function Badge(__props={}){
const label=__props.label;
const tone=__props.tone??(()=>"slate");
const dot=__props.dot??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset "+__rt.str(((tone()==="green")?"bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-emerald-600/20 dark:ring-emerald-400/30":((tone()==="amber")?"bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 ring-amber-600/25 dark:ring-amber-400/35":((tone()==="red")?"bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 ring-red-600/20 dark:ring-red-400/30":((tone()==="blue")?"bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-sky-600/20 dark:ring-sky-400/30":((tone()==="indigo")?"bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-indigo-600/20 dark:ring-indigo-400/30":"bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 ring-zinc-500/20")))))))));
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
function Card(__props={}){
const title=__props.title??(()=>"");
const content=__props.content??null;
const children=__props.children??null;
const description=__props.description??(()=>"");
const icon=__props.icon??(()=>"");
const highlight=__props.highlight??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex flex-col gap-6 rounded-2xl p-6 "+__rt.str((highlight()?"border border-transparent animate-spidder-beam motion-reduce:animate-none [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_50%,var(--color-accent-light)_72%,var(--color-accent)_86%,var(--color-zinc-200)_100%)_border-box] dark:[background:linear-gradient(var(--color-zinc-900),var(--color-zinc-900))_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-700)_0%,var(--color-zinc-700)_50%,var(--color-accent-light)_72%,var(--color-accent)_86%,var(--color-zinc-700)_100%)_border-box] shadow-xl shadow-accent/10":SURFACE)))));
const __show2=__rt.when(()=>title(),()=>{
const __el3=document.createElement("div");
__el3.className="flex items-start gap-3.5";
const __show4=__rt.when(()=>icon(),()=>{
const __el5=document.createElement("span");
__el5.className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10";
const __c6=Icon({name:()=>icon(),size:()=>"lg"});
__el5.appendChild(__c6);
return __el5;
},null);
__el3.appendChild(__show4);
const __el7=document.createElement("div");
__el7.className="flex flex-col gap-1";
const __el8=document.createElement("h3");
__el8.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(title());});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __show10=__rt.when(()=>description(),()=>{
const __el11=document.createElement("p");
__el11.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(description());});
__el11.appendChild(__txt12);
return __el11;
},null);
__el7.appendChild(__show10);
__el3.appendChild(__el7);
return __el3;
},null);
__el1.appendChild(__show2);
const __slot13=content?content():document.createDocumentFragment();
__el1.appendChild(__slot13);
const __slot14=children?children():document.createDocumentFragment();
__el1.appendChild(__slot14);
return __el1;
}
function Stack(__props={}){
const content=__props.content??null;
const children=__props.children??null;
const gap=__props.gap??(()=>"md");
const horizontal=__props.horizontal??(()=>false);
const justify=__props.justify??(()=>"start");
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex "+__rt.str((horizontal()?"flex-row flex-wrap items-center ":"flex-col "))+__rt.str(((gap()==="sm")?"gap-2 ":((gap()==="lg")?"gap-6 ":"gap-4 ")))+__rt.str(((justify()==="end")?"justify-end":((justify()==="center")?"justify-center":((justify()==="between")?"justify-between":"justify-start")))))));
const __slot2=content?content():document.createDocumentFragment();
__el1.appendChild(__slot2);
const __slot3=children?children():document.createDocumentFragment();
__el1.appendChild(__slot3);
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
__rt.effect(()=>__rt.attr(__el9,"class",("h-10 w-full rounded-lg bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-950 dark:text-zinc-50 shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset transition duration-150 forced-colors:border placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-4 focus:outline-offset-0 "+__rt.str((icon()?"pl-9.5 ":""))+__rt.str((error()?"ring-red-300 dark:ring-red-500/50 focus:ring-red-500 focus:outline-red-500/15":"ring-zinc-950/12 dark:ring-white/[0.17] hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:ring-accent focus:outline-accent/10")))));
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
__rt.effect(()=>__rt.attr(__el1,"class",("group flex w-fit items-start gap-3 select-none "+__rt.str((disabled()?"cursor-not-allowed opacity-50":"cursor-pointer")))));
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
function Switch(__props={}){
const checked=__props.checked;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const description=__props.description??(()=>"");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const switch$=__rt.uniqueId("switch");
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",("flex w-fit items-start gap-3"+__rt.str((disabled()?" cursor-not-allowed opacity-50":"")))));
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
__rt.effect(()=>__rt.attr(__el6,"class",("h-10 w-full cursor-pointer appearance-none rounded-lg bg-white dark:bg-zinc-900 pr-9 pl-3 text-sm "+__rt.str(((placeholder()&&(value()===""))?"text-zinc-500 dark:text-zinc-400 ":"text-zinc-950 dark:text-zinc-50 "))+"shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset ring-zinc-950/12 dark:ring-white/[0.17] transition duration-150 hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:outline-4 focus:outline-offset-0 focus:outline-accent/10 focus:ring-accent forced-colors:border")));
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
__rt.effect(()=>__rt.attr(__el2,"class",((variant()==="underline")?"flex gap-2 border-b border-zinc-950/10 dark:border-white/[0.14]":"inline-flex w-fit gap-1 rounded-xl bg-zinc-950/[0.04] dark:bg-white/5 p-1 ring-1 ring-inset ring-zinc-950/[0.04] dark:ring-white/10")));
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
function Alert(__props={}){
const title=__props.title;
const content=__props.content??null;
const children=__props.children??null;
const tone=__props.tone??(()=>"info");
const on_close=__props.on_close??null;
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("relative flex gap-3.5 overflow-hidden rounded-xl bg-white dark:bg-zinc-900 p-4 text-sm ring-1 shadow-[0_1px_2px_rgb(24_24_27/0.04)] forced-colors:border "+__rt.str(((tone()==="success")?"bg-linear-to-r from-emerald-50 dark:from-emerald-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-emerald-600/15 dark:ring-emerald-400/25":((tone()==="warning")?"bg-linear-to-r from-amber-50 dark:from-amber-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-amber-600/20 dark:ring-amber-400/30":((tone()==="error")?"bg-linear-to-r from-red-50 dark:from-red-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-red-600/15 dark:ring-red-400/25":"bg-linear-to-r from-sky-50 dark:from-sky-500/10 via-white dark:via-zinc-900 to-white dark:to-zinc-900 ring-sky-600/15 dark:ring-sky-400/25")))))));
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
return{ACCENT_RING,SURFACE,BOX_ON,BOX_OFF,ICONS,Icon,Spinner,Button,Badge,Card,Stack,TextField,Checkbox,Switch,Select,Tabs,Alert};
})();
const __m_settings=(()=>{
const Alert=__m_spidder_ui.Alert;
const Badge=__m_spidder_ui.Badge;
const Button=__m_spidder_ui.Button;
const Card=__m_spidder_ui.Card;
const Checkbox=__m_spidder_ui.Checkbox;
const Select=__m_spidder_ui.Select;
const Stack=__m_spidder_ui.Stack;
const Switch=__m_spidder_ui.Switch;
const Tabs=__m_spidder_ui.Tabs;
const TextField=__m_spidder_ui.TextField;
function Settings(){
const tab=__rt.signal("Profile");
const set_tab=(v)=>tab.set(v);
const name=__rt.signal("Ada");
const set_name=(v)=>name.set(v);
const theme=__rt.signal("System");
const set_theme=(v)=>theme.set(v);
const newsletter=__rt.signal(true);
const set_newsletter=(v)=>newsletter.set(v);
const alerts=__rt.signal(false);
const set_alerts=(v)=>alerts.set(v);
const saved=__rt.signal(false);
const set_saved=(v)=>saved.set(v);
const __el1=document.createElement("div");
__el1.className="flex w-[26rem] max-w-full flex-col gap-4 text-zinc-900";
const __c2=Stack({content:()=>{
const __frag3=document.createDocumentFragment();
const __c4=Tabs({tabs:()=>["Profile","Notifications"],selected:()=>tab.get(),on_select:(t)=>set_tab(t)});
__frag3.appendChild(__c4);
const __c5=Badge({label:()=>(saved.get()?"saved":"unsaved"),tone:()=>(saved.get()?"green":"amber")});
__frag3.appendChild(__c5);
return __frag3;
},horizontal:()=>true});
__el1.appendChild(__c2);
const __show6=__rt.when(()=>(tab.get()==="Profile"),()=>{
const __c7=Card({title:()=>"Profile",content:()=>{
const __c8=Stack({content:()=>{
const __frag9=document.createDocumentFragment();
const __c10=TextField({value:()=>name.get(),on_input:(v)=>(set_name(v),set_saved(false)),label:()=>"Name"});
__frag9.appendChild(__c10);
const __c11=Select({value:()=>theme.get(),options:()=>["System","Light","Dark"],on_change:(t)=>(set_theme(t),set_saved(false)),label:()=>"Theme"});
__frag9.appendChild(__c11);
return __frag9;
}});
return __c8;
},description:()=>"How others see you."});
return __c7;
},()=>{
const __c12=Card({title:()=>"Notifications",content:()=>{
const __c13=Stack({content:()=>{
const __frag14=document.createDocumentFragment();
const __c15=Checkbox({checked:()=>newsletter.get(),on_change:(c)=>(set_newsletter(c),set_saved(false)),label:()=>"Monthly newsletter"});
__frag14.appendChild(__c15);
const __c16=Switch({checked:()=>alerts.get(),on_change:(c)=>(set_alerts(c),set_saved(false)),label:()=>"Security alerts"});
__frag14.appendChild(__c16);
return __frag14;
}});
return __c13;
}});
return __c12;
});
__el1.appendChild(__show6);
const __show17=__rt.when(()=>saved.get(),()=>{
const __c18=Alert({title:()=>"Saved",content:()=>{
const __el19=document.createElement("p");
const __txt20=document.createTextNode("");
__rt.effect(()=>{__txt20.data=("Thanks, "+__rt.str(name.get())+".");});
__el19.appendChild(__txt20);
return __el19;
},tone:()=>"success"});
return __c18;
},null);
__el1.appendChild(__show17);
const __c21=Stack({content:()=>{
const __frag22=document.createDocumentFragment();
const __c23=Button({label:()=>"Save",on_click:()=>set_saved(true)});
__frag22.appendChild(__c23);
const __c24=Button({label:()=>"Reset",on_click:()=>(set_name("Ada"),set_theme("System"),set_saved(false)),variant:()=>"secondary"});
__frag22.appendChild(__c24);
return __frag22;
},gap:()=>"sm",horizontal:()=>true});
__el1.appendChild(__c21);
return __el1;
}
return{Settings};
})();
const __x_Settings=__m_settings.Settings;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_Settings as Settings,__x_mount as mount,__x_signal as signal,__x_effect as effect};
