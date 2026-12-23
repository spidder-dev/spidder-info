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
function effect(fn){
const node={fn,sources:new Set(),disposed:false,catcher:CATCHER,order:++CREATED};
if(OWNER)OWNER.push(node);
run(node);
return()=>dispose(node);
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
return{effect,str,attr,truthy,pyKey,signal,len,each,eq,pyAdd,when,mount};
})();
const __m_ui=(()=>{
function Panel(__props={}){
const title=__props.title;
const subtitle=__props.subtitle;
const children=__props.children??null;
const __el1=document.createElement("div");
__el1.className="w-[22rem] max-w-full rounded-2xl border border-white/10 bg-zinc-900 p-5";
const __el2=document.createElement("h2");
__el2.className="text-lg font-semibold text-white";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(title());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="text-xs text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(subtitle());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("div");
__el6.className="mt-4 flex flex-col gap-3";
const __slot7=children?children():document.createDocumentFragment();
__el6.appendChild(__slot7);
__el1.appendChild(__el6);
return __el1;
}
function Streak(__props={}){
const days=__props.days;
const done=__props.done;
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",(done()?"rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300":"rounded-full bg-white/5 px-2 py-0.5 text-xs text-zinc-400")));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=(__rt.str(days())+" day streak");});
__el1.appendChild(__txt2);
return __el1;
}
return{Panel,Streak};
})();
const __m_widgets_habit_row=(()=>{
const Streak=__m_ui.Streak;
function HabitRow(__props={}){
const habit=__props.habit;
const on_check=__props.on_check;
const __el1=document.createElement("li");
__el1.className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2 text-sm";
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",(__rt.truthy(__rt.pyKey(habit(),"done"))?"text-zinc-500 line-through":"text-zinc-200")));
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(__rt.pyKey(habit(),"name"));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="flex items-center gap-2";
const __c5=Streak({days:()=>__rt.pyKey(habit(),"streak"),done:()=>__rt.pyKey(habit(),"done")});
__el4.appendChild(__c5);
const __el6=document.createElement("button");
__el6.className="rounded-md bg-red-600 px-2 py-0.5 text-xs text-white disabled:opacity-30";
__rt.effect(()=>__rt.attr(__el6,"disabled",__rt.pyKey(habit(),"done")));
__el6.addEventListener("click",()=>on_check(__rt.pyKey(habit(),"id")));
const __txt7=document.createTextNode("Done");
__el6.appendChild(__txt7);
__el4.appendChild(__el6);
__el1.appendChild(__el4);
return __el1;
}
return{HabitRow};
})();
const __m_app=(()=>{
const Panel=__m_ui.Panel;
const HabitRow=__m_widgets_habit_row.HabitRow;
function Habits(){
const habits=__rt.signal([({"id":1,"name":"Read 10 pages","streak":4,"done":false}),({"id":2,"name":"Walk outside","streak":12,"done":true}),({"id":3,"name":"Practise Python","streak":0,"done":false})]);
const set_habits=(v)=>habits.set(v);
const show_all=__rt.signal(true);
const set_show_all=(v)=>show_all.set(v);
const __c1=Panel({title:()=>"Today",subtitle:()=>(__rt.str(__rt.len(habits.get().filter((h)=>__rt.truthy(__rt.pyKey(h,"done")))))+" of "+__rt.str(__rt.len(habits.get()))+" habits done"),children:()=>{
const __frag2=document.createDocumentFragment();
const __el3=document.createElement("div");
__el3.className="flex gap-2 text-xs";
const __el4=document.createElement("button");
__el4.className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300";
__el4.addEventListener("click",()=>set_show_all((!show_all.get())));
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str((show_all.get()?"Show remaining":"Show all"));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("button");
__el6.className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300";
__el6.addEventListener("click",()=>set_habits(habits.get().map((h)=>({...h,"done":false}))));
const __txt7=document.createTextNode("New day");
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__frag2.appendChild(__el3);
const __el8=document.createElement("ul");
__el8.className="flex flex-col gap-1.5";
const __list9=__rt.each(()=>habits.get().filter((h)=>(show_all.get()||(!__rt.truthy(__rt.pyKey(h,"done"))))),(h)=>__rt.pyKey(h,"id"),(h)=>{
const __c10=HabitRow({habit:()=>h.get(),on_check:(id)=>set_habits(habits.get().map((x)=>(__rt.eq(__rt.pyKey(x,"id"),id)?({...x,"done":true,"streak":__rt.pyAdd(__rt.pyKey(x,"streak"),1)}):x)))});
return __c10;
});
__el8.appendChild(__list9);
__frag2.appendChild(__el8);
const __show11=__rt.when(()=>(!__rt.truthy(habits.get().filter((h)=>(!__rt.truthy(__rt.pyKey(h,"done")))))),()=>{
const __el12=document.createElement("p");
__el12.className="text-sm text-emerald-300";
const __txt13=document.createTextNode("Everything is done. See you tomorrow.");
__el12.appendChild(__txt13);
return __el12;
},null);
__frag2.appendChild(__show11);
return __frag2;
}});
return __c1;
}
return{Habits};
})();
const __x_Habits=__m_app.Habits;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_Habits as Habits,__x_mount as mount,__x_signal as signal,__x_effect as effect};
