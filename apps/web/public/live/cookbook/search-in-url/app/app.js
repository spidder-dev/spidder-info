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
function navigate(to,replace=false,scroll=true){
const address=str(to);
if(isScriptUrl(address)){
throw new Error(`navigate() refused a javascript: address, which would run code: ${address.slice(0, 80)}`);
}
const target=new URL(appUrl(address),location.href);
if(target.origin!==location.origin){
location.assign(target.href);
return;
}
goTo(target,replace,scroll);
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
function list(value){
return[...toList(value)];
}
function seek(iterator,test){
for(let step=iterator.next();!step.done;step=iterator.next()){
if(test(step.value))return true;
}
return false;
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
function pyCapitalize(text){
receiver(text,"str","capitalize");
return text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
}
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function pyValues(dict){
return Object.values(receiver(dict,"dict","values"));
}
function pyItems(dict){
return dictEntries(receiver(dict,"dict","items")).map(tuple);
}
const URL_SAFE="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~";
function pyQuote(text,safe="/"){
if(typeof text!=="string")throw pyError("TypeError","quote_from_bytes() expected bytes");
if(text==="")return text;
const lone=text.match(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
if(lone){
throw pyError(
"UnicodeEncodeError",
`'utf-8' codec can't encode character '\\u${lone[0].charCodeAt(0).toString(16)}' in position ${lone.index}: surrogates not allowed`,
);
}
if(typeof safe!=="string")throw pyError("TypeError",`'${typeOf(safe)}' object is not iterable`);
const keep=URL_SAFE+[...safe].filter((c)=>c<"\x80").join("");
let out="";
for(const byte of new TextEncoder().encode(text)){
const c=String.fromCharCode(byte);
out+=byte<0x80&&keep.includes(c)?c:"%"+byte.toString(16).toUpperCase().padStart(2,"0");
}
return out;
}
function pyQuotePlus(text,safe=""){
if(typeof text==="string"&&!text.includes(" "))return pyQuote(text,safe);
if(typeof safe!=="string"){
throw pyError("TypeError",`unsupported operand type(s) for +: '${typeOf(safe)}' and 'bytes'`);
}
return pyQuote(text,safe+" ").replaceAll(" ","+");
}
function pyUrlencode(query,doseq=false,safe=""){
let pairs;
if(isDict(query)){
pairs=dictEntries(query);
}else{
let valid;
try{
valid=len(query)===0||Array.isArray(pyAt(query,0));
}catch{
valid=false;
}
if(!valid)throw pyError("TypeError","not a valid non-string sequence or mapping object");
pairs=toList(query).map((pair)=>{
const items=toList(pair);
if(items.length!==2){
throw pyError(
"ValueError",
items.length<2
?`not enough values to unpack (expected 2, got ${items.length})`
:`too many values to unpack (expected 2, got ${items.length})`,
);
}
return items;
});
}
const encode=(value)=>pyQuotePlus(str(value),safe);
const out=[];
for(const[key,value]of pairs){
const k=encode(key);
if(!truthy(doseq)||typeof value==="string"){
out.push(k+"="+encode(value));
continue;
}
let items;
try{
len(value);
items=toList(value);
}catch{
items=[value];
}
for(const item of items)out.push(k+"="+encode(item));
}
return out.join("&");
}
function pyDictOf(...parts){
const dict={};
for(const part of parts){
if(part.length===2)setItem(dict,part[0],part[1]);
else if(isDict(part[0]))mergeDict(dict,part[0]);
else throw pyError("TypeError",`'${typeOf(part[0])}' object is not a mapping`);
}
return dict;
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
return{effect,attr,mergeClasses,str,pyGet,when,value,each,pyStrip,contains,pyKey,pyDictOf,pyDictFrom,list,eq,pyAt,truthy,pyUrlencode,pyLower,sorted,computed,uniqueId,urlPath,urlQuery,len,appUrl,navigate,pyCapitalize,pyValues,pyPosition,pyItems,router,mount,signal};
})();
const __m_spidder_ui=(()=>{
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
return{ICONS,Icon,Badge,Select};
})();
const __m_app=(()=>{
const Badge=__m_spidder_ui.Badge;
const Icon=__m_spidder_ui.Icon;
const Select=__m_spidder_ui.Select;
const ISSUES=[({"number":214,"title":"Export to CSV drops the last row","state":"open","label":"bug","author":"grace","days":0,"comments":4}),({"number":213,"title":"Dark mode for the settings page","state":"open","label":"feature","author":"hedy","days":1,"comments":9}),({"number":211,"title":"Document the export options","state":"open","label":"docs","author":"ada","days":2,"comments":1}),({"number":209,"title":"Date picker opens behind the dialog","state":"open","label":"bug","author":"linus","days":3,"comments":6}),({"number":207,"title":"Keyboard shortcut to start a search","state":"open","label":"feature","author":"alan","days":5,"comments":2}),({"number":204,"title":"Crash when a project has no owner","state":"closed","label":"bug","author":"barbara","days":6,"comments":11}),({"number":202,"title":"Export a whole workspace at once","state":"open","label":"feature","author":"grace","days":8,"comments":14}),({"number":199,"title":"Typos in the getting started guide","state":"closed","label":"docs","author":"katherine","days":9,"comments":0}),({"number":197,"title":"Search ignores accented letters","state":"open","label":"bug","author":"karen","days":11,"comments":3}),({"number":193,"title":"Timeline view for milestones","state":"closed","label":"feature","author":"frances","days":15,"comments":21}),({"number":190,"title":"Invite emails land in spam","state":"closed","label":"bug","author":"radia","days":18,"comments":7}),({"number":186,"title":"Explain roles and permissions","state":"open","label":"docs","author":"john","days":22,"comments":2})];
const STATES=["open","closed","all"];
const LABELS=["all","bug","feature","docs"];
const SORTS=({"newest":"Newest first","oldest":"Oldest first","comments":"Most discussed"});
const DEFAULTS=({"q":"","state":"open","label":"all","sort":"newest"});
const TONES=({"bug":"red","feature":"blue","docs":"slate"});
function read(query){
return({"q":__rt.pyStrip(__rt.pyGet(query,"q","")),"state":(__rt.contains(STATES,__rt.pyGet(query,"state"))?__rt.pyGet(query,"state"):__rt.pyKey(DEFAULTS,"state")),"label":(__rt.contains(LABELS,__rt.pyGet(query,"label"))?__rt.pyGet(query,"label"):__rt.pyKey(DEFAULTS,"label")),"sort":(__rt.contains(SORTS,__rt.pyGet(query,"sort"))?__rt.pyGet(query,"sort"):__rt.pyKey(DEFAULTS,"sort"))});
}
function address(settings,key,value){
let changed,kept;
changed=__rt.pyDictOf([settings],[key,value]);
kept=__rt.pyDictFrom(__rt.list(DEFAULTS).filter((name)=>(!__rt.eq(__rt.pyAt(changed,name),__rt.pyAt(DEFAULTS,name)))).map((name)=>[name,__rt.pyAt(changed,name)]));
return(__rt.truthy(kept)?("/?"+__rt.str(__rt.pyUrlencode(kept,false,""))):"/");
}
function matches(issue,settings,state){
return(((state==="all")||__rt.eq(__rt.pyKey(issue,"state"),state))&&((__rt.pyKey(settings,"label")==="all")||__rt.eq(__rt.pyKey(issue,"label"),__rt.pyKey(settings,"label")))&&__rt.contains(__rt.pyLower(__rt.pyKey(issue,"title")),__rt.pyLower(__rt.pyKey(settings,"q"))));
}
function ordered(issues,sort){
if((sort==="comments")){
return __rt.sorted(issues,((issue)=>__rt.pyKey(issue,"comments")),true);
}
return __rt.sorted(issues,((issue)=>__rt.pyKey(issue,"days")),(sort==="oldest"));
}
function when(days){
return((days===0)?"today":((days===1)?"yesterday":(__rt.str(days)+" days ago")));
}
function Issue(__props={}){
const issue=__props.issue;
const closed=__rt.computed(()=>(__rt.pyKey(issue(),"state")==="closed"));
const __el1=document.createElement("li");
__el1.className="flex gap-3 px-4 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 sm:px-5";
const __el2=document.createElement("span");
__rt.effect(()=>__rt.attr(__el2,"class",(closed.get()?"mt-0.5 shrink-0 text-zinc-400 dark:text-zinc-500":"mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-full ring-2 ring-emerald-600")));
__el2.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el2,"aria-label",(closed.get()?"Closed":"Open")));
const __show3=__rt.when(()=>closed.get(),()=>{
const __c4=Icon({name:()=>"success",size:()=>"sm"});
return __c4;
},()=>{
const __el5=document.createElement("span");
__el5.className="size-1 rounded-full bg-emerald-600";
return __el5;
});
__el2.appendChild(__show3);
__el1.appendChild(__el2);
const __el6=document.createElement("div");
__el6.className="min-w-0 flex-1";
const __el7=document.createElement("div");
__el7.className="flex flex-wrap items-center gap-x-2 gap-y-1";
const __el8=document.createElement("h2");
__el8.className="text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(issue(),"title"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __c10=Badge({label:()=>__rt.pyKey(issue(),"label"),tone:()=>__rt.pyAt(TONES,__rt.pyKey(issue(),"label"))});
__el7.appendChild(__c10);
__el6.appendChild(__el7);
const __el11=document.createElement("p");
__el11.className="mt-1 text-xs text-zinc-500 dark:text-zinc-400";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=("#"+__rt.str(__rt.pyKey(issue(),"number"))+" · "+__rt.str((closed.get()?"closed":"opened"))+" "+__rt.str(when(__rt.pyKey(issue(),"days")))+" by "+__rt.str(__rt.pyKey(issue(),"author")));});
__el11.appendChild(__txt12);
__el6.appendChild(__el11);
__el1.appendChild(__el6);
const __el13=document.createElement("span");
__el13.className="hidden shrink-0 self-center text-xs tabular-nums text-zinc-500 dark:text-zinc-400 sm:block";
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(((__rt.pyKey(issue(),"comments")!==1)?(__rt.str(__rt.pyKey(issue(),"comments"))+" comments"):"1 comment"));});
__el13.appendChild(__txt14);
__el1.appendChild(__el13);
return __el1;
}
function Issues(){
const box=__rt.uniqueId("search");
const _=__rt.urlPath(false);
const query=__rt.urlQuery();
const settings=__rt.computed(()=>read(query.get()));
const found=__rt.computed(()=>ordered(ISSUES.filter((issue)=>__rt.truthy(matches(issue,settings.get(),__rt.pyKey(settings.get(),"state")))),__rt.pyKey(settings.get(),"sort")));
const counts=__rt.computed(()=>__rt.pyDictFrom(STATES.map((state)=>[state,__rt.len(ISSUES.filter((issue)=>__rt.truthy(matches(issue,settings.get(),state))))])));
const filtered=__rt.computed(()=>(!__rt.eq(settings.get(),({...DEFAULTS,"state":__rt.pyKey(settings.get(),"state")}))));
const __el1=document.createElement("div");
__el1.className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8";
const __el2=document.createElement("div");
__el2.className="mb-5 flex items-end justify-between gap-4";
const __el3=document.createElement("div");
const __el4=document.createElement("p");
__el4.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("orbit / web");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("h1");
__el6.className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt7=document.createTextNode("Issues");
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el2.appendChild(__el3);
const __show8=__rt.when(()=>filtered.get(),()=>{
const __el9=document.createElement("a");
__el9.className="text-sm font-medium text-zinc-600 dark:text-zinc-400 underline-offset-4 hover:text-zinc-950 dark:hover:text-zinc-50 hover:underline";
__el9.setAttribute("href",__rt.appUrl("/"));
const __txt10=document.createTextNode("Clear filters");
__el9.appendChild(__txt10);
return __el9;
},null);
__el2.appendChild(__show8);
__el1.appendChild(__el2);
const __el11=document.createElement("div");
__el11.className="flex flex-col gap-3 sm:flex-row sm:items-end";
const __el12=document.createElement("div");
__el12.className="relative flex-1";
const __el13=document.createElement("label");
__el13.className="sr-only";
__rt.attr(__el13,"for",box);
const __txt14=document.createTextNode("Search issues");
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __el15=document.createElement("span");
__el15.className="pointer-events-none absolute top-2.5 left-3 text-zinc-400 dark:text-zinc-500";
const __c16=Icon({name:()=>"search"});
__el15.appendChild(__c16);
__el12.appendChild(__el15);
const __el17=document.createElement("input");
__el17.className="h-10 w-full rounded-lg bg-white dark:bg-zinc-900 pr-3 pl-9.5 text-sm text-zinc-950 dark:text-zinc-50 shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset ring-zinc-950/12 dark:ring-white/[0.17] placeholder:text-zinc-500 dark:placeholder:text-zinc-400 hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:outline-4 focus:outline-offset-0 focus:outline-zinc-900/10 dark:focus:outline-white/15 focus:ring-zinc-900 dark:focus:ring-zinc-100 [&::-webkit-search-cancel-button]:appearance-none";
__rt.attr(__el17,"id",box);
__el17.setAttribute("type","search");
__rt.effect(()=>__rt.attr(__el17,"value",__rt.pyGet(query.get(),"q","")));
__el17.setAttribute("placeholder","Search titles…");
__el17.setAttribute("autocomplete","off");
__el17.addEventListener("input",(__e)=>{const text=__rt.value(__e);__rt.navigate(address(settings.get(),"q",text),true);});
__el12.appendChild(__el17);
__el11.appendChild(__el12);
const __el18=document.createElement("div");
__el18.className="grid grid-cols-2 gap-3 sm:flex";
const __c19=Select({value:()=>((__rt.pyKey(settings.get(),"label")!=="all")?__rt.pyCapitalize(__rt.pyKey(settings.get(),"label")):"All labels"),options:()=>["All labels","Bug","Feature","Docs"],on_change:(picked)=>__rt.navigate(address(settings.get(),"label",((picked==="All labels")?"all":__rt.pyLower(picked)))),label:()=>"Label",className:()=>"sm:w-36"});
__el18.appendChild(__c19);
const __c20=Select({value:()=>__rt.pyAt(SORTS,__rt.pyKey(settings.get(),"sort")),options:()=>__rt.list(__rt.pyValues(SORTS)),on_change:(picked)=>__rt.navigate(address(settings.get(),"sort",__rt.pyPosition(__rt.pyItems(SORTS).filter(([key,name])=>__rt.eq(name,picked)).map(([key,name])=>key),0))),label:()=>"Order",className:()=>"sm:w-40"});
__el18.appendChild(__c20);
__el11.appendChild(__el18);
__el1.appendChild(__el11);
const __el21=document.createElement("div");
__el21.className="mt-5 overflow-hidden rounded-xl bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.08] dark:ring-white/[0.11] shadow-[0_1px_2px_rgb(24_24_27/0.04)]";
const __el22=document.createElement("nav");
__el22.className="flex gap-1 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/35 px-2 py-1.5";
__el22.setAttribute("aria-label","Issue state");
const __list23=__rt.each(()=>STATES,(state)=>state,(state)=>{
const __el24=document.createElement("a");
__rt.effect(()=>__rt.attr(__el24,"class",("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition "+__rt.str((__rt.eq(state.get(),__rt.pyKey(settings.get(),"state"))?"bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs ring-1 ring-zinc-950/10 dark:ring-white/[0.14]":"text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50")))));
__rt.effect(()=>__rt.attr(__el24,"href",__rt.appUrl(address(settings.get(),"state",state.get()))));
__rt.effect(()=>__rt.attr(__el24,"aria-current",(__rt.eq(state.get(),__rt.pyKey(settings.get(),"state"))?"page":null)));
__rt.effect(()=>__rt.attr(__el24,"aria-label",(__rt.str(__rt.pyCapitalize(state.get()))+", "+__rt.str(__rt.pyAt(counts.get(),state.get())))));
const __el25=document.createElement("span");
const __txt26=document.createTextNode("");
__rt.effect(()=>{__txt26.data=__rt.str(__rt.pyCapitalize(state.get()));});
__el25.appendChild(__txt26);
__el24.appendChild(__el25);
const __el27=document.createElement("span");
__el27.className="tabular-nums text-zinc-500 dark:text-zinc-400";
const __txt28=document.createTextNode("");
__rt.effect(()=>{__txt28.data=__rt.str(__rt.pyAt(counts.get(),state.get()));});
__el27.appendChild(__txt28);
__el24.appendChild(__el27);
return __el24;
});
__el22.appendChild(__list23);
__el21.appendChild(__el22);
const __show29=__rt.when(()=>__rt.truthy(found.get()),()=>{
const __el30=document.createElement("ul");
__el30.className="divide-y divide-zinc-100 dark:divide-zinc-800";
const __list31=__rt.each(()=>found.get(),(issue)=>__rt.pyKey(issue,"number"),(issue)=>{
const __c32=Issue({issue:()=>issue.get()});
return __c32;
});
__el30.appendChild(__list31);
return __el30;
},()=>{
const __el33=document.createElement("div");
__el33.className="flex flex-col items-center gap-1.5 px-6 py-14 text-center";
const __el34=document.createElement("p");
__el34.className="text-sm font-medium text-zinc-950 dark:text-zinc-50";
const __txt35=document.createTextNode("No issues match.");
__el34.appendChild(__txt35);
__el33.appendChild(__el34);
const __el36=document.createElement("p");
__el36.className="text-sm text-zinc-500 dark:text-zinc-400";
const __el37=document.createElement("span");
const __txt38=document.createTextNode("Try other words, or ");
__el37.appendChild(__txt38);
__el36.appendChild(__el37);
const __el39=document.createElement("a");
__el39.className="font-medium text-zinc-950 dark:text-zinc-50 underline underline-offset-4";
__el39.setAttribute("href",__rt.appUrl("/"));
const __txt40=document.createTextNode("clear the filters");
__el39.appendChild(__txt40);
__el36.appendChild(__el39);
const __el41=document.createElement("span");
const __txt42=document.createTextNode(".");
__el41.appendChild(__txt42);
__el36.appendChild(__el41);
__el33.appendChild(__el36);
return __el33;
});
__el21.appendChild(__show29);
__el1.appendChild(__el21);
const __el43=document.createElement("p");
__el43.className="mt-3 text-xs text-zinc-500 dark:text-zinc-400";
__el43.setAttribute("aria-live","polite");
const __txt44=document.createTextNode("");
__rt.effect(()=>{__txt44.data=__rt.str(((__rt.len(found.get())===1)?(__rt.str(__rt.len(found.get()))+" issue"):(__rt.str(__rt.len(found.get()))+" issues")));});
__el43.appendChild(__txt44);
__el1.appendChild(__el43);
return __el1;
}
function NotFound(){
const __el1=document.createElement("div");
__el1.className="mx-auto flex max-w-md flex-col items-center gap-2 px-6 py-24 text-center";
const __el2=document.createElement("h1");
__el2.className="text-lg font-semibold text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("No page here");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("a");
__el4.className="text-sm font-medium text-zinc-600 dark:text-zinc-400 underline underline-offset-4 hover:text-zinc-950 dark:hover:text-zinc-50";
__el4.setAttribute("href",__rt.appUrl("/"));
const __txt5=document.createTextNode("Go to the issues");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function App(){
const __el1=document.createElement("div");
__el1.className="min-h-full w-full bg-zinc-50 dark:bg-zinc-950";
const __router2=__rt.router([
["/",(__p)=>Issues()],
],(__p)=>NotFound());
__el1.appendChild(__router2);
return __el1;
}
return{ISSUES,STATES,LABELS,SORTS,DEFAULTS,TONES,read,address,matches,ordered,when,Issue,Issues,NotFound,App};
})();
const __x_ISSUES=__m_app.ISSUES;
const __x_STATES=__m_app.STATES;
const __x_LABELS=__m_app.LABELS;
const __x_SORTS=__m_app.SORTS;
const __x_DEFAULTS=__m_app.DEFAULTS;
const __x_TONES=__m_app.TONES;
const __x_read=__m_app.read;
const __x_address=__m_app.address;
const __x_matches=__m_app.matches;
const __x_ordered=__m_app.ordered;
const __x_when=__m_app.when;
const __x_Issue=__m_app.Issue;
const __x_Issues=__m_app.Issues;
const __x_NotFound=__m_app.NotFound;
const __x_App=__m_app.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_ISSUES as ISSUES,__x_STATES as STATES,__x_LABELS as LABELS,__x_SORTS as SORTS,__x_DEFAULTS as DEFAULTS,__x_TONES as TONES,__x_read as read,__x_address as address,__x_matches as matches,__x_ordered as ordered,__x_when as when,__x_Issue as Issue,__x_Issues as Issues,__x_NotFound as NotFound,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
