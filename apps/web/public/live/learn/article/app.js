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
function mount(component,target,props={}){
const[node,dispose]=scope(()=>untrack(()=>component(props)));
const nodes=node.nodeType===11?[...node.childNodes]:[node];
target.appendChild(node);
return()=>{
dispose();
for(const child of nodes)child.remove();
};
}
let THEME=null;
let THEME_CHOICE=null;
let CHOSEN=null;
function themeSignal(){
if(!THEME){
THEME=new Signal(shownTheme());
THEME_CHOICE=new Signal(chosenTheme());
addEventListener("spidder-theme",()=>{
THEME.set(shownTheme());
THEME_CHOICE.set(chosenTheme());
});
}
return THEME;
}
function shownTheme(){
return document.documentElement.dataset.theme==="dark"?"dark":"light";
}
function chosenTheme(){
const choice=document.documentElement.dataset.themeChoice;
return["light","dark","auto"].includes(choice)?choice:(CHOSEN??shownTheme());
}
function theme(){
return themeSignal().get();
}
function setTheme(choice){
if(choice!=="light"&&choice!=="dark"&&choice!=="auto"){
throw pyError("ValueError",`set_theme() takes "light", "dark" or "auto", not ${repr(choice)}`);
}
if(typeof window.__spidderTheme==="function"){
window.__spidderTheme(choice);
}else{
const dark=choice==="dark"||(choice==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
showTheme(dark?"dark":"light");
CHOSEN=choice;
}
themeSignal().set(shownTheme());
THEME_CHOICE.set(chosenTheme());
return null;
}
function showTheme(shown){
const root=document.documentElement;
root.dataset.theme=shown;
root.style.colorScheme=shown;
delete root.dataset.themeChoice;
CHOSEN=shown;
if(THEME)THEME.set(shown);
if(THEME_CHOICE)THEME_CHOICE.set(shown);
}
function value(event){
if(event.type==="keydown"||event.type==="keyup")return event.key;
const el=event.target;
if(el.type==="checkbox"||el.type==="radio")return el.checked;
if(el.type==="number"||el.type==="range")return el.value===""?null:Number(el.value);
return el.value;
}
const FILE=Symbol("file");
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
const isSet=(value)=>value instanceof PySet;
function set(items){
return new PySet(items);
}
const TUPLE=Symbol("tuple");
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
const typeOf=(value)=>
typeof value==="number"&&!Number.isInteger(value)?"float":typeName(value);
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
return{computed,theme,setTheme,effect,str,mount,signal};
})();
const __m_app=(()=>{
function Article(){
const dark=__rt.computed(()=>(__rt.theme()==="dark"));
const __el1=document.createElement("div");
__el1.className="w-full max-w-md rounded-2xl bg-white p-6 ring-1 ring-zinc-950/[0.07] dark:bg-zinc-900 dark:ring-white/10";
const __el2=document.createElement("header");
__el2.className="flex items-center justify-between";
const __el3=document.createElement("span");
__el3.className="font-semibold text-zinc-950 dark:text-zinc-50";
const __txt4=document.createTextNode("Field Notes");
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("button");
__el5.className="rounded-lg px-3 py-1.5 text-sm text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800";
__el5.addEventListener("click",()=>__rt.setTheme((dark.get()?"light":"dark")));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str((dark.get()?"Light":"Dark"));});
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
__el1.appendChild(__el2);
const __el7=document.createElement("article");
__el7.className="mt-6";
const __el8=document.createElement("h1");
__el8.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt9=document.createTextNode("Reading after dark");
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("p");
__el10.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt11=document.createTextNode("4 min read");
__el10.appendChild(__txt11);
__el7.appendChild(__el10);
const __el12=document.createElement("p");
__el12.className="mt-4 leading-7 text-zinc-700 dark:text-zinc-300";
const __txt13=document.createTextNode("A white page at night is a lamp pointed at your eyes. A dark one is easier to read in a dark room, and the same page by day is easier to read light.");
__el12.appendChild(__txt13);
__el7.appendChild(__el12);
const __el14=document.createElement("blockquote");
__el14.className="mt-4 border-l-2 border-zinc-300 pl-4 text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400";
const __txt15=document.createTextNode("Dark text on white by day, light text on near-black by night.");
__el14.appendChild(__txt15);
__el7.appendChild(__el14);
__el1.appendChild(__el7);
return __el1;
}
return{Article};
})();
const __x_Article=__m_app.Article;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_Article as Article,__x_mount as mount,__x_signal as signal,__x_effect as effect};
