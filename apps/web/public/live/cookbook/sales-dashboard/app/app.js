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
let styleProbe;
function endsItself(name,text){
const{style}=document.createElement("i");
style.cssText=`${name}: ${text}; --end: 1`;
return style.getPropertyValue("--end")!=="";
}
function styleText(value){
if(!isDict(value))return value;
const{style}=(styleProbe??=document.createElement("i"));
style.cssText="";
for(const[key,item]of dictEntries(value)){
if(item===null||item===undefined||typeof item==="boolean")continue;
let name=str(key);
if(!name.startsWith("--"))name=name.replace(/_/g,"-").replace(/[A-Z]/g,(letter)=>"-"+letter.toLowerCase());
let text=str(item).trim();
const important=/\s*!\s*important$/i;
const priority=important.test(text)?"important":"";
text=text.replace(important,"");
if(typeof item==="number"&&!CSS.supports(name,text))text+="px";
if(/["'\\([{]|\/\*/.test(text)&&!endsItself(name,text))continue;
if(text)style.setProperty(name,text,priority);
}
return style.cssText||null;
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
if(isRecord(value)&&value[RECORD].hash)return"r:"+value[RECORD].hash(value);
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
:value[COLLECTION]?value[COLLECTION].name
:isDict(value)
?"dict"
:{string:"str",number:"int",boolean:"bool"}[typeof value]??typeof value;
function truthy(value){
if(Array.isArray(value)||typeof value==="string")return value.length>0;
if(isSet(value))return value.size>0;
if(isRecord(value)&&value[RECORD].bool)return value[RECORD].bool(value);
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
if(a[RECORD].eq)return a[RECORD].eq(a,b);
return isRecord(b)&&Object.getPrototypeOf(a)===Object.getPrototypeOf(b)&&
a[RECORD].fields.every((field)=>eq(a[field],b[field]));
}
if(isSet(a))return isSet(b)&&a.size===b.size&&a.values().every((item)=>b.has(item));
if(isDict(a)){
if(a[COLLECTION]?.eq?.(a,b)!==undefined)return a[COLLECTION].eq(a,b);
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
if(isRecord(value)&&value[RECORD].text)return value[RECORD].text(value,true);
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
if(value[RECORD].text)return value[RECORD].text(value,false);
const fields=value[RECORD].fields.map((field)=>`${field}=${repr(value[field])}`);
return`${typeOf(value)}(${fields.join(", ")})`;
}
if(isSet(value))return value.size===0?"set()":"{"+value.values().map(repr).join(", ")+"}";
if(Array.isArray(value))return"["+value.map(repr).join(", ")+"]";
if(isDict(value)){
if(value[COLLECTION])return value[COLLECTION].text(value);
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
if(hooked(a)||hooked(b))return operate("+",a,b);
throw pyError("TypeError",`unsupported operand type(s) for +: '${typeOf(a)}' and '${typeOf(b)}'`);
}
function operate(symbol,a,b){
const result=libraryHooks(a)?.operate?.(symbol,a,b,false)??libraryHooks(b)?.operate?.(symbol,b,a,true);
if(result!==undefined)return result;
if(symbol==="neg"||symbol==="pos"||symbol==="abs"){
throw pyError("TypeError",`bad operand type for ${symbol === "abs" ? "abs()" : symbol === "neg" ? "unary -" : "unary +"}: '${typeOf(a)}'`);
}
throw pyError("TypeError",`unsupported operand type(s) for ${symbol}: '${typeOf(a)}' and '${typeOf(b)}'`);
}
function pySub(a,b){
if(isSet(a)&&isSet(b))return new PySet(a.values().filter((item)=>!b.has(item)));
if(hooked(a)||hooked(b))return operate("-",a,b);
const[x,y]=operands("-",a,b);
return x-y;
}
function pyMul(a,b){
if(isNum(a)&&isNum(b))return Number(a)*Number(b);
if(hooked(a)||hooked(b))return operate("*",a,b);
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
if(hooked(a)||hooked(b))return operate("/",a,b);
const[x,y]=operands("/",a,b);
if(y===0)throw pyError("ZeroDivisionError","division by zero");
return x/y;
}
function pyFloordiv(a,b){
if(hooked(a)||hooked(b))return operate("//",a,b);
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
if(hooked(a)||hooked(b))return operate("%",a,b);
const[x,y]=operands("%",a,b);
if(y===0){
const message=isInt(a)&&isInt(b)?"integer modulo by zero":"float modulo";
throw pyError("ZeroDivisionError",message);
}
let r=x%y;
if(r!==0&&r<0!==y<0)r+=y;
return r;
}
function unary(symbol,value){
if(!isNum(value)){
throw pyError("TypeError",`bad operand type for unary ${symbol}: '${typeOf(value)}'`);
}
return Number(value);
}
function pyNeg(value){
if(hooked(value))return operate("neg",value);
return-unary("-",value);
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
function pyZip(...iterables){
const lists=iterables.map(toList);
const length=Math.min(...lists.map((items)=>items.length));
return Array.from({length},(_,i)=>tuple(lists.map((items)=>items[i])));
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
if(isRecord(a)&&a[RECORD].compare?.(a,b)!==undefined)return a[RECORD].compare(a,b);
throw pyError(
"TypeError",
`'<' not supported between instances of '${typeOf(a)}' and '${typeOf(b)}'`,
);
}
function pyLt(a,b){
if(isSet(a)&&isSet(b))return a.size<b.size&&subset(a,b);
return compare(a,b)<0;
}
function pyLe(a,b){
if(isSet(a)&&isSet(b))return subset(a,b);
return compare(a,b)<=0;
}
function pyGt(a,b){
if(isSet(a)&&isSet(b))return pyLt(b,a);
return compare(a,b)>0;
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
function pyExtremeBy(name,args,key,hasDefault,fallback,better){
if(hasDefault&&args.length!==1){
throw pyError("TypeError",`Cannot specify a default for ${name}() with multiple positional arguments`);
}
const items=args.length===1?toList(args[0]):args;
if(items.length===0){
if(hasDefault)return fallback;
throw pyError("ValueError",`${name}() iterable argument is empty`);
}
if(key===null||key===undefined)return items.reduce((best,item)=>(better(compare(item,best))?item:best));
let best=items[0];
let bestKey=key(best);
for(const item of items.slice(1)){
const itemKey=key(item);
if(better(compare(itemKey,bestKey)))[best,bestKey]=[item,itemKey];
}
return best;
}
function pyMinBy(args,key,hasDefault,fallback){
return pyExtremeBy("min",args,key,hasDefault,fallback,(order)=>order<0);
}
function pyMaxBy(args,key,hasDefault,fallback){
return pyExtremeBy("max",args,key,hasDefault,fallback,(order)=>order>0);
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
if(hooked(total)||hooked(item))return operate("+",total,item);
const[x,y]=operands("+",total,item);
return x+y;
},start);
}
function pyAbs(value){
if(isRecord(value))return operate("abs",value);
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
function pyCapitalize(text){
receiver(text,"str","capitalize");
return text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
}
function pySplit(text,separator=null,limit=-1){
if(isRecord(text))return pyMethod(text,"split",[...arguments].slice(1),{});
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
function pyReplace(text,old,replacement,count=-1){
if(isRecord(text))return pyMethod(text,"replace",[...arguments].slice(1),{});
receiver(text,"str","replace");
strArg(old,"replace");
strArg(replacement,"replace");
count=integer(count);
const parts=text.split(old);
if(old===""){
const chars=[...text];
const slots=count<0?chars.length+1:Math.min(count,chars.length+1);
let out="";
for(let i=0;i<=chars.length;i++){
if(i<slots)out+=replacement;
if(i<chars.length)out+=chars[i];
}
return out;
}
if(count<0||parts.length-1<=count)return parts.join(replacement);
return parts.slice(0,count+1).join(replacement)+old+parts.slice(count+1).join(old);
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
function dtRecordFormat(value,spec){
const own=value[RECORD].format(value,spec);
if(own!==undefined)return own;
throw pyError("TypeError",`unsupported format string passed to ${typeOf(value)}.__format__`);
}
function pyMethod(value,name,args,named={}){
const method=libraryHooks(value)?.methods?.[name];
if(!method)throw pyError("AttributeError",`'${typeOf(value)}' object has no attribute '${name}'`);
return method(value,args,named);
}
const COLLECTION=Symbol("collection");
const libraryHooks=(value)=>(isRecord(value)?value[RECORD]:value?.[COLLECTION]);
const hooked=(value)=>libraryHooks(value)!==undefined;
function pyIsinstance(value,types){
return types.some((type)=>{
if(typeof type==="function")return isRecord(value)&&value instanceof type;
switch(type){
case"bool":
return typeof value==="boolean";
case"int":
return typeof value==="boolean"||Number.isInteger(value);
case"float":
return typeof value==="number"&&!Number.isInteger(value);
case"str":
return typeof value==="string";
case"list":
return Array.isArray(value)&&!isTuple(value);
case"tuple":
return isTuple(value);
case"set":
return isSet(value);
case"dict":
return isDict(value);
default:
return false;
}
});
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
if(isRecord(base)&&base[RECORD].item)return base[RECORD].item(base,index);
if(isDict(base)){
const name=keyName(index);
if(Object.hasOwn(base,name))return base[name];
if(base[COLLECTION])return base[COLLECTION].missing(base,index);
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
if(isRecord(value)&&value[RECORD].format)return dtRecordFormat(value,spec);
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
return{pyAbs,eq,pyInt,pyFormat,pyAdd,str,pyRound,tuple,pyGe,pyDiv,pyLe,pyMin,pySub,pyMul,pyGt,pyFloordiv,pyNeg,pyRange,list,pyAt,len,pyPosition,pyJoin,pyZip,pyMax,truthy,pySum,pyItem,pySlice,and,floatStr,pyKey,pyEnumerate,effect,attr,mergeClasses,pyGet,when,each,computed,pyUpper,pySplit,pyMod,pyFind,uniqueId,widgetKeys,value,focus,signal,sorted,or,pick,pyCall,pyCapitalize,pyReplace,pyDictFrom,pyIsinstance,contains,pyMinBy,pyMaxBy,styleText,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const SURFACE="bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/[0.07] dark:ring-white/10 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_8px_24px_-8px_rgb(24_24_27/0.08)] forced-colors:border";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const AVATAR_TONES=["bg-linear-to-br from-zinc-600 to-zinc-900","bg-linear-to-br from-emerald-700 to-teal-800","bg-linear-to-br from-amber-700 to-orange-800","bg-linear-to-br from-sky-700 to-blue-800","bg-linear-to-br from-rose-700 to-pink-800","bg-linear-to-br from-lime-700 to-green-800"];
const _STEP="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition duration-150 select-none motion-reduce:transition-none ";
const TABLE="w-full border-collapse text-left text-sm";
const TABLE_HEAD="border-b border-zinc-950/[0.06] dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-800/40";
const TABLE_BODY="divide-y divide-zinc-950/[0.05] dark:divide-white/10";
const TABLE_ROW="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 hover:shadow-[inset_3px_0_0_var(--color-accent)] ";
const TABLE_STRIPE="even:bg-zinc-50/60 dark:even:bg-zinc-800/30";
const _CHART_FILLS=["bg-accent","bg-zinc-400 dark:bg-zinc-500","bg-[#f47230] dark:bg-[#e76624]","bg-[#00b894] dark:bg-[#00a888]"];
const _CHART_PARTS=["bg-[#257de0] dark:bg-[#338ced]","bg-[#f47230] dark:bg-[#e76624]","bg-[#00b894] dark:bg-[#00a888]","bg-[#f2a600] dark:bg-[#d28e05]","bg-[#ee7fac] dark:bg-[#e24d8b]","bg-[#008a17] dark:bg-[#0aac23]"];
const _CHART_GUTTER=52;
const _CHART_ACROSS=20;
const _CHART_ACROSS_GROUPED=12;
const _CHART_RINGS=["stroke-[#257de0] dark:stroke-[#338ced]","stroke-[#f47230] dark:stroke-[#e76624]","stroke-[#00b894] dark:stroke-[#00a888]","stroke-[#f2a600] dark:stroke-[#d28e05]"];
function _chart_number(value,prefix="",suffix="",decimals=null){
let size,digits;
size=__rt.pyAbs(value);
if((decimals===null)){
digits=(__rt.eq(size,__rt.pyInt(size))?(__rt.pyFormat(__rt.pyInt(size),",",false)):(__rt.pyFormat(size,",.2f",false)));
}else if((decimals<=0)){
digits=(__rt.pyFormat(size,",.0f",false));
}else if((decimals===1)){
digits=(__rt.pyFormat(size,",.1f",false));
}else if((decimals===2)){
digits=(__rt.pyFormat(size,",.2f",false));
}else{
digits=(__rt.pyFormat(size,",.3f",false));
}
return __rt.pyAdd(__rt.pyAdd(__rt.pyAdd(((value<0)?"-":""),prefix),digits),suffix);
}
function _chart_compact(value,prefix="",suffix=""){
let size,digits,unit,letter,count;
size=__rt.pyAbs(value);
digits=(__rt.eq(size,__rt.pyInt(size))?__rt.str(__rt.pyInt(size)):__rt.str(__rt.pyRound(size,2)));
for([unit,letter]of[__rt.tuple([1000000000,"B"]),__rt.tuple([1000000,"M"]),__rt.tuple([1000,"k"])]){
if(__rt.pyGe(size,unit)){
count=__rt.pyDiv(size,unit);
digits=__rt.pyAdd((__rt.eq(count,__rt.pyInt(count))?__rt.str(__rt.pyInt(count)):(__rt.pyFormat(count,".1f",false,true))),letter);
break;
}
}
return __rt.pyAdd(__rt.pyAdd(__rt.pyAdd(((value<0)?"-":""),prefix),digits),suffix);
}
function _chart_ticks(low,high){
let rough,scale,step,times,first,last;
if(__rt.pyLe(high,low)){
high=((low>=0)?__rt.pyAdd(low,1):__rt.pyAdd(low,__rt.pyAbs(low)));
low=__rt.pyMin(low,0);
}
rough=__rt.pyDiv(__rt.pySub(high,low),4);
scale=1.0;
while((__rt.pyMul(scale,10)<=rough)){
scale=__rt.pyMul(scale,10);
}
while(__rt.pyGt(scale,rough)){
scale=__rt.pyDiv(scale,10);
}
step=__rt.pyMul(scale,10);
for(times of[1,2,2.5,5]){
if((__rt.pyMul(scale,times)>=rough)){
step=__rt.pyMul(scale,times);
break;
}
}
first=__rt.pyMul(__rt.pyFloordiv(low,step),step);
last=__rt.pyMul(__rt.pyNeg(__rt.pyFloordiv(__rt.pyNeg(high),step)),step);
return __rt.pyRange((__rt.pyInt(__rt.pyRound(__rt.pyDiv(__rt.pySub(last,first),step)))+1)).map((n)=>__rt.pyRound(__rt.pyAdd(first,__rt.pyMul(step,n)),9));
}
function _chart_shift(at){
return((at<0.15)?"translateX(-6px)":((at>0.85)?"translateX(calc(-100% + 6px))":"translateX(-50%)"));
}
function _chart_y(value,low,high,height){
return __rt.pySub(height,__rt.pyMul(__rt.pyDiv(__rt.pySub(value,low),__rt.pySub(high,low)),height));
}
function _chart_said(row,x,keys,names,prefix="",suffix="",decimals=null){
let values;
values=__rt.list(keys).map((key)=>_chart_number(__rt.pyAt(row,key),prefix,suffix,decimals));
if((__rt.len(keys)===1)){
return(__rt.str(__rt.pyAt(row,x))+": "+__rt.str(__rt.pyPosition(values,0)));
}
return((__rt.str(__rt.pyAt(row,x))+": ")+__rt.pyJoin(", ",__rt.pyZip(names,values).map(([name,value])=>(__rt.str(name)+" "+__rt.str(value)))));
}
function _chart_move(key,active,count){
if(((key==="ArrowRight")||(key==="ArrowDown"))){
return __rt.pyMin(__rt.pyAdd(active,1),__rt.pySub(count,1));
}
if(((key==="ArrowLeft")||(key==="ArrowUp"))){
return((active>=0)?__rt.pyMax(__rt.pySub(active,1),0):__rt.pySub(count,1));
}
if((key==="Home")){
return 0;
}
if((key==="End")){
return __rt.pySub(count,1);
}
return active;
}
function _chart_total(row,keys,stacked){
return(__rt.truthy(stacked)?__rt.pySum(__rt.list(keys).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0))):__rt.pyAt(row,__rt.pyItem(keys,0)));
}
function _chart_bar(i,j,row,keys,stacked,horizontal,count,low,high,height){
let value,start,end,near,far,covered,gap,group,thick,radius,width,place,size;
value=(__rt.truthy(stacked)?__rt.pyMax(__rt.pyAt(row,__rt.pyAt(keys,j)),0):__rt.pyAt(row,__rt.pyAt(keys,j)));
start=(__rt.truthy(stacked)?__rt.pySum(__rt.list(__rt.pySlice(keys,null,j,null)).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0))):0);
end=__rt.pyAdd(start,value);
near=__rt.pyDiv(__rt.pySub(__rt.pyMin(start,end),low),__rt.pySub(high,low));
far=__rt.pyDiv(__rt.pySub(__rt.pyMax(start,end),low),__rt.pySub(high,low));
covered=__rt.and(stacked,()=>(__rt.pySum(__rt.list(__rt.pySlice(keys,__rt.pyAdd(j,1),null,null)).map((key)=>__rt.pyMax(__rt.pyAt(row,key),0)))>0));
gap=(__rt.truthy(__rt.and(stacked,()=>(start>0)))?2:0);
group=(__rt.truthy(stacked)?1:__rt.len(keys));
if(__rt.truthy(horizontal)){
thick=((group===1)?_CHART_ACROSS:_CHART_ACROSS_GROUPED);
radius=(__rt.truthy(covered)?"0":((value>=0)?"0 4px 4px 0":"4px 0 0 4px"));
return({"key":(__rt.str(i)+"-"+__rt.str(j)),"row":i,"series":j,"style":(("position: absolute; left: calc("+__rt.floatStr(__rt.pyRound(__rt.pyMul(near,100),3))+"% + "+__rt.str(gap)+"px); width: max(calc("+__rt.floatStr(__rt.pyRound(__rt.pyMul(__rt.pySub(far,near),100),3))+"% - "+__rt.str(gap)+"px), "+__rt.str(((value===0)?0:1))+"px); ")+("top: "+__rt.str(((group===1)?0:__rt.pyMul(j,__rt.pyAdd(thick,2))))+"px; height: "+__rt.str(thick)+"px; border-radius: "+__rt.str(radius)))});
}
width=("min(24px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(60,__rt.pyMul(count,group)),3))+"%)");
place=((group===1)?("left: "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i,0.5),100),count),3))+"%; width: "+__rt.str(width)+"; transform: translateX(-50%)"):("left: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i,0.5),100),count),3))+"% + "+__rt.floatStr(__rt.pySub(j,__rt.pyDiv(group,2)))+" * ("+__rt.str(width)+" + 2px)); width: "+__rt.str(width)));
radius=(__rt.truthy(covered)?"0":((value>=0)?"4px 4px 0 0":"0 0 4px 4px"));
size=__rt.pySub(__rt.pyMul(__rt.pySub(far,near),height),gap);
return({"key":(__rt.str(i)+"-"+__rt.str(j)),"row":i,"series":j,"style":(("position: absolute; "+__rt.str(place)+"; top: "+__rt.floatStr(__rt.pyRound(__rt.pySub(height,__rt.pyMul(far,height)),2))+"px; ")+("height: "+__rt.str(__rt.pyRound((__rt.truthy(stacked)?__rt.pyMax(size,0):__rt.pyMax(size,1)),2))+"px; border-radius: "+__rt.str(radius)))});
}
function _chart_percent(change){
let size;
size=__rt.pyRound(__rt.pyAbs(change),1);
return(__rt.str((__rt.eq(size,__rt.pyInt(size))?__rt.str(__rt.pyInt(size)):(__rt.pyFormat(size,".1f",false))))+"%");
}
function _chart_parts(rows,name,value,most){
let parts,total;
parts=__rt.list(rows).map((row)=>({"name":__rt.str(__rt.pyAt(row,name)),"value":__rt.pyMax(__rt.pyAt(row,value),0)}));
if((__rt.len(parts)>most)){
parts=[...__rt.pySlice(parts,null,__rt.pySub(most,1),null),({"name":"Other","value":__rt.pySum(__rt.list(__rt.pySlice(parts,__rt.pySub(most,1),null,null)).map((part)=>__rt.pyKey(part,"value")))})];
}
total=__rt.pySum(__rt.list(parts).map((part)=>__rt.pyKey(part,"value")));
return __rt.pyEnumerate(parts).map(([i,part])=>({"name":__rt.pyKey(part,"name"),"value":__rt.pyKey(part,"value"),"share":(__rt.truthy(total)?__rt.pyDiv(__rt.pyKey(part,"value"),total):0),"fill":(((__rt.pyKey(part,"name")==="Other")&&__rt.eq(i,__rt.pySub(__rt.len(parts),1))&&(__rt.len(rows)>most))?"bg-zinc-400 dark:bg-zinc-500":__rt.pyAt(_CHART_PARTS,i)),"ring":(((__rt.pyKey(part,"name")==="Other")&&__rt.eq(i,__rt.pySub(__rt.len(parts),1))&&(__rt.len(rows)>most))?"stroke-zinc-400 dark:stroke-zinc-500":__rt.pyAt(_CHART_RINGS,__rt.pyMin(i,3)))}));
}
function _chart_share(share){
return(((0<share)&&(share<0.005))?"\u003c1%":(__rt.str(__rt.pyRound(__rt.pyMul(share,100)))+"%"));
}
function _chart_percent_of(part,whole){
return(__rt.truthy(whole)?(__rt.str(__rt.pyRound(__rt.pyMul(__rt.pyDiv(part,whole),100)))+"%"):"–");
}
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
function Card(__props={}){
const title=__props.title??(()=>"");
const content=__props.content??null;
const children=__props.children??null;
const description=__props.description??(()=>"");
const icon=__props.icon??(()=>"");
const highlight=__props.highlight??(()=>false);
const className=__props.className??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("flex flex-col gap-6 rounded-2xl p-6 "+__rt.str((highlight()?"border border-transparent animate-spidder-beam motion-reduce:animate-none [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_50%,var(--color-accent-light)_72%,var(--color-accent)_86%,var(--color-zinc-200)_100%)_border-box] dark:[background:linear-gradient(var(--color-zinc-900),var(--color-zinc-900))_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-700)_0%,var(--color-zinc-700)_50%,var(--color-accent-light)_72%,var(--color-accent)_86%,var(--color-zinc-700)_100%)_border-box] shadow-xl shadow-accent/10":SURFACE))),className())));
const __show2=__rt.when(()=>title(),()=>{
const __el3=document.createElement("div");
__el3.className="flex items-start gap-3.5";
const __show4=__rt.when(()=>icon(),()=>{
const __el5=document.createElement("span");
__el5.className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10";
const __c6=Icon({name:()=>icon(),size:()=>"lg"});
__el5.appendChild(__c6);
return __el5;
},null);
__el3.appendChild(__show4);
const __el7=document.createElement("div");
__el7.className="flex flex-col gap-1";
const __el8=document.createElement("h3");
__el8.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(title());});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __show10=__rt.when(()=>description(),()=>{
const __el11=document.createElement("p");
__el11.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(description());});
__el11.appendChild(__txt12);
return __el11;
},null);
__el7.appendChild(__show10);
__el3.appendChild(__el7);
return __el3;
},null);
__el1.appendChild(__show2);
const __slot13=content?content():document.createDocumentFragment();
__el1.appendChild(__slot13);
const __slot14=children?children():document.createDocumentFragment();
__el1.appendChild(__slot14);
return __el1;
}
function Tabs(__props={}){
const tabs=__props.tabs;
const selected=__props.selected;
const on_select=__props.on_select;
const content=__props.content??null;
const variant=__props.variant??(()=>"pills");
const className=__props.className??(()=>"");
const children=__props.children??null;
const row=__rt.uniqueId("tabs");
const last=__rt.computed(()=>__rt.pySub(__rt.len(tabs()),1));
const at=__rt.computed(()=>__rt.pyEnumerate(tabs()).filter(([i,tab])=>__rt.eq(tab,selected())).map(([i,tab])=>i));
const __el1=document.createElement("div");
__el1.className="flex flex-col gap-4";
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(((variant()==="underline")?"flex gap-2 border-b border-zinc-950/10 dark:border-white/[0.14]":"inline-flex w-fit gap-1 rounded-xl bg-zinc-950/[0.04] dark:bg-white/5 p-1 ring-1 ring-inset ring-zinc-950/[0.04] dark:ring-white/10"),className())));
__el2.setAttribute("role","tablist");
const __list3=__rt.each(()=>__rt.pyEnumerate(tabs()),([i,tab])=>tab,(__item1)=>{
const __el4=document.createElement("div");
__rt.effect(()=>__rt.attr(__el4,"class",("relative cursor-pointer text-sm font-medium transition duration-150 select-none motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+__rt.str(((variant()==="underline")?("mb-[-1px] rounded-t-md px-3 pt-1.5 pb-3 after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:transition "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"text-zinc-950 dark:text-zinc-50 after:bg-accent forced-colors:after:forced-color-adjust-none forced-colors:after:h-1 forced-colors:after:bg-[color:CanvasText]":"text-zinc-600 dark:text-zinc-400 after:bg-transparent hover:text-zinc-800 dark:hover:text-zinc-200 hover:after:bg-zinc-300 dark:hover:after:bg-zinc-600"))):("rounded-lg px-3.5 py-1.5 "+__rt.str((__rt.eq(__item1.get().at(1),selected())?"bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 ring-1 ring-zinc-950/[0.06] dark:ring-white/10 forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:text-[color:Canvas] shadow-[0_1px_2px_rgb(24_24_27/0.08),0_2px_6px_-2px_rgb(24_24_27/0.06)]":"text-zinc-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-zinc-900/60 hover:text-zinc-900 dark:hover:text-zinc-100"))))))));
__rt.effect(()=>__rt.attr(__el4,"id",(__rt.str(row)+"-"+__rt.str(__item1.get().at(0)))));
__el4.setAttribute("role","tab");
__rt.effect(()=>__rt.attr(__el4,"aria-selected",(__rt.eq(__item1.get().at(1),selected())?"true":"false")));
__rt.effect(()=>__rt.attr(__el4,"aria-controls",(__rt.eq(__item1.get().at(1),selected())?(__rt.str(row)+"-panel"):null)));
__rt.effect(()=>__rt.attr(__el4,"tabindex",((__rt.eq(__item1.get().at(1),selected())||((__item1.get().at(0)===0)&&(!__rt.truthy(at.get()))))?"0":"-1")));
__el4.addEventListener("click",()=>on_select(__item1.get().at(1)));
__el4.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);((key==="ArrowRight")?(on_select(__rt.pyAt(tabs(),__rt.pyMod(__rt.pyAdd(__item1.get().at(0),1),__rt.len(tabs())))),__rt.focus((__rt.str(row)+"-"+__rt.str(__rt.pyMod(__rt.pyAdd(__item1.get().at(0),1),__rt.len(tabs())))))):((key==="ArrowLeft")?(on_select(__rt.pyAt(tabs(),__rt.pyMod(__rt.pySub(__item1.get().at(0),1),__rt.len(tabs())))),__rt.focus((__rt.str(row)+"-"+__rt.str(__rt.pyMod(__rt.pySub(__item1.get().at(0),1),__rt.len(tabs())))))):((key==="Home")?(on_select(__rt.pyPosition(tabs(),0)),__rt.focus((__rt.str(row)+"-0"))):((key==="End")?(on_select(__rt.pyAt(tabs(),last.get())),__rt.focus((__rt.str(row)+"-"+__rt.str(last.get())))):undefined))));});
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__item1.get().at(1));});
__el4.appendChild(__txt5);
return __el4;
});
__el2.appendChild(__list3);
__el1.appendChild(__el2);
const __el6=document.createElement("div");
__rt.attr(__el6,"class",("rounded-lg empty:hidden "+__rt.str(ACCENT_RING)));
__rt.attr(__el6,"id",(__rt.str(row)+"-panel"));
__el6.setAttribute("role","tabpanel");
__rt.effect(()=>__rt.attr(__el6,"aria-labelledby",(__rt.truthy(at.get())?(__rt.str(row)+"-"+__rt.str(__rt.pyPosition(at.get(),0))):null)));
__el6.setAttribute("tabindex","0");
const __slot7=content?content():document.createDocumentFragment();
__el6.appendChild(__slot7);
const __slot8=children?children():document.createDocumentFragment();
__el6.appendChild(__slot8);
__el1.appendChild(__el6);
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
const __el2=document.createElement("table");
__rt.attr(__el2,"class",TABLE);
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()||null)));
const __el3=document.createElement("thead");
__rt.attr(__el3,"class",TABLE_HEAD);
const __el4=document.createElement("tr");
const __list5=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c6=_TableHeader({column:()=>column.get(),order:()=>(__rt.eq(__rt.pyKey(column.get(),"key"),sort_by.get())?(descending.get()?"descending":"ascending"):""),on_sort:sort});
return __c6;
});
__el4.appendChild(__list5);
__el3.appendChild(__el4);
__el2.appendChild(__el3);
const __el7=document.createElement("tbody");
__rt.attr(__el7,"class",TABLE_BODY);
const __list8=__rt.each(()=>(page_size()?__rt.pySlice(shown.get(),start.get(),end.get(),null):shown.get()),null,(row)=>{
const __el9=document.createElement("tr");
__rt.effect(()=>__rt.attr(__el9,"class",(TABLE_ROW+(striped()?TABLE_STRIPE:""))));
const __list10=__rt.each(()=>columns(),(column)=>__rt.pyKey(column,"key"),(column)=>{
const __c11=_TableData({column:()=>column.get(),row:()=>row.get(),first:()=>__rt.eq(__rt.pyKey(column.get(),"key"),__rt.pyKey(__rt.pyPosition(columns(),0),"key")),cell:cell});
return __c11;
});
__el9.appendChild(__list10);
return __el9;
});
__el7.appendChild(__list8);
__el2.appendChild(__el7);
__el1.appendChild(__el2);
const __show12=__rt.when(()=>(!__rt.truthy(shown.get())),()=>{
const __c13=_TableEmpty({text:()=>empty()});
return __c13;
},null);
__el1.appendChild(__show12);
const __show14=__rt.when(()=>(pages.get()>1),()=>{
const __c15=_TableFooter({first:()=>(start.get()+1),last:()=>end.get(),total:()=>__rt.str(__rt.len(rows())),page:()=>current.get(),pages:()=>pages.get(),on_page:set_page,label:()=>label()});
return __c15;
},null);
__el1.appendChild(__show14);
return __el1;
}
function _TableHeader(__props={}){
const column=__props.column;
const order=__props.order;
const on_sort=__props.on_sort;
const __el1=document.createElement("th");
__rt.effect(()=>__rt.attr(__el1,"class",("px-5 py-3 text-[11px] font-semibold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase "+__rt.str(((__rt.pyGet(column(),"align","left")==="right")?"text-right":"text-left")))));
__el1.setAttribute("scope","col");
__rt.effect(()=>__rt.attr(__el1,"aria-sort",(order()||null)));
const __show2=__rt.when(()=>__rt.truthy(__rt.pyGet(column(),"sortable",true)),()=>{
const __el3=document.createElement("button");
__rt.effect(()=>__rt.attr(__el3,"class",("group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 uppercase transition hover:text-zinc-950 dark:hover:text-zinc-50 "+__rt.str(ACCENT_RING)+" "+__rt.str((order()?"text-zinc-950 dark:text-zinc-50":"")))));
__el3.setAttribute("type","button");
__el3.addEventListener("click",()=>on_sort(__rt.pyKey(column(),"key")));
const __el4=document.createElement("span");
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(__rt.pyKey(column(),"label"));});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("transition "+__rt.str((order()?"opacity-100":"opacity-0 group-hover:opacity-50")))));
const __c7=Icon({name:()=>((order()==="ascending")?"chevron-up":"chevron-down"),size:()=>"sm"});
__el6.appendChild(__c7);
__el3.appendChild(__el6);
return __el3;
},()=>{
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",(__rt.truthy(__rt.pyKey(column(),"label"))?"":"sr-only")));
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.or(__rt.pyKey(column(),"label"),()=>__rt.pyKey(column(),"key")));});
__el8.appendChild(__txt9);
return __el8;
});
__el1.appendChild(__show2);
return __el1;
}
function _TableData(__props={}){
const column=__props.column;
const row=__props.row;
const first=__props.first;
const cell=__props.cell;
const __el1=document.createElement("td");
__rt.effect(()=>__rt.attr(__el1,"class",("px-5 py-3.5 whitespace-nowrap "+__rt.str(((__rt.pyGet(column(),"align","left")==="right")?"text-right text-zinc-700 dark:text-zinc-300 tabular-nums":(first()?"font-medium text-zinc-950 dark:text-zinc-50":"text-zinc-600 dark:text-zinc-400"))))));
const __show2=__rt.when(()=>__rt.truthy(cell),()=>{
const __pick3=__rt.pick(cell,[{get:()=>row()},{get:()=>__rt.pyKey(column(),"key")}],()=>{
const __c4=TableCell({column:()=>column(),row:()=>row()});
return __c4;
});
return __pick3;
},()=>{
const __c5=TableCell({column:()=>column(),row:()=>row()});
return __c5;
});
__el1.appendChild(__show2);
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
function _ChartAxis(__props={}){
const ticks=__props.ticks;
const height=__props.height;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
function $block1(){
let low,high;
[low,high]=[__rt.pyPosition(ticks(),0),__rt.pyPosition(ticks(),-1)];
return[low,high];
}
const __el1=document.createElement("div");
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; left: 0; right: 0; top: 0; height: "+__rt.str(height())+"px")));
const __list2=__rt.each(()=>ticks(),(tick)=>__rt.str(tick),(tick)=>{
const __el3=document.createElement("div");
__rt.effect(()=>__rt.attr(__el3,"style",("position: absolute; left: 0; right: 0; top: "+__rt.floatStr(__rt.pyRound(_chart_y(tick.get(),low.get(),high.get(),height()),1))+"px")));
const __el4=document.createElement("div");
__el4.className="bg-zinc-950/[0.06] dark:bg-white/[0.07] forced-colors:bg-[GrayText]";
__rt.attr(__el4,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: 0; height: 1px"));
__el3.appendChild(__el4);
const __el5=document.createElement("span");
__el5.className="text-[11px] leading-none text-zinc-500 dark:text-zinc-400 tabular-nums";
__rt.attr(__el5,"style",("position: absolute; left: 0; width: "+__rt.str(__rt.pySub(_CHART_GUTTER,8))+"px; top: -0.6em; text-align: right"));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(_chart_compact(tick.get(),prefix(),suffix()));});
__el5.appendChild(__txt6);
__el3.appendChild(__el5);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function _ChartXLabels(__props={}){
const labels=__props.labels;
const height=__props.height;
const every=__props.every;
const fit=__props.fit??(()=>false);
const count=__rt.computed(()=>__rt.len(labels()));
const shown=__rt.computed(()=>__rt.pyFloordiv(__rt.pySub((count.get()+every()),1),every()));
const __el1=document.createElement("div");
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: "+__rt.str((height()+8))+"px; height: 16px")));
const __list2=__rt.each(()=>__rt.pyRange(count.get()).filter((i)=>(__rt.pyMod(__rt.pySub(__rt.pySub(count.get(),1),i),every())===0)),(i)=>__rt.str(i),(i)=>{
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("text-[11px] leading-none text-zinc-500 dark:text-zinc-400"+__rt.str((((__rt.pyMod(__rt.pyFloordiv(__rt.pySub(__rt.pySub(count.get(),1),i.get()),every()),2)===1)&&(!fit()))?((shown.get()>4)?" @max-md:hidden":((shown.get()>2)?" @max-xs:hidden":"")):"")))));
__rt.effect(()=>__rt.attr(__el3,"style",(("position: absolute; left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(i.get(),0.5),100),count.get()))+"%; top: 0; ")+(fit()?(("width: max-content; max-width: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(every(),100),count.get()),3))+"% - 4px); white-space: normal; text-align: center; line-height: 1.2; ")+("transform: "+__rt.str(((count.get()<=6)?"translateX(-50%)":_chart_shift(__rt.pyDiv(__rt.pyAdd(i.get(),0.5),count.get())))))):(("white-space: nowrap; transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(i.get(),0.5),count.get())))+"; ")+("max-width: calc("+__rt.floatStr(__rt.pyRound(__rt.pyDiv(__rt.pyMul(every(),100),count.get()),3))+"% - 4px); overflow: hidden; text-overflow: ellipsis"))))));
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.pyAt(labels(),i.get()));});
__el3.appendChild(__txt4);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function _ChartHeader(__props={}){
const names=__props.names;
const showing_table=__props.showing_table;
const on_toggle=__props.on_toggle;
const fills=__props.fills??(()=>null);
const toggle=__props.toggle??(()=>"");
const clearable=__props.clearable??(()=>false);
const on_clear=__props.on_clear??null;
const title=__props.title??(()=>"");
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex min-h-7 items-center justify-between gap-3"+__rt.str((title()?" mb-2":"")))));
const __show2=__rt.when(()=>title(),()=>{
const __el3=document.createElement("span");
__el3.className="min-w-0 text-sm font-semibold text-zinc-900 dark:text-zinc-100";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(title());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __el5=document.createElement("div");
__el5.className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400";
const __list6=__rt.each(()=>__rt.pyEnumerate(names()).filter(([i,name])=>(__rt.len(names())>1)).map(([i,name])=>[i,name]),([i,name])=>name,(__item0)=>{
const __el7=document.createElement("span");
__el7.className="inline-flex items-center gap-1.5";
const __el8=document.createElement("span");
__rt.effect(()=>__rt.attr(__el8,"class",("size-2.5 rounded-[3px] "+__rt.str((__rt.truthy(fills())?__rt.pyAt(fills(),__item0.get().at(0)):__rt.pyAt(_CHART_FILLS,__item0.get().at(0)))))));
__el8.setAttribute("aria-hidden","true");
__el7.appendChild(__el8);
const __el9=document.createElement("span");
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(__item0.get().at(1));});
__el9.appendChild(__txt10);
__el7.appendChild(__el9);
return __el7;
});
__el5.appendChild(__list6);
__el1.appendChild(__el5);
const __show11=__rt.when(()=>clearable(),()=>{
const __el12=document.createElement("div");
__el12.className="ml-auto";
const __c13=Button({label:()=>"Clear",on_click:on_clear,variant:()=>"ghost",size:()=>"sm"});
__el12.appendChild(__c13);
return __el12;
},null);
__el1.appendChild(__show11);
const __c14=Button({label:()=>(showing_table()?"Chart":"Table"),on_click:on_toggle,variant:()=>"ghost",size:()=>"sm",id:()=>toggle()});
__el1.appendChild(__c14);
return __el1;
}
function _ChartTable(__props={}){
const rows=__props.rows;
const x=__props.x;
const keys=__props.keys;
const names=__props.names;
const label=__props.label;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const __c1=Table({columns:()=>[({"key":"_x","label":__rt.pyCapitalize(__rt.pyReplace(x(),"_"," ")),"sortable":false}),...__rt.pyEnumerate(names()).map(([i,name])=>({"key":("_"+__rt.str(i)),"label":name,"align":"right","sortable":false}))],rows:()=>rows().map((row)=>__rt.pyDictFrom([__rt.tuple(["_x",__rt.str(__rt.pyAt(row,x()))]),...__rt.pyEnumerate(keys()).map(([i,key])=>__rt.tuple([("_"+__rt.str(i)),_chart_number(__rt.pyAt(row,key),prefix(),suffix(),decimals())]))].map(([name,value])=>[name,value]))),label:()=>label()});
return __c1;
}
function _ChartTooltip(__props={}){
const row=__props.row;
const x=__props.x;
const keys=__props.keys;
const names=__props.names;
const at=__props.at;
const top=__props.top;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const fills=__props.fills??(()=>null);
const total=__props.total??(()=>"");
const side=__rt.computed(()=>((at()<60)?("left: calc("+__rt.str(at())+"% + 14px)"):("right: calc("+__rt.str(__rt.pySub(100,at()))+"% + 14px)")));
const __el1=document.createElement("div");
__rt.attr(__el1,"class",("min-w-36 rounded-xl px-3 py-2 text-xs "+__rt.str(SURFACE)));
__el1.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el1,"style",("position: absolute; "+__rt.str(side.get())+"; top: "+__rt.str(__rt.pyMax(top(),0))+"px; z-index: 10; pointer-events: none")));
const __el2=document.createElement("div");
__el2.className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(__rt.pyAt(row(),x()));});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __list4=__rt.each(()=>__rt.pyEnumerate(keys()),([i,key])=>key,(__item0)=>{
const __el5=document.createElement("div");
__el5.className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400";
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("size-2 shrink-0 rounded-[2px] "+__rt.str((__rt.truthy(fills())?__rt.pyAt(fills(),__item0.get().at(0)):__rt.pyAt(_CHART_FILLS,__item0.get().at(0)))))));
__el6.setAttribute("aria-hidden","true");
__el5.appendChild(__el6);
const __show7=__rt.when(()=>(__rt.len(keys())>1),()=>{
const __el8=document.createElement("span");
__el8.className="mr-3";
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(__rt.pyAt(names(),__item0.get().at(0)));});
__el8.appendChild(__txt9);
return __el8;
},null);
__el5.appendChild(__show7);
const __el10=document.createElement("span");
__el10.className="ml-auto font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __show11=__rt.when(()=>__rt.pyIsinstance(__rt.pyAt(row(),__item0.get().at(1)),["str"]),()=>{
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyAt(row(),__item0.get().at(1)));});
return __txt12;
},()=>{
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(_chart_number(__rt.pyAt(row(),__item0.get().at(1)),prefix(),suffix(),decimals()));});
return __txt13;
});
__el10.appendChild(__show11);
__el5.appendChild(__el10);
return __el5;
});
__el1.appendChild(__list4);
const __show14=__rt.when(()=>total(),()=>{
const __el15=document.createElement("div");
__el15.className="mt-1 flex items-center gap-2 border-t border-zinc-950/[0.06] dark:border-white/10 pt-1 text-zinc-600 dark:text-zinc-400";
const __el16=document.createElement("span");
__el16.className="mr-3";
const __txt17=document.createTextNode("Total");
__el16.appendChild(__txt17);
__el15.appendChild(__el16);
const __el18=document.createElement("span");
__el18.className="ml-auto font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(total());});
__el18.appendChild(__txt19);
__el15.appendChild(__el18);
return __el15;
},null);
__el1.appendChild(__show14);
return __el1;
}
function _ChartPicks(__props={}){
const ids=__props.ids;
const said=__props.said;
const chosen=__props.chosen;
const active=__props.active;
const line=__props.line;
const on_point=__props.on_point;
const on_press=__props.on_press;
const stop=__rt.computed(()=>((active()>=0)?active():(__rt.truthy(chosen())?__rt.pyPosition(chosen(),0):0)));
const __el1=document.createElement("div");
const __list2=__rt.each(()=>__rt.pyEnumerate(said()),([i,words])=>__rt.str(i),(__item0)=>{
const __el3=document.createElement("button");
__el3.className="cursor-pointer rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-accent/50";
__rt.effect(()=>__rt.attr(__el3,"id",(__rt.str(ids())+"-"+__rt.str(__item0.get().at(0)))));
__el3.setAttribute("type","button");
__rt.effect(()=>__rt.attr(__el3,"aria-label",__item0.get().at(1)));
__rt.effect(()=>__rt.attr(__el3,"aria-pressed",(__rt.contains(chosen(),__item0.get().at(0))?"true":"false")));
__rt.effect(()=>__rt.attr(__el3,"tabindex",(__rt.eq(__item0.get().at(0),stop.get())?"0":"-1")));
__rt.effect(()=>__rt.attr(__el3,"style",("position: absolute; "+__rt.str((line()?("left: 0; right: 0; top: "+__rt.str(__rt.pyMul(__item0.get().at(0),line()))+"px; height: "+__rt.str(line())+"px"):("left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__item0.get().at(0),100),__rt.len(said())))+"%; width: "+__rt.floatStr(__rt.pyDiv(100,__rt.len(said())))+"%; top: 0; bottom: 0"))))));
__el3.addEventListener("mouseenter",()=>on_point(__item0.get().at(0)));
__el3.addEventListener("focus",()=>on_point(__item0.get().at(0)));
__el3.addEventListener("click",()=>on_press(__item0.get().at(0)));
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function BarChart(__props={}){
const rows=__props.rows;
const x=__props.x;
const y=__props.y;
const names=__props.names??(()=>null);
const stacked=__props.stacked??(()=>false);
const horizontal=__props.horizontal??(()=>false);
const sort=__props.sort??(()=>false);
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const label=__props.label??(()=>"");
const height=__props.height??(()=>240);
const empty=__props.empty??(()=>"No data yet");
const className=__props.className??(()=>"");
const picked=__props.picked??(()=>null);
const on_pick=__props.on_pick??null;
const title=__props.title??(()=>"");
const ids=__rt.uniqueId("bars");
const active=__rt.signal(-1);
const set_active=(v)=>active.set(v);
const showing_table=__rt.signal(false);
const set_showing_table=(v)=>showing_table.set(v);
const keys=__rt.computed(()=>__rt.pySlice((__rt.pyIsinstance(y(),["list"])?y():[y()]),null,(stacked()?6:4),null));
const titles=__rt.computed(()=>(__rt.truthy(names())?names():__rt.list(keys.get()).map((key)=>__rt.pyCapitalize(__rt.pyReplace(key,"_"," ")))));
const ordered=__rt.computed(()=>(sort()?__rt.sorted(rows(),((row)=>_chart_total(row,keys.get(),stacked())),true):rows()));
const count=__rt.computed(()=>__rt.len(ordered.get()));
const fills=__rt.computed(()=>(stacked()?_CHART_PARTS:_CHART_FILLS));
const totals=__rt.computed(()=>ordered.get().map((row)=>_chart_total(row,keys.get(),stacked())));
const values=__rt.computed(()=>(stacked()?totals.get():ordered.get().flatMap((row)=>__rt.list(keys.get()).map((key)=>__rt.pyAt(row,key)))));
const ticks=__rt.computed(()=>_chart_ticks(__rt.pyMin(0,__rt.pyMinBy([values.get()],null,true,0)),__rt.pyMax(0,__rt.pyMaxBy([values.get()],null,true,0))));
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
const pressable=__rt.computed(()=>(__rt.truthy(on_pick)?true:false));
const chosen=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).filter(([i,row])=>__rt.contains(__rt.or(picked(),()=>[]),__rt.pyAt(row,x()))).map(([i,row])=>i));
const highest=__rt.computed(()=>(count.get()?__rt.pyMaxBy([__rt.or(chosen.get(),()=>__rt.pyRange(count.get()))],((i)=>__rt.pyAt(totals.get(),i)),false,null):0));
const every=__rt.computed(()=>((count.get()<=8)?1:__rt.pyFloordiv((count.get()+5),6)));
const group=__rt.computed(()=>(stacked()?1:__rt.len(keys.get())));
const marks=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).flatMap(([i,row])=>__rt.pyRange(__rt.len(keys.get())).map((j)=>_chart_bar(i,j,row,keys.get(),stacked(),horizontal(),count.get(),low.get(),high.get(),height()))));
const track=__rt.computed(()=>((group.get()===1)?_CHART_ACROSS:(__rt.pyMul(group.get(),_CHART_ACROSS_GROUPED)+__rt.pyMul(__rt.pySub(group.get(),1),2))));
const line=__rt.computed(()=>(track.get()+14));
const noun=__rt.computed(()=>((group.get()===1)?"bars":"groups of bars"));
const keys_do=__rt.computed(()=>(pressable.get()?"The arrow keys go from one to the next, and Enter picks it.":"The arrow keys read each one."));
const name=__rt.computed(()=>(label()||title()));
const named=__rt.computed(()=>(name.get()?(__rt.str(name.get())+": "+__rt.str(count.get())+" "+__rt.str(noun.get())+". "+__rt.str(keys_do.get())):(__rt.str(count.get())+" "+__rt.str(noun.get())+". "+__rt.str(keys_do.get()))));
const summed=__rt.computed(()=>(stacked()&&(__rt.len(keys.get())>1)));
const shown_total=__rt.computed(()=>((summed.get()&&(active.get()>=0))?_chart_number(__rt.pyAt(totals.get(),active.get()),prefix(),suffix(),decimals()):""));
const said=__rt.computed(()=>__rt.pyEnumerate(ordered.get()).map(([i,row])=>__rt.pyAdd(_chart_said(row,x(),keys.get(),titles.get(),prefix(),suffix(),decimals()),(summed.get()?(", total "+__rt.str(_chart_number(__rt.pyAt(totals.get(),i),prefix(),suffix(),decimals()))):""))));
function $block1(){
let low,high;
[low,high]=[__rt.pyItem(ticks.get(),0),__rt.pyItem(ticks.get(),-1)];
return[low,high];
}
function faded(i){
return((!__rt.eq(active.get(),i))&&(__rt.truthy(chosen.get())?(!__rt.contains(chosen.get(),i)):(active.get()>=0)));
}
function move(key){
let to;
to=_chart_move(key,active.get(),count.get());
if((!__rt.eq(to,active.get()))){
set_active(to);
if(pressable.get()){
__rt.focus((__rt.str(ids)+"-"+__rt.str(to)));
}
}
return null;
}
function press(i){
set_active(i);
on_pick((__rt.eq(chosen.get(),[i])?[]:[__rt.pyAt(__rt.pyAt(ordered.get(),i),x())]));
return null;
}
function clear(){
on_pick([]);
__rt.focus((__rt.str(ids)+"-table"));
return null;
}
const __show1=__rt.when(()=>(!count.get()),()=>{
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(("rounded-2xl px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400 "+__rt.str(SURFACE)),className())));
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(empty());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
return __el2;
},()=>{
const __el5=document.createElement("div");
__rt.effect(()=>__rt.attr(__el5,"class",__rt.mergeClasses("@container flex w-full flex-col gap-2",className())));
const __c6=_ChartHeader({names:()=>titles.get(),showing_table:()=>showing_table.get(),on_toggle:()=>set_showing_table((!showing_table.get())),fills:()=>fills.get(),toggle:()=>(pressable.get()?(__rt.str(ids)+"-table"):""),clearable:()=>(pressable.get()&&__rt.truthy(picked())),on_clear:clear,title:()=>title()});
__el5.appendChild(__c6);
const __show7=__rt.when(()=>showing_table.get(),()=>{
const __c8=_ChartTable({rows:()=>ordered.get(),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),label:()=>name.get(),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals()});
return __c8;
},()=>{
const __show9=__rt.when(()=>horizontal(),()=>{
const __el10=document.createElement("div");
__el10.className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent/50";
__el10.setAttribute("role","group");
__rt.effect(()=>__rt.attr(__el10,"aria-label",named.get()));
__rt.effect(()=>__rt.attr(__el10,"tabindex",(pressable.get()?"-1":"0")));
__el10.setAttribute("style","position: relative");
__el10.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);if(move)move(__rt.value(__e));});
__el10.addEventListener("focus",()=>((active.get()<0)?set_active(0):undefined));
__el10.addEventListener("pointerleave",()=>set_active(-1));
__el10.addEventListener("focusout",()=>set_active(-1));
const __list11=__rt.each(()=>__rt.pyEnumerate(ordered.get()),([i,row])=>__rt.str(i),(__item1)=>{
const __el12=document.createElement("div");
__rt.effect(()=>__rt.attr(__el12,"class",("transition-opacity "+__rt.str((__rt.truthy(__rt.and((!__rt.truthy(chosen.get())),()=>faded(__item1.get().at(0))))?"opacity-45":"")))));
__el12.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el12,"style",("display: grid; grid-template-columns: minmax(3rem, min(9rem, 30%)) minmax(0, 1fr) auto; align-items: center; column-gap: 12px; height: "+__rt.str(line.get())+"px")));
__el12.addEventListener("mouseenter",()=>set_active(__item1.get().at(0)));
__el12.addEventListener("click",()=>set_active(__item1.get().at(0)));
const __el13=document.createElement("span");
__rt.effect(()=>__rt.attr(__el13,"class",("truncate text-sm "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"text-zinc-500 dark:text-zinc-400":"text-zinc-700 dark:text-zinc-300")))));
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyAt(__item1.get().at(1),x()));});
__el13.appendChild(__txt14);
__el12.appendChild(__el13);
const __el15=document.createElement("div");
__rt.effect(()=>__rt.attr(__el15,"class",("transition-opacity "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"opacity-45":"")))));
__rt.effect(()=>__rt.attr(__el15,"style",("position: relative; height: "+__rt.str(track.get())+"px")));
const __list16=__rt.each(()=>marks.get().filter((mark)=>__rt.eq(__rt.pyKey(mark,"row"),__item1.get().at(0))),(mark)=>__rt.pyKey(mark,"key"),(mark)=>{
const __el17=document.createElement("div");
__rt.effect(()=>__rt.attr(__el17,"class",("forced-colors:bg-[CanvasText] "+__rt.str(__rt.pyAt(fills.get(),__rt.pyKey(mark.get(),"series"))))));
__rt.effect(()=>__rt.attr(__el17,"style",__rt.styleText(__rt.pyKey(mark.get(),"style"))));
return __el17;
});
__el15.appendChild(__list16);
__el12.appendChild(__el15);
const __el18=document.createElement("span");
__rt.effect(()=>__rt.attr(__el18,"class",("text-right text-sm font-semibold tabular-nums "+__rt.str((__rt.truthy(__rt.and(chosen.get(),()=>faded(__item1.get().at(0))))?"text-zinc-500 dark:text-zinc-400":"text-zinc-900 dark:text-zinc-100")))));
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=__rt.str(_chart_number(__rt.pyAt(totals.get(),__item1.get().at(0)),prefix(),suffix(),decimals()));});
__el18.appendChild(__txt19);
__el12.appendChild(__el18);
return __el12;
});
__el10.appendChild(__list11);
const __show20=__rt.when(()=>pressable.get(),()=>{
const __c21=_ChartPicks({ids:()=>ids,said:()=>said.get(),chosen:()=>chosen.get(),active:()=>active.get(),line:()=>line.get(),on_point:set_active,on_press:press});
return __c21;
},null);
__el10.appendChild(__show20);
const __show22=__rt.when(()=>(active.get()>=0),()=>{
const __c23=_ChartTooltip({row:()=>__rt.pyAt(ordered.get(),active.get()),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),at:()=>99,top:()=>__rt.pySub((__rt.pyMul(active.get(),line.get())+line.get()),4),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals(),fills:()=>fills.get(),total:()=>shown_total.get()});
return __c23;
},null);
__el10.appendChild(__show22);
return __el10;
},()=>{
const __el24=document.createElement("div");
__rt.effect(()=>__rt.attr(__el24,"style",("position: relative; height: "+__rt.str((height()+28))+"px")));
const __c25=_ChartAxis({ticks:()=>ticks.get(),height:()=>height(),prefix:()=>prefix(),suffix:()=>suffix()});
__el24.appendChild(__c25);
const __el26=document.createElement("div");
__el26.className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent/50";
__el26.setAttribute("role","group");
__rt.effect(()=>__rt.attr(__el26,"aria-label",named.get()));
__rt.effect(()=>__rt.attr(__el26,"tabindex",(pressable.get()?"-1":"0")));
__rt.effect(()=>__rt.attr(__el26,"style",("position: absolute; left: "+__rt.str(_CHART_GUTTER)+"px; right: 0; top: 0; height: "+__rt.str(height())+"px")));
__el26.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);if(move)move(__rt.value(__e));});
__el26.addEventListener("focus",()=>((active.get()<0)?set_active(0):undefined));
__el26.addEventListener("pointerleave",()=>set_active(-1));
__el26.addEventListener("focusout",()=>set_active(-1));
const __list27=__rt.each(()=>marks.get(),(mark)=>__rt.pyKey(mark,"key"),(mark)=>{
const __el28=document.createElement("div");
__rt.effect(()=>__rt.attr(__el28,"class",("transition-opacity forced-colors:bg-[CanvasText] "+__rt.str(__rt.pyAt(fills.get(),__rt.pyKey(mark.get(),"series")))+__rt.str((__rt.truthy(faded(__rt.pyKey(mark.get(),"row")))?" opacity-45":"")))));
__el28.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el28,"style",__rt.styleText(__rt.pyKey(mark.get(),"style"))));
return __el28;
});
__el26.appendChild(__list27);
const __show29=__rt.when(()=>((__rt.pyAt(totals.get(),highest.get())>0)&&(active.get()<0)),()=>{
const __el30=document.createElement("span");
__el30.className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
__el30.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el30,"style",(("position: absolute; top: "+__rt.floatStr(__rt.pySub(__rt.pyRound(_chart_y(__rt.pyAt(totals.get(),highest.get()),low.get(),high.get(),height()),1),18))+"px; white-space: nowrap; ")+((group.get()===1)?("left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(highest.get(),0.5),100),count.get()))+"%; transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(highest.get(),0.5),count.get())))):("left: calc("+__rt.floatStr(__rt.pyDiv(__rt.pyMul(__rt.pyAdd(highest.get(),0.5),100),count.get()))+"% - "+__rt.floatStr(__rt.pyDiv(group.get(),2))+" * (min(24px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(60,__rt.pyMul(count.get(),group.get())),3))+"%) + 2px) + min(12px, "+__rt.floatStr(__rt.pyRound(__rt.pyDiv(30,__rt.pyMul(count.get(),group.get())),3))+"%)); transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyAdd(highest.get(),0.5),count.get()))))))));
const __txt31=document.createTextNode("");
__rt.effect(()=>{__txt31.data=__rt.str(_chart_compact(__rt.pyAt(totals.get(),highest.get()),prefix(),suffix()));});
__el30.appendChild(__txt31);
return __el30;
},null);
__el26.appendChild(__show29);
const __list32=__rt.each(()=>__rt.pyRange(count.get()).filter((i)=>(!pressable.get())),(i)=>("hit-"+__rt.str(i)),(i)=>{
const __el33=document.createElement("div");
__el33.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el33,"style",("position: absolute; left: "+__rt.floatStr(__rt.pyDiv(__rt.pyMul(i.get(),100),count.get()))+"%; width: "+__rt.floatStr(__rt.pyDiv(100,count.get()))+"%; top: 0; bottom: 0")));
__el33.addEventListener("mouseenter",()=>set_active(i.get()));
__el33.addEventListener("click",()=>set_active(i.get()));
return __el33;
});
__el26.appendChild(__list32);
const __show34=__rt.when(()=>pressable.get(),()=>{
const __c35=_ChartPicks({ids:()=>ids,said:()=>said.get(),chosen:()=>chosen.get(),active:()=>active.get(),line:()=>0,on_point:set_active,on_press:press});
return __c35;
},null);
__el26.appendChild(__show34);
const __show36=__rt.when(()=>(active.get()>=0),()=>{
const __c37=_ChartTooltip({row:()=>__rt.pyAt(ordered.get(),active.get()),x:()=>x(),keys:()=>keys.get(),names:()=>titles.get(),at:()=>__rt.pyDiv(__rt.pyMul((active.get()+0.5),100),count.get()),top:()=>__rt.pySub(__rt.pyRound(_chart_y(__rt.pyMaxBy([[__rt.pyAt(totals.get(),active.get()),...__rt.list(keys.get()).map((key)=>__rt.pyAt(__rt.pyAt(ordered.get(),active.get()),key))]],null,true,0),low.get(),high.get(),height()),1),12),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals(),fills:()=>fills.get(),total:()=>shown_total.get()});
return __c37;
},null);
__el26.appendChild(__show36);
__el24.appendChild(__el26);
const __c38=_ChartXLabels({labels:()=>ordered.get().map((row)=>__rt.str(__rt.pyAt(row,x()))),height:()=>height(),every:()=>every.get()});
__el24.appendChild(__c38);
return __el24;
});
return __show9;
});
__el5.appendChild(__show7);
const __el39=document.createElement("div");
__el39.className="sr-only";
__el39.setAttribute("aria-live","polite");
const __txt40=document.createTextNode("");
__rt.effect(()=>{__txt40.data=__rt.str((((active.get()>=0)&&(!showing_table.get())&&(!pressable.get()))?__rt.pyAt(said.get(),active.get()):""));});
__el39.appendChild(__txt40);
__el5.appendChild(__el39);
return __el5;
});
return __show1;
}
function Sparkline(__props={}){
const values=__props.values;
const label=__props.label??(()=>"");
const height=__props.height??(()=>40);
const className=__props.className??(()=>"");
const count=__rt.computed(()=>__rt.len(values()));
const $values1=__rt.computed(()=>$block1());
const low=__rt.computed(()=>$values1.get().at(0));
const high=__rt.computed(()=>$values1.get().at(1));
const high$2=__rt.computed(()=>$block2(high.get()));
const points=__rt.computed(()=>__rt.pyEnumerate(values()).map(([i,value])=>__rt.tuple([__rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pyAdd(i,0.5),count.get()),1000),2),__rt.pyRound((4+__rt.pyMul(__rt.pyDiv(__rt.pySub(high$2.get(),value),__rt.pySub(high$2.get(),low.get())),__rt.pySub(height(),8))),2)])));
function $block1(){
let low,high;
[low,high]=[__rt.pyMinBy([values()],null,true,0),__rt.pyMaxBy([values()],null,true,0)];
return[low,high];
}
function $block2(high){
if(__rt.eq(high,low.get())){
high=__rt.pyAdd(low.get(),1);
}
return high;
}
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",className()));
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"aria-label",(label()?label():(count.get()?("From "+__rt.str(_chart_number(__rt.pyPosition(values(),0)))+" to "+__rt.str(_chart_number(__rt.pyAt(values(),__rt.pySub(count.get(),1))))):"No data"))));
__rt.effect(()=>__rt.attr(__el1,"style",("position: relative; width: 100%; height: "+__rt.str(height())+"px")));
const __el2=document.createElementNS("http://www.w3.org/2000/svg","svg");
__el2.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el2,"viewBox",("0 0 1000 "+__rt.str(height()))));
__el2.setAttribute("preserveAspectRatio","none");
__el2.setAttribute("style","position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible");
const __el3=document.createElementNS("http://www.w3.org/2000/svg","path");
__el3.setAttribute("class","stroke-accent forced-colors:stroke-[CanvasText]");
__rt.effect(()=>__rt.attr(__el3,"d",((count.get()>1)?("M"+__rt.str(__rt.pyJoin(" L",points.get().map(([px,py])=>(__rt.str(px)+","+__rt.str(py)))))):"")));
__el3.setAttribute("fill","none");
__el3.setAttribute("stroke","currentColor");
__el3.setAttribute("stroke-width","2");
__el3.setAttribute("stroke-linejoin","round");
__el3.setAttribute("stroke-linecap","round");
__el3.setAttribute("vector-effect","non-scaling-stroke");
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>count.get(),()=>{
const __el5=document.createElement("div");
__el5.className="bg-accent ring-2 ring-white dark:ring-zinc-900 forced-colors:bg-[CanvasText]";
__el5.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el5,"style",("position: absolute; left: "+__rt.floatStr(__rt.pyDiv(__rt.pyItem(__rt.pyAt(points.get(),__rt.pySub(count.get(),1)),0),10))+"%; top: "+__rt.str(__rt.pyItem(__rt.pyAt(points.get(),__rt.pySub(count.get(),1)),1))+"px; width: 8px; height: 8px; transform: translate(-50%, -50%); border-radius: 9999px")));
return __el5;
},null);
__el1.appendChild(__show4);
return __el1;
}
function Stat(__props={}){
const label=__props.label;
const value=__props.value;
const change=__props.change??(()=>null);
const since=__props.since??(()=>"");
const trend=__props.trend??(()=>null);
const good=__props.good??(()=>"up");
const className=__props.className??(()=>"");
const rising=__rt.computed(()=>((change()!==null)&&(change()>0)));
const falling=__rt.computed(()=>((change()!==null)&&(change()<0)));
const pleased=__rt.computed(()=>((rising.get()&&(good()==="up"))||(falling.get()&&(good()==="down"))));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",__rt.mergeClasses(("flex flex-col gap-1 rounded-2xl p-5 "+__rt.str(SURFACE)),className())));
const __el2=document.createElement("span");
__el2.className="text-sm text-zinc-500 dark:text-zinc-400";
const __txt3=document.createTextNode("");
__rt.effect(()=>{__txt3.data=__rt.str(label());});
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("span");
__el4.className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(value());});
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __show6=__rt.when(()=>((change()!==null)||since()),()=>{
const __el7=document.createElement("div");
__el7.className="text-sm text-zinc-500 dark:text-zinc-400";
const __show8=__rt.when(()=>(change()!==null),()=>{
const __el9=document.createElement("span");
__rt.effect(()=>__rt.attr(__el9,"class",(pleased.get()?"font-medium whitespace-nowrap text-emerald-700 dark:text-emerald-300":((rising.get()||falling.get())?"font-medium whitespace-nowrap text-red-700 dark:text-red-300":"font-medium whitespace-nowrap text-zinc-600 dark:text-zinc-400"))));
const __el10=document.createElement("span");
__el10.setAttribute("aria-hidden","true");
const __show11=__rt.when(()=>rising.get(),()=>{
const __txt12=document.createTextNode("▲ ");
return __txt12;
},()=>{
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str((falling.get()?"▼ ":"– "));});
return __txt13;
});
__el10.appendChild(__show11);
__el9.appendChild(__el10);
const __el14=document.createElement("span");
__el14.className="sr-only";
const __show15=__rt.when(()=>rising.get(),()=>{
const __txt16=document.createTextNode("Up ");
return __txt16;
},()=>{
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str((falling.get()?"Down ":"No change, "));});
return __txt17;
});
__el14.appendChild(__show15);
__el9.appendChild(__el14);
const __txt18=document.createTextNode("");
__rt.effect(()=>{__txt18.data=__rt.str(_chart_percent(change()));});
__el9.appendChild(__txt18);
return __el9;
},null);
__el7.appendChild(__show8);
const __show19=__rt.when(()=>since(),()=>{
const __txt20=document.createTextNode("");
__rt.effect(()=>{__txt20.data=__rt.str(((change()!==null)?(" "+__rt.str(since())):since()));});
return __txt20;
},()=>{
const __txt21=document.createTextNode("");
return __txt21;
});
__el7.appendChild(__show19);
return __el7;
},null);
__el1.appendChild(__show6);
const __show22=__rt.when(()=>__rt.truthy(trend()),()=>{
const __c23=Sparkline({values:()=>trend(),height:()=>36,className:()=>"mt-3"});
return __c23;
},null);
__el1.appendChild(__show22);
return __el1;
}
function _ChartLegend(__props={}){
const parts=__props.parts;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const __el1=document.createElement("div");
__el1.className="flex flex-col gap-1.5 text-sm";
__el1.setAttribute("role","list");
const __list2=__rt.each(()=>parts(),(part)=>__rt.pyKey(part,"name"),(part)=>{
const __el3=document.createElement("div");
__el3.className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400";
__el3.setAttribute("role","listitem");
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("size-2.5 shrink-0 rounded-[3px] forced-colors:bg-[CanvasText] "+__rt.str(__rt.pyKey(part.get(),"fill")))));
__el4.setAttribute("aria-hidden","true");
__el3.appendChild(__el4);
const __el5=document.createElement("span");
__el5.className="min-w-0 flex-1 truncate";
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(__rt.pyKey(part.get(),"name"));});
__el5.appendChild(__txt6);
__el3.appendChild(__el5);
const __el7=document.createElement("span");
__el7.className="w-10 text-right font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt8=document.createTextNode("");
__rt.effect(()=>{__txt8.data=__rt.str(_chart_share(__rt.pyKey(part.get(),"share")));});
__el7.appendChild(__txt8);
__el3.appendChild(__el7);
const __el9=document.createElement("span");
__el9.className="text-right text-zinc-500 dark:text-zinc-400 tabular-nums";
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(_chart_number(__rt.pyKey(part.get(),"value"),prefix(),suffix(),decimals()));});
__el9.appendChild(__txt10);
__el3.appendChild(__el9);
return __el3;
});
__el1.appendChild(__list2);
return __el1;
}
function Donut(__props={}){
const rows=__props.rows;
const name=__props.name;
const value=__props.value;
const center=__props.center??(()=>"");
const caption=__props.caption??(()=>"");
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const label=__props.label??(()=>"");
const empty=__props.empty??(()=>"No data yet");
const className=__props.className??(()=>"");
const parts=__rt.computed(()=>_chart_parts(rows(),name(),value(),4));
const total=__rt.computed(()=>__rt.pySum(__rt.list(parts.get()).map((part)=>__rt.pyKey(part,"value"))));
const size=__rt.computed(()=>168);
const ring=__rt.computed(()=>22);
const radius=__rt.computed(()=>__rt.pySub(__rt.pySub(__rt.pyDiv(size.get(),2),__rt.pyDiv(ring.get(),2)),2));
const around=__rt.computed(()=>__rt.pyMul(__rt.pyMul(2,3.141592653589793),radius.get()));
const starts=__rt.computed(()=>__rt.pyRange(__rt.len(parts.get())).map((i)=>__rt.pyMul(__rt.pySum(__rt.list(__rt.pySlice(parts.get(),null,i,null)).map((part)=>__rt.pyKey(part,"share"))),around.get())));
const shown=__rt.computed(()=>__rt.len(__rt.list(parts.get()).filter((part)=>(__rt.pyKey(part,"value")>0))));
const gap=__rt.computed(()=>((shown.get()>1)?2.5:0));
const __show1=__rt.when(()=>(total.get()<=0),()=>{
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(("rounded-2xl px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400 "+__rt.str(SURFACE)),className())));
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(empty());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
return __el2;
},()=>{
const __el5=document.createElement("div");
__rt.effect(()=>__rt.attr(__el5,"class",__rt.mergeClasses("flex w-full flex-wrap items-center gap-x-8 gap-y-4",className())));
__el5.setAttribute("role","figure");
__rt.effect(()=>__rt.attr(__el5,"aria-label",(label()?label():null)));
const __el6=document.createElement("div");
__rt.effect(()=>__rt.attr(__el6,"style",("position: relative; width: "+__rt.str(size.get())+"px; height: "+__rt.str(size.get())+"px; flex-shrink: 0")));
const __el7=document.createElementNS("http://www.w3.org/2000/svg","svg");
__el7.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el7,"viewBox",("0 0 "+__rt.str(size.get())+" "+__rt.str(size.get()))));
__rt.effect(()=>__rt.attr(__el7,"style",("width: "+__rt.str(size.get())+"px; height: "+__rt.str(size.get())+"px; display: block")));
const __list8=__rt.each(()=>__rt.pyEnumerate(parts.get()).filter(([i,part])=>(__rt.pyKey(part,"value")>0)).map(([i,part])=>[i,part]),([i,part])=>__rt.pyKey(part,"name"),(__item0)=>{
const __el9=document.createElementNS("http://www.w3.org/2000/svg","circle");
__rt.effect(()=>__rt.attr(__el9,"class",("forced-colors:stroke-[CanvasText] "+__rt.str(__rt.pyKey(__item0.get().at(1),"ring")))));
__rt.effect(()=>__rt.attr(__el9,"cx",__rt.floatStr(__rt.pyDiv(size.get(),2))));
__rt.effect(()=>__rt.attr(__el9,"cy",__rt.floatStr(__rt.pyDiv(size.get(),2))));
__rt.effect(()=>__rt.attr(__el9,"r",__rt.floatStr(__rt.pyRound(radius.get(),2))));
__el9.setAttribute("fill","none");
__el9.setAttribute("stroke","currentColor");
__rt.effect(()=>__rt.attr(__el9,"stroke-width",__rt.str(ring.get())));
__rt.effect(()=>__rt.attr(__el9,"stroke-dasharray",(__rt.str(__rt.pyRound(__rt.pyMax(__rt.pySub(__rt.pyMul(__rt.pyKey(__item0.get().at(1),"share"),around.get()),gap.get()),0),2))+" "+__rt.floatStr(__rt.pyRound(around.get(),2)))));
__rt.effect(()=>__rt.attr(__el9,"stroke-dashoffset",__rt.str(__rt.pyRound(__rt.pyNeg(__rt.pyAt(starts.get(),__item0.get().at(0))),2))));
__rt.effect(()=>__rt.attr(__el9,"transform",("rotate(-90 "+__rt.floatStr(__rt.pyDiv(size.get(),2))+" "+__rt.floatStr(__rt.pyDiv(size.get(),2))+")")));
return __el9;
});
__el7.appendChild(__list8);
__el6.appendChild(__el7);
const __el10=document.createElement("div");
__el10.setAttribute("aria-hidden","true");
__el10.setAttribute("style","position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center");
const __el11=document.createElement("span");
__el11.className="text-lg font-semibold text-zinc-900 dark:text-zinc-100";
const __show12=__rt.when(()=>center(),()=>{
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(center());});
return __txt13;
},()=>{
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(_chart_number(total.get(),prefix(),suffix(),decimals()));});
return __txt14;
});
__el11.appendChild(__show12);
__el10.appendChild(__el11);
const __show15=__rt.when(()=>caption(),()=>{
const __el16=document.createElement("span");
__el16.className="text-xs text-zinc-500 dark:text-zinc-400";
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str(caption());});
__el16.appendChild(__txt17);
return __el16;
},null);
__el10.appendChild(__show15);
__el6.appendChild(__el10);
__el5.appendChild(__el6);
const __el18=document.createElement("div");
__el18.className="min-w-48 flex-1";
const __c19=_ChartLegend({parts:()=>parts.get(),prefix:()=>prefix(),suffix:()=>suffix(),decimals:()=>decimals()});
__el18.appendChild(__c19);
__el5.appendChild(__el18);
return __el5;
});
return __show1;
}
function GoalBars(__props={}){
const rows=__props.rows;
const name=__props.name;
const value=__props.value;
const goal=__props.goal;
const prefix=__props.prefix??(()=>"");
const suffix=__props.suffix??(()=>"");
const decimals=__props.decimals??(()=>null);
const label=__props.label??(()=>"");
const empty=__props.empty??(()=>"No data yet");
const className=__props.className??(()=>"");
const active=__rt.signal(-1);
const set_active=(v)=>active.set(v);
const showing_table=__rt.signal(false);
const set_showing_table=(v)=>showing_table.set(v);
const count=__rt.computed(()=>__rt.len(rows()));
const items=__rt.computed(()=>rows().map((row)=>({"item":__rt.str(__rt.pyAt(row,name())),"value":_chart_number(__rt.pyAt(row,value()),prefix(),suffix(),decimals()),"goal":_chart_number(__rt.pyAt(row,goal()),prefix(),suffix(),decimals()),"share":_chart_percent_of(__rt.pyAt(row,value()),__rt.pyAt(row,goal())),"short":_chart_compact(__rt.pyAt(row,goal()),prefix(),suffix()),"bar":((__rt.pyMax(__rt.pyAt(row,value()),__rt.pyAt(row,goal()))>0)?__rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pyMax(__rt.pyAt(row,value()),0),__rt.pyMul(__rt.pyMax(__rt.pyAt(row,value()),__rt.pyAt(row,goal()),0),1.2)),100),3):0),"line":((__rt.pyMax(__rt.pyAt(row,value()),__rt.pyAt(row,goal()))>0)?__rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pyMax(__rt.pyAt(row,goal()),0),__rt.pyMul(__rt.pyMax(__rt.pyAt(row,value()),__rt.pyAt(row,goal()),0),1.2)),100),3):0)})));
const said=__rt.computed(()=>items.get().map((it)=>(__rt.str(__rt.pyKey(it,"item"))+": "+__rt.str(__rt.pyKey(it,"value"))+" of a "+__rt.str(__rt.pyKey(it,"goal"))+" goal, "+__rt.str(__rt.pyKey(it,"share")))));
const line=__rt.computed(()=>50);
const __show1=__rt.when(()=>(!count.get()),()=>{
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",__rt.mergeClasses(("rounded-2xl px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400 "+__rt.str(SURFACE)),className())));
const __el3=document.createElement("span");
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(empty());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
return __el2;
},()=>{
const __el5=document.createElement("div");
__rt.effect(()=>__rt.attr(__el5,"class",__rt.mergeClasses("@container flex w-full flex-col gap-2",className())));
const __c6=_ChartHeader({names:()=>[],showing_table:()=>showing_table.get(),on_toggle:()=>set_showing_table((!showing_table.get()))});
__el5.appendChild(__c6);
const __show7=__rt.when(()=>showing_table.get(),()=>{
const __c8=Table({columns:()=>[({"key":"item","label":__rt.pyCapitalize(__rt.pyReplace(name(),"_"," ")),"sortable":false}),({"key":"value","label":__rt.pyCapitalize(__rt.pyReplace(value(),"_"," ")),"align":"right","sortable":false}),({"key":"goal","label":__rt.pyCapitalize(__rt.pyReplace(goal(),"_"," ")),"align":"right","sortable":false}),({"key":"share","label":"Of the goal","align":"right","sortable":false})],rows:()=>items.get(),label:()=>label()});
return __c8;
},()=>{
const __el9=document.createElement("div");
__el9.className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent/50";
__el9.setAttribute("role","group");
__rt.effect(()=>__rt.attr(__el9,"aria-label",(label()?(__rt.str(label())+": "+__rt.str(count.get())+" goals. The arrow keys read each one."):(__rt.str(count.get())+" goals. The arrow keys read each one."))));
__el9.setAttribute("tabindex","0");
__el9.setAttribute("style","position: relative");
__el9.addEventListener("keydown",(__e)=>{__rt.widgetKeys(__e);const key=__rt.value(__e);set_active(_chart_move(key,active.get(),count.get()));});
__el9.addEventListener("focus",()=>((active.get()<0)?set_active(0):undefined));
__el9.addEventListener("pointerleave",()=>set_active(-1));
__el9.addEventListener("focusout",()=>set_active(-1));
const __list10=__rt.each(()=>__rt.pyEnumerate(items.get()),([i,it])=>__rt.str(i),(__item0)=>{
const __el11=document.createElement("div");
__rt.effect(()=>__rt.attr(__el11,"class",("transition-opacity "+__rt.str((((active.get()>=0)&&(!__rt.eq(active.get(),__item0.get().at(0))))?"opacity-45":"")))));
__el11.setAttribute("aria-hidden","true");
__rt.effect(()=>__rt.attr(__el11,"style",("display: grid; grid-template-columns: minmax(3rem, min(9rem, 30%)) minmax(0, 1fr) auto; align-items: center; column-gap: 12px; height: "+__rt.str(line.get())+"px")));
__el11.addEventListener("mouseenter",()=>set_active(__item0.get().at(0)));
__el11.addEventListener("click",()=>set_active(__item0.get().at(0)));
const __el12=document.createElement("span");
__el12.className="truncate text-sm text-zinc-700 dark:text-zinc-300";
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=__rt.str(__rt.pyKey(__item0.get().at(1),"item"));});
__el12.appendChild(__txt13);
__el11.appendChild(__el12);
const __el14=document.createElement("div");
__el14.setAttribute("style","position: relative; height: 34px");
const __el15=document.createElement("div");
__el15.className="bg-zinc-100 dark:bg-zinc-800 forced-colors:border";
__el15.setAttribute("style","position: absolute; left: 0; right: 0; top: 0; height: 16px; border-radius: 4px");
__el14.appendChild(__el15);
const __el16=document.createElement("div");
__el16.className="bg-accent forced-colors:bg-[CanvasText]";
__rt.effect(()=>__rt.attr(__el16,"style",("position: absolute; left: 0; top: 3px; height: 10px; width: "+__rt.str(__rt.pyKey(__item0.get().at(1),"bar"))+"%; border-radius: 0 4px 4px 0")));
__el14.appendChild(__el16);
const __el17=document.createElement("div");
__el17.className="bg-zinc-500 dark:bg-zinc-400 forced-colors:bg-[CanvasText]";
__rt.effect(()=>__rt.attr(__el17,"style",("position: absolute; left: "+__rt.str(__rt.pyKey(__item0.get().at(1),"line"))+"%; top: -3px; height: 22px; width: 2px; transform: translateX(-50%)")));
__el14.appendChild(__el17);
const __el18=document.createElement("span");
__el18.className="text-[11px] leading-none text-zinc-500 dark:text-zinc-400";
__rt.effect(()=>__rt.attr(__el18,"style",("position: absolute; left: "+__rt.str(__rt.pyKey(__item0.get().at(1),"line"))+"%; top: 22px; transform: "+__rt.str(_chart_shift(__rt.pyDiv(__rt.pyKey(__item0.get().at(1),"line"),100)))+"; white-space: nowrap")));
const __txt19=document.createTextNode("");
__rt.effect(()=>{__txt19.data=("goal "+__rt.str(__rt.pyKey(__item0.get().at(1),"short")));});
__el18.appendChild(__txt19);
__el14.appendChild(__el18);
__el11.appendChild(__el14);
const __el20=document.createElement("span");
__el20.className="text-right text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums";
const __txt21=document.createTextNode("");
__rt.effect(()=>{__txt21.data=__rt.str(__rt.pyKey(__item0.get().at(1),"share"));});
__el20.appendChild(__txt21);
__el11.appendChild(__el20);
return __el11;
});
__el9.appendChild(__list10);
const __show22=__rt.when(()=>(active.get()>=0),()=>{
const __c23=_ChartTooltip({row:()=>__rt.pyAt(items.get(),active.get()),x:()=>"item",keys:()=>["value","goal","share"],names:()=>[__rt.pyCapitalize(__rt.pyReplace(value(),"_"," ")),__rt.pyCapitalize(__rt.pyReplace(goal(),"_"," ")),"Of the goal"],at:()=>99,top:()=>__rt.pySub((__rt.pyMul(active.get(),line.get())+line.get()),6),prefix:()=>"",suffix:()=>"",decimals:()=>null,fills:()=>["bg-accent","bg-zinc-500 dark:bg-zinc-400","bg-transparent"]});
return __c23;
},null);
__el9.appendChild(__show22);
return __el9;
});
__el5.appendChild(__show7);
const __el24=document.createElement("div");
__el24.className="sr-only";
__el24.setAttribute("aria-live","polite");
const __txt25=document.createTextNode("");
__rt.effect(()=>{__txt25.data=__rt.str((((active.get()>=0)&&(!showing_table.get()))?__rt.pyAt(said.get(),active.get()):""));});
__el24.appendChild(__txt25);
__el5.appendChild(__el24);
return __el5;
});
return __show1;
}
return{ACCENT_RING,SURFACE,ICONS,AVATAR_TONES,_STEP,TABLE,TABLE_HEAD,TABLE_BODY,TABLE_ROW,TABLE_STRIPE,_CHART_FILLS,_CHART_PARTS,_CHART_GUTTER,_CHART_ACROSS,_CHART_ACROSS_GROUPED,_CHART_RINGS,_chart_number,_chart_compact,_chart_ticks,_chart_shift,_chart_y,_chart_said,_chart_move,_chart_total,_chart_bar,_chart_percent,_chart_parts,_chart_share,_chart_percent_of,Icon,Spinner,Button,Badge,Avatar,Card,Tabs,Pagination,Table,_TableHeader,_TableData,_TableEmpty,_TableFooter,TableCell,_ChartAxis,_ChartXLabels,_ChartHeader,_ChartTable,_ChartTooltip,_ChartPicks,BarChart,Sparkline,Stat,_ChartLegend,Donut,GoalBars};
})();
const __m_app=(()=>{
const Badge=__m_spidder_ui.Badge;
const BarChart=__m_spidder_ui.BarChart;
const Card=__m_spidder_ui.Card;
const Donut=__m_spidder_ui.Donut;
const GoalBars=__m_spidder_ui.GoalBars;
const Stat=__m_spidder_ui.Stat;
const Tabs=__m_spidder_ui.Tabs;
const MONTHS=["Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"];
const QUARTERS=["Dec – Feb","Mar – May","Jun – Aug","Sep – Nov"];
const REGIONS=["World","Europe","Americas","Asia"];
const CHANNELS=["Online","Stores","Partners"];
const SALES=[({"region":"Europe","channel":"Online","sales":[23700,18100,17200,19300,20000,20500,22200,21200,20300,22700,23800,26200],"sales_before":[19700,13900,13200,15000,14800,15300,15500,15600,16400,16200,18000,20500],"orders":[307,232,217,243,253,268,288,281,273,301,310,343],"orders_before":2444}),({"region":"Europe","channel":"Stores","sales":[22600,13700,14200,15900,16600,18000,17000,16000,18200,17500,19800,24000],"sales_before":[18300,11200,10400,13500,11600,12800,14200,12000,13100,14100,14400,18200],"orders":[245,147,159,180,186,205,195,182,206,200,230,271],"orders_before":1781}),({"region":"Europe","channel":"Partners","sales":[7500,5100,4800,6000,5800,6100,5800,5900,6000,6800,7700,7700],"sales_before":[5300,3800,3700,4400,4300,5200,4500,4500,4800,4900,5500,5700],"orders":[68,48,46,58,54,60,55,56,58,65,77,77],"orders_before":521}),({"region":"Americas","channel":"Online","sales":[24900,17300,16400,20100,19800,22500,21500,19300,21700,20700,23800,26900],"sales_before":[20200,14600,15200,16400,17700,19300,18300,17700,18600,18500,20500,24200],"orders":[317,227,206,263,262,301,279,254,284,271,311,350],"orders_before":2785}),({"region":"Americas","channel":"Stores","sales":[9500,6400,5900,6800,6200,7400,7300,6400,6700,7100,7900,9600],"sales_before":[8300,5500,4600,5700,6000,6700,6300,5900,5700,6500,6900,8900],"orders":[103,72,65,77,71,83,81,74,77,82,90,111],"orders_before":837}),({"region":"Americas","channel":"Partners","sales":[6400,4800,4200,5100,4700,5000,5200,5400,5300,5700,5800,6500],"sales_before":[5700,3800,3600,4400,4400,4500,4900,4200,4700,4500,5500,5800],"orders":[59,44,40,47,43,49,48,51,52,55,56,62],"orders_before":515}),({"region":"Asia","channel":"Online","sales":[7400,5500,5600,7000,6600,7400,7400,7500,8100,9000,9600,11400],"sales_before":[6000,4800,4400,4900,5100,5700,5600,5200,5800,5800,5900,7200],"orders":[95,70,70,89,83,96,96,100,105,117,127,150],"orders_before":836}),({"region":"Asia","channel":"Stores","sales":[4000,2800,2500,3100,2900,3600,3500,3600,3700,3700,4600,5300],"sales_before":[3400,2000,2100,2200,2300,2500,2500,2400,2600,2300,2600,3400],"orders":[45,30,27,34,32,40,40,40,41,43,54,61],"orders_before":329}),({"region":"Asia","channel":"Partners","sales":[8300,6600,5700,7000,7400,8000,8800,8200,9400,9800,10300,10900],"sales_before":[6900,5100,4700,5400,5000,6100,5900,5300,5900,5900,6200,7300],"orders":[77,61,53,68,69,78,82,80,91,93,102,109],"orders_before":641})];
const GOALS=[({"region":"Europe","sales":[118000,126000,135000,149000],"orders":6000}),({"region":"Americas","sales":[94000,102000,106000,122000],"orders":4900}),({"region":"Asia","sales":[48000,58000,70000,92000],"orders":2900})];
function number(value,prefix="",cents=false){
return __rt.pyAdd(prefix,(__rt.truthy(cents)?(__rt.pyFormat(value,",.2f",false)):(__rt.pyFormat(value,",.0f",false))));
}
function change(now,before){
return __rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pySub(now,before),before),100),1);
}
function by_month(rows,key){
return __rt.pyRange(12).map((m)=>__rt.pySum(__rt.list(rows).map((row)=>__rt.pyAt(__rt.pyAt(row,key),m))));
}
function figures(region){
let rows,goals,months,before,orders;
rows=SALES.filter((row)=>__rt.contains(__rt.tuple(["World",__rt.pyKey(row,"region")]),region));
goals=GOALS.filter((goal)=>__rt.contains(__rt.tuple(["World",__rt.pyKey(goal,"region")]),region));
[months,before]=[by_month(rows,"sales"),by_month(rows,"sales_before")];
orders=by_month(rows,"orders");
return({"sales":__rt.pySum(months),"sales_before":__rt.pySum(before),"sales_goal":__rt.pySum(__rt.list(goals).map((goal)=>__rt.pySum(__rt.pyKey(goal,"sales")))),"orders":__rt.pySum(orders),"orders_before":__rt.pySum(__rt.list(rows).map((row)=>__rt.pyKey(row,"orders_before"))),"orders_goal":__rt.pySum(__rt.list(goals).map((goal)=>__rt.pyKey(goal,"orders"))),"sales_trend":months,"orders_trend":orders,"average_trend":__rt.pyRange(12).map((m)=>__rt.pyDiv(__rt.pyAt(months,m),__rt.pyAt(orders,m))),"months":__rt.pyEnumerate(MONTHS).map(([m,month])=>({"month":month,"this":__rt.pyAt(months,m),"before":__rt.pyAt(before,m)})),"channels":CHANNELS.map((channel)=>({"channel":channel,"sales":__rt.pySum(__rt.list(rows).filter((row)=>__rt.eq(__rt.pyKey(row,"channel"),channel)).map((row)=>__rt.pySum(__rt.pyKey(row,"sales"))))})),"quarters":__rt.pyEnumerate(QUARTERS).map(([q,quarter])=>({"quarter":quarter,"sales":__rt.pySum(__rt.pySlice(months,__rt.pyMul(q,3),(__rt.pyMul(q,3)+3),null)),"goal":__rt.pySum(__rt.list(goals).map((goal)=>__rt.pyAt(__rt.pyKey(goal,"sales"),q)))}))});
}
function describe(data){
let gap,month,channel;
gap=__rt.pySub(__rt.pyKey(data,"sales"),__rt.pyKey(data,"sales_goal"));
month=__rt.pyMaxBy([__rt.pyKey(data,"months")],((row)=>__rt.pyKey(row,"this")),false,null);
channel=__rt.pyMaxBy([__rt.pyKey(data,"channels")],((row)=>__rt.pyKey(row,"sales")),false,null);
return(__rt.str(number(__rt.pyAbs(gap),"$"))+" "+__rt.str(((gap>=0)?"over":"short of"))+" the year's sales goal. "+__rt.str(__rt.pyKey(month,"month"))+" was the best month, with "+__rt.str(number(__rt.pyKey(month,"this"),"$"))+", and "+__rt.str(__rt.pyKey(channel,"channel"))+" the biggest channel, with "+__rt.str(__rt.pyRound(__rt.pyMul(__rt.pyDiv(__rt.pyKey(channel,"sales"),__rt.pyKey(data,"sales")),100)))+"% of sales.");
}
function SalesCard(__props={}){
const label=__props.label;
const now=__props.now;
const before=__props.before;
const goal=__props.goal;
const trend=__props.trend;
const prefix=__props.prefix??(()=>"");
const cents=__props.cents??(()=>false);
const share=__rt.computed(()=>__rt.pyMul(__rt.pyDiv(now(),goal()),100));
const $values1=__rt.computed(()=>$block1());
const met=__rt.computed(()=>$values1.get().at(0));
const close=__rt.computed(()=>$values1.get().at(1));
const status=__rt.computed(()=>(__rt.truthy(met.get())?"Goal met":(__rt.truthy(close.get())?"Nearly there":"Behind goal")));
function $block1(){
let met,close;
[met,close]=[(share.get()>=100),(share.get()>=95)];
return[met,close];
}
const __c1=Card({title:()=>"",content:()=>{
const __frag2=document.createDocumentFragment();
const __c3=Stat({label:()=>label(),value:()=>number(now(),prefix(),cents()),change:()=>change(now(),before()),since:()=>"vs the year before",trend:()=>trend(),className:()=>"bg-transparent p-0 shadow-none ring-0"});
__frag2.appendChild(__c3);
const __el4=document.createElement("div");
__el4.className="border-t border-zinc-950/[0.06] dark:border-white/10 pt-4 text-sm";
const __el5=document.createElement("div");
__el5.className="flex items-center justify-between gap-2";
const __el6=document.createElement("span");
__el6.className="font-medium text-zinc-900 dark:text-zinc-100";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(__rt.pyInt(share.get()))+"% of goal");});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __c8=Badge({label:()=>status.get(),tone:()=>(__rt.truthy(met.get())?"green":(__rt.truthy(close.get())?"slate":"amber"))});
__el5.appendChild(__c8);
__el4.appendChild(__el5);
const __el9=document.createElement("div");
__el9.className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-950/[0.07] dark:bg-white/[0.09]";
__el9.setAttribute("aria-hidden","true");
const __el10=document.createElement("div");
__rt.effect(()=>__rt.attr(__el10,"class",("h-full rounded-full "+__rt.str((__rt.truthy(met.get())?"bg-emerald-600":(__rt.truthy(close.get())?"bg-accent":"bg-amber-600"))))));
__rt.effect(()=>__rt.attr(__el10,"style",("width: "+__rt.str(__rt.pyMin(share.get(),100))+"%")));
__el9.appendChild(__el10);
__el4.appendChild(__el9);
const __el11=document.createElement("div");
__el11.className="mt-2 flex justify-between gap-2 text-zinc-500 dark:text-zinc-400 tabular-nums";
const __el12=document.createElement("span");
const __txt13=document.createTextNode("");
__rt.effect(()=>{__txt13.data=(__rt.str(number(__rt.pyAbs(__rt.pySub(goal(),now())),prefix(),cents()))+" "+__rt.str((__rt.truthy(met.get())?"over":"to go")));});
__el12.appendChild(__txt13);
__el11.appendChild(__el12);
const __el14=document.createElement("span");
const __el15=document.createElement("span");
__el15.className="sr-only";
const __txt16=document.createTextNode("Goal ");
__el15.appendChild(__txt16);
__el14.appendChild(__el15);
const __txt17=document.createTextNode("");
__rt.effect(()=>{__txt17.data=__rt.str(number(goal(),prefix(),cents()));});
__el14.appendChild(__txt17);
__el11.appendChild(__el14);
__el4.appendChild(__el11);
__frag2.appendChild(__el4);
return __frag2;
},className:()=>"gap-4 p-5"});
return __c1;
}
function SalesDashboard(){
const region=__rt.signal("World");
const set_region=(v)=>region.set(v);
const data=__rt.computed(()=>figures(region.get()));
const __el1=document.createElement("div");
__el1.className="w-full max-w-4xl";
const __el2=document.createElement("h1");
__el2.className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt3=document.createTextNode("Sales");
__el2.appendChild(__txt3);
__el1.appendChild(__el2);
const __el4=document.createElement("p");
__el4.className="mt-1 mb-5 text-sm text-zinc-500 dark:text-zinc-400";
const __txt5=document.createTextNode("Orbit store · Dec 2025 – Nov 2026");
__el4.appendChild(__txt5);
__el1.appendChild(__el4);
const __c6=Tabs({tabs:()=>REGIONS,selected:()=>region.get(),on_select:set_region,content:()=>{
const __el7=document.createElement("div");
__el7.className="flex flex-col gap-4";
const __el8=document.createElement("p");
__el8.className="text-sm text-zinc-600 dark:text-zinc-400";
__el8.setAttribute("aria-live","polite");
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(describe(data.get()));});
__el8.appendChild(__txt9);
__el7.appendChild(__el8);
const __el10=document.createElement("div");
__el10.className="grid gap-4 md:grid-cols-3";
const __c11=SalesCard({label:()=>"Sales",now:()=>__rt.pyKey(data.get(),"sales"),before:()=>__rt.pyKey(data.get(),"sales_before"),goal:()=>__rt.pyKey(data.get(),"sales_goal"),trend:()=>__rt.pyKey(data.get(),"sales_trend"),prefix:()=>"$"});
__el10.appendChild(__c11);
const __c12=SalesCard({label:()=>"Orders",now:()=>__rt.pyKey(data.get(),"orders"),before:()=>__rt.pyKey(data.get(),"orders_before"),goal:()=>__rt.pyKey(data.get(),"orders_goal"),trend:()=>__rt.pyKey(data.get(),"orders_trend")});
__el10.appendChild(__c12);
const __c13=SalesCard({label:()=>"Average order",now:()=>__rt.pyDiv(__rt.pyKey(data.get(),"sales"),__rt.pyKey(data.get(),"orders")),before:()=>__rt.pyDiv(__rt.pyKey(data.get(),"sales_before"),__rt.pyKey(data.get(),"orders_before")),goal:()=>__rt.pyDiv(__rt.pyKey(data.get(),"sales_goal"),__rt.pyKey(data.get(),"orders_goal")),trend:()=>__rt.pyKey(data.get(),"average_trend"),prefix:()=>"$",cents:()=>true});
__el10.appendChild(__c13);
__el7.appendChild(__el10);
const __c14=Card({title:()=>"Sales by month",content:()=>{
const __c15=BarChart({rows:()=>__rt.pyKey(data.get(),"months"),x:()=>"month",y:()=>["this","before"],names:()=>["This year","Year before"],prefix:()=>"$",label:()=>("Sales by month, "+__rt.str(region.get())),height:()=>200});
return __c15;
},className:()=>"gap-4 p-5"});
__el7.appendChild(__c14);
const __el16=document.createElement("div");
__el16.className="grid gap-4 md:grid-cols-2";
const __c17=Card({title:()=>"Sales by channel",content:()=>{
const __c18=Donut({rows:()=>__rt.pyKey(data.get(),"channels"),name:()=>"channel",value:()=>"sales",caption:()=>"12 months",prefix:()=>"$",label:()=>("Sales by channel, "+__rt.str(region.get()))});
return __c18;
},className:()=>"gap-4 p-5"});
__el16.appendChild(__c17);
const __c19=Card({title:()=>"Each quarter against its goal",content:()=>{
const __c20=GoalBars({rows:()=>__rt.pyKey(data.get(),"quarters"),name:()=>"quarter",value:()=>"sales",goal:()=>"goal",prefix:()=>"$",label:()=>("Sales against goal, "+__rt.str(region.get()))});
return __c20;
},className:()=>"gap-4 p-5"});
__el16.appendChild(__c19);
__el7.appendChild(__el16);
return __el7;
}});
__el1.appendChild(__c6);
return __el1;
}
return{MONTHS,QUARTERS,REGIONS,CHANNELS,SALES,GOALS,number,change,by_month,figures,describe,SalesCard,SalesDashboard};
})();
const __x_MONTHS=__m_app.MONTHS;
const __x_QUARTERS=__m_app.QUARTERS;
const __x_REGIONS=__m_app.REGIONS;
const __x_CHANNELS=__m_app.CHANNELS;
const __x_SALES=__m_app.SALES;
const __x_GOALS=__m_app.GOALS;
const __x_number=__m_app.number;
const __x_change=__m_app.change;
const __x_by_month=__m_app.by_month;
const __x_figures=__m_app.figures;
const __x_describe=__m_app.describe;
const __x_SalesCard=__m_app.SalesCard;
const __x_SalesDashboard=__m_app.SalesDashboard;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_MONTHS as MONTHS,__x_QUARTERS as QUARTERS,__x_REGIONS as REGIONS,__x_CHANNELS as CHANNELS,__x_SALES as SALES,__x_GOALS as GOALS,__x_number as number,__x_change as change,__x_by_month as by_month,__x_figures as figures,__x_describe as describe,__x_SalesCard as SalesCard,__x_SalesDashboard as SalesDashboard,__x_mount as mount,__x_signal as signal,__x_effect as effect};
