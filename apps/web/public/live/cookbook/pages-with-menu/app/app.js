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
if(OWNER)OWNER.push(()=>dispose(node));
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
if(OWNER)OWNER.push(()=>dispose(node));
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
row.dispose();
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
for(const row of rows)row.dispose();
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
return{key,item,node:null,dispose:null,position:-1};
});
for(const queue of pool.values())for(const row of queue)removeRow(row);
for(const row of next){
if(row.node)continue;
const item=signal(row.item);
const[node,dispose]=scope(()=>buildRow(item));
Object.assign(row,{item,node,dispose});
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
function urlPath(){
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
if(to.pathname===location.pathname&&to.search===location.search&&to.hash)return;
const folder=appBase();
if(folder&&to.pathname!==folder&&!to.pathname.startsWith(folder+"/"))return;
event.preventDefault();
goTo(to,false);
}
function goTo(target,replace){
urlSignals();
const next=target.pathname+target.search+target.hash;
if(next===location.pathname+location.search+location.hash){
restoreScroll(target.hash,false);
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
restoreScroll(target.hash,false);
}
function router(routes,notFound,failed=null){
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
if(name==="value"){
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
const dispose=()=>{
for(const cleanup of cleanups.splice(0))cleanup();
};
try{
return[fn(),dispose];
}catch(error){
dispose();
throw error;
}finally{
OWNER=previous;
}
}
function run(node){
if(node.disposed)return;
unsubscribe(node);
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
return{computed,pyMin,pyMax,effect,attr,mergeClasses,when,str,pyRound,pyUpper,pyJoin,pySlice,pySplit,pyItem,pyMod,pyFind,len,pyAt,tuple,eq,pyStartswith,pyKey,truthy,pyPosition,pySum,pySub,each,appUrl,pyDiv,pyMul,urlPath,urlQuery,router,mount,signal};
})();
const __m_spidder_ui=(()=>{
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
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
__el4.className="font-medium text-zinc-800";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(label());});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-zinc-500 tabular-nums";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(__rt.pyRound(shown.get()))+"%");});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el8=document.createElement("div");
__el8.className="relative h-2 w-full overflow-hidden rounded-full bg-zinc-950/[0.06] inset-shadow-[0_1px_2px_rgb(24_24_27/0.08)] forced-colors:border forced-colors:border-[color:CanvasText]";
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
return{AVATAR_TONES,Progress,Badge,Avatar};
})();
const __m_app=(()=>{
const Avatar=__m_spidder_ui.Avatar;
const Badge=__m_spidder_ui.Badge;
const Progress=__m_spidder_ui.Progress;
const PROJECTS=[({"id":"apollo","name":"Apollo","summary":"The new onboarding flow.","status":"On track","tone":"green","done":7,"tasks":10,"lead":"Ada Lovelace"}),({"id":"beacon","name":"Beacon","summary":"Alerts when a deploy fails.","status":"At risk","tone":"amber","done":3,"tasks":12,"lead":"Grace Hopper"}),({"id":"compass","name":"Compass","summary":"Search across every workspace.","status":"Planning","tone":"slate","done":0,"tasks":6,"lead":"Alan Turing"})];
const TEAM=[({"name":"Ada Lovelace","role":"Engineering lead"}),({"name":"Grace Hopper","role":"Engineering manager"}),({"name":"Alan Turing","role":"Research engineer"}),({"name":"Katherine Johnson","role":"Data analyst"})];
const MENU=[__rt.tuple(["Overview","/"]),__rt.tuple(["Projects","/projects"]),__rt.tuple(["Team","/team"])];
function is_here(path,to){
return(__rt.eq(path,to)||((to!=="/")&&__rt.pyStartswith(path,(__rt.str(to)+"/"))));
}
function find(id){
let found;
found=PROJECTS.filter((project)=>__rt.eq(__rt.pyKey(project,"id"),id));
return(__rt.truthy(found)?__rt.pyPosition(found,0):null);
}
function Title(__props={}){
const text=__props.text;
const sub=__props.sub;
const __el1=document.createElement("div");
__el1.className="mb-6";
const __el2=document.createElement("h1");
__el2.className="text-xl font-semibold tracking-tight text-zinc-950";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(text());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-sm text-zinc-500";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(sub());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function Overview(){
const open_tasks=__rt.computed(()=>__rt.pySum(PROJECTS.map((project)=>__rt.pySub(__rt.pyKey(project,"tasks"),__rt.pyKey(project,"done")))));
const __el1=document.createElement("div");
const __c2=Title({text:()=>"Overview",sub:()=>"What is moving this week."});
__el1.appendChild(__c2);
const __el3=document.createElement("div");
__el3.className="grid grid-cols-3 gap-3";
const __list4=__rt.each(()=>[__rt.tuple(["Projects",__rt.len(PROJECTS)]),__rt.tuple(["Open tasks",open_tasks.get()]),__rt.tuple(["People",__rt.len(TEAM)])],([label,value])=>label,(__item0)=>{
const __el5=document.createElement("div");
__el5.className="rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-zinc-950/5";
const __el6=document.createElement("p");
__el6.className="text-2xl font-semibold tabular-nums text-zinc-950";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__item0.get().at(1));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __el8=document.createElement("p");
__el8.className="text-xs text-zinc-500";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__item0.get().at(0));});
__el8.appendChild(__txt9);
__el5.appendChild(__el8);
return __el5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
const __el10=document.createElement("a");
__el10.className="mt-6 inline-block text-sm font-medium text-accent-ink hover:underline";
__el10.setAttribute("href",__rt.appUrl("/projects"));
const __txt11=document.createTextNode("See every project →");
__el10.appendChild(__txt11);
__el1.appendChild(__el10);
return __el1;
}
function Projects(){
const __el1=document.createElement("div");
const __c2=Title({text:()=>"Projects",sub:()=>(__rt.str(__rt.len(PROJECTS))+" projects, newest first.")});
__el1.appendChild(__c2);
const __el3=document.createElement("ul");
__el3.className="divide-y divide-zinc-100 border-y border-zinc-100";
const __list4=__rt.each(()=>PROJECTS,(project)=>__rt.pyKey(project,"id"),(project)=>{
const __el5=document.createElement("li");
const __el6=document.createElement("a");
__el6.className="flex items-center gap-3 px-1 py-3 hover:bg-zinc-50";
__rt.effect(()=>__rt.attr(__el6,"href",__rt.appUrl(("/projects/"+__rt.str(__rt.pyKey(project.get(),"id"))))));
const __el7=document.createElement("div");
__el7.className="min-w-0 flex-1";
const __el8=document.createElement("p");
__el8.className="text-sm font-medium text-zinc-900";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(project.get(),"name"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("p");
__el10.className="truncate text-xs text-zinc-500";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__rt.pyKey(project.get(),"summary"));});
__el10.appendChild(__txt11);
__el7.appendChild(__el10);
__el6.appendChild(__el7);
const __c12=Badge({label:()=>__rt.pyKey(project.get(),"status"),tone:()=>__rt.pyKey(project.get(),"tone")});
__el6.appendChild(__c12);
__el5.appendChild(__el6);
return __el5;
});
__el3.appendChild(__list4);
__el1.appendChild(__el3);
return __el1;
}
function ProjectDetail(__props={}){
const project=__props.project;
const __el1=document.createElement("div");
const __el2=document.createElement("a");
__el2.className="mb-4 inline-block text-sm text-zinc-500 hover:text-zinc-900";
__el2.setAttribute("href",__rt.appUrl("/projects"));
const __txt3=document.createTextNode("← All projects");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __c4=Title({text:()=>__rt.pyKey(project(),"name"),sub:()=>__rt.pyKey(project(),"summary")});
__el1.appendChild(__c4);
const __el5=document.createElement("div");
__el5.className="flex items-center gap-3";
const __c6=Avatar({name:()=>__rt.pyKey(project(),"lead"),size:()=>"sm"});
__el5.appendChild(__c6);
const __el7=document.createElement("p");
__el7.className="flex-1 text-sm text-zinc-700";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=("Led by "+__rt.str(__rt.pyKey(project(),"lead")));});
__el7.appendChild(__txt8);
__el5.appendChild(__el7);
const __c9=Badge({label:()=>__rt.pyKey(project(),"status"),tone:()=>__rt.pyKey(project(),"tone")});
__el5.appendChild(__c9);
__el1.appendChild(__el5);
const __c10=Progress({value:()=>__rt.pyDiv(__rt.pyMul(__rt.pyKey(project(),"done"),100),__rt.pyKey(project(),"tasks")),label:()=>(__rt.str(__rt.pyKey(project(),"done"))+" of "+__rt.str(__rt.pyKey(project(),"tasks"))+" tasks done"),className:()=>"mt-5"});
__el1.appendChild(__c10);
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
const __c2=Title({text:()=>"Team",sub:()=>(__rt.str(__rt.len(TEAM))+" people.")});
__el1.appendChild(__c2);
const __el3=document.createElement("ul");
__el3.className="flex flex-col gap-3";
const __list4=__rt.each(()=>TEAM,(person)=>__rt.pyKey(person,"name"),(person)=>{
const __el5=document.createElement("li");
__el5.className="flex items-center gap-3";
const __c6=Avatar({name:()=>__rt.pyKey(person.get(),"name"),size:()=>"sm"});
__el5.appendChild(__c6);
const __el7=document.createElement("div");
const __el8=document.createElement("p");
__el8.className="text-sm font-medium text-zinc-900";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(person.get(),"name"));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("p");
__el10.className="text-xs text-zinc-500";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(__rt.pyKey(person.get(),"role"));});
__el10.appendChild(__txt11);
__el7.appendChild(__el10);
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
__el1.className="flex flex-col items-start";
const __el2=document.createElement("p");
__el2.className="text-sm font-semibold text-accent-ink";
const __txt3=document.createTextNode("404");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __c4=Title({text:()=>"Page not found",sub:()=>("Nothing lives at "+__rt.str(path.get())+". It may have moved, or the link has a typo.")});
__el1.appendChild(__c4);
const __el5=document.createElement("a");
__el5.className="text-sm font-medium text-accent-ink hover:underline";
__el5.setAttribute("href",__rt.appUrl("/"));
const __txt6=document.createTextNode("Go to the overview");
__el5.appendChild(__txt6);
__el1.appendChild(__el5);
return __el1;
}
function MenuLink(__props={}){
const label=__props.label;
const to=__props.to;
const path=__rt.urlPath();
const _=__rt.urlQuery();
const here=__rt.computed(()=>is_here(path.get(),to()));
const __el1=document.createElement("a");
__rt.effect(()=>__rt.attr(__el1,"class",("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors "+__rt.str((__rt.truthy(here.get())?"bg-zinc-900 text-white":"text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900")))));
__rt.effect(()=>__rt.attr(__el1,"href",__rt.appUrl(to())));
__rt.effect(()=>__rt.attr(__el1,"aria-current",(__rt.truthy(here.get())?"page":null)));
const __txt2=document.createTextNode("");
__rt.effect(()=>{__txt2.data=__rt.str(label());});
__el1.appendChild(__txt2);
return __el1;
}
function App(){
const path=__rt.urlPath();
const _=__rt.urlQuery();
const section=__rt.computed(()=>MENU.filter(([label,to])=>__rt.truthy(is_here(path.get(),to))).map(([label,to])=>label));
const __el1=document.createElement("div");
__el1.className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-zinc-950/10";
const __el2=document.createElement("header");
__el2.className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-zinc-100 px-5 py-3";
const __el3=document.createElement("a");
__el3.className="flex items-center gap-2 text-sm font-semibold text-zinc-950";
__el3.setAttribute("href",__rt.appUrl("/"));
const __el4=document.createElement("span");
__el4.className="size-5 rounded-md bg-linear-to-br from-sky-400 to-indigo-600";
__el3.appendChild(__el4);
const __el5=document.createElement("span");
const __txt6=document.createTextNode("Orbit");
__el5.appendChild(__txt6);
__el3.appendChild(__el5);
__el2.appendChild(__el3);
const __el7=document.createElement("nav");
__el7.setAttribute("aria-label","Main");
const __el8=document.createElement("ul");
__el8.className="flex gap-1";
const __list9=__rt.each(()=>MENU,([label,to])=>to,(__item0)=>{
const __el10=document.createElement("li");
const __c11=MenuLink({label:()=>__item0.get().at(0),to:()=>__item0.get().at(1)});
__el10.appendChild(__c11);
return __el10;
});
__el8.appendChild(__list9);
__el7.appendChild(__el8);
__el2.appendChild(__el7);
__el1.appendChild(__el2);
const __el12=document.createElement("main");
__el12.className="min-h-80 px-5 py-6";
const __router13=__rt.router([
["/",(__p)=>Overview()],
["/projects",(__p)=>Projects()],
["/projects/\u003cid>",(__p)=>Project({id:()=>__p("id")})],
["/team",(__p)=>Team()],
],(__p)=>NotFound());
__el12.appendChild(__router13);
__el1.appendChild(__el12);
const __el14=document.createElement("p");
__el14.className="sr-only";
__el14.setAttribute("aria-live","polite");
const __txt15=document.createTextNode("");
__rt.effect(()=>{__txt15.data=(__rt.str((__rt.truthy(section.get())?__rt.pyPosition(section.get(),0):"Page not found"))+" page");});
__el14.appendChild(__txt15);
__el1.appendChild(__el14);
return __el1;
}
return{PROJECTS,TEAM,MENU,is_here,find,Title,Overview,Projects,ProjectDetail,Project,Team,NotFound,MenuLink,App};
})();
const __x_PROJECTS=__m_app.PROJECTS;
const __x_TEAM=__m_app.TEAM;
const __x_MENU=__m_app.MENU;
const __x_is_here=__m_app.is_here;
const __x_find=__m_app.find;
const __x_Title=__m_app.Title;
const __x_Overview=__m_app.Overview;
const __x_Projects=__m_app.Projects;
const __x_ProjectDetail=__m_app.ProjectDetail;
const __x_Project=__m_app.Project;
const __x_Team=__m_app.Team;
const __x_NotFound=__m_app.NotFound;
const __x_MenuLink=__m_app.MenuLink;
const __x_App=__m_app.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_PROJECTS as PROJECTS,__x_TEAM as TEAM,__x_MENU as MENU,__x_is_here as is_here,__x_find as find,__x_Title as Title,__x_Overview as Overview,__x_Projects as Projects,__x_ProjectDetail as ProjectDetail,__x_Project as Project,__x_Team as Team,__x_NotFound as NotFound,__x_MenuLink as MenuLink,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
