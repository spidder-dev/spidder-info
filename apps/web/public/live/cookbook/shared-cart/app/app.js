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
let PATH=null;
let QUERY=null;
let PAGED=false;
function urlSignals(){
if(!PATH){
PATH=signal(appPath());
QUERY=signal(readQuery());
startHistory();
addEventListener("popstate",(event)=>{
leaveEntry();
ENTRY=event.state?.spidder??newEntry();
readLocation();
restoreScroll(location.hash);
});
document.addEventListener("click",followLink);
}
return PATH;
}
function urlPath(used=true){
if(used)PAGED=true;
return urlSignals();
}
function urlQuery(){
urlSignals();
return QUERY;
}
function appPath(){
const folder=appBase();
let pathname=location.pathname;
if(pathname.endsWith("/index.html"))pathname=pathname.slice(0,-"index.html".length);
if(!folder)return pathname;
if(pathname===folder)return"/";
return pathname.startsWith(folder+"/")?pathname.slice(folder.length):null;
}
function readQuery(){
const values={};
for(const[key,value]of new URLSearchParams(location.search)){
if(!(key in values))values[key]=value;
}
return values;
}
function readLocation(){
PATH.set(appPath());
const next=readQuery();
if(!eq(QUERY.get(),next))QUERY.set(next);
}
let ENTRY=null;
let SCROLLS=new Map();
let ENTRIES_MADE=0;
const MAX_SCROLLS=50;
function newEntry(){
return`${Date.now().toString(36)}.${ENTRIES_MADE++}`;
}
function startHistory(){
if("scrollRestoration"in history)history.scrollRestoration="manual";
try{
SCROLLS=new Map(JSON.parse(sessionStorage.getItem("spidder-scroll")??"[]"));
}catch{
SCROLLS=new Map();
}
ENTRY=history.state?.spidder;
if(!ENTRY){
ENTRY=newEntry();
history.replaceState({...history.state,spidder:ENTRY},"");
}else if(SCROLLS.has(ENTRY)){
restoreScroll(location.hash);
}
addEventListener("pagehide",()=>{
leaveEntry();
try{
sessionStorage.setItem("spidder-scroll",JSON.stringify([...SCROLLS]));
}catch{
}
});
}
function leaveEntry(){
SCROLLS.delete(ENTRY);
SCROLLS.set(ENTRY,[scrollX,scrollY]);
if(SCROLLS.size>MAX_SCROLLS)SCROLLS.delete(SCROLLS.keys().next().value);
}
function restoreScroll(hash,saved=true){
queueMicrotask(()=>{
let target=null;
try{
target=hash&&document.getElementById(decodeURIComponent(hash.slice(1)));
}catch{
target=null;
}
const position=saved&&SCROLLS.get(ENTRY);
if(position)scrollTo(position[0],position[1]);
else if(target)target.scrollIntoView();
else scrollTo(0,0);
});
}
function followLink(event){
if(event.defaultPrevented||event.button!==0)return;
if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
const link=event.target.closest?.("a[href]");
if(!link||!(link instanceof HTMLAnchorElement))return;
if((link.target&&link.target!=="_self")||link.hasAttribute("download"))return;
if(link.relList.contains("external"))return;
const to=new URL(link.href);
if(to.origin!==location.origin)return;
if(!PAGED&&to.pathname!==location.pathname)return;
if(to.pathname===location.pathname&&to.search===location.search&&to.hash)return;
const folder=appBase();
if(folder&&to.pathname!==folder&&!to.pathname.startsWith(folder+"/"))return;
event.preventDefault();
goTo(to,false);
}
function goTo(target,replace,scroll=true){
urlSignals();
const next=target.pathname+target.search+target.hash;
if(next===location.pathname+location.search+location.hash){
if(scroll)restoreScroll(target.hash,false);
return;
}
if(replace){
history.replaceState({...history.state,spidder:ENTRY},"",next);
readLocation();
return;
}
leaveEntry();
ENTRY=newEntry();
history.pushState({spidder:ENTRY},"",next);
readLocation();
if(scroll)restoreScroll(target.hash,false);
}
function router(routes,notFound,failed=null){
PAGED=true;
const table=routes.map(([pattern,build])=>[
pattern.split("/").filter(Boolean).map((part)=>(part.startsWith("<")?{param:part.slice(1,-1)}:part)),
build,
]);
const anchor=document.createComment("");
const fragment=document.createDocumentFragment();
fragment.appendChild(anchor);
let shown;
let params={};
const outer=CATCHER;
let nodes=[];
let disposePage=null;
const clear=()=>{
if(disposePage)disposePage();
for(const node of nodes)node.remove();
nodes=[];
disposePage=null;
};
if(OWNER){
OWNER.push(()=>{
clear();
anchor.remove();
});
}
const show=(build,values,catcher)=>{
params={};
for(const name in values)params[name]=signal(values[name]);
const previous=CATCHER;
CATCHER=catcher;
let built;
try{
built=scope(()=>build((name)=>params[name].get()));
}finally{
CATCHER=previous;
}
const[node,dispose]=built;
nodes=node.nodeType===11?[...node.childNodes]:[node];
disposePage=dispose;
anchor.parentNode.insertBefore(node,anchor);
};
let page=0;
const fail=(error)=>{
const which=page;
queueMicrotask(()=>{
if(which!==page||shown===-2)return;
page++;
shown=-2;
untrack(()=>{
clear();
if(failed)show(failed,{message:errorMessage(error)},outer);
});
});
};
effect(()=>{
const current=urlSignals().get();
const[index,values]=current===null?[-1,{}]:matchRoute(table,current);
if(index===shown){
page++;
for(const name in values)params[name].set(values[name]);
return;
}
shown=index;
page++;
untrack(()=>{
clear();
const build=index===-1?notFound:table[index][1];
if(!build)return;
try{
show(build,values,fail);
}catch(error){
report(error);
fail(error);
}
});
});
return fragment;
}
function errorMessage(error){
if(error instanceof Error)return error.message?`${error.name}: ${error.message}`:error.name;
return String(error);
}
function matchRoute(table,path){
let parts;
try{
parts=path.split("/").filter(Boolean).map(decodeURIComponent);
}catch{
return[-1,{}];
}
let best=-1;
let bestRank="";
let bestValues={};
table.forEach(([segments],index)=>{
if(segments.length!==parts.length)return;
const values={};
let rank="";
for(let i=0;i<segments.length;i++){
const segment=segments[i];
if(typeof segment==="string"){
if(segment!==parts[i])return;
rank+="1";
}else{
values[segment.param]=parts[i];
rank+="0";
}
}
if(best===-1||rank>bestRank){
best=index;
bestRank=rank;
bestValues=values;
}
});
return[best,bestValues];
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
function list(value){
return[...toList(value)];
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
function integer(value){
if(!isInt(value)){
throw pyError("TypeError",`'${typeOf(value)}' object cannot be interpreted as an integer`);
}
return Number(value);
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
return{effect,attr,mergeClasses,str,pyGet,when,each,signal,pyRound,pyMul,every,pySub,widgetKeys,value,floatStr,pyDiv,eq,pyKey,truthy,pyPosition,pyFormat,list,pyAdd,pySum,appUrl,computed,and,urlPath,urlQuery,router,mount};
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
return{ACCENT_RING,ICONS,Icon,Spinner,Button,Toast};
})();
const __m_app=(()=>{
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const Toast=__m_spidder_ui.Toast;
const cart=__rt.signal([]);
const set_cart=(v)=>cart.set(v);
const added_note=__rt.signal(({"n":0,"name":""}));
const set_added_note=(v)=>added_note.set(v);
const PRODUCTS=[({"id":"dot-grid","name":"Dot grid notebook","price":18.0,"colour":"bg-stone-300","note":"A5, 160 pages, lay-flat binding","about":"Cream paper with a faint 5 mm dot grid, thick enough for a fountain pen. The binding opens flat on the desk."}),({"id":"brass-pen","name":"Brass pen","price":42.0,"colour":"bg-amber-200","note":"Solid brass, refillable","about":"Machined from one bar of brass. It darkens as you use it, and takes any standard refill."}),({"id":"linen-journal","name":"Linen journal","price":28.0,"colour":"bg-emerald-900/80","note":"Cloth cover, ribbon marker","about":"A green linen cover over 200 lined pages, with two ribbons to keep your place."}),({"id":"desk-pad","name":"Desk pad","price":24.0,"colour":"bg-zinc-800","note":"50 tear-off sheets","about":"A week on every sheet, to plan in pencil and tear off on Friday."}),({"id":"ink","name":"Fountain pen ink","price":16.0,"colour":"bg-sky-900/80","note":"Blue-black, 50 ml","about":"A quick-drying blue-black that stays put on cheap paper and washes out of shirts."}),({"id":"pencils","name":"Pencil set","price":12.0,"colour":"bg-orange-200","note":"Six pencils, 2H to 4B","about":"Cedar pencils in six grades, from a light 2H for plans to a soft 4B for sketches."})];
function find(id){
let found;
found=PRODUCTS.filter((product)=>__rt.eq(__rt.pyKey(product,"id"),id));
return(__rt.truthy(found)?__rt.pyPosition(found,0):null);
}
function money(amount){
return("$"+__rt.pyFormat(amount,",.2f",false));
}
function added(lines,id,qty){
if(__rt.truthy(__rt.list(lines).filter((line)=>__rt.eq(__rt.pyKey(line,"id"),id)))){
return __rt.list(lines).map((line)=>(__rt.eq(__rt.pyKey(line,"id"),id)?({"id":__rt.pyKey(line,"id"),"qty":__rt.pyAdd(__rt.pyKey(line,"qty"),qty)}):line));
}
return[...lines,({"id":id,"qty":qty})];
}
function count(lines){
return __rt.pySum(__rt.list(lines).map((line)=>__rt.pyKey(line,"qty")));
}
function subtotal(lines){
return __rt.pySum(__rt.list(lines).map((line)=>__rt.pyMul(__rt.pyKey(find(__rt.pyKey(line,"id")),"price"),__rt.pyKey(line,"qty"))));
}
function Swatch(__props={}){
const product=__props.product;
const big=__props.big??(()=>false);
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("relative overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800 "+__rt.str((big()?"aspect-[3/2] sm:aspect-[4/3]":"aspect-[4/3]")))));
__el1.setAttribute("aria-hidden","true");
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",("absolute inset-x-[22%] top-[16%] bottom-[16%] rounded-md shadow-md dark:ring-1 dark:ring-white/15 "+__rt.str(__rt.pyKey(product(),"colour")))));
__el1.appendChild(__el2);
const __el3=document.createElement("div");
__el3.className="absolute top-[16%] bottom-[16%] left-[28%] w-px bg-black/10";
__el1.appendChild(__el3);
return __el1;
}
function Card(__props={}){
const product=__props.product;
function add(){
set_cart(added(cart.get(),__rt.pyKey(product(),"id"),1));
set_added_note(({"n":__rt.pyAdd(__rt.pyKey(added_note.get(),"n"),1),"name":__rt.pyKey(product(),"name")}));
return null;
}
const __el1=document.createElement("li");
__el1.className="flex flex-col";
const __el2=document.createElement("a");
__el2.className="group block";
__rt.effect(()=>__rt.attr(__el2,"href",__rt.appUrl(("/products/"+__rt.str(__rt.pyKey(product(),"id"))))));
const __c3=Swatch({product:()=>product()});
__el2.appendChild(__c3);
const __el4=document.createElement("p");
__el4.className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100 group-hover:underline";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyKey(product(),"name"));});
__el4.appendChild(__txt5);
__el2.appendChild(__el4);
__el1.appendChild(__el2);
const __el6=document.createElement("p");
__el6.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(product(),"note"));});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
const __el8=document.createElement("div");
__el8.className="mt-2 flex items-center justify-between";
const __el9=document.createElement("span");
__el9.className="text-sm tabular-nums text-zinc-900 dark:text-zinc-100";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(money(__rt.pyKey(product(),"price")));});
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __c11=Button({label:()=>"Add",on_click:add,variant:()=>"secondary",size:()=>"sm",icon:()=>"plus"});
__el8.appendChild(__c11);
__el1.appendChild(__el8);
return __el1;
}
function Shop(){
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("Stationery");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("Paper, pens and ink for the desk.");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("ul");
__el6.className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3";
const __list7=__rt.each(()=>PRODUCTS,(product)=>__rt.pyKey(product,"id"),(product)=>{
const __c8=Card({product:()=>product.get()});
return __c8;
});
__el6.appendChild(__list7);
__el1.appendChild(__el6);
return __el1;
}
function ProductDetail(__props={}){
const product=__props.product;
const choice=__rt.signal(({"id":"","qty":1,"added":false}));
const set_choice=(v)=>choice.set(v);
const mine=__rt.computed(()=>__rt.eq(__rt.pyKey(choice.get(),"id"),__rt.pyKey(product(),"id")));
const qty=__rt.computed(()=>(mine.get()?__rt.pyKey(choice.get(),"qty"):1));
const just_added=__rt.computed(()=>__rt.and(mine.get(),()=>__rt.pyKey(choice.get(),"added")));
const in_cart=__rt.computed(()=>__rt.pySum(cart.get().filter((line)=>__rt.eq(__rt.pyKey(line,"id"),__rt.pyKey(product(),"id"))).map((line)=>__rt.pyKey(line,"qty"))));
function set_qty(n){
set_choice(({"id":__rt.pyKey(product(),"id"),"qty":n,"added":false}));
return null;
}
function add(){
set_cart(added(cart.get(),__rt.pyKey(product(),"id"),qty.get()));
set_choice(({"id":__rt.pyKey(product(),"id"),"qty":1,"added":true}));
return null;
}
const __el1=document.createElement("div");
const __el2=document.createElement("a");
__el2.className="mb-5 inline-flex items-center gap-1 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50";
__el2.setAttribute("href",__rt.appUrl("/"));
const __c3=Icon({name:()=>"chevron-left",size:()=>"sm"});
__el2.appendChild(__c3);
const __el4=document.createElement("span");
const __txt5=document.createTextNode("All stationery");
__el4.appendChild(__txt5);
__el2.appendChild(__el4);
__el1.appendChild(__el2);
const __el6=document.createElement("div");
__el6.className="grid gap-6 sm:grid-cols-2 sm:gap-8";
const __c7=Swatch({product:()=>product(),big:()=>true});
__el6.appendChild(__c7);
const __el8=document.createElement("div");
__el8.className="flex flex-col";
const __el9=document.createElement("h1");
__el9.className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__rt.pyKey(product(),"name"));});
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("p");
__el11.className="mt-1 text-lg tabular-nums text-zinc-900 dark:text-zinc-100";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(money(__rt.pyKey(product(),"price")));});
__el11.appendChild(__txt12);
__el8.appendChild(__el11);
const __el13=document.createElement("p");
__el13.className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400";
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyKey(product(),"about"));});
__el13.appendChild(__txt14);
__el8.appendChild(__el13);
const __el15=document.createElement("div");
__el15.className="mt-6 flex items-center gap-3";
const __el16=document.createElement("div");
__el16.className="flex items-center rounded-lg ring-1 ring-zinc-200 dark:ring-zinc-800";
__el16.setAttribute("role","group");
__el16.setAttribute("aria-label","Quantity");
const __el17=document.createElement("button");
__el17.className="grid size-9 place-items-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 disabled:opacity-40";
__el17.setAttribute("type","button");
__el17.setAttribute("aria-label","One fewer");
__rt.effect(()=>__rt.attr(__el17,"disabled",(qty.get()<=1)));
__el17.addEventListener("click",()=>set_qty(__rt.pySub(qty.get(),1)));
const __c18=Icon({name:()=>"minus",size:()=>"sm"});
__el17.appendChild(__c18);
__el16.appendChild(__el17);
const __el19=document.createElement("span");
__el19.className="w-8 text-center text-sm tabular-nums text-zinc-900 dark:text-zinc-100";
__el19.setAttribute("aria-live","polite");
const __txt20=document.createTextNode("");
__rt.effect(()=>{__txt20.data=__rt.str(qty.get());});
__el19.appendChild(__txt20);
__el16.appendChild(__el19);
const __el21=document.createElement("button");
__el21.className="grid size-9 place-items-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50";
__el21.setAttribute("type","button");
__el21.setAttribute("aria-label","One more");
__el21.addEventListener("click",()=>set_qty(__rt.pyAdd(qty.get(),1)));
const __c22=Icon({name:()=>"plus",size:()=>"sm"});
__el21.appendChild(__c22);
__el16.appendChild(__el21);
__el15.appendChild(__el16);
const __c23=Button({label:()=>"Add to cart",on_click:add,className:()=>"flex-1"});
__el15.appendChild(__c23);
__el8.appendChild(__el15);
const __el24=document.createElement("p");
__el24.className="mt-3 flex min-h-5 items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-400";
__el24.setAttribute("role","status");
const __show25=__rt.when(()=>__rt.truthy(just_added.get()),()=>{
const __c26=Icon({name:()=>"check",size:()=>"sm",className:()=>"text-zinc-900 dark:text-zinc-100"});
return __c26;
},null);
__el24.appendChild(__show25);
const __show27=__rt.when(()=>__rt.truthy(just_added.get()),()=>{
const __el28=document.createElement("span");
const __txt29=document.createTextNode("");
__rt.effect(()=>{__txt29.data=("Added. "+__rt.str(in_cart.get())+" in your cart. ");});
__el28.appendChild(__txt29);
return __el28;
},null);
__el24.appendChild(__show27);
const __show30=__rt.when(()=>__rt.truthy(just_added.get()),()=>{
const __el31=document.createElement("a");
__el31.className="font-medium text-zinc-950 dark:text-zinc-50 underline";
__el31.setAttribute("href",__rt.appUrl("/cart"));
const __txt32=document.createTextNode("View cart");
__el31.appendChild(__txt32);
return __el31;
},null);
__el24.appendChild(__show30);
__el8.appendChild(__el24);
__el6.appendChild(__el8);
__el1.appendChild(__el6);
return __el1;
}
function Product(__props={}){
const id=__props.id;
const product=__rt.computed(()=>find(id()));
const __show1=__rt.when(()=>__rt.truthy(product.get()),()=>{
const __c2=ProductDetail({product:()=>product.get()});
return __c2;
},()=>{
const __c3=NotFound();
return __c3;
});
return __show1;
}
function Line(__props={}){
const line=__props.line;
const product=__rt.computed(()=>find(__rt.pyKey(line(),"id")));
const __el1=document.createElement("li");
__el1.className="flex items-center gap-4 py-4";
const __el2=document.createElement("div");
__el2.className="w-20 shrink-0";
const __c3=Swatch({product:()=>product.get()});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="min-w-0 flex-1";
const __el5=document.createElement("a");
__el5.className="text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:underline";
__rt.effect(()=>__rt.attr(__el5,"href",__rt.appUrl(("/products/"+__rt.str(__rt.pyKey(product.get(),"id"))))));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyKey(product.get(),"name"));});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("p");
__el7.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(money(__rt.pyKey(product.get(),"price")));});
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
const __el9=document.createElement("div");
__el9.className="mt-2 flex items-center gap-1";
const __el10=document.createElement("button");
__el10.className="grid size-7 place-items-center rounded-md text-zinc-600 dark:text-zinc-400 ring-1 ring-zinc-200 dark:ring-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50";
__el10.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el10,"aria-label",("One fewer "+__rt.str(__rt.pyKey(product.get(),"name")))));
__el10.addEventListener("click",()=>set_cart(((__rt.pyKey(line(),"qty")>1)?added(cart.get(),__rt.pyKey(line(),"id"),-1):cart.get().filter((other)=>(!__rt.eq(__rt.pyKey(other,"id"),__rt.pyKey(line(),"id")))))));
const __c11=Icon({name:()=>"minus",size:()=>"sm"});
__el10.appendChild(__c11);
__el9.appendChild(__el10);
const __el12=document.createElement("span");
__el12.className="w-7 text-center text-sm tabular-nums";
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(__rt.pyKey(line(),"qty"));});
__el12.appendChild(__txt13);
__el9.appendChild(__el12);
const __el14=document.createElement("button");
__el14.className="grid size-7 place-items-center rounded-md text-zinc-600 dark:text-zinc-400 ring-1 ring-zinc-200 dark:ring-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50";
__el14.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el14,"aria-label",("One more "+__rt.str(__rt.pyKey(product.get(),"name")))));
__el14.addEventListener("click",()=>set_cart(added(cart.get(),__rt.pyKey(line(),"id"),1)));
const __c15=Icon({name:()=>"plus",size:()=>"sm"});
__el14.appendChild(__c15);
__el9.appendChild(__el14);
__el4.appendChild(__el9);
__el1.appendChild(__el4);
const __el16=document.createElement("div");
__el16.className="flex flex-col items-end gap-2";
const __el17=document.createElement("span");
__el17.className="text-sm tabular-nums text-zinc-900 dark:text-zinc-100";
const __txt18=document.createTextNode("");
__rt.effect(()=>{__txt18.data=__rt.str(money(__rt.pyMul(__rt.pyKey(product.get(),"price"),__rt.pyKey(line(),"qty"))));});
__el17.appendChild(__txt18);
__el16.appendChild(__el17);
const __el19=document.createElement("button");
__el19.className="text-xs text-zinc-500 dark:text-zinc-400 underline hover:text-zinc-950 dark:hover:text-zinc-50";
__el19.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el19,"aria-label",("Remove "+__rt.str(__rt.pyKey(product.get(),"name")))));
__el19.addEventListener("click",()=>set_cart(cart.get().filter((other)=>(!__rt.eq(__rt.pyKey(other,"id"),__rt.pyKey(line(),"id"))))));
const __txt20=document.createTextNode("Remove");
__el19.appendChild(__txt20);
__el16.appendChild(__el19);
__el1.appendChild(__el16);
return __el1;
}
function Cart(){
const __el1=document.createElement("div");
__el1.className="mx-auto max-w-2xl";
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("Your cart");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>__rt.truthy(cart.get()),()=>{
const __el5=document.createElement("div");
__el5.className="mt-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 shadow-xs";
const __el6=document.createElement("ul");
__el6.className="divide-y divide-zinc-100 dark:divide-zinc-800";
const __list7=__rt.each(()=>cart.get(),(line)=>__rt.pyKey(line,"id"),(line)=>{
const __c8=Line({line:()=>line.get()});
return __c8;
});
__el6.appendChild(__list7);
__el5.appendChild(__el6);
const __el9=document.createElement("div");
__el9.className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 py-4";
const __el10=document.createElement("span");
__el10.className="text-sm text-zinc-600 dark:text-zinc-400";
const __txt11=document.createTextNode("Subtotal");
__el10.appendChild(__txt11);
__el9.appendChild(__el10);
const __el12=document.createElement("span");
__el12.className="text-base font-semibold tabular-nums text-zinc-950 dark:text-zinc-50";
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(money(subtotal(cart.get())));});
__el12.appendChild(__txt13);
__el9.appendChild(__el12);
__el5.appendChild(__el9);
return __el5;
},()=>{
const __el14=document.createElement("div");
__el14.className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-6 py-14 text-center";
const __el15=document.createElement("p");
__el15.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt16=document.createTextNode("Your cart is empty");
__el15.appendChild(__txt16);
__el14.appendChild(__el15);
const __el17=document.createElement("p");
__el17.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt18=document.createTextNode("Add something from any page and it waits here.");
__el17.appendChild(__txt18);
__el14.appendChild(__el17);
const __el19=document.createElement("a");
__el19.className="mt-5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3.5 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200";
__el19.setAttribute("href",__rt.appUrl("/"));
const __txt20=document.createTextNode("Browse stationery");
__el19.appendChild(__txt20);
__el14.appendChild(__el19);
return __el14;
});
__el1.appendChild(__show4);
return __el1;
}
function NotFound(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
const __el1=document.createElement("div");
__el1.className="py-16 text-center";
const __el2=document.createElement("h2");
__el2.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("Page not found");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=("Nothing lives at "+__rt.str(path.get())+".");});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("a");
__el6.className="mt-4 inline-block text-sm font-medium text-zinc-950 dark:text-zinc-50 underline";
__el6.setAttribute("href",__rt.appUrl("/"));
const __txt7=document.createTextNode("Back to the shop");
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
return __el1;
}
function CartLink(){
const items=__rt.computed(()=>count(cart.get()));
const __el1=document.createElement("a");
__el1.className="relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-200 dark:ring-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50";
__el1.setAttribute("href",__rt.appUrl("/cart"));
__rt.effect(()=>__rt.attr(__el1,"aria-label",("Cart, "+__rt.str(items.get())+" "+__rt.str(((items.get()===1)?"item":"items")))));
const __el2=document.createElement("span");
const __txt3=document.createTextNode("Cart");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs tabular-nums "+__rt.str((__rt.truthy(items.get())?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900":"bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400")))));
__el4.setAttribute("aria-hidden","true");
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(items.get());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function App(){
const __el1=document.createElement("div");
__el1.className="flex min-h-dvh w-full flex-col bg-white dark:bg-zinc-900";
const __el2=document.createElement("header");
__el2.className="border-b border-zinc-200 dark:border-zinc-800";
const __el3=document.createElement("div");
__el3.className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6";
const __el4=document.createElement("a");
__el4.className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
__el4.setAttribute("href",__rt.appUrl("/"));
const __el5=document.createElement("span");
const __txt6=document.createTextNode("Fieldnote");
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
__el3.appendChild(__el4);
const __el7=document.createElement("nav");
__el7.className="flex items-center gap-3";
__el7.setAttribute("aria-label","Main");
const __el8=document.createElement("a");
__el8.className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50";
__el8.setAttribute("href",__rt.appUrl("/"));
const __txt9=document.createTextNode("Shop");
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __c10=CartLink();
__el7.appendChild(__c10);
__el3.appendChild(__el7);
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el11=document.createElement("main");
__el11.className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6";
const __router12=__rt.router([
["/",(__p)=>Shop()],
["/products/\u003cid>",(__p)=>Product({id:()=>__p("id")})],
["/cart",(__p)=>Cart()],
],(__p)=>NotFound());
__el11.appendChild(__router12);
__el1.appendChild(__el11);
const __el13=document.createElement("div");
const __list14=__rt.each(()=>(__rt.truthy(__rt.pyKey(added_note.get(),"name"))?[added_note.get()]:[]),(note)=>__rt.pyKey(note,"n"),(note)=>{
const __c15=Toast({message:()=>(__rt.str(__rt.pyKey(note.get(),"name"))+". "+__rt.str(count(cart.get()))+" in your cart."),on_close:()=>set_added_note(({"n":__rt.pyKey(added_note.get(),"n"),"name":""})),seconds:()=>4,tone:()=>"success",title:()=>"Added to cart"});
return __c15;
});
__el13.appendChild(__list14);
__el1.appendChild(__el13);
return __el1;
}
return{cart,set_cart,added_note,set_added_note,PRODUCTS,find,money,added,count,subtotal,Swatch,Card,Shop,ProductDetail,Product,Line,Cart,NotFound,CartLink,App};
})();
const __x_cart=__m_app.cart;
const __x_set_cart=__m_app.set_cart;
const __x_added_note=__m_app.added_note;
const __x_set_added_note=__m_app.set_added_note;
const __x_PRODUCTS=__m_app.PRODUCTS;
const __x_find=__m_app.find;
const __x_money=__m_app.money;
const __x_added=__m_app.added;
const __x_count=__m_app.count;
const __x_subtotal=__m_app.subtotal;
const __x_Swatch=__m_app.Swatch;
const __x_Card=__m_app.Card;
const __x_Shop=__m_app.Shop;
const __x_ProductDetail=__m_app.ProductDetail;
const __x_Product=__m_app.Product;
const __x_Line=__m_app.Line;
const __x_Cart=__m_app.Cart;
const __x_NotFound=__m_app.NotFound;
const __x_CartLink=__m_app.CartLink;
const __x_App=__m_app.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_cart as cart,__x_set_cart as set_cart,__x_added_note as added_note,__x_set_added_note as set_added_note,__x_PRODUCTS as PRODUCTS,__x_find as find,__x_money as money,__x_added as added,__x_count as count,__x_subtotal as subtotal,__x_Swatch as Swatch,__x_Card as Card,__x_Shop as Shop,__x_ProductDetail as ProductDetail,__x_Product as Product,__x_Line as Line,__x_Cart as Cart,__x_NotFound as NotFound,__x_CartLink as CartLink,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
