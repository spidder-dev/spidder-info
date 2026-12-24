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
function mediaPaused(el,paused){
if(truthy(paused)===el.paused)return;
if(truthy(paused)){
el.pause();
return;
}
const started=el.play();
if(!started)return;
started.catch((reason)=>{
if(reason.name!=="NotAllowedError")return;
console.warn(`spidder: the browser wouldn't start this ${el.tagName.toLowerCase()} before someone clicks on the page: start it from a button, or mute it`);
el.dispatchEvent(new CustomEvent("error",{detail:{blocked:true}}));
el.dispatchEvent(new Event("pause"));
});
}
function mediaSeek(el,seconds){
if(seconds===null||seconds===undefined||Number.isNaN(Number(seconds)))return;
if(Math.abs(el.currentTime-seconds)>0.25)el.currentTime=seconds;
}
function mediaVolume(el,volume){
el.volume=Math.min(1,Math.max(0,Number(volume)));
}
function mediaSpeed(el,rate){
el.defaultPlaybackRate=rate;
el.playbackRate=rate;
}
function media(event){
const el=event.currentTarget;
switch(event.type){
case"durationchange":
case"loadedmetadata":
return Number.isNaN(el.duration)?null:el.duration;
case"volumechange":
return el.volume;
case"ratechange":
return el.playbackRate;
case"progress":
return loadedTo(el);
default:
return el.currentTime;
}
}
function loadedTo(el){
const ranges=el.buffered;
for(let i=0;i<ranges.length;i++){
if(ranges.start(i)<=el.currentTime+0.5&&el.currentTime<=ranges.end(i))return ranges.end(i);
}
return ranges.length?ranges.end(ranges.length-1):0;
}
function mediaFailed(event){
const el=event.target;
if(el===event.currentTarget)return true;
if(el.tagName!=="SOURCE")return false;
const sources=event.currentTarget.querySelectorAll(":scope > source");
return sources[sources.length-1]===el;
}
function mediaError(event){
const el=event.currentTarget;
const what=el.tagName==="VIDEO"?"video":"audio";
if(event.detail&&event.detail.blocked){
return`The browser wouldn't start the ${what} before someone clicked on the page: start it from a button, or mute it.`;
}
const code=event.target===el&&el.error?el.error.code:4;
switch(code){
case 1:
return`Loading the ${what} was stopped.`;
case 2:
return`The ${what} stopped loading: the network failed.`;
case 3:
return`The ${what}'s file is damaged or can't be decoded.`;
default:
return`The ${what} can't be played: its file wasn't found, or its format isn't supported.`;
}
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
function pyGe(a,b){
if(isSet(a)&&isSet(b))return subset(b,a);
return compare(a,b)>=0;
}
const subset=(a,b)=>a.values().every((item)=>b.has(item));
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
function pyInt(value=0){
if(typeof value==="boolean")return Number(value);
if(typeof value==="number"){
if(Number.isNaN(value))throw pyError("ValueError","cannot convert float NaN to integer");
if(!Number.isFinite(value)){
throw pyError("OverflowError","cannot convert float infinity to integer");
}
return Math.trunc(value)||0;
}
if(typeof value==="string"){
const text=value.trim();
if(/^[+-]?\d+(_\d+)*$/.test(text))return Number(text.replace(/_/g,""))||0;
throw pyError("ValueError",`invalid literal for int() with base 10: ${repr(value)}`);
}
throw pyError(
"TypeError",
`int() argument must be a string, a bytes-like object or a real number, not '${typeOf(value)}'`,
);
}
function pyFloat(value=0){
if(isNum(value))return Number(value);
if(typeof value==="string"){
const text=value.trim().toLowerCase().replace(/^([+-]?)infinity$/,"$1inf");
if(/^[+-]?inf$/.test(text))return text.startsWith("-")?-Infinity:Infinity;
if(/^[+-]?nan$/.test(text))return NaN;
const digits="\\d+(_\\d+)*";
const number=new RegExp(
`^[+-]?((${digits})(\\.(${digits})?)?|\\.(${digits}))(e[+-]?${digits})?$`,
);
if(number.test(text))return Number(text.replace(/_/g,""));
throw pyError("ValueError",`could not convert string to float: ${repr(value)}`);
}
throw pyError(
"TypeError",
`float() argument must be a string or a real number, not '${typeOf(value)}'`,
);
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
return{pyInt,str,pyFloordiv,pyFormat,pyMod,pyEnumerate,pyGe,pyKey,pyAdd,len,pyAt,pyMax,pyDiv,pySub,pyMul,pyMin,effect,attr,when,uniqueId,signal,computed,focus,widgetKeys,value,appUrl,truthy,media,or,mediaFailed,mediaError,mediaPaused,mediaSeek,mediaVolume,mediaSpeed,pyFloat,each,eq,mount};
})();
const __m_app=(()=>{
const MEDIA="https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@c210337e883e083f1863066828ab781e01f89fbd/apps/web/public/media";
const CHAPTERS=[({"start":0.0,"title":"A low tone"}),({"start":5.0,"title":"One step up"}),({"start":10.0,"title":"Another step"}),({"start":15.0,"title":"The highest"})];
const SPEEDS=["0.75","1","1.25","1.5","2"];
const SKIP=5.0;
const PLAY="M8 5.5v13l10.5-6.5z";
const PAUSE="M7 5h3v14H7zM14 5h3v14h-3z";
const BACK="M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5";
const FORWARD="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5";
const SPEAKER="M4 9.5v5h3.5L12 18V6L7.5 9.5z";
const LOUD="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11";
const SILENT="M16 9.5l5 5M21 9.5l-5 5";
const LIST="M4 6h16M4 12h16M4 18h10";
const CLOSE="M6 6l12 12M18 6L6 18";
function clock(seconds){
let whole;
whole=__rt.pyInt(seconds);
return(__rt.str(__rt.pyFloordiv(whole,60))+":"+__rt.pyFormat(__rt.pyMod(whole,60),"02d",false));
}
function chapter_at(seconds){
let current,index,chapter;
current=0;
for([index,chapter]of __rt.pyEnumerate(CHAPTERS)){
if(__rt.pyGe(seconds,__rt.pyKey(chapter,"start"))){
current=index;
}
}
return current;
}
function chapter_end(index,length){
if((__rt.pyAdd(index,1)<__rt.len(CHAPTERS))){
return __rt.pyKey(__rt.pyAt(CHAPTERS,__rt.pyAdd(index,1)),"start");
}
return __rt.pyMax(length,__rt.pyAdd(__rt.pyKey(__rt.pyAt(CHAPTERS,index),"start"),1));
}
function played(index,at,length){
let start,share;
start=__rt.pyKey(__rt.pyAt(CHAPTERS,index),"start");
share=__rt.pyDiv(__rt.pySub(at,start),__rt.pySub(chapter_end(index,length),start));
return __rt.pyMul(__rt.pyMin(__rt.pyMax(share,0.0),1.0),100);
}
function Glyph(__props={}){
const d=__props.d;
const solid=__props.solid??(()=>true);
const size=__props.size??(()=>"size-5");
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el1,"class",size()));
__el1.setAttribute("viewBox","0 0 24 24");
__el1.setAttribute("aria-hidden","true");
const __show2=__rt.when(()=>solid(),()=>{
const __el3=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.effect(()=>__rt.attr(__el3,"d",d()));
__el3.setAttribute("fill","currentColor");
return __el3;
},()=>{
const __el4=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.effect(()=>__rt.attr(__el4,"d",d()));
__el4.setAttribute("fill","none");
__el4.setAttribute("stroke","currentColor");
__el4.setAttribute("stroke-width","2");
__el4.setAttribute("stroke-linecap","round");
__el4.setAttribute("stroke-linejoin","round");
return __el4;
});
__el1.appendChild(__show2);
return __el1;
}
function VideoPlayer(){
const ids=__rt.uniqueId("player");
const playing=__rt.signal(false);
const set_playing=(v)=>playing.set(v);
const at=__rt.signal(0.0);
const set_at=(v)=>at.set(v);
const volume=__rt.signal(0.8);
const set_volume=(v)=>volume.set(v);
const muted=__rt.signal(false);
const set_muted=(v)=>muted.set(v);
const speed=__rt.signal("1");
const set_speed=(v)=>speed.set(v);
const length=__rt.signal(0.0);
const set_length=(v)=>length.set(v);
const problem=__rt.signal("");
const set_problem=(v)=>problem.set(v);
const listing=__rt.signal(false);
const set_listing=(v)=>listing.set(v);
const now=__rt.computed(()=>chapter_at(at.get()));
const button_look=__rt.computed(()=>"size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white @md:size-9");
const icon_button=__rt.computed(()=>("grid "+__rt.str(button_look.get())));
const skip_button=__rt.computed(()=>("hidden @xs:grid "+__rt.str(button_look.get())));
function go_to(seconds){
set_at(__rt.pyMin(__rt.pyMax(0.0,seconds),length.get()));
return null;
}
function play_chapter(index){
set_at(__rt.pyKey(__rt.pyAt(CHAPTERS,index),"start"));
set_playing(true);
set_listing(false);
return null;
}
function close_list(){
set_listing(false);
__rt.focus((__rt.str(ids)+"-chapters"));
return null;
}
function clicked_video(){
if(listing.get()){
set_listing(false);
}else{
set_playing((!playing.get()));
}
return null;
}
function key(name){
if(((name===" ")||(name==="k"))){
set_playing((!playing.get()));
}else if((name==="ArrowLeft")){
go_to(__rt.pySub(at.get(),SKIP));
}else if((name==="ArrowRight")){
go_to((at.get()+SKIP));
}else if((name==="m")){
set_muted((!muted.get()));
}
return null;
}
function loudness(level){
set_volume(__rt.pyDiv(level,100));
set_muted(false);
return null;
}
const __el1=document.createElement("section");
__el1.className="@container w-full max-w-3xl overflow-hidden rounded-2xl @md:rounded-3xl bg-zinc-950 text-white shadow-2xl shadow-zinc-950/30 dark:shadow-black/60 ring-1 ring-white/10";
__el1.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const name=__rt.value(__e);(((name==="Escape")&&listing.get())?close_list():undefined);});
const __el2=document.createElement("div");
__el2.className="group relative bg-black";
const __el3=document.createElement("video");
__el3.className="block aspect-video w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white [&::-webkit-media-text-track-container]:[transform:translateY(-4rem)] @md:[&::-webkit-media-text-track-container]:[transform:translateY(-4.5rem)]";
__rt.attr(__el3,"poster",__rt.appUrl((__rt.str(MEDIA)+"/clock.jpg")));
__el3.setAttribute("crossorigin","anonymous");
__el3.setAttribute("preload","metadata");
__el3.setAttribute("playsinline","");
__el3.setAttribute("tabindex","0");
__el3.setAttribute("aria-label","Video: a 20-second clock. Space plays and pauses, the arrow keys skip 5 seconds, M mutes.");
__rt.effect(()=>{__el3.muted=__rt.truthy(muted.get());});
__el3.addEventListener("play",()=>set_playing(true));
__el3.addEventListener("pause",()=>set_playing(false));
__el3.addEventListener("timeupdate",(__e)=>{if(set_at)set_at(__rt.media(__e));});
__el3.addEventListener("loadedmetadata",(__e)=>{const seconds=__rt.media(__e);set_length(__rt.or(seconds,()=>0.0));});
__el3.addEventListener("error",(__e)=>{if(!__rt.mediaFailed(__e))return;if(set_problem)set_problem(__rt.mediaError(__e));},true);
__el3.addEventListener("click",()=>{if(clicked_video)clicked_video();});
__el3.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);if(key)key(__rt.value(__e));});
const __el4=document.createElement("source");
__rt.attr(__el4,"src",__rt.appUrl((__rt.str(MEDIA)+"/clock.webm")));
__el4.setAttribute("type","video/webm");
__el3.appendChild(__el4);
const __el5=document.createElement("source");
__rt.attr(__el5,"src",__rt.appUrl((__rt.str(MEDIA)+"/clock.mp4")));
__el5.setAttribute("type","video/mp4");
__el3.appendChild(__el5);
const __el6=document.createElement("track");
__el6.setAttribute("kind","captions");
__rt.attr(__el6,"src",__rt.appUrl((__rt.str(MEDIA)+"/clock.vtt")));
__el6.setAttribute("srclang","en");
__el6.setAttribute("label","English");
__el6.setAttribute("default","");
__el3.appendChild(__el6);
__rt.effect(()=>__rt.mediaPaused(__el3,(!playing.get())));
__rt.effect(()=>__rt.mediaSeek(__el3,at.get()));
__rt.effect(()=>__rt.mediaVolume(__el3,volume.get()));
__rt.effect(()=>__rt.mediaSpeed(__el3,__rt.pyFloat(speed.get())));
__el2.appendChild(__el3);
const __show7=__rt.when(()=>((!playing.get())&&(!problem.get())&&(!listing.get())),()=>{
const __el8=document.createElement("div");
__el8.className="pointer-events-none absolute inset-x-0 top-0 bottom-14 grid place-items-center @md:bottom-0";
__el8.setAttribute("aria-hidden","true");
const __el9=document.createElement("span");
__el9.className="grid size-14 place-items-center rounded-full bg-white/15 shadow-xl ring-1 ring-white/30 backdrop-blur-md transition group-hover:scale-105 group-hover:bg-white/25 @md:size-20";
const __c10=Glyph({d:()=>PLAY,size:()=>"size-6 translate-x-0.5 @md:size-8"});
__el9.appendChild(__c10);
__el8.appendChild(__el9);
return __el8;
},null);
__el2.appendChild(__show7);
const __show11=__rt.when(()=>problem.get(),()=>{
const __el12=document.createElement("p");
__el12.className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-xl bg-black/70 px-4 py-3 text-center text-sm text-white backdrop-blur";
__el12.setAttribute("role","alert");
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(problem.get());});
__el12.appendChild(__txt13);
return __el12;
},null);
__el2.appendChild(__show11);
const __show14=__rt.when(()=>listing.get(),()=>{
const __el15=document.createElement("div");
__el15.className="absolute inset-2 z-10 overflow-y-auto rounded-xl bg-zinc-900/95 p-1.5 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl @md:inset-auto @md:right-5 @md:bottom-[4.75rem] @md:max-h-[calc(100%-5.5rem)] @md:w-64 @md:rounded-2xl @md:bg-zinc-900/90";
__rt.attr(__el15,"id",(__rt.str(ids)+"-list"));
const __el16=document.createElement("div");
__el16.className="flex items-center justify-between";
const __el17=document.createElement("p");
__el17.className="px-2.5 text-xs font-medium text-white/60";
const __txt18=document.createTextNode("Chapters");
__el17.appendChild(__txt18);
__el16.appendChild(__el17);
const __el19=document.createElement("button");
__el19.className="grid size-8 cursor-pointer place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white";
__el19.setAttribute("aria-label","Close chapters");
__el19.addEventListener("click",()=>{if(close_list)close_list();});
const __c20=Glyph({d:()=>CLOSE,solid:()=>false,size:()=>"size-4"});
__el19.appendChild(__c20);
__el16.appendChild(__el19);
__el15.appendChild(__el16);
const __el21=document.createElement("ol");
const __list22=__rt.each(()=>__rt.pyEnumerate(CHAPTERS),([index,chapter])=>__rt.pyKey(chapter,"title"),(__item1)=>{
const __el23=document.createElement("li");
const __el24=document.createElement("button");
__rt.effect(()=>__rt.attr(__el24,"class",("flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white "+__rt.str((__rt.eq(__item1.get().at(0),now.get())?"bg-white/15 text-white":"text-white/80 hover:bg-white/10")))));
__rt.effect(()=>__rt.attr(__el24,"aria-label",(__rt.str(__rt.pyKey(__item1.get().at(1),"title"))+", from "+__rt.str(clock(__rt.pyKey(__item1.get().at(1),"start"))))));
__rt.effect(()=>__rt.attr(__el24,"aria-current",(__rt.eq(__item1.get().at(0),now.get())?"true":null)));
__el24.addEventListener("click",()=>play_chapter(__item1.get().at(0)));
const __el25=document.createElement("span");
__el25.className="w-9 shrink-0 font-mono text-[11px] tabular-nums text-white/50";
const __txt26=document.createTextNode("");
__rt.effect(()=>{__txt26.data=__rt.str(clock(__rt.pyKey(__item1.get().at(1),"start")));});
__el25.appendChild(__txt26);
__el24.appendChild(__el25);
const __el27=document.createElement("span");
__el27.className="min-w-0 flex-1";
const __el28=document.createElement("span");
__el28.className="block truncate text-sm";
const __txt29=document.createTextNode("");
__rt.effect(()=>{__txt29.data=__rt.str(__rt.pyKey(__item1.get().at(1),"title"));});
__el28.appendChild(__txt29);
__el27.appendChild(__el28);
const __el30=document.createElement("span");
__el30.className="mt-1.5 block h-0.5 overflow-hidden rounded-full bg-white/10";
const __el31=document.createElement("span");
__el31.className="block h-full bg-red-500";
__rt.effect(()=>__rt.attr(__el31,"style",("width: "+__rt.str(played(__item1.get().at(0),at.get(),length.get()))+"%")));
__el30.appendChild(__el31);
__el27.appendChild(__el30);
__el24.appendChild(__el27);
__el23.appendChild(__el24);
return __el23;
});
__el21.appendChild(__list22);
__el15.appendChild(__el21);
return __el15;
},null);
__el2.appendChild(__show14);
const __el32=document.createElement("div");
__rt.effect(()=>__rt.attr(__el32,"class",("pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 pt-10 pb-1.5 transition-opacity duration-300 @md:px-5 @md:pt-16 @md:pb-3 "+__rt.str(((playing.get()&&(!listing.get()))?"opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100":"opacity-100")))));
const __el33=document.createElement("div");
__el33.className="group/bar pointer-events-auto relative flex h-5 items-center rounded has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-white";
const __el34=document.createElement("div");
__el34.className="flex w-full gap-[3px]";
__el34.setAttribute("aria-hidden","true");
const __list35=__rt.each(()=>__rt.pyEnumerate(CHAPTERS),([index,chapter])=>__rt.pyKey(chapter,"title"),(__item1)=>{
const __el36=document.createElement("div");
__el36.className="h-1 overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/bar:h-1.5";
__rt.effect(()=>__rt.attr(__el36,"style",("flex: "+__rt.str(__rt.pySub(chapter_end(__item1.get().at(0),length.get()),__rt.pyKey(__item1.get().at(1),"start")))+" 1 0%")));
const __el37=document.createElement("div");
__el37.className="h-full bg-red-500";
__rt.effect(()=>__rt.attr(__el37,"style",("width: "+__rt.str(played(__item1.get().at(0),at.get(),length.get()))+"%")));
__el36.appendChild(__el37);
return __el36;
});
__el34.appendChild(__list35);
__el33.appendChild(__el34);
const __el38=document.createElement("span");
__el38.className="absolute size-3.5 -translate-x-1/2 scale-0 rounded-full bg-red-500 shadow transition group-hover/bar:scale-100";
__rt.effect(()=>__rt.attr(__el38,"style",("left: "+__rt.str(((length.get()>0)?__rt.pyMul(__rt.pyDiv(at.get(),length.get()),100):0))+"%")));
__el38.setAttribute("aria-hidden","true");
__el33.appendChild(__el38);
const __el39=document.createElement("input");
__el39.className="absolute inset-0 w-full cursor-pointer opacity-0";
__el39.setAttribute("type","range");
__el39.setAttribute("min","0");
__rt.effect(()=>__rt.attr(__el39,"max",length.get()));
__el39.setAttribute("step","0.1");
__rt.effect(()=>__rt.attr(__el39,"value",at.get()));
__el39.setAttribute("aria-label","Position");
__rt.effect(()=>__rt.attr(__el39,"aria-valuetext",(__rt.str(clock(at.get()))+" of "+__rt.str(clock(length.get()))+", "+__rt.str(__rt.pyKey(__rt.pyAt(CHAPTERS,now.get()),"title")))));
__el39.addEventListener("input",(__e)=>{const moved=__rt.value(__e);set_at(__rt.pyFloat(moved));});
__el33.appendChild(__el39);
__el32.appendChild(__el33);
const __el40=document.createElement("div");
__el40.className="pointer-events-auto mt-0.5 flex items-center @md:mt-1 @md:gap-1";
const __el41=document.createElement("button");
__rt.effect(()=>__rt.attr(__el41,"class",icon_button.get()));
__rt.effect(()=>__rt.attr(__el41,"aria-label",(playing.get()?"Pause":"Play")));
__el41.addEventListener("click",()=>set_playing((!playing.get())));
const __c42=Glyph({d:()=>(playing.get()?PAUSE:PLAY)});
__el41.appendChild(__c42);
__el40.appendChild(__el41);
const __el43=document.createElement("button");
__rt.effect(()=>__rt.attr(__el43,"class",skip_button.get()));
__el43.setAttribute("aria-label","Back 5 seconds");
__el43.addEventListener("click",()=>go_to(__rt.pySub(at.get(),SKIP)));
const __c44=Glyph({d:()=>BACK,solid:()=>false});
__el43.appendChild(__c44);
__el40.appendChild(__el43);
const __el45=document.createElement("button");
__rt.effect(()=>__rt.attr(__el45,"class",skip_button.get()));
__el45.setAttribute("aria-label","Forward 5 seconds");
__el45.addEventListener("click",()=>go_to((at.get()+SKIP)));
const __c46=Glyph({d:()=>FORWARD,solid:()=>false});
__el45.appendChild(__c46);
__el40.appendChild(__el45);
const __el47=document.createElement("div");
__el47.className="flex items-center";
const __el48=document.createElement("button");
__rt.effect(()=>__rt.attr(__el48,"class",icon_button.get()));
__rt.effect(()=>__rt.attr(__el48,"aria-label",(muted.get()?"Unmute":"Mute")));
__el48.addEventListener("click",()=>set_muted((!muted.get())));
const __el49=document.createElementNS("http://www.w3.org/2000/svg","svg");
__el49.setAttribute("class","size-5");
__el49.setAttribute("viewBox","0 0 24 24");
__el49.setAttribute("aria-hidden","true");
const __el50=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.attr(__el50,"d",SPEAKER);
__el50.setAttribute("fill","currentColor");
__el49.appendChild(__el50);
const __el51=document.createElementNS("http://www.w3.org/2000/svg","path");
__rt.effect(()=>__rt.attr(__el51,"d",(muted.get()?SILENT:LOUD)));
__el51.setAttribute("fill","none");
__el51.setAttribute("stroke","currentColor");
__el51.setAttribute("stroke-width","2");
__el51.setAttribute("stroke-linecap","round");
__el49.appendChild(__el51);
__el48.appendChild(__el49);
__el47.appendChild(__el48);
const __el52=document.createElement("input");
__el52.className="hidden w-20 cursor-pointer accent-white @md:block";
__el52.setAttribute("type","range");
__el52.setAttribute("min","0");
__el52.setAttribute("max","100");
__el52.setAttribute("step","5");
__rt.effect(()=>__rt.attr(__el52,"value",(muted.get()?0:__rt.pyMul(volume.get(),100))));
__el52.setAttribute("aria-label","Volume");
__rt.effect(()=>__rt.attr(__el52,"aria-valuetext",(muted.get()?"Muted":(__rt.pyFormat(__rt.pyMul(volume.get(),100),".0f",false,true)+"%"))));
__el52.addEventListener("input",(__e)=>{const level=__rt.value(__e);loudness(__rt.pyFloat(level));});
__el47.appendChild(__el52);
__el40.appendChild(__el47);
const __el53=document.createElement("p");
__el53.className="ml-1 flex min-w-0 flex-1 items-baseline gap-2 text-sm @md:ml-2";
const __el54=document.createElement("span");
__el54.className="shrink-0 font-mono text-xs tabular-nums text-white/90";
const __txt55=document.createTextNode("");
__rt.effect(()=>{__txt55.data=(__rt.str(clock(at.get()))+" / "+__rt.str(clock(length.get())));});
__el54.appendChild(__txt55);
__el53.appendChild(__el54);
const __el56=document.createElement("span");
__el56.className="hidden truncate text-white/60 @lg:inline";
const __txt57=document.createTextNode("");
__rt.effect(()=>{__txt57.data=__rt.str(__rt.pyKey(__rt.pyAt(CHAPTERS,now.get()),"title"));});
__el56.appendChild(__txt57);
__el53.appendChild(__el56);
__el40.appendChild(__el53);
const __el58=document.createElement("button");
__rt.effect(()=>__rt.attr(__el58,"class",("ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-medium text-white @md:px-3 transition focus-visible:outline-2 focus-visible:outline-white "+__rt.str((listing.get()?"bg-white/25":"bg-white/10 hover:bg-white/20")))));
__rt.attr(__el58,"id",(__rt.str(ids)+"-chapters"));
__el58.setAttribute("aria-label","Chapters");
__rt.effect(()=>__rt.attr(__el58,"aria-expanded",(listing.get()?"true":"false")));
__rt.effect(()=>__rt.attr(__el58,"aria-controls",(listing.get()?(__rt.str(ids)+"-list"):null)));
__el58.addEventListener("click",()=>set_listing((!listing.get())));
const __c59=Glyph({d:()=>LIST,solid:()=>false,size:()=>"size-4"});
__el58.appendChild(__c59);
const __el60=document.createElement("span");
__el60.className="hidden @md:inline";
const __txt61=document.createTextNode("Chapters");
__el60.appendChild(__txt61);
__el58.appendChild(__el60);
__el40.appendChild(__el58);
const __el62=document.createElement("select");
__el62.className="ml-1 hidden shrink-0 cursor-pointer appearance-none rounded-full bg-white/10 px-2.5 py-1.5 text-xs font-medium tabular-nums text-white [text-align-last:center] transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white @3xs:block @md:ml-1.5 @md:px-3";
__el62.setAttribute("aria-label","Speed");
__el62.addEventListener("change",(__e)=>{if(set_speed)set_speed(__rt.value(__e));});
const __list63=__rt.each(()=>SPEEDS,null,(s)=>{
const __el64=document.createElement("option");
__el64.className="bg-zinc-900";
__rt.effect(()=>__rt.attr(__el64,"value",s.get()));
const __txt65=document.createTextNode("");
__rt.effect(()=>{__txt65.data=(__rt.str(s.get())+"×");});
__el64.appendChild(__txt65);
return __el64;
});
__el62.appendChild(__list63);
__rt.effect(()=>__rt.attr(__el62,"value",speed.get()));
__el40.appendChild(__el62);
__el32.appendChild(__el40);
__el2.appendChild(__el32);
__el1.appendChild(__el2);
return __el1;
}
return{MEDIA,CHAPTERS,SPEEDS,SKIP,PLAY,PAUSE,BACK,FORWARD,SPEAKER,LOUD,SILENT,LIST,CLOSE,clock,chapter_at,chapter_end,played,Glyph,VideoPlayer};
})();
const __x_MEDIA=__m_app.MEDIA;
const __x_CHAPTERS=__m_app.CHAPTERS;
const __x_SPEEDS=__m_app.SPEEDS;
const __x_SKIP=__m_app.SKIP;
const __x_PLAY=__m_app.PLAY;
const __x_PAUSE=__m_app.PAUSE;
const __x_BACK=__m_app.BACK;
const __x_FORWARD=__m_app.FORWARD;
const __x_SPEAKER=__m_app.SPEAKER;
const __x_LOUD=__m_app.LOUD;
const __x_SILENT=__m_app.SILENT;
const __x_LIST=__m_app.LIST;
const __x_CLOSE=__m_app.CLOSE;
const __x_clock=__m_app.clock;
const __x_chapter_at=__m_app.chapter_at;
const __x_chapter_end=__m_app.chapter_end;
const __x_played=__m_app.played;
const __x_Glyph=__m_app.Glyph;
const __x_VideoPlayer=__m_app.VideoPlayer;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_MEDIA as MEDIA,__x_CHAPTERS as CHAPTERS,__x_SPEEDS as SPEEDS,__x_SKIP as SKIP,__x_PLAY as PLAY,__x_PAUSE as PAUSE,__x_BACK as BACK,__x_FORWARD as FORWARD,__x_SPEAKER as SPEAKER,__x_LOUD as LOUD,__x_SILENT as SILENT,__x_LIST as LIST,__x_CLOSE as CLOSE,__x_clock as clock,__x_chapter_at as chapter_at,__x_chapter_end as chapter_end,__x_played as played,__x_Glyph as Glyph,__x_VideoPlayer as VideoPlayer,__x_mount as mount,__x_signal as signal,__x_effect as effect};
