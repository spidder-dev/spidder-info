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
function onMount(fn){
const alive=lifetime();
queueMicrotask(()=>{
if(alive())untrack(fn);
});
}
const TITLES=[];
let TITLE_BEFORE="";
function pageTitle(text){
const entry={text:""};
if(TITLES.length===0)TITLE_BEFORE=pageOwnTitle();
TITLES.push(entry);
effect(()=>{
entry.text=str(text());
showTitle();
});
lifetime(()=>{
TITLES.splice(TITLES.indexOf(entry),1);
showTitle();
});
}
function showTitle(){
const title=TITLES.length>0?TITLES[TITLES.length-1].text:TITLE_BEFORE;
if(document.title!==title)document.title=title;
}
function pageOwnTitle(){
const meta=document.querySelector('meta[name="spidder-title"]');
return meta?meta.content:document.title;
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
function pyBitOr(a,b){
if(isSet(a)&&isSet(b))return new PySet([...a.values(),...b.values()]);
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
return{effect,attr,mergeClasses,str,pyGet,when,computed,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,signal,set,eq,pyKey,truthy,pyPosition,uniqueId,onMount,focus,contains,appUrl,pageTitle,each,pySub,pyBitOr,urlPath,urlQuery,pyStartswith,router,mount};
})();
const __m_spidder_ui=(()=>{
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
return{ICONS,AVATAR_TONES,Icon,Badge,Avatar};
})();
const __m_app=(()=>{
const Avatar=__m_spidder_ui.Avatar;
const Badge=__m_spidder_ui.Badge;
const Icon=__m_spidder_ui.Icon;
const PLAIN="bg-none bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shadow-none";
const MESSAGES=[({"id":"m6","from":"Grace Hopper","subject":"Launch review moved to Thursday","time":"9:41","body":"The review is now Thursday at 10:00, same room. Bring the numbers from the beta, and the list of what is still open."}),({"id":"m5","from":"Alan Turing","subject":"Your invite to the design crit","time":"8:15","body":"We're looking at the new onboarding screens this afternoon. Come if you can; I'd like a second pair of eyes on the empty states."}),({"id":"m4","from":"Katherine Johnson","subject":"Numbers for the board deck","time":"Yesterday","body":"Attached are the figures for December. Growth held at 14%, and churn came down for the third month running."}),({"id":"m3","from":"Margaret Hamilton","subject":"Re: release checklist","time":"Yesterday","body":"I've added the rollback steps to the checklist. Nothing ships on Friday afternoons; we agreed on that one."}),({"id":"m2","from":"Edsger Dijkstra","subject":"A shorter way to write the scheduler","time":"Mon","body":"Two loops can become one if we keep the queue sorted as we go. I've sketched it in the doc; tell me what you think."}),({"id":"m1","from":"Ada Lovelace","subject":"Notes on the engine","time":"Sun","body":"Here are my notes from Saturday. The second table is the one that matters; the rest is working."})];
const SENT=[({"to":"Grace Hopper","subject":"Re: Launch review moved to Thursday","time":"9:52"}),({"to":"Team","subject":"Friday's demo, and who is showing what","time":"Mon"})];
const unread=__rt.signal(__rt.set(["m6","m5"]));
const set_unread=(v)=>unread.set(v);
const starred=__rt.signal(__rt.set(["m4"]));
const set_starred=(v)=>starred.set(v);
const first=__rt.signal(true);
const set_first=(v)=>first.set(v);
function find(id){
let found;
found=MESSAGES.filter((message)=>__rt.eq(__rt.pyKey(message,"id"),id));
return(__rt.truthy(found)?__rt.pyPosition(found,0):null);
}
function tab(name,count=0){
return(__rt.truthy(count)?("("+__rt.str(count)+") "+__rt.str(name)+" · Relay"):(__rt.str(name)+" · Relay"));
}
function Heading(__props={}){
const text=__props.text;
const sub=__props.sub??(()=>"");
const heading=__rt.uniqueId("heading");
__rt.onMount(()=>(first.get()?set_first(false):__rt.focus(heading)));
const __el1=document.createElement("div");
__el1.className="mb-5";
const __el2=document.createElement("h1");
__el2.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 outline-none";
__rt.attr(__el2,"id",heading);
__el2.setAttribute("tabindex","-1");
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(text());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>sub(),()=>{
const __el5=document.createElement("p");
__el5.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(sub());});
__el5.appendChild(__txt6);
return __el5;
},null);
__el1.appendChild(__show4);
return __el1;
}
function Row(__props={}){
const message=__props.message;
const new$=__rt.computed(()=>__rt.contains(unread.get(),__rt.pyKey(message(),"id")));
const __el1=document.createElement("li");
const __el2=document.createElement("a");
__el2.className="flex items-start gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50";
__rt.effect(()=>__rt.attr(__el2,"href",__rt.appUrl(("/messages/"+__rt.str(__rt.pyKey(message(),"id"))))));
__rt.effect(()=>__rt.attr(__el2,"aria-label",((__rt.str(__rt.pyKey(message(),"from"))+": "+__rt.str(__rt.pyKey(message(),"subject")))+(new$.get()?", unread":""))));
const __c3=Avatar({name:()=>__rt.pyKey(message(),"from"),size:()=>"sm",className:()=>PLAIN});
__el2.appendChild(__c3);
const __el4=document.createElement("div");
__el4.className="min-w-0 flex-1";
const __el5=document.createElement("div");
__el5.className="flex items-baseline justify-between gap-3";
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("truncate text-sm "+__rt.str((new$.get()?"font-semibold text-zinc-950 dark:text-zinc-50":"text-zinc-700 dark:text-zinc-300")))));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(message(),"from"));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __el8=document.createElement("span");
__el8.className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(message(),"time"));});
__el8.appendChild(__txt9);
__el5.appendChild(__el8);
__el4.appendChild(__el5);
const __el10=document.createElement("p");
__rt.effect(()=>__rt.attr(__el10,"class",("truncate text-sm "+__rt.str((new$.get()?"font-medium text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400")))));
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__rt.pyKey(message(),"subject"));});
__el10.appendChild(__txt11);
__el4.appendChild(__el10);
__el2.appendChild(__el4);
const __el12=document.createElement("span");
__rt.effect(()=>__rt.attr(__el12,"class",("mt-2 size-2 shrink-0 rounded-full "+__rt.str((new$.get()?"bg-zinc-900 dark:bg-zinc-100":"bg-transparent")))));
__el12.setAttribute("aria-hidden","true");
__el2.appendChild(__el12);
__el1.appendChild(__el2);
return __el1;
}
function Inbox(){
__rt.pageTitle(()=>tab("Inbox",__rt.len(unread.get())));
const __el1=document.createElement("div");
const __c2=Heading({text:()=>"Inbox",sub:()=>(__rt.truthy(unread.get())?(__rt.str(__rt.len(unread.get()))+" unread"):"All caught up")});
__el1.appendChild(__c2);
const __el3=document.createElement("ul");
__el3.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900";
const __list4=__rt.each(()=>MESSAGES,(message)=>__rt.pyKey(message,"id"),(message)=>{
const __c5=Row({message:()=>message.get()});
return __c5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
return __el1;
}
function Starred(){
const marked=__rt.computed(()=>MESSAGES.filter((message)=>__rt.contains(starred.get(),__rt.pyKey(message,"id"))));
__rt.pageTitle(()=>tab("Starred"));
const __el1=document.createElement("div");
const __c2=Heading({text:()=>"Starred",sub:()=>(__rt.str(__rt.len(marked.get()))+" kept for later")});
__el1.appendChild(__c2);
const __show3=__rt.when(()=>__rt.truthy(marked.get()),()=>{
const __el4=document.createElement("ul");
__el4.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900";
const __list5=__rt.each(()=>marked.get(),(message)=>__rt.pyKey(message,"id"),(message)=>{
const __c6=Row({message:()=>message.get()});
return __c6;
});
__el4.appendChild(__list5);
return __el4;
},()=>{
const __el7=document.createElement("p");
__el7.className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("Star a message to keep it here.");
__el7.appendChild(__txt8);
return __el7;
});
__el1.appendChild(__show3);
return __el1;
}
function Sent(){
__rt.pageTitle(()=>tab("Sent"));
const __el1=document.createElement("div");
const __c2=Heading({text:()=>"Sent"});
__el1.appendChild(__c2);
const __el3=document.createElement("ul");
__el3.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900";
const __list4=__rt.each(()=>SENT,(sent)=>__rt.pyKey(sent,"subject"),(sent)=>{
const __el5=document.createElement("li");
__el5.className="flex items-baseline justify-between gap-3 px-4 py-3";
const __el6=document.createElement("div");
__el6.className="min-w-0";
const __el7=document.createElement("p");
__el7.className="truncate text-sm text-zinc-700 dark:text-zinc-300";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=("To "+__rt.str(__rt.pyKey(sent.get(),"to")));});
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("p");
__el9.className="truncate text-sm text-zinc-600 dark:text-zinc-400";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__rt.pyKey(sent.get(),"subject"));});
__el9.appendChild(__txt10);
__el6.appendChild(__el9);
__el5.appendChild(__el6);
const __el11=document.createElement("span");
__el11.className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyKey(sent.get(),"time"));});
__el11.appendChild(__txt12);
__el5.appendChild(__el11);
return __el5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
return __el1;
}
function Reading(__props={}){
const message=__props.message;
const kept=__rt.computed(()=>__rt.contains(starred.get(),__rt.pyKey(message(),"id")));
__rt.onMount(()=>set_unread(__rt.pySub(unread.get(),__rt.set([__rt.pyKey(message(),"id")]))));
__rt.pageTitle(()=>tab(__rt.pyKey(message(),"subject")));
const __el1=document.createElement("div");
__el1.className="max-w-2xl";
const __el2=document.createElement("a");
__el2.className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50";
__el2.setAttribute("href",__rt.appUrl("/"));
const __c3=Icon({name:()=>"chevron-left",size:()=>"sm"});
__el2.appendChild(__c3);
const __el4=document.createElement("span");
const __txt5=document.createTextNode("Inbox");
__el4.appendChild(__txt5);
__el2.appendChild(__el4);
__el1.appendChild(__el2);
const __c6=Heading({text:()=>__rt.pyKey(message(),"subject")});
__el1.appendChild(__c6);
const __el7=document.createElement("div");
__el7.className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5";
const __el8=document.createElement("div");
__el8.className="flex items-center gap-3";
const __c9=Avatar({name:()=>__rt.pyKey(message(),"from"),size:()=>"sm",className:()=>PLAIN});
__el8.appendChild(__c9);
const __el10=document.createElement("div");
__el10.className="min-w-0 flex-1";
const __el11=document.createElement("p");
__el11.className="text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyKey(message(),"from"));});
__el11.appendChild(__txt12);
__el10.appendChild(__el11);
const __el13=document.createElement("p");
__el13.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=("To you · "+__rt.str(__rt.pyKey(message(),"time")));});
__el13.appendChild(__txt14);
__el10.appendChild(__el13);
__el8.appendChild(__el10);
const __el15=document.createElement("button");
__rt.effect(()=>__rt.attr(__el15,"class",("rounded-md px-2.5 py-1 text-sm font-medium ring-1 "+__rt.str((kept.get()?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 ring-zinc-900 dark:ring-zinc-100":"text-zinc-700 dark:text-zinc-300 ring-zinc-200 dark:ring-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50")))));
__el15.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el15,"aria-pressed",(kept.get()?"true":"false")));
__el15.addEventListener("click",()=>set_starred((kept.get()?__rt.pySub(starred.get(),__rt.set([__rt.pyKey(message(),"id")])):__rt.pyBitOr(starred.get(),__rt.set([__rt.pyKey(message(),"id")])))));
const __el16=document.createElement("span");
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str((kept.get()?"Starred":"Star"));});
__el16.appendChild(__txt17);
__el15.appendChild(__el16);
__el8.appendChild(__el15);
__el7.appendChild(__el8);
const __el18=document.createElement("p");
__el18.className="mt-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300";
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(__rt.pyKey(message(),"body"));});
__el18.appendChild(__txt19);
__el7.appendChild(__el18);
__el1.appendChild(__el7);
return __el1;
}
function Message(__props={}){
const id=__props.id;
const message=__rt.computed(()=>find(id()));
const __show1=__rt.when(()=>__rt.truthy(message.get()),()=>{
const __c2=Reading({message:()=>message.get()});
return __c2;
},()=>{
const __c3=NotFound();
return __c3;
});
return __show1;
}
function NotFound(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
__rt.pageTitle(()=>tab("Not found"));
const __el1=document.createElement("div");
const __c2=Heading({text:()=>"Page not found",sub:()=>("Nothing lives at "+__rt.str(path.get())+".")});
__el1.appendChild(__c2);
const __el3=document.createElement("a");
__el3.className="text-sm font-medium text-zinc-950 dark:text-zinc-50 underline";
__el3.setAttribute("href",__rt.appUrl("/"));
const __txt4=document.createTextNode("Back to the inbox");
__el3.appendChild(__txt4);
__el1.appendChild(__el3);
return __el1;
}
function MenuLink(__props={}){
const label=__props.label;
const to=__props.to;
const icon=__props.icon;
const count=__props.count??(()=>0);
const path=__rt.urlPath();
const _=__rt.urlQuery();
const here=__rt.computed(()=>((path.get()===to())||((to()==="/")&&__rt.pyStartswith(path.get(),"/messages/"))));
const __el1=document.createElement("a");
__rt.effect(()=>__rt.attr(__el1,"class",("flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap "+__rt.str((here.get()?"bg-zinc-200/70 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-50")))));
__rt.effect(()=>__rt.attr(__el1,"href",__rt.appUrl(to())));
__rt.effect(()=>__rt.attr(__el1,"aria-current",(here.get()?"page":null)));
__rt.effect(()=>__rt.attr(__el1,"aria-label",(count()?(__rt.str(label())+", "+__rt.str(count())+" unread"):null)));
const __c2=Icon({name:()=>icon(),className:()=>(here.get()?"text-zinc-950 dark:text-zinc-50":"text-zinc-400 dark:text-zinc-500")});
__el1.appendChild(__c2);
const __el3=document.createElement("span");
__el3.className="flex-1";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
__el1.appendChild(__el3);
const __show5=__rt.when(()=>count(),()=>{
const __el6=document.createElement("span");
__el6.className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(count());});
__el6.appendChild(__txt7);
return __el6;
},null);
__el1.appendChild(__show5);
return __el1;
}
function App(){
const __el1=document.createElement("div");
__el1.className="flex min-h-dvh w-full flex-col bg-zinc-50 dark:bg-zinc-950 md:flex-row";
const __el2=document.createElement("aside");
__el2.className="shrink-0 border-b border-zinc-200 dark:border-zinc-800 p-3 md:w-56 md:border-r md:border-b-0";
const __el3=document.createElement("div");
__el3.className="mb-3 hidden items-center gap-2 px-2.5 md:flex";
const __el4=document.createElement("span");
__el4.className="grid size-7 place-items-center rounded-lg bg-zinc-900 dark:bg-zinc-100 text-xs font-semibold text-white dark:text-zinc-900";
__el4.setAttribute("aria-hidden","true");
const __txt5=document.createTextNode("R");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt7=document.createTextNode("Relay");
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
const __c8=Badge({label:()=>"Beta",tone:()=>"slate",className:()=>"ml-auto"});
__el3.appendChild(__c8);
__el2.appendChild(__el3);
const __el9=document.createElement("nav");
__el9.setAttribute("aria-label","Mailboxes");
const __el10=document.createElement("ul");
__el10.className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5";
const __el11=document.createElement("li");
const __c12=MenuLink({label:()=>"Inbox",to:()=>"/",icon:()=>"mail",count:()=>__rt.len(unread.get())});
__el11.appendChild(__c12);
__el10.appendChild(__el11);
const __el13=document.createElement("li");
const __c14=MenuLink({label:()=>"Starred",to:()=>"/starred",icon:()=>"check"});
__el13.appendChild(__c14);
__el10.appendChild(__el13);
const __el15=document.createElement("li");
const __c16=MenuLink({label:()=>"Sent",to:()=>"/sent",icon:()=>"arrow-right"});
__el15.appendChild(__c16);
__el10.appendChild(__el15);
__el9.appendChild(__el10);
__el2.appendChild(__el9);
__el1.appendChild(__el2);
const __el17=document.createElement("main");
__el17.className="min-w-0 flex-1 px-4 py-6 sm:px-8";
const __router18=__rt.router([
["/",(__p)=>Inbox()],
["/starred",(__p)=>Starred()],
["/sent",(__p)=>Sent()],
["/messages/\u003cid>",(__p)=>Message({id:()=>__p("id")})],
],(__p)=>NotFound());
__el17.appendChild(__router18);
__el1.appendChild(__el17);
return __el1;
}
return{PLAIN,MESSAGES,SENT,unread,set_unread,starred,set_starred,first,set_first,find,tab,Heading,Row,Inbox,Starred,Sent,Reading,Message,NotFound,MenuLink,App};
})();
const __x_PLAIN=__m_app.PLAIN;
const __x_MESSAGES=__m_app.MESSAGES;
const __x_SENT=__m_app.SENT;
const __x_unread=__m_app.unread;
const __x_set_unread=__m_app.set_unread;
const __x_starred=__m_app.starred;
const __x_set_starred=__m_app.set_starred;
const __x_first=__m_app.first;
const __x_set_first=__m_app.set_first;
const __x_find=__m_app.find;
const __x_tab=__m_app.tab;
const __x_Heading=__m_app.Heading;
const __x_Row=__m_app.Row;
const __x_Inbox=__m_app.Inbox;
const __x_Starred=__m_app.Starred;
const __x_Sent=__m_app.Sent;
const __x_Reading=__m_app.Reading;
const __x_Message=__m_app.Message;
const __x_NotFound=__m_app.NotFound;
const __x_MenuLink=__m_app.MenuLink;
const __x_App=__m_app.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_PLAIN as PLAIN,__x_MESSAGES as MESSAGES,__x_SENT as SENT,__x_unread as unread,__x_set_unread as set_unread,__x_starred as starred,__x_set_starred as set_starred,__x_first as first,__x_set_first as set_first,__x_find as find,__x_tab as tab,__x_Heading as Heading,__x_Row as Row,__x_Inbox as Inbox,__x_Starred as Starred,__x_Sent as Sent,__x_Reading as Reading,__x_Message as Message,__x_NotFound as NotFound,__x_MenuLink as MenuLink,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
