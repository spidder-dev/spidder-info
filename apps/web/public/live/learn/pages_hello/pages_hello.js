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
function position(items,index,problem){
if(!isInt(index)){
throw pyError("TypeError",`list indices must be integers or slices, not ${typeOf(index)}`);
}
const at=Number(index)<0?items.length+Number(index):Number(index);
if(at<0||at>=items.length)throw pyError("IndexError",problem);
return at;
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
return{effect,str,pyFormat,appUrl,router,mount,signal};
})();
const __m_pages_hello=(()=>{
function Home(){
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Pick a name");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-2 text-zinc-400";
const __txt5=document.createTextNode("Or type one in the address: /hello/your-name");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function Hello(__props={}){
const name=__props.name;
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=("Hello, "+__rt.str(name())+"!");});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-2 text-zinc-400";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=("This page was given name="+__rt.pyFormat(name(),"",true)+" by the address.");});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function NotFound(){
const __el1=document.createElement("div");
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold";
const __txt3=document.createTextNode("Nothing here");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-2 text-zinc-400";
const __txt5=document.createTextNode("No page has this address.");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
return __el1;
}
function App(){
const __el1=document.createElement("div");
__el1.className="min-h-screen bg-zinc-950 p-5 text-zinc-100";
const __el2=document.createElement("nav");
__el2.className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm";
const __el3=document.createElement("a");
__el3.className="text-red-400 underline";
__el3.setAttribute("href",__rt.appUrl("/"));
const __txt4=document.createTextNode("Home");
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("a");
__el5.className="text-red-400 underline";
__el5.setAttribute("href",__rt.appUrl("/hello/Ada"));
const __txt6=document.createTextNode("Ada");
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
const __el7=document.createElement("a");
__el7.className="text-red-400 underline";
__el7.setAttribute("href",__rt.appUrl("/hello/Grace"));
const __txt8=document.createTextNode("Grace");
__el7.appendChild(__txt8);
__el2.appendChild(__el7);
const __el9=document.createElement("a");
__el9.className="text-red-400 underline";
__el9.setAttribute("href",__rt.appUrl("/hello/Alan"));
const __txt10=document.createTextNode("Alan");
__el9.appendChild(__txt10);
__el2.appendChild(__el9);
__el1.appendChild(__el2);
const __router11=__rt.router([
["/",(__p)=>Home()],
["/hello/\u003cname>",(__p)=>Hello({name:()=>__p("name")})],
],(__p)=>NotFound());
__el1.appendChild(__router11);
return __el1;
}
return{Home,Hello,NotFound,App};
})();
const __x_Home=__m_pages_hello.Home;
const __x_Hello=__m_pages_hello.Hello;
const __x_NotFound=__m_pages_hello.NotFound;
const __x_App=__m_pages_hello.App;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_Home as Home,__x_Hello as Hello,__x_NotFound as NotFound,__x_App as App,__x_mount as mount,__x_signal as signal,__x_effect as effect};
