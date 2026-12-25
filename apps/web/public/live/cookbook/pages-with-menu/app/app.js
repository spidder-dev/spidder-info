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
function chooserOf(builder,args){
if(typeof builder!=="function"){
throw pyError("TypeError",`'${typeName(builder)}' object is not callable`);
}
return builder(...args);
}
function pick(builder,args,fallback){
const choose=chooserOf(builder,args);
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
function giveFocusBack(previous,el){
const active=document.activeElement;
const lost=!active||active===document.body||el.contains(active);
if(lost&&previous&&previous!==document.body&&previous.isConnected)previous.focus();
}
function after(seconds,fn){
let id=null;
const alive=lifetime(()=>clearTimeout(id));
queueMicrotask(()=>{
if(alive())id=setTimeout(()=>untrack(fn),untrack(seconds)*1000);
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
function pyUnpack(value,count){
if(!(typeof value==="string"||Array.isArray(value)||isDict(value))){
throw pyError("TypeError",`cannot unpack non-iterable ${typeOf(value)} object`);
}
const items=toList(value);
if(items.length<count){
throw pyError("ValueError",`not enough values to unpack (expected ${count}, got ${items.length})`);
}
if(items.length>count)throw pyError("ValueError",`too many values to unpack (expected ${count})`);
return items;
}
function pyDestructure(value,shape){
const out=[];
destructureInto(value,shape,out);
return out;
}
function destructureInto(value,shape,out){
const star=shape.indexOf("*");
let items;
if(star<0){
items=pyUnpack(value,shape.length);
}else{
if(!(typeof value==="string"||Array.isArray(value)||isDict(value))){
throw pyError("TypeError",`cannot unpack non-iterable ${typeOf(value)} object`);
}
const all=toList(value);
const after=shape.length-star-1;
if(all.length<shape.length-1){
throw pyError(
"ValueError",
`not enough values to unpack (expected at least ${shape.length - 1}, got ${all.length})`,
);
}
items=[...all.slice(0,star),all.slice(star,all.length-after),...all.slice(all.length-after)];
}
for(let i=0;i<shape.length;i++){
if(Array.isArray(shape[i]))destructureInto(items[i],shape[i],out);
else out.push(items[i]);
}
}
function pyDestructureAll(items,shape){
return list(items).map((item)=>pyDestructure(item,shape));
}
function pyCall(callee,...args){
if(typeof callee!=="function"){
throw pyError("TypeError",`'${typeOf(callee)}' object is not callable`);
}
return callee(...args);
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
return{effect,attr,mergeClasses,str,pyGet,computed,pyMin,pyMax,when,pyRound,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,uniqueId,modal,focusSoon,pyRange,eq,pyAbs,pySub,each,pyEnumerate,signal,pyFloordiv,pyMul,sorted,and,truthy,pyKey,pyPosition,pick,pyCall,or,tuple,pyStartswith,list,pyDiv,pySum,appUrl,urlPath,urlQuery,pyDestructureAll,router,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
const _PANEL=({"right":"inset-y-0 right-0 h-dvh w-full border-l","left":"inset-y-0 left-0 h-dvh w-full border-r","bottom":"inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-3xl border-t"});
const _FLOATING=({"right":"inset-y-3 right-3 h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] rounded-3xl","left":"inset-y-3 left-3 h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] rounded-3xl","bottom":"inset-x-3 bottom-3 mx-auto max-h-[85dvh] rounded-3xl"});
const _SLIDE_FROM=({"right":"starting:translate-x-full","left":"starting:-translate-x-full","bottom":"starting:translate-y-full"});
const _WIDTH=({"sm":"max-w-sm","md":"max-w-md","lg":"max-w-xl"});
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
function Progress(__props={}){
const value=__props.value;
const label=__props.label??(()=>"");
const tone=__props.tone??(()=>"accent");
const className=__props.className??(()=>"");
const shown=__rt.computed(()=>__rt.pyMin(__rt.pyMax(value(),0),100));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses("flex w-full flex-col gap-2",className())));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("div");
__el3.className="flex items-center justify-between text-sm";
const __el4=document.createElement("span");
__el4.className="font-medium text-zinc-800 dark:text-zinc-200";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(label());});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(__rt.pyRound(shown.get()))+"%");});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el8=document.createElement("div");
__el8.className="relative h-2 w-full overflow-hidden rounded-full bg-zinc-950/[0.06] dark:bg-white/[0.07] inset-shadow-[0_1px_2px_rgb(24_24_27/0.08)] forced-colors:border forced-colors:border-[color:CanvasText]";
__el8.setAttribute("role","progressbar");
__rt.effect(()=>__rt.attr(__el8,"aria-label",(label()?label():"Progress")));
__el8.setAttribute("aria-valuemin","0");
__el8.setAttribute("aria-valuemax","100");
__rt.effect(()=>__rt.attr(__el8,"aria-valuenow",__rt.str(__rt.pyRound(shown.get()))));
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:bg-none "+__rt.str(((tone()==="green")?"bg-linear-to-r from-emerald-400 to-teal-500":"bg-accent")))));
__rt.effect(()=>__rt.attr(__el9,"style",("width: "+__rt.str(shown.get())+"%")));
const __el10=document.createElement("span");
__el10.className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.4),transparent)] bg-size-[200%_100%] animate-spidder-shimmer motion-reduce:hidden forced-colors:hidden";
__el9.appendChild(__el10);
__el8.appendChild(__el9);
__el1.appendChild(__el8);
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
function Drawer(__props={}){
const title=__props.title;
const on_close=__props.on_close;
const content=__props.content??null;
const children=__props.children??null;
const description=__props.description??(()=>"");
const side=__props.side??(()=>"right");
const size=__props.size??(()=>"md");
const variant=__props.variant??(()=>"attached");
const className=__props.className??(()=>"");
const panel=__rt.uniqueId("drawer");
const floating=__rt.computed(()=>(variant()==="floating"));
const __el1=document.createElement("dialog");
__el1.className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent";
__rt.modal(__el1);
__rt.attr(__el1,"aria-labelledby",(__rt.str(panel)+"-title"));
__rt.effect(()=>__rt.attr(__el1,"aria-describedby",(description()?(__rt.str(panel)+"-description"):null)));
__el1.addEventListener("close",()=>{if(on_close)on_close();});
const __el2=document.createElement("div");
__el2.className="fixed inset-0 bg-zinc-950/40 dark:bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 starting:opacity-0 motion-reduce:transition-none";
__el2.addEventListener("click",()=>{if(on_close)on_close();});
__el1.appendChild(__el2);
const __el3=document.createElement("div");
__rt.effect(()=>__rt.attr(__el3,"class",__rt.mergeClasses(("fixed flex flex-col overflow-hidden bg-white dark:bg-zinc-900 focus:outline-none transition-transform duration-500 ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none forced-colors:border "+__rt.str((floating.get()?__rt.pyAt(_FLOATING,side()):__rt.pyAt(_PANEL,side())))+" "+__rt.str(__rt.pyAt(_SLIDE_FROM,side()))+" "+__rt.str((((side()==="bottom")&&(!floating.get()))?"":__rt.pyAt(_WIDTH,size())))+__rt.str((floating.get()?" ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_24px_64px_-16px_rgb(24_24_27/0.45)]":" border-zinc-950/10 dark:border-white/[0.14] shadow-[0_0_64px_-16px_rgb(24_24_27/0.4)]"))),className())));
__el3.setAttribute("tabindex","-1");
__el3.setAttribute("autofocus","");
__rt.focusSoon(__el3);
const __show4=__rt.when(()=>(side()==="bottom"),()=>{
const __el5=document.createElement("span");
__el5.className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-zinc-950/10 dark:bg-white/[0.12]";
__el5.setAttribute("aria-hidden","true");
return __el5;
},null);
__el3.appendChild(__show4);
const __el6=document.createElement("div");
__rt.effect(()=>__rt.attr(__el6,"class",("flex shrink-0 items-start justify-between gap-4 px-6 "+__rt.str(((side()==="bottom")?"pt-4 pb-2":"pt-6 pb-4")))));
const __el7=document.createElement("div");
__el7.className="flex flex-col gap-1";
const __el8=document.createElement("h2");
__el8.className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
__rt.attr(__el8,"id",(__rt.str(panel)+"-title"));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(title());});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __show10=__rt.when(()=>description(),()=>{
const __el11=document.createElement("p");
__el11.className="text-sm/6 text-zinc-500 dark:text-zinc-400";
__rt.attr(__el11,"id",(__rt.str(panel)+"-description"));
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(description());});
__el11.appendChild(__txt12);
return __el11;
},null);
__el7.appendChild(__show10);
__el6.appendChild(__el7);
const __el13=document.createElement("button");
__rt.attr(__el13,"class",("-mt-1 -mr-2 shrink-0 cursor-pointer rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 transition hover:rotate-90 hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-700 dark:hover:text-zinc-300 motion-reduce:hover:rotate-0 "+__rt.str(ACCENT_RING)));
__el13.setAttribute("type","button");
__el13.setAttribute("aria-label","Close");
__el13.addEventListener("click",()=>{if(on_close)on_close();});
const __c14=Icon({name:()=>"x"});
__el13.appendChild(__c14);
__el6.appendChild(__el13);
__el3.appendChild(__el6);
const __el15=document.createElement("div");
__el15.className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6 text-sm text-zinc-700 dark:text-zinc-300 has-[>[data-drawer-footer]]:pb-0";
const __slot16=content?content():document.createDocumentFragment();
__el15.appendChild(__slot16);
const __slot17=children?children():document.createDocumentFragment();
__el15.appendChild(__slot17);
__el3.appendChild(__el15);
__el1.appendChild(__el3);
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
__rt.effect(()=>__rt.attr(__el4,"class",(_STEP+ACCENT_RING+(first.get()?" cursor-not-allowed text-zinc-400 dark:text-zinc-500":" text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")+((variant()==="simple")?" pr-3 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-xs":""))));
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
__rt.effect(()=>__rt.attr(__el8,"class",("px-3 text-sm whitespace-nowrap text-zinc-500 dark:text-zinc-400 tabular-nums "+__rt.str(((variant()==="simple")?"":"sm:hidden")))));
const __el9=document.createElement("span");
const __txt10=document.createTextNode("Page ");
__el9.appendChild(__txt10);
__el8.appendChild(__el9);
const __el11=document.createElement("span");
__el11.className="font-medium text-zinc-900 dark:text-zinc-100";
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
__el19.className="grid w-6 place-items-center text-zinc-400 dark:text-zinc-500";
__el19.setAttribute("aria-hidden","true");
const __txt20=document.createTextNode("…");
__el19.appendChild(__txt20);
return __el19;
},null);
__el17.appendChild(__show18);
const __el21=document.createElement("button");
__rt.effect(()=>__rt.attr(__el21,"class",("grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm tabular-nums transition duration-150 motion-reduce:transition-none "+__rt.str(ACCENT_RING)+__rt.str((__rt.eq(__item0.get().at(1),page())?" bg-accent bg-linear-to-b from-white/15 to-transparent font-semibold text-accent-contrast shadow-sm shadow-accent/25 ring-1 ring-accent-strong forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas]":" font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")))));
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
__rt.effect(()=>__rt.attr(__el24,"class",(_STEP+ACCENT_RING+(last.get()?" cursor-not-allowed text-zinc-400 dark:text-zinc-500":" text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950/[0.04] dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-zinc-50")+((variant()==="simple")?" pl-3 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-xs":""))));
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
const shown=__rt.computed(()=>(sort_by.get()?[...__rt.sorted(rows().filter((row)=>(__rt.pyAt(row,sort_by.get())!==null)),((row)=>__rt.pyAt(row,sort_by.get())),descending.get()),...rows().filter((row)=>(__rt.pyAt(row,sort_by.get())===null))]:rows()));
function sort(key){
let again,stop;
again=__rt.eq(sort_by.get(),key);
stop=__rt.and(again,()=>descending.get());
set_sort_by((__rt.truthy(stop)?"":key));
set_descending(__rt.and(again,()=>(!__rt.truthy(stop))));
set_page(1);
return null;
}
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("relative overflow-x-auto rounded-2xl "+__rt.str(SURFACE)),className())));
const __c2=_TableGrid({columns:()=>columns(),rows:()=>(page_size()?__rt.pySlice(shown.get(),start.get(),end.get(),null):shown.get()),sort_by:()=>sort_by.get(),descending:()=>descending.get(),on_sort:sort,cell:cell,striped:()=>striped(),label:()=>label()});
__el1.appendChild(__c2);
const __show3=__rt.when(()=>(!__rt.truthy(shown.get())),()=>{
const __c4=_TableEmpty({text:()=>empty()});
return __c4;
},null);
__el1.appendChild(__show3);
const __show5=__rt.when(()=>(pages.get()>1),()=>{
const __c6=_TableFooter({first:()=>(start.get()+1),last:()=>end.get(),total:()=>__rt.str(__rt.len(rows())),page:()=>current.get(),pages:()=>pages.get(),on_page:set_page,label:()=>label()});
return __c6;
},null);
__el1.appendChild(__show5);
return __el1;
}
function _TableGrid(__props={}){
const columns=__props.columns;
const rows=__props.rows;
const sort_by=__props.sort_by;
const descending=__props.descending;
const on_sort=__props.on_sort;
const cell=__props.cell??null;
const striped=__props.striped??(()=>false);
const label=__props.label??(()=>"");
const children=__props.children??null;
const __el1=document.createElement("table");
__el1.className="w-full border-collapse text-left text-sm";
__rt.effect(()=>__rt.attr(__el1,"aria-label",(label()?label():null)));
const __el2=document.createElement("thead");
__el2.className="border-b border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-800/40";
const __el3=document.createElement("tr");
const __list4=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el5=document.createElement("th");
__rt.effect(()=>__rt.attr(__el5,"class",("px-5 py-3 text-[11px] font-semibold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase "+__rt.str(((__rt.pyGet(column.get(),"align","left")==="right")?"text-right":"text-left")))));
__el5.setAttribute("scope","col");
__rt.effect(()=>__rt.attr(__el5,"aria-sort",(__rt.eq(__rt.pyKey(column.get(),"key"),sort_by())?(descending()?"descending":"ascending"):null)));
const __show6=__rt.when(()=>__rt.truthy(__rt.pyGet(column.get(),"sortable",true)),()=>{
const __el7=document.createElement("button");
__rt.effect(()=>__rt.attr(__el7,"class",("group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 uppercase transition hover:text-zinc-950 dark:hover:text-zinc-50 "+__rt.str(ACCENT_RING)+" "+__rt.str((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by())?"text-zinc-950 dark:text-zinc-50":"")))));
__el7.setAttribute("type","button");
__el7.addEventListener("click",()=>on_sort(__rt.pyKey(column.get(),"key")));
const __el8=document.createElement("span");
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(column.get(),"label"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("span");
__rt.effect(()=>__rt.attr(__el10,"class",("transition "+__rt.str((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by())?"opacity-100":"opacity-0 group-hover:opacity-50")))));
const __c11=Icon({name:()=>((__rt.eq(__rt.pyKey(column.get(),"key"),sort_by())&&(!descending()))?"chevron-up":"chevron-down"),size:()=>"sm"});
__el10.appendChild(__c11);
__el7.appendChild(__el10);
return __el7;
},()=>{
const __show12=__rt.when(()=>__rt.truthy(__rt.pyKey(column.get(),"label")),()=>{
const __el13=document.createElement("span");
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyKey(column.get(),"label"));});
__el13.appendChild(__txt14);
return __el13;
},()=>{
const __el15=document.createElement("span");
__el15.className="sr-only";
const __txt16=document.createTextNode("");
__rt.effect(()=>{__txt16.data=__rt.str(__rt.pyKey(column.get(),"key"));});
__el15.appendChild(__txt16);
return __el15;
});
return __show12;
});
__el5.appendChild(__show6);
return __el5;
});
__el3.appendChild(__list4);
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el17=document.createElement("tbody");
__el17.className="divide-y divide-zinc-950/[0.05] dark:divide-white/10";
const __list18=__rt.each(()=>rows(),null,(row)=>{
const __el19=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el19,"class",("transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 hover:shadow-[inset_3px_0_0_var(--color-accent)] "+__rt.str((striped()?"even:bg-zinc-50/60 dark:even:bg-zinc-800/30":"")))));
const __list20=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __el21=document.createElement("td");
__rt.effect(()=>__rt.attr(__el21,"class",("px-5 py-3.5 whitespace-nowrap "+__rt.str(((__rt.pyGet(column.get(),"align","left")==="right")?"text-right text-zinc-700 dark:text-zinc-300 tabular-nums":(__rt.eq(__rt.pyKey(column.get(),"key"),__rt.pyKey(__rt.pyPosition(columns(),0),"key"))?"font-medium text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400"))))));
const __show22=__rt.when(()=>__rt.truthy(cell),()=>{
const __pick23=__rt.pick(cell,[{get:()=>row.get()},{get:()=>__rt.pyKey(column.get(),"key")}],()=>{
const __c24=TableCell({column:()=>column.get(),row:()=>row.get()});
return __c24;
});
return __pick23;
},()=>{
const __c25=TableCell({column:()=>column.get(),row:()=>row.get()});
return __c25;
});
__el21.appendChild(__show22);
return __el21;
});
__el19.appendChild(__list20);
return __el19;
});
__el17.appendChild(__list18);
__el1.appendChild(__el17);
const __slot26=children?children():document.createDocumentFragment();
__el1.appendChild(__slot26);
return __el1;
}
function _TableEmpty(__props={}){
const text=__props.text;
const __el1=document.createElement("div");
__el1.className="flex flex-col items-center gap-3 px-4 py-14 text-center";
const __el2=document.createElement("span");
__el2.className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-b from-zinc-50 dark:from-zinc-800/50 to-zinc-100 dark:to-zinc-800 text-zinc-400 dark:text-zinc-500 ring-1 ring-inset ring-zinc-950/5 dark:ring-white/10";
const __c3=Icon({name:()=>"search",size:()=>"lg"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="text-sm font-medium text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(text());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function _TableFooter(__props={}){
const first=__props.first;
const last=__props.last;
const total=__props.total;
const page=__props.page;
const pages=__props.pages;
const on_page=__props.on_page;
const label=__props.label??(()=>"");
const __el1=document.createElement("div");
__el1.className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-950/[0.06] dark:border-white/10 px-5 py-3";
const __el2=document.createElement("span");
__el2.className="text-sm text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(((last()>first())?(__rt.str(first())+"–"+__rt.str(last())+" of "+__rt.str(total())):(__rt.str(last())+" of "+__rt.str(total()))));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="-my-1";
const __c5=Pagination({page:()=>page(),pages:()=>pages(),on_change:on_page,label:()=>(label()?(__rt.str(label())+" pages"):"Table pages")});
__el4.appendChild(__c5);
__el1.appendChild(__el4);
return __el1;
}
function TableCell(__props={}){
const column=__props.column;
const row=__props.row;
const className=__props.className??(()=>"");
const value=__rt.computed(()=>__rt.pyAt(row(),__rt.pyKey(column(),"key")));
const text=__rt.computed(()=>((value.get()===null)?"–":(__rt.truthy(__rt.pyGet(column(),"format",null))?__rt.pyCall(__rt.pyKey(column(),"format"),value.get()):__rt.str(value.get()))));
const __show1=__rt.when(()=>((value.get()===null)||(!__rt.truthy(__rt.or(__rt.pyGet(column(),"avatar",false),()=>__rt.pyGet(column(),"badge",null))))),()=>{
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",className()));
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(text.get());});
__el2.appendChild(__txt3);
return __el2;
},()=>{
const __show4=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"avatar",false)),()=>{
const __el5=document.createElement("div");
__rt.effect(()=>__rt.attr(__el5,"class",__rt.mergeClasses("flex items-center gap-3",className())));
const __c6=Avatar({name:()=>text.get(),size:()=>"sm"});
__el5.appendChild(__c6);
const __el7=document.createElement("span");
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(text.get());});
__el7.appendChild(__txt8);
__el5.appendChild(__el7);
return __el5;
},()=>{
const __c9=Badge({label:()=>text.get(),tone:()=>__rt.pyGet(__rt.pyKey(column(),"badge"),__rt.str(value.get()),"slate"),dot:()=>true,className:()=>className()});
return __c9;
});
return __show4;
});
return __show1;
}
return{ACCENT_RING,SURFACE,ICONS,AVATAR_TONES,_PANEL,_FLOATING,_SLIDE_FROM,_WIDTH,_STEP,Icon,Progress,Badge,Avatar,Drawer,Pagination,Table,_TableGrid,_TableEmpty,_TableFooter,TableCell};
})();
const __m_app=(()=>{
const Avatar=__m_spidder_ui.Avatar;
const Badge=__m_spidder_ui.Badge;
const Drawer=__m_spidder_ui.Drawer;
const Icon=__m_spidder_ui.Icon;
const Progress=__m_spidder_ui.Progress;
const Table=__m_spidder_ui.Table;
const PLAIN="bg-none bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shadow-none";
const PROJECTS=[({"id":"apollo","name":"Apollo","summary":"The new onboarding flow","status":"On track","lead":"Ada Lovelace","due":"Jan 14","tasks":[__rt.tuple(["Map the sign-up steps",true]),__rt.tuple(["Design the welcome screens",true]),__rt.tuple(["Write the empty states",true]),__rt.tuple(["Build the checklist",false]),__rt.tuple(["Test with ten new users",false])]}),({"id":"beacon","name":"Beacon","summary":"Alerts when a deploy fails","status":"At risk","lead":"Grace Hopper","due":"Jan 9","tasks":[__rt.tuple(["Listen for failed deploys",true]),__rt.tuple(["Pick who gets paged",false]),__rt.tuple(["Send alerts to chat",false]),__rt.tuple(["Quiet hours",false])]}),({"id":"compass","name":"Compass","summary":"Search across every workspace","status":"Planning","lead":"Alan Turing","due":"Feb 2","tasks":[__rt.tuple(["Choose a search index",false]),__rt.tuple(["Index projects and people",false]),__rt.tuple(["Design the results",false])]}),({"id":"delta","name":"Delta","summary":"Billing moves to usage pricing","status":"On track","lead":"Katherine Johnson","due":"Dec 30","tasks":[__rt.tuple(["Meter usage",true]),__rt.tuple(["Price plans",true]),__rt.tuple(["Update invoices",true]),__rt.tuple(["Email customers",false])]}),({"id":"ember","name":"Ember","summary":"Dark mode for the dashboard","status":"Shipped","lead":"Margaret Hamilton","due":"Dec 18","tasks":[__rt.tuple(["Pick the colours",true]),__rt.tuple(["Theme the charts",true]),__rt.tuple(["Remember the choice",true])]})];
const TONES=({"On track":"green","At risk":"amber","Planning":"slate","Shipped":"blue"});
const TEAM=[({"name":"Ada Lovelace","role":"Engineering lead","email":"ada@orbit.dev"}),({"name":"Grace Hopper","role":"Engineering manager","email":"grace@orbit.dev"}),({"name":"Alan Turing","role":"Research engineer","email":"alan@orbit.dev"}),({"name":"Katherine Johnson","role":"Data analyst","email":"katherine@orbit.dev"}),({"name":"Margaret Hamilton","role":"Product engineer","email":"margaret@orbit.dev"}),({"name":"Edsger Dijkstra","role":"Staff engineer","email":"edsger@orbit.dev"})];
const ACTIVITY=[__rt.tuple(["Grace Hopper","marked Beacon at risk","12 min ago"]),__rt.tuple(["Ada Lovelace","finished Write the empty states","1 hour ago"]),__rt.tuple(["Katherine Johnson","finished Update invoices","3 hours ago"]),__rt.tuple(["Margaret Hamilton","shipped Ember","Yesterday"])];
const MENU=[__rt.tuple(["Overview","home","/"]),__rt.tuple(["Projects","folder","/projects"]),__rt.tuple(["Team","users","/team"])];
function is_here(path,to){
return(__rt.eq(path,to)||((to!=="/")&&__rt.pyStartswith(path,(__rt.str(to)+"/"))));
}
function find(id){
let found;
found=PROJECTS.filter((project)=>__rt.eq(__rt.pyKey(project,"id"),id));
return(__rt.truthy(found)?__rt.pyPosition(found,0):null);
}
function done(project){
return __rt.len(__rt.list(__rt.pyKey(project,"tasks")).filter((task)=>__rt.truthy(__rt.pyItem(task,1))));
}
function percent(project){
return __rt.pyRound(__rt.pyDiv(__rt.pyMul(done(project),100),__rt.len(__rt.pyKey(project,"tasks"))));
}
function trail(path){
let project,section;
project=(__rt.pyStartswith(path,"/projects/")?find(__rt.pySlice(path,__rt.len("/projects/"),null,null)):null);
if(__rt.truthy(project)){
return[__rt.tuple(["Projects","/projects"]),__rt.tuple([__rt.pyKey(project,"name"),path])];
}
section=MENU.filter(([label,_,to])=>__rt.eq(path,to)).map(([label,_,to])=>label);
return(__rt.truthy(section)?[__rt.tuple([__rt.pyPosition(section,0),path])]:[__rt.tuple(["Page not found",path])]);
}
function Title(__props={}){
const text=__props.text;
const sub=__props.sub;
const __el1=document.createElement("div");
__el1.className="mb-6";
const __el2=document.createElement("h1");
__el2.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(text());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(sub());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function Stat(__props={}){
const label=__props.label;
const value=__props.value;
const change=__props.change;
const up=__props.up;
const note=__props.note;
const __el1=document.createElement("div");
__el1.className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs";
const __el2=document.createElement("p");
__el2.className="truncate text-sm text-zinc-500 dark:text-zinc-400";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(label());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("div");
__el4.className="mt-1.5 flex flex-wrap items-center justify-between gap-2";
const __el5=document.createElement("p");
__el5.className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(value());});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("span");
__el7.className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 px-1.5 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300";
const __c8=Icon({name:()=>(up()?"trending-up":"trending-down"),size:()=>"sm"});
__el7.appendChild(__c8);
const __el9=document.createElement("span");
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(change());});
__el9.appendChild(__txt10);
__el7.appendChild(__el9);
__el4.appendChild(__el7);
__el1.appendChild(__el4);
const __el11=document.createElement("p");
__el11.className="mt-1 hidden text-xs text-zinc-500 dark:text-zinc-400 sm:block";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(note());});
__el11.appendChild(__txt12);
__el1.appendChild(__el11);
return __el1;
}
function Overview(){
const open_tasks=__rt.computed(()=>__rt.pySum(PROJECTS.map((project)=>__rt.pySub(__rt.len(__rt.pyKey(project,"tasks")),done(project)))));
const active=__rt.computed(()=>PROJECTS.filter((project)=>(__rt.pyKey(project,"status")!=="Shipped")));
const __el1=document.createElement("div");
const __c2=Title({text:()=>"Good morning, Ada",sub:()=>"Here is what moved across your projects this week."});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.className="grid grid-cols-2 gap-3 lg:grid-cols-4";
const __c4=Stat({label:()=>"Active projects",value:()=>__rt.str(__rt.len(active.get())),change:()=>"+1",up:()=>true,note:()=>"One more than last month"});
__el3.appendChild(__c4);
const __c5=Stat({label:()=>"Open tasks",value:()=>__rt.str(open_tasks.get()),change:()=>"-4",up:()=>false,note:()=>"Four fewer than last week"});
__el3.appendChild(__c5);
const __c6=Stat({label:()=>"Tasks done",value:()=>"12",change:()=>"+20%",up:()=>true,note:()=>"The best week this quarter"});
__el3.appendChild(__c6);
const __c7=Stat({label:()=>"On time",value:()=>"92%",change:()=>"+3%",up:()=>true,note:()=>"Of tasks due this month"});
__el3.appendChild(__c7);
__el1.appendChild(__el3);
const __el8=document.createElement("div");
__el8.className="mt-6 grid gap-6 lg:grid-cols-5";
const __el9=document.createElement("div");
__el9.className="lg:col-span-3";
const __el10=document.createElement("h2");
__el10.className="mb-3 text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt11=document.createTextNode("In progress");
__el10.appendChild(__txt11);
__el9.appendChild(__el10);
const __el12=document.createElement("ul");
__el12.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs";
const __list13=__rt.each(()=>active.get(),(project)=>__rt.pyKey(project,"id"),(project)=>{
const __el14=document.createElement("li");
const __el15=document.createElement("a");
__el15.className="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50";
__rt.effect(()=>__rt.attr(__el15,"href",__rt.appUrl(("/projects/"+__rt.str(__rt.pyKey(project.get(),"id"))))));
const __el16=document.createElement("div");
__el16.className="w-28 shrink-0";
const __el17=document.createElement("p");
__el17.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt18=document.createTextNode("");
__rt.effect(()=>{__txt18.data=__rt.str(__rt.pyKey(project.get(),"name"));});
__el17.appendChild(__txt18);
__el16.appendChild(__el17);
const __el19=document.createElement("p");
__el19.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt20=document.createTextNode("");
__rt.effect(()=>{__txt20.data=("Due "+__rt.str(__rt.pyKey(project.get(),"due")));});
__el19.appendChild(__txt20);
__el16.appendChild(__el19);
__el15.appendChild(__el16);
const __c21=Progress({value:()=>percent(project.get()),className:()=>"flex-1"});
__el15.appendChild(__c21);
const __el22=document.createElement("span");
__el22.className="w-10 text-right text-xs tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt23=document.createTextNode("");
__rt.effect(()=>{__txt23.data=(__rt.str(percent(project.get()))+"%");});
__el22.appendChild(__txt23);
__el15.appendChild(__el22);
__el14.appendChild(__el15);
return __el14;
});
__el12.appendChild(__list13);
__el9.appendChild(__el12);
__el8.appendChild(__el9);
const __el24=document.createElement("div");
__el24.className="lg:col-span-2";
const __el25=document.createElement("h2");
__el25.className="mb-3 text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt26=document.createTextNode("Recent activity");
__el25.appendChild(__txt26);
__el24.appendChild(__el25);
const __el27=document.createElement("ul");
__el27.className="flex flex-col gap-4";
const __list28=__rt.each(()=>ACTIVITY,([who,what,when])=>(__rt.str(who)+" "+__rt.str(what)),(__item0)=>{
const __el29=document.createElement("li");
__el29.className="flex gap-3";
const __c30=Avatar({name:()=>__item0.get().at(0),size:()=>"sm",className:()=>PLAIN});
__el29.appendChild(__c30);
const __el31=document.createElement("div");
__el31.className="min-w-0 text-sm";
const __el32=document.createElement("p");
const __el33=document.createElement("span");
__el33.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt34=document.createTextNode("");
__rt.effect(()=>{__txt34.data=__rt.str(__item0.get().at(0));});
__el33.appendChild(__txt34);
__el32.appendChild(__el33);
const __el35=document.createElement("span");
__el35.className="text-zinc-600 dark:text-zinc-400";
const __txt36=document.createTextNode("");
__rt.effect(()=>{__txt36.data=(" "+__rt.str(__item0.get().at(1)));});
__el35.appendChild(__txt36);
__el32.appendChild(__el35);
__el31.appendChild(__el32);
const __el37=document.createElement("p");
__el37.className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400";
const __c38=Icon({name:()=>"clock",size:()=>"sm"});
__el37.appendChild(__c38);
const __el39=document.createElement("span");
const __txt40=document.createTextNode("");
__rt.effect(()=>{__txt40.data=__rt.str(__item0.get().at(2));});
__el39.appendChild(__txt40);
__el37.appendChild(__el39);
__el31.appendChild(__el37);
__el29.appendChild(__el31);
return __el29;
});
__el27.appendChild(__list28);
__el24.appendChild(__el27);
__el8.appendChild(__el24);
__el1.appendChild(__el8);
return __el1;
}
function Projects(){
const rows=__rt.computed(()=>PROJECTS.map((project)=>({"id":__rt.pyKey(project,"id"),"name":__rt.pyKey(project,"name"),"summary":__rt.pyKey(project,"summary"),"status":__rt.pyKey(project,"status"),"progress":percent(project),"lead":__rt.pyKey(project,"lead"),"due":__rt.pyKey(project,"due")})));
const __el1=document.createElement("div");
const __c2=Title({text:()=>"Projects",sub:()=>(__rt.str(__rt.len(PROJECTS))+" projects. Click a column to sort, or a name to open it.")});
__el1.appendChild(__c2);
const __c3=Table({columns:()=>[({"key":"name","label":"Project"}),({"key":"status","label":"Status","badge":TONES}),({"key":"progress","label":"Progress","align":"right"}),({"key":"lead","label":"Lead"}),({"key":"due","label":"Due","sortable":false})],rows:()=>rows.get(),cell:(row,key)=>{
const __build9=()=>{
const __el4=document.createElement("div");
const __el5=document.createElement("a");
__el5.className="font-medium text-zinc-900 dark:text-zinc-100 hover:underline";
__rt.effect(()=>__rt.attr(__el5,"href",__rt.appUrl(("/projects/"+__rt.str(__rt.pyKey(row.get(),"id"))))));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyKey(row.get(),"name"));});
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("p");
__el7.className="text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(__rt.pyKey(row.get(),"summary"));});
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
return __el4;
};
const __build15=()=>{
const __el10=document.createElement("div");
__el10.className="flex items-center justify-end gap-2.5";
const __el11=document.createElement("span");
__el11.className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800";
__el11.setAttribute("aria-hidden","true");
const __el12=document.createElement("span");
__el12.className="block h-full rounded-full bg-zinc-900 dark:bg-zinc-100";
__rt.effect(()=>__rt.attr(__el12,"style",("width: "+__rt.str(__rt.pyKey(row.get(),"progress"))+"%")));
__el11.appendChild(__el12);
__el10.appendChild(__el11);
const __el13=document.createElement("span");
__el13.className="w-9 tabular-nums";
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=(__rt.str(__rt.pyKey(row.get(),"progress"))+"%");});
__el13.appendChild(__txt14);
__el10.appendChild(__el13);
return __el10;
};
const __build20=()=>{
const __el16=document.createElement("div");
__el16.className="flex items-center gap-2.5";
const __c17=Avatar({name:()=>__rt.pyKey(row.get(),"lead"),size:()=>"sm",className:()=>PLAIN});
__el16.appendChild(__c17);
const __el18=document.createElement("span");
__el18.className="whitespace-nowrap";
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(__rt.pyKey(row.get(),"lead"));});
__el18.appendChild(__txt19);
__el16.appendChild(__el18);
return __el16;
};
return()=>((key.get()==="name")?__build9:((key.get()==="progress")?__build15:((key.get()==="lead")?__build20:null)));
},label:()=>"Projects"});
__el1.appendChild(__c3);
return __el1;
}
function ProjectDetail(__props={}){
const project=__props.project;
const __el1=document.createElement("div");
__el1.className="max-w-2xl";
const __el2=document.createElement("div");
__el2.className="mb-6";
const __el3=document.createElement("div");
__el3.className="flex flex-wrap items-center gap-3";
const __el4=document.createElement("h1");
__el4.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyKey(project(),"name"));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __c6=Badge({label:()=>__rt.pyKey(project(),"status"),tone:()=>__rt.pyAt(TONES,__rt.pyKey(project(),"status")),dot:()=>true});
__el3.appendChild(__c6);
__el2.appendChild(__el3);
const __el7=document.createElement("p");
__el7.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(__rt.pyKey(project(),"summary"));});
__el7.appendChild(__txt8);
__el2.appendChild(__el7);
__el1.appendChild(__el2);
const __el9=document.createElement("div");
__el9.className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-sm shadow-xs";
const __el10=document.createElement("div");
__el10.className="flex items-center gap-3";
const __c11=Avatar({name:()=>__rt.pyKey(project(),"lead"),size:()=>"sm",className:()=>PLAIN});
__el10.appendChild(__c11);
const __el12=document.createElement("p");
const __el13=document.createElement("span");
__el13.className="block text-xs text-zinc-500 dark:text-zinc-400";
const __txt14=document.createTextNode("Lead");
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __el15=document.createElement("span");
__el15.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt16=document.createTextNode("");
__rt.effect(()=>{__txt16.data=__rt.str(__rt.pyKey(project(),"lead"));});
__el15.appendChild(__txt16);
__el12.appendChild(__el15);
__el10.appendChild(__el12);
__el9.appendChild(__el10);
const __el17=document.createElement("div");
__el17.className="flex items-center gap-3";
const __el18=document.createElement("span");
__el18.className="grid size-7 place-items-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400";
const __c19=Icon({name:()=>"calendar",size:()=>"sm"});
__el18.appendChild(__c19);
__el17.appendChild(__el18);
const __el20=document.createElement("p");
const __el21=document.createElement("span");
__el21.className="block text-xs text-zinc-500 dark:text-zinc-400";
const __txt22=document.createTextNode("Due");
__el21.appendChild(__txt22);
__el20.appendChild(__el21);
const __el23=document.createElement("span");
__el23.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt24=document.createTextNode("");
__rt.effect(()=>{__txt24.data=__rt.str(__rt.pyKey(project(),"due"));});
__el23.appendChild(__txt24);
__el20.appendChild(__el23);
__el17.appendChild(__el20);
__el9.appendChild(__el17);
const __c25=Progress({value:()=>percent(project()),label:()=>(__rt.str(done(project()))+" of "+__rt.str(__rt.len(__rt.pyKey(project(),"tasks")))+" tasks done"),className:()=>"col-span-2 mt-2"});
__el9.appendChild(__c25);
__el1.appendChild(__el9);
const __el26=document.createElement("h2");
__el26.className="mt-6 mb-3 text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt27=document.createTextNode("Tasks");
__el26.appendChild(__txt27);
__el1.appendChild(__el26);
const __el28=document.createElement("ul");
__el28.className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs";
const __list29=__rt.each(()=>__rt.pyKey(project(),"tasks"),([title,finished])=>title,(__item0)=>{
const __el30=document.createElement("li");
__el30.className="flex items-center gap-3 px-4 py-2.5 text-sm";
const __el31=document.createElement("span");
__rt.effect(()=>__rt.attr(__el31,"class",("grid size-5 place-items-center rounded-full "+__rt.str((__rt.truthy(__item0.get().at(1))?"bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900":"border border-zinc-300 dark:border-zinc-700")))));
const __show32=__rt.when(()=>__rt.truthy(__item0.get().at(1)),()=>{
const __c33=Icon({name:()=>"check",size:()=>"sm"});
return __c33;
},null);
__el31.appendChild(__show32);
__el30.appendChild(__el31);
const __el34=document.createElement("span");
__rt.effect(()=>__rt.attr(__el34,"class",(__rt.truthy(__item0.get().at(1))?"text-zinc-500 dark:text-zinc-400 line-through":"text-zinc-900 dark:text-zinc-100")));
const __txt35=document.createTextNode("");
__rt.effect(()=>{__txt35.data=__rt.str(__item0.get().at(0));});
__el34.appendChild(__txt35);
__el30.appendChild(__el34);
const __el36=document.createElement("span");
__el36.className="sr-only";
const __txt37=document.createTextNode("");
__rt.effect(()=>{__txt37.data=__rt.str((__rt.truthy(__item0.get().at(1))?"Done":"To do"));});
__el36.appendChild(__txt37);
__el30.appendChild(__el36);
return __el30;
});
__el28.appendChild(__list29);
__el1.appendChild(__el28);
return __el1;
}
function Project(__props={}){
const id=__props.id;
const project=__rt.computed(()=>find(id()));
const __show1=__rt.when(()=>__rt.truthy(project.get()),()=>{
const __c2=ProjectDetail({project:()=>project.get()});
return __c2;
},()=>{
const __c3=NotFound();
return __c3;
});
return __show1;
}
function Team(){
const __el1=document.createElement("div");
const __c2=Title({text:()=>"Team",sub:()=>(__rt.str(__rt.len(TEAM))+" people across "+__rt.str(__rt.len(PROJECTS))+" projects.")});
__el1.appendChild(__c2);
const __el3=document.createElement("ul");
__el3.className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
const __list4=__rt.each(()=>TEAM,(person)=>__rt.pyKey(person,"name"),(person)=>{
const __el5=document.createElement("li");
__el5.className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs";
const __c6=Avatar({name:()=>__rt.pyKey(person.get(),"name"),className:()=>PLAIN});
__el5.appendChild(__c6);
const __el7=document.createElement("div");
__el7.className="min-w-0";
const __el8=document.createElement("p");
__el8.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(person.get(),"name"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("p");
__el10.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__rt.pyKey(person.get(),"role"));});
__el10.appendChild(__txt11);
__el7.appendChild(__el10);
const __el12=document.createElement("a");
__el12.className="mt-1 block truncate text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100";
__rt.effect(()=>__rt.attr(__el12,"href",__rt.appUrl(("mailto:"+__rt.str(__rt.pyKey(person.get(),"email"))))));
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(__rt.pyKey(person.get(),"email"));});
__el12.appendChild(__txt13);
__el7.appendChild(__el12);
__el5.appendChild(__el7);
return __el5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
return __el1;
}
function NotFound(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
const __el1=document.createElement("div");
__el1.className="flex flex-col items-start py-10";
const __el2=document.createElement("p");
__el2.className="text-sm font-semibold text-zinc-500 dark:text-zinc-400";
const __txt3=document.createTextNode("404");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __c4=Title({text:()=>"Page not found",sub:()=>("Nothing lives at "+__rt.str(path.get())+". It may have moved, or the link has a typo.")});
__el1.appendChild(__c4);
const __el5=document.createElement("a");
__el5.className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3.5 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200";
__el5.setAttribute("href",__rt.appUrl("/"));
const __c6=Icon({name:()=>"home"});
__el5.appendChild(__c6);
const __el7=document.createElement("span");
const __txt8=document.createTextNode("Go to the overview");
__el7.appendChild(__txt8);
__el5.appendChild(__el7);
__el1.appendChild(__el5);
return __el1;
}
function SideLink(__props={}){
const label=__props.label;
const to=__props.to;
const icon=__props.icon??(()=>"");
const on_go=__props.on_go??null;
const path=__rt.urlPath();
const _=__rt.urlQuery();
const current=__rt.computed(()=>((path.get()===to())?"page":(__rt.truthy(is_here(path.get(),to()))?"true":null)));
const __el1=document.createElement("a");
__rt.effect(()=>__rt.attr(__el1,"class",("flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors "+__rt.str((current.get()?"bg-zinc-200/70 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-50")))));
__rt.effect(()=>__rt.attr(__el1,"href",__rt.appUrl(to())));
__rt.effect(()=>__rt.attr(__el1,"aria-current",current.get()));
__el1.addEventListener("click",()=>{if(on_go)on_go();});
const __show2=__rt.when(()=>icon(),()=>{
const __c3=Icon({name:()=>icon(),className:()=>(current.get()?"text-zinc-950 dark:text-zinc-50":"text-zinc-400 dark:text-zinc-500")});
return __c3;
},()=>{
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("ml-1 mr-0.5 size-2 rounded-full "+__rt.str((current.get()?"bg-zinc-900 dark:bg-zinc-100":"bg-zinc-300 dark:bg-zinc-600")))));
return __el4;
});
__el1.appendChild(__show2);
const __el5=document.createElement("span");
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(label());});
__el5.appendChild(__txt6);
__el1.appendChild(__el5);
return __el1;
}
function SideNav(__props={}){
const on_go=__props.on_go??null;
const __el1=document.createElement("nav");
__el1.className="flex flex-col gap-6";
__el1.setAttribute("aria-label","Main");
const __el2=document.createElement("ul");
__el2.className="flex flex-col gap-0.5";
const __list3=__rt.each(()=>MENU,([label,icon,to])=>to,(__item0)=>{
const __el4=document.createElement("li");
const __c5=SideLink({label:()=>__item0.get().at(0),to:()=>__item0.get().at(2),icon:()=>__item0.get().at(1),on_go:on_go});
__el4.appendChild(__c5);
return __el4;
});
__el2.appendChild(__list3);
__el1.appendChild(__el2);
const __el6=document.createElement("div");
const __el7=document.createElement("p");
__el7.className="mb-1 px-2.5 text-xs font-medium text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("Active projects");
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("ul");
__el9.className="flex flex-col gap-0.5";
const __list10=__rt.each(()=>PROJECTS.filter((project)=>(__rt.pyKey(project,"status")!=="Shipped")),(project)=>__rt.pyKey(project,"id"),(project)=>{
const __el11=document.createElement("li");
const __c12=SideLink({label:()=>__rt.pyKey(project.get(),"name"),to:()=>("/projects/"+__rt.str(__rt.pyKey(project.get(),"id"))),on_go:on_go});
__el11.appendChild(__c12);
return __el11;
});
__el9.appendChild(__list10);
__el6.appendChild(__el9);
__el1.appendChild(__el6);
return __el1;
}
function Workspace(){
const __el1=document.createElement("a");
__el1.className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60";
__el1.setAttribute("href",__rt.appUrl("/"));
const __el2=document.createElement("span");
__el2.className="grid size-8 place-items-center rounded-lg bg-zinc-900 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-900";
__el2.setAttribute("aria-hidden","true");
const __txt3=document.createTextNode("O");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="leading-tight";
const __el5=document.createElement("span");
__el5.className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt6=document.createTextNode("Orbit");
__el5.appendChild(__txt6);
__el4.appendChild(__el5);
const __el7=document.createElement("span");
__el7.className="block text-xs text-zinc-500 dark:text-zinc-400";
const __txt8=document.createTextNode("Product team");
__el7.appendChild(__txt8);
__el4.appendChild(__el7);
__el1.appendChild(__el4);
return __el1;
}
function Me(){
const __el1=document.createElement("div");
__el1.className="flex items-center gap-2.5 border-t border-zinc-200 dark:border-zinc-800 px-1.5 pt-3";
const __c2=Avatar({name:()=>"Ada Lovelace",size:()=>"sm",className:()=>PLAIN});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.className="min-w-0 leading-tight";
const __el4=document.createElement("p");
__el4.className="text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("Ada Lovelace");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="truncate text-xs text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("ada@orbit.dev");
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el1.appendChild(__el3);
return __el1;
}
function Breadcrumb(__props={}){
const steps=__props.steps;
const __el1=document.createElement("nav");
__el1.setAttribute("aria-label","Breadcrumb");
const __el2=document.createElement("ol");
__el2.className="flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400";
const __list3=__rt.each(()=>__rt.pyDestructureAll(__rt.pyEnumerate(steps()),[null,[null,null]]),([at,label,to])=>to,(__item0)=>{
const __el4=document.createElement("li");
__el4.className="flex items-center gap-1.5";
const __show5=__rt.when(()=>(__item0.get().at(0)>0),()=>{
const __c6=Icon({name:()=>"chevron-right",size:()=>"sm",className:()=>"text-zinc-400 dark:text-zinc-500"});
return __c6;
},null);
__el4.appendChild(__show5);
const __show7=__rt.when(()=>__rt.eq(__item0.get().at(0),__rt.pySub(__rt.len(steps()),1)),()=>{
const __el8=document.createElement("span");
__el8.className="font-medium text-zinc-950 dark:text-zinc-50";
__el8.setAttribute("aria-current","page");
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__item0.get().at(1));});
__el8.appendChild(__txt9);
return __el8;
},()=>{
const __el10=document.createElement("a");
__el10.className="hover:text-zinc-950 dark:hover:text-zinc-50";
__rt.effect(()=>__rt.attr(__el10,"href",__rt.appUrl(__item0.get().at(2))));
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__item0.get().at(1));});
__el10.appendChild(__txt11);
return __el10;
});
__el4.appendChild(__show7);
return __el4;
});
__el2.appendChild(__list3);
__el1.appendChild(__el2);
return __el1;
}
function App(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
const sidebar=__rt.signal(true);
const set_sidebar=(v)=>sidebar.set(v);
const drawer=__rt.signal(false);
const set_drawer=(v)=>drawer.set(v);
const steps=__rt.computed(()=>trail(path.get()));
const __el1=document.createElement("div");
__el1.className="flex min-h-dvh w-full bg-white dark:bg-zinc-950 md:bg-zinc-100 dark:md:bg-zinc-950";
const __el2=document.createElement("aside");
__rt.effect(()=>__rt.attr(__el2,"class",(__rt.str((sidebar.get()?"hidden md:flex":"hidden"))+" w-60 shrink-0 flex-col gap-6 p-3")));
__el2.setAttribute("id","sidebar");
const __c3=Workspace();
__el2.appendChild(__c3);
const __el4=document.createElement("div");
__el4.className="flex-1";
const __c5=SideNav();
__el4.appendChild(__c5);
__el2.appendChild(__el4);
const __c6=Me();
__el2.appendChild(__c6);
__el1.appendChild(__el2);
const __show7=__rt.when(()=>drawer.get(),()=>{
const __c8=Drawer({title:()=>"Orbit",on_close:()=>set_drawer(false),content:()=>{
const __frag9=document.createDocumentFragment();
const __el10=document.createElement("div");
__el10.className="-mx-2.5 flex-1";
const __c11=SideNav({on_go:()=>set_drawer(false)});
__el10.appendChild(__c11);
__frag9.appendChild(__el10);
const __c12=Me();
__frag9.appendChild(__c12);
return __frag9;
},side:()=>"left",size:()=>"sm"});
return __c8;
},null);
__el1.appendChild(__show7);
const __el13=document.createElement("div");
__rt.effect(()=>__rt.attr(__el13,"class",("flex min-w-0 flex-1 flex-col md:py-2 md:pr-2 "+__rt.str((sidebar.get()?"":"md:pl-2")))));
const __el14=document.createElement("div");
__el14.className="flex flex-1 flex-col bg-white dark:bg-zinc-900 md:rounded-xl md:border md:border-zinc-200 dark:md:border-zinc-800 md:shadow-xs";
const __el15=document.createElement("header");
__el15.className="flex h-12 items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 px-3";
const __el16=document.createElement("button");
__el16.className="grid size-8 place-items-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 md:hidden";
__el16.setAttribute("type","button");
__el16.setAttribute("aria-label","Menu");
__el16.setAttribute("aria-haspopup","dialog");
__rt.effect(()=>__rt.attr(__el16,"aria-expanded",(drawer.get()?"true":"false")));
__el16.addEventListener("click",()=>set_drawer(true));
const __c17=Icon({name:()=>"panel-left"});
__el16.appendChild(__c17);
__el15.appendChild(__el16);
const __el18=document.createElement("button");
__el18.className="hidden size-8 place-items-center rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 md:grid";
__el18.setAttribute("type","button");
__el18.setAttribute("aria-label","Sidebar");
__el18.setAttribute("aria-controls","sidebar");
__rt.effect(()=>__rt.attr(__el18,"aria-expanded",(sidebar.get()?"true":"false")));
__el18.addEventListener("click",()=>set_sidebar((!sidebar.get())));
const __c19=Icon({name:()=>"panel-left"});
__el18.appendChild(__c19);
__el15.appendChild(__el18);
const __el20=document.createElement("span");
__el20.className="mx-1 h-4 w-px bg-zinc-200 dark:bg-zinc-700";
__el20.setAttribute("aria-hidden","true");
__el15.appendChild(__el20);
const __c21=Breadcrumb({steps:()=>steps.get()});
__el15.appendChild(__c21);
__el14.appendChild(__el15);
const __el22=document.createElement("main");
__el22.className="flex-1 px-4 py-6 sm:px-8";
const __router23=__rt.router([
["/",(__p)=>Overview()],
["/projects",(__p)=>Projects()],
["/projects/\u003cid>",(__p)=>Project({id:()=>__p("id")})],
["/team",(__p)=>Team()],
],(__p)=>NotFound());
__el22.appendChild(__router23);
__el14.appendChild(__el22);
__el13.appendChild(__el14);
__el1.appendChild(__el13);
const __el24=document.createElement("p");
__el24.className="sr-only";
__el24.setAttribute("aria-live","polite");
const __txt25=document.createTextNode("");
__rt.effect(()=>{__txt25.data=(__rt.str(__rt.pyPosition(__rt.pyItem(steps.get(),-1),0))+" page");});
__el24.appendChild(__txt25);
__el1.appendChild(__el24);
return __el1;
}
return{PLAIN,PROJECTS,TONES,TEAM,ACTIVITY,MENU,is_here,find,done,percent,trail,Title,Stat,Overview,Projects,ProjectDetail,Project,Team,NotFound,SideLink,SideNav,Workspace,Me,Breadcrumb,App};
})();
const __x_PLAIN=__m_app.PLAIN;
const __x_PROJECTS=__m_app.PROJECTS;
const __x_TONES=__m_app.TONES;
const __x_TEAM=__m_app.TEAM;
const __x_ACTIVITY=__m_app.ACTIVITY;
const __x_MENU=__m_app.MENU;
const __x_is_here=__m_app.is_here;
const __x_find=__m_app.find;
const __x_done=__m_app.done;
const __x_percent=__m_app.percent;
const __x_trail=__m_app.trail;
const __x_Title=__m_app.Title;
const __x_Stat=__m_app.Stat;
const __x_Overview=__m_app.Overview;
const __x_Projects=__m_app.Projects;
const __x_ProjectDetail=__m_app.ProjectDetail;
const __x_Project=__m_app.Project;
const __x_Team=__m_app.Team;
const __x_NotFound=__m_app.NotFound;
const __x_SideLink=__m_app.SideLink;
const __x_SideNav=__m_app.SideNav;
const __x_Workspace=__m_app.Workspace;
const __x_Me=__m_app.Me;
const __x_Breadcrumb=__m_app.Breadcrumb;
const __x_App=__m_app.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_PLAIN as PLAIN,__x_PROJECTS as PROJECTS,__x_TONES as TONES,__x_TEAM as TEAM,__x_ACTIVITY as ACTIVITY,__x_MENU as MENU,__x_is_here as is_here,__x_find as find,__x_done as done,__x_percent as percent,__x_trail as trail,__x_Title as Title,__x_Stat as Stat,__x_Overview as Overview,__x_Projects as Projects,__x_ProjectDetail as ProjectDetail,__x_Project as Project,__x_Team as Team,__x_NotFound as NotFound,__x_SideLink as SideLink,__x_SideNav as SideNav,__x_Workspace as Workspace,__x_Me as Me,__x_Breadcrumb as Breadcrumb,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
