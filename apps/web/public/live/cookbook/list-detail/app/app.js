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
addEventListener("popstate",()=>{
readLocation();
queueMicrotask(()=>document.documentElement.getBoundingClientRect());
});
document.addEventListener("click",followLink);
}
return PATH;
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
let SCROLLS=new Map();
let ENTRIES_MADE=0;
const MAX_SCROLLS=50;
function newEntry(){
return`${Date.now().toString(36)}.${ENTRIES_MADE++}`;
}
function startHistory(){
try{
SCROLLS=new Map(JSON.parse(sessionStorage.getItem("spidder-scroll")??"[]"));
}catch{
SCROLLS=new Map();
}
const entry=history.state?.spidder;
const position=SCROLLS.get(entry);
if(!entry)history.replaceState({...history.state,spidder:newEntry()},"");
else if(position&&document.readyState!=="complete")queueMicrotask(()=>scrollTo(...position));
addEventListener("pagehide",()=>{
leaveEntry();
try{
sessionStorage.setItem("spidder-scroll",JSON.stringify([...SCROLLS]));
}catch{
}
});
}
function leaveEntry(){
const entry=history.state?.spidder;
if(!entry)return;
SCROLLS.delete(entry);
SCROLLS.set(entry,[scrollX,scrollY]);
if(SCROLLS.size>MAX_SCROLLS)SCROLLS.delete(SCROLLS.keys().next().value);
}
function showTop(hash){
queueMicrotask(()=>{
let target=null;
try{
target=hash&&document.getElementById(decodeURIComponent(hash.slice(1)));
}catch{
target=null;
}
if(target)target.scrollIntoView();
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
if(scroll)showTop(target.hash);
return;
}
if(replace){
history.replaceState(history.state,"",next);
readLocation();
return;
}
leaveEntry();
history.pushState({spidder:newEntry()},"",next);
readLocation();
if(scroll)showTop(target.hash);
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
function fetchJson(url,data,loading,error,options){
let controller=null;
let latest=0;
let current=null;
let refused=null;
const load=(target)=>{
const request=++latest;
if(controller)controller.abort();
controller=null;
if(refused!==null)error.set(refused);
if(target===null||target===undefined){
loading.set(false);
return;
}
controller=new AbortController();
loading.set(true);
error.set(null);
const init=requestInit(null,options,controller.signal);
const attempt=()=>fetch(target,init);
(options&&options.retrying?options.retrying(attempt,options,init.signal):attempt())
.then(readResponse)
.then((value)=>{
if(request!==latest)return;
data.set(value);
loading.set(false);
})
.catch((failure)=>{
if(request!==latest||failure.name==="AbortError")return;
error.set(String(failure.message||failure));
loading.set(false);
});
};
effect(()=>{
current=refused=null;
try{
current=url();
}catch(failure){
if(failure.name!=="ValueError")throw failure;
refused=failure.message;
}
if(options&&options.headers)options.headers();
untrack(()=>load(current));
});
lifetime(()=>{
latest++;
if(controller)controller.abort();
});
return()=>load(current);
}
function requestInit(sending,options,signal){
const init={signal,headers:{}};
if(options&&options.headers)Object.assign(init.headers,untrack(options.headers)||{});
if(options&&options.credentials)init.credentials=options.credentials;
if(sending){
init.method=sending.method;
const body=sending.body;
if(body!==undefined&&body!==null){
const named=Object.keys(init.headers).some((key)=>key.toLowerCase()==="content-type");
if(!(FILE_BODY&&FILE_BODY(body,init,named))){
const text=typeof body==="string";
init.body=text?body:JSON.stringify(body,sendable);
if(!named)init.headers["Content-Type"]=text?"text/plain; charset=utf-8":"application/json";
}
}
}
return init;
}
let FILE_BODY=null;
function readResponse(response){
const type=response.headers.get("content-type")||"";
if(!response.ok){
const status=`${response.status} ${response.statusText}`.trim();
return response.text().then(
(text)=>{
const said=serverMessage(text,type);
const again=[response.statusText,status].some((words)=>words&&said.toLowerCase()===words.toLowerCase());
throw new Error(said&&!again?`${status}: ${said}`:status);
},
()=>{
throw new Error(status);
},
);
}
return response.text().then((text)=>{
if(text==="")return null;
return type.includes("json")?JSON.parse(text):text;
});
}
const SERVER_MESSAGE_LIMIT=300;
function serverMessage(text,type){
let said="";
if(type.includes("json")){
let body;
try{
body=JSON.parse(text);
}catch{
return"";
}
if(typeof body==="string")said=body;
else if(body&&typeof body==="object"&&!Array.isArray(body)){
const detail=body.detail;
if(typeof detail==="string")said=detail;
else if(Array.isArray(detail)&&detail[0]&&typeof detail[0].msg==="string")said=invalid(detail[0]);
else if(typeof body.message==="string")said=body.message;
else if(typeof body.error==="string")said=body.error;
}
}else if(type.startsWith("text/plain")){
said=text;
}
said=said.trim();
return said.length<=SERVER_MESSAGE_LIMIT?said:"";
}
function invalid({loc,msg}){
const[part,...rest]=Array.isArray(loc)?loc:[];
const name=["path","query","header","cookie","body"].includes(part)?rest:[];
return name.some((one)=>typeof one==="string")?`${name.join(".")}: ${msg}`:msg;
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
function receiver(value,kind,method){
const ok=kind==="str"?typeof value==="string":kind==="set"?isSet(value):isDict(value);
if(!ok){
throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${method}'`);
}
return value;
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
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function sendable(key,value){
if(isSet(value)||isRecord(value)){
throw pyError("TypeError",`Object of type ${typeOf(value)} is not JSON serializable`);
}
return value;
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
return{effect,attr,mergeClasses,str,pyGet,when,each,pyFormat,pyDiv,appUrl,pyKey,signal,fetchJson,pageTitle,truthy,len,pyRange,computed,pyStartswith,and,pyItem,router,mount};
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
function Skeleton(__props={}){
const width=__props.width??(()=>"100%");
const height=__props.height??(()=>"1rem");
const round=__props.round??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("span");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("block bg-[linear-gradient(90deg,var(--color-zinc-100)_0%,var(--color-zinc-200)_50%,var(--color-zinc-100)_100%)] dark:bg-[linear-gradient(90deg,var(--color-zinc-800)_0%,var(--color-zinc-700)_50%,var(--color-zinc-800)_100%)] bg-size-[200%_100%] animate-spidder-shimmer motion-reduce:animate-none "+__rt.str((round()?"rounded-full":"rounded-md"))),className())));
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("width: "+__rt.str(width())+"; height: "+__rt.str(height()))));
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
return{ACCENT_RING,ICONS,Icon,Spinner,Skeleton,Button,Badge};
})();
const __m_app=(()=>{
const Badge=__m_spidder_ui.Badge;
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const Skeleton=__m_spidder_ui.Skeleton;
const SHOP="Inkwell Supply";
function money(cents){
return("$"+__rt.pyFormat(__rt.pyDiv(cents,100),",.2f",false,true));
}
function Tile(__props={}){
const mark=__props.mark;
const large=__props.large??(()=>false);
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("grid aspect-[4/3] place-items-center rounded-xl bg-zinc-100 dark:bg-zinc-800 ring-1 ring-zinc-950/5 dark:ring-white/10 ring-inset "+__rt.str((large()?"text-6xl":"text-3xl")))));
__el1.setAttribute("aria-hidden","true");
const __el2=document.createElement("span");
__el2.className="font-serif font-medium tracking-tight text-zinc-400 dark:text-zinc-500";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(mark());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
return __el1;
}
function Problem(__props={}){
const title=__props.title;
const error=__props.error;
const on_retry=__props.on_retry;
const __el1=document.createElement("div");
__el1.className="flex flex-col items-center gap-2 py-16 text-center";
__el1.setAttribute("role","alert");
const __el2=document.createElement("span");
__el2.className="mb-1 grid size-10 place-items-center rounded-full bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400";
const __c3=Icon({name:()=>"error",size:()=>"lg"});
__el2.appendChild(__c3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="text-sm font-semibold text-zinc-900 dark:text-zinc-100";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(title());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(error());});
__el6.appendChild(__txt7);
__el1.appendChild(__el6);
const __c8=Button({label:()=>"Try again",on_click:on_retry,variant:()=>"secondary",size:()=>"sm",className:()=>"mt-3"});
__el1.appendChild(__c8);
return __el1;
}
function ProductCard(__props={}){
const product=__props.product;
const __el1=document.createElement("li");
const __el2=document.createElement("a");
__el2.className="group block rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-zinc-950/30 dark:focus-visible:outline-white/30";
__rt.effect(()=>__rt.attr(__el2,"href",__rt.appUrl(("/products/"+__rt.str(__rt.pyKey(product(),"id"))))));
__rt.effect(()=>__rt.attr(__el2,"aria-label",(__rt.str(__rt.pyKey(product(),"name"))+", "+__rt.str(money(__rt.pyKey(product(),"price"))))));
const __c3=Tile({mark:()=>__rt.pyKey(product(),"mark")});
__el2.appendChild(__c3);
const __el4=document.createElement("div");
__el4.className="mt-3 flex items-start justify-between gap-3";
const __el5=document.createElement("div");
__el5.className="min-w-0";
const __el6=document.createElement("p");
__el6.className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100 group-hover:underline";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(product(),"name"));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __el8=document.createElement("p");
__el8.className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyKey(product(),"kind"));});
__el8.appendChild(__txt9);
__el5.appendChild(__el8);
__el4.appendChild(__el5);
const __el10=document.createElement("span");
__el10.className="text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt11=document.createTextNode("");
__rt.effect(()=>{__txt11.data=__rt.str(money(__rt.pyKey(product(),"price")));});
__el10.appendChild(__txt11);
__el4.appendChild(__el10);
__el2.appendChild(__el4);
__el1.appendChild(__el2);
return __el1;
}
function Products(){
const products=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const reload=__rt.fetchJson(()=>"/api/products",products,loading,error);
__rt.pageTitle(()=>("All products · "+__rt.str(SHOP)));
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("All products");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str((__rt.truthy(products.get())?(__rt.str(__rt.len(products.get()))+" things for your desk"):"Things for your desk"));});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __show6=__rt.when(()=>((products.get()===null)&&(!__rt.truthy(error.get()))),()=>{
const __el7=document.createElement("ul");
__el7.className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3";
__el7.setAttribute("aria-hidden","true");
const __list8=__rt.each(()=>__rt.pyRange(6),(n)=>__rt.str(n),(n)=>{
const __el9=document.createElement("li");
const __c10=Skeleton({width:()=>"100%",height:()=>"auto",className:()=>"aspect-[4/3] rounded-xl"});
__el9.appendChild(__c10);
const __c11=Skeleton({width:()=>"60%",className:()=>"mt-3"});
__el9.appendChild(__c11);
return __el9;
});
__el7.appendChild(__list8);
return __el7;
},()=>{
const __show12=__rt.when(()=>(products.get()===null),()=>{
const __c13=Problem({title:()=>"Couldn't load the products",error:()=>error.get(),on_retry:reload});
return __c13;
},()=>{
const __el14=document.createElement("ul");
__el14.className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3";
const __list15=__rt.each(()=>products.get(),(product)=>__rt.pyKey(product,"id"),(product)=>{
const __c16=ProductCard({product:()=>product.get()});
return __c16;
});
__el14.appendChild(__list15);
return __el14;
});
return __show12;
});
__el1.appendChild(__show6);
return __el1;
}
function Product(__props={}){
const id=__props.id;
const product=__rt.signal(null);
const loading=__rt.signal(true);
const error=__rt.signal(null);
const missing=__rt.computed(()=>((error.get()!==null)&&__rt.pyStartswith(error.get(),"404")));
const reload=__rt.fetchJson(()=>("/api/products/"+__rt.str(id())),product,loading,error);
__rt.pageTitle(()=>(__rt.truthy(product.get())?(__rt.str(__rt.pyKey(product.get(),"name"))+" · "+__rt.str(SHOP)):SHOP));
const __el1=document.createElement("div");
const __el2=document.createElement("a");
__el2.className="inline-flex items-center gap-1 text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100";
__el2.setAttribute("href",__rt.appUrl("/"));
const __c3=Icon({name:()=>"chevron-left",size:()=>"sm"});
__el2.appendChild(__c3);
const __txt4=document.createTextNode("All products");
__el2.appendChild(__txt4);
__el1.appendChild(__el2);
const __show5=__rt.when(()=>missing.get(),()=>{
const __el6=document.createElement("div");
__el6.className="flex flex-col items-center gap-2 py-16 text-center";
const __el7=document.createElement("h1");
__el7.className="text-lg font-semibold text-zinc-900 dark:text-zinc-100";
const __txt8=document.createTextNode("We couldn't find that product");
__el7.appendChild(__txt8);
__el6.appendChild(__el7);
const __el9=document.createElement("p");
__el9.className="max-w-sm text-sm text-zinc-500 dark:text-zinc-400";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=("Nothing in the shop has the number "+__rt.str(id())+". It may have been taken off sale.");});
__el9.appendChild(__txt10);
__el6.appendChild(__el9);
const __el11=document.createElement("a");
__el11.className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-4";
__el11.setAttribute("href",__rt.appUrl("/"));
const __txt12=document.createTextNode("See all products");
__el11.appendChild(__txt12);
__el6.appendChild(__el11);
return __el6;
},()=>{
const __show13=__rt.when(()=>__rt.truthy(__rt.and(error.get(),()=>(product.get()===null))),()=>{
const __c14=Problem({title:()=>"Couldn't load this product",error:()=>error.get(),on_retry:reload});
return __c14;
},()=>{
const __show15=__rt.when(()=>(product.get()===null),()=>{
const __el16=document.createElement("div");
__el16.className="mt-6 grid gap-8 sm:grid-cols-2";
__el16.setAttribute("aria-hidden","true");
const __c17=Skeleton({width:()=>"100%",height:()=>"auto",className:()=>"aspect-[4/3] rounded-xl"});
__el16.appendChild(__c17);
const __el18=document.createElement("div");
__el18.className="flex flex-col gap-3";
const __c19=Skeleton({width:()=>"70%",height:()=>"1.75rem"});
__el18.appendChild(__c19);
const __c20=Skeleton({width:()=>"30%"});
__el18.appendChild(__c20);
const __c21=Skeleton({width:()=>"100%",className:()=>"mt-4"});
__el18.appendChild(__c21);
const __c22=Skeleton({width:()=>"90%"});
__el18.appendChild(__c22);
__el16.appendChild(__el18);
return __el16;
},()=>{
const __el23=document.createElement("div");
__rt.effect(()=>__rt.attr(__el23,"class",("mt-6 grid gap-8 transition-opacity sm:grid-cols-2 "+__rt.str((loading.get()?"opacity-50":"")))));
__rt.effect(()=>__rt.attr(__el23,"aria-busy",(loading.get()?"true":"false")));
const __c24=Tile({mark:()=>__rt.pyKey(product.get(),"mark"),large:()=>true});
__el23.appendChild(__c24);
const __el25=document.createElement("div");
const __el26=document.createElement("p");
__el26.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt27=document.createTextNode("");
__rt.effect(()=>{__txt27.data=__rt.str(__rt.pyKey(product.get(),"kind"));});
__el26.appendChild(__txt27);
__el25.appendChild(__el26);
const __el28=document.createElement("h1");
__el28.className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt29=document.createTextNode("");
__rt.effect(()=>{__txt29.data=__rt.str(__rt.pyKey(product.get(),"name"));});
__el28.appendChild(__txt29);
__el25.appendChild(__el28);
const __el30=document.createElement("div");
__el30.className="mt-3 flex items-center gap-3";
const __el31=document.createElement("span");
__el31.className="text-lg font-medium text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt32=document.createTextNode("");
__rt.effect(()=>{__txt32.data=__rt.str(money(__rt.pyKey(product.get(),"price")));});
__el31.appendChild(__txt32);
__el30.appendChild(__el31);
const __show33=__rt.when(()=>(__rt.pyKey(product.get(),"stock")>0),()=>{
const __c34=Badge({label:()=>"In stock",tone:()=>"green",dot:()=>true});
return __c34;
},()=>{
const __c35=Badge({label:()=>"Sold out",tone:()=>"slate"});
return __c35;
});
__el30.appendChild(__show33);
__el25.appendChild(__el30);
const __el36=document.createElement("p");
__el36.className="mt-5 text-sm/6 text-pretty text-zinc-600 dark:text-zinc-400";
const __txt37=document.createTextNode("");
__rt.effect(()=>{__txt37.data=__rt.str(__rt.pyKey(product.get(),"description"));});
__el36.appendChild(__txt37);
__el25.appendChild(__el36);
const __el38=document.createElement("dl");
__el38.className="mt-6 divide-y divide-zinc-100 dark:divide-zinc-800 border-y border-zinc-100 dark:border-zinc-800 text-sm";
const __list39=__rt.each(()=>__rt.pyKey(product.get(),"details"),(detail)=>__rt.pyItem(detail,0),(detail)=>{
const __el40=document.createElement("div");
__el40.className="flex justify-between gap-4 py-2.5";
const __el41=document.createElement("dt");
__el41.className="text-zinc-500 dark:text-zinc-400";
const __txt42=document.createTextNode("");
__rt.effect(()=>{__txt42.data=__rt.str(__rt.pyItem(detail.get(),0));});
__el41.appendChild(__txt42);
__el40.appendChild(__el41);
const __el43=document.createElement("dd");
__el43.className="text-right text-zinc-900 dark:text-zinc-100";
const __txt44=document.createTextNode("");
__rt.effect(()=>{__txt44.data=__rt.str(__rt.pyItem(detail.get(),1));});
__el43.appendChild(__txt44);
__el40.appendChild(__el43);
return __el40;
});
__el38.appendChild(__list39);
__el25.appendChild(__el38);
const __el45=document.createElement("a");
__el45.className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:underline";
__rt.effect(()=>__rt.attr(__el45,"href",__rt.appUrl(("/products/"+__rt.str(__rt.pyKey(__rt.pyKey(product.get(),"next"),"id"))))));
const __txt46=document.createTextNode("");
__rt.effect(()=>{__txt46.data=("Next: "+__rt.str(__rt.pyKey(__rt.pyKey(product.get(),"next"),"name")));});
__el45.appendChild(__txt46);
const __c47=Icon({name:()=>"chevron-right",size:()=>"sm"});
__el45.appendChild(__c47);
__el25.appendChild(__el45);
__el23.appendChild(__el25);
return __el23;
});
return __show15;
});
return __show13;
});
__el1.appendChild(__show5);
return __el1;
}
function NotFound(){
__rt.pageTitle(()=>("Page not found · "+__rt.str(SHOP)));
const __el1=document.createElement("div");
__el1.className="flex flex-col items-center gap-2 py-16 text-center";
const __el2=document.createElement("h1");
__el2.className="text-lg font-semibold text-zinc-900 dark:text-zinc-100";
const __txt3=document.createTextNode("There's no page here");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("a");
__el4.className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 underline underline-offset-4";
__el4.setAttribute("href",__rt.appUrl("/"));
const __txt5=document.createTextNode("Go to the shop");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function Shop(){
const __el1=document.createElement("div");
__el1.className="min-h-full w-full bg-white dark:bg-zinc-900";
const __el2=document.createElement("header");
__el2.className="border-b border-zinc-100 dark:border-zinc-800";
const __el3=document.createElement("div");
__el3.className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5 sm:px-8";
const __el4=document.createElement("a");
__el4.className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
__el4.setAttribute("href",__rt.appUrl("/"));
const __txt5=document.createTextNode(__rt.str(SHOP));
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt7=document.createTextNode("Free delivery over $50");
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __el8=document.createElement("main");
__el8.className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10";
const __router9=__rt.router([
["/",(__p)=>Products()],
["/products/\u003cid>",(__p)=>Product({id:()=>__p("id")})],
],(__p)=>NotFound());
__el8.appendChild(__router9);
__el1.appendChild(__el8);
return __el1;
}
return{SHOP,money,Tile,Problem,ProductCard,Products,Product,NotFound,Shop};
})();
const __x_SHOP=__m_app.SHOP;
const __x_money=__m_app.money;
const __x_Tile=__m_app.Tile;
const __x_Problem=__m_app.Problem;
const __x_ProductCard=__m_app.ProductCard;
const __x_Products=__m_app.Products;
const __x_Product=__m_app.Product;
const __x_NotFound=__m_app.NotFound;
const __x_Shop=__m_app.Shop;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_SHOP as SHOP,__x_money as money,__x_Tile as Tile,__x_Problem as Problem,__x_ProductCard as ProductCard,__x_Products as Products,__x_Product as Product,__x_NotFound as NotFound,__x_Shop as Shop,__x_mount as mount,__x_signal as signal,__x_effect as effect};
