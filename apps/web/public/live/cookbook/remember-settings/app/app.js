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
const SAVED=new Map();
let STORED=true;
let UNSAVED=false;
class SavedSignal extends Signal{
constructor(name,initial){
super(initial);
this.name=name;
this.initial=initial;
const app=document.querySelector('meta[name="spidder-app"]')?.content??"";
this.key=`spidder-saved:${app}:${name}`;
this.value=this.kept();
}
kept(){
if(!STORED)return this.initial;
try{
const value=JSON.parse(localStorage.getItem(this.key)??"");
return sameKind(value,this.initial)?value:this.initial;
}catch{
return this.initial;
}
}
set(next){
if(Object.is(this.value,next))return;
checkSaved(this.name,next);
super.set(next);
if(!STORED)return;
try{
localStorage.setItem(this.key,JSON.stringify(next));
}catch(error){
if(!UNSAVED)console.warn(`saved_state(${repr(this.name)}) works, but this browser did not keep it: ${error.message}`);
UNSAVED=true;
}
}
follow(){
super.set(this.kept());
}
}
function savedState(name,initial){
checkSaved(name,initial);
let sig=SAVED.get(name);
if(!sig){
if(SAVED.size===0){
addEventListener("storage",(event)=>{
for(const sig of SAVED.values())if(event.key===null||event.key===sig.key)sig.follow();
});
}
SAVED.set(name,(sig=new SavedSignal(name,initial)));
}else if(!sameKind(sig.initial,initial)){
const[one,other]=[typeName(sig.initial),typeName(initial)];
throw pyError("ValueError",`saved_state(${repr(name)}) starts as ${one} in one place and ${other} in another: give each a name of its own`);
}
return sig;
}
function sameKind(a,b){
return a===null||b===null||(typeof a===typeof b&&Array.isArray(a)===Array.isArray(b));
}
function checkSaved(name,value){
const wrong=unkept(value);
if(wrong){
throw pyError(
"TypeError",
`saved_state(${repr(name)}) can't keep ${wrong}: a browser keeps text, numbers, True and False, None, and lists and dicts of them`,
);
}
}
function unkept(value){
if(value===null||typeof value==="string"||typeof value==="boolean")return null;
if(typeof value==="number")return Number.isFinite(value)?null:`the number ${repr(value)}`;
const list=Array.isArray(value)&&!isTuple(value);
if(!list&&Object.getPrototypeOf(Object(value))!==Object.prototype)return`a value of type ${typeName(value)}`;
if(value[KEYS])return"a dict with a key that is not text";
for(const item of Object.values(value)){
const wrong=unkept(item);
if(wrong)return wrong;
}
return null;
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
if(isRecord(a)&&a[RECORD].compare?.(a,b)!==undefined)return a[RECORD].compare(a,b);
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
function pyDict(source,keywords={}){
const dict={};
if(source!==undefined){
if(isDict(source)){
mergeDict(dict,source);
}else{
if(!(Array.isArray(source)||typeof source==="string"||isSet(source)||isIterator(source))){
throw pyError("TypeError",`'${typeOf(source)}' object is not iterable`);
}
toList(source).forEach((pair,i)=>{
if(!(Array.isArray(pair)||typeof pair==="string")){
throw pyError("TypeError",`cannot convert dictionary update sequence element #${i} to a sequence`);
}
const parts=[...pair];
if(parts.length!==2){
throw pyError("ValueError",`dictionary update sequence element #${i} has length ${parts.length}; 2 is required`);
}
setItem(dict,parts[0],parts[1]);
});
}
}
return Object.assign(dict,keywords);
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
function pyCapitalize(text){
receiver(text,"str","capitalize");
return text.slice(0,1).toUpperCase()+text.slice(1).toLowerCase();
}
function pyGet(dict,key,fallback=null){
receiver(dict,"dict","get");
const name=keyName(key);
return Object.hasOwn(dict,name)?dict[name]:fallback;
}
function mathFloatText(x){
if(Number.isNaN(x))return"nan";
if(!Number.isFinite(x))return x>0?"inf":"-inf";
if(x===0)return Object.is(x,-0)?"-0.0":"0.0";
const[mantissa,power]=x.toExponential().split("e");
const exponent=Number(power);
if(exponent<-4||exponent>=16){
return`${mantissa}e${exponent < 0 ? "-" : "+"}${String(Math.abs(exponent)).padStart(2, "0")}`;
}
const text=String(x);
return text.includes(".")?text:text+".0";
}
function jsonString(text,ascii){
let out='"';
for(let i=0;i<text.length;i++){
const char=text[i];
const code=text.charCodeAt(i);
if(char==='"'||char==="\\")out+="\\"+char;
else if(code===10)out+="\\n";
else if(code===13)out+="\\r";
else if(code===9)out+="\\t";
else if(code===8)out+="\\b";
else if(code===12)out+="\\f";
else if(code<0x20||(ascii&&code>0x7e))out+="\\u"+code.toString(16).padStart(4,"0");
else out+=char;
}
return out+'"';
}
function jsonKey(key,allowNan){
if(typeof key==="string")return key;
if(key===true||key===false||key===null)return String(key);
if(typeof key==="number")return jsonNumber(key,allowNan);
return undefined;
}
function jsonNumber(x,allowNan){
if(!Number.isFinite(x)){
if(!allowNan){
throw pyError("ValueError",`Out of range float values are not JSON compliant: ${mathFloatText(x)}`);
}
return Number.isNaN(x)?"NaN":x>0?"Infinity":"-Infinity";
}
if(Number.isInteger(x)&&Math.abs(x)<1e16)return String(x);
return mathFloatText(x);
}
function pyJsonDumps(obj,skipkeys=false,ensureAscii=true,allowNan=true,indent=null,separators=null,sortKeys=false){
if(indent!==null&&!isNum(indent)&&typeof indent!=="string"){
throw pyError("TypeError",`can't multiply sequence by non-int of type '${typeOf(indent)}'`);
}
if(isNum(indent)&&!isInt(indent)){
throw pyError("TypeError",`can't multiply sequence by non-int of type '${typeOf(indent)}'`);
}
const step=indent===null?null:typeof indent==="string"?indent:" ".repeat(Math.max(0,Number(indent)));
let[itemSeparator,keySeparator]=step===null?[", ",": "]:[",",": "];
if(separators!==null)[itemSeparator,keySeparator]=[...toList(separators)];
const ascii=truthy(ensureAscii);
const nan=truthy(allowNan);
const open=new Set();
const write=(value,level)=>{
if(typeof value==="string")return jsonString(value,ascii);
if(value===null||value===undefined)return"null";
if(value===true)return"true";
if(value===false)return"false";
if(typeof value==="number")return jsonNumber(value,nan);
const list=Array.isArray(value);
if(!list&&!isDict(value)){
throw pyError("TypeError",`Object of type ${isRecord(value) ? value[RECORD].short ?? typeOf(value) : typeOf(value)} is not JSON serializable`);
}
let entries=list?value:dictEntries(value);
if(!entries.length)return list?"[]":"{}";
if(open.has(value))throw pyError("ValueError","Circular reference detected");
open.add(value);
if(!list&&truthy(sortKeys))entries=sorted(entries,(entry)=>entry[0]);
if(!list){
entries=entries.flatMap(([key,item])=>{
const text=jsonKey(key,nan);
if(text!==undefined)return[[text,item]];
if(truthy(skipkeys))return[];
throw pyError("TypeError",`keys must be str, int, float, bool or None, not ${typeOf(key)}`);
});
if(!entries.length)return"{}";
}
const inner=step===null?"":"\n"+step.repeat(level+1);
const parts=entries.map((entry)=>
list?write(entry,level+1):jsonString(entry[0],ascii)+keySeparator+write(entry[1],level+1),
);
open.delete(value);
const close=step===null?"":"\n"+step.repeat(level);
return(list?"[":"{")+inner+parts.join(itemSeparator+inner)+close+(list?"]":"}");
};
return write(obj,0);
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
function exponent(value,digits){
const[mantissa,power]=value.toExponential(digits).split("e");
const sign=power[0]==="-"?"-":"+";
return`${mantissa}e${sign}${power.replace(/^[+-]/, "").padStart(2, "0")}`;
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
return{effect,attr,str,pyGet,when,each,uniqueId,computed,pyIsinstance,pyEnumerate,eq,pyKey,or,truthy,value,pyMul,pyDiv,pySub,pyMin,pyMax,floatStr,pyDict,contains,pyDictFrom,list,pyAt,pyCapitalize,savedState,signal,len,pyDictOf,pyInt,pyJsonDumps,mount};
})();
const __m_spidder_ui=(()=>{
const ACCENT_RING="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent/50";
const ICONS=({"check":"M5 12.5l4.5 4.5L19 7.5","x":"M6 6l12 12M18 6L6 18","plus":"M12 5v14M5 12h14","minus":"M5 12h14","chevron-down":"M6 9l6 6 6-6","chevron-up":"M6 15l6-6 6 6","chevron-right":"M9 6l6 6-6 6","chevron-left":"M15 6l-6 6 6 6","chevrons-up-down":"M8 9l4-4 4 4M8 15l4 4 4-4","arrow-right":"M5 12h14M13 6l6 6-6 6","info":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.01","success":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5","warning":"M10.3 4.2L2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4M12 17v.01","error":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5l5 5M14.5 9.5l-5 5","search":"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4","mail":"M4 6h16v12H4zM4 7l8 6 8-6","user":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0","settings":"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8","users":"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.4a6.5 6.5 0 0 1 3 5.6","home":"M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-5.5h4V20","folder":"M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z","chart":"M4 4v15a1 1 0 0 0 1 1h15M8.5 16v-4M12.5 16V8M16.5 16v-6","help":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17v.01","log-out":"M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9","panel-left":"M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9.5 4v16","trending-up":"M3 17l6-6 4 4 8-8M15 7h6v6","trending-down":"M3 7l6 6 4-4 8 8M15 17h6v-6","clock":"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2","edit":"M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4","copy":"M9 9h11v11H9zM5 15H4V4h11v1","trash":"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3","download":"M12 4v11M7 10l5 5 5-5M5 20h14","upload":"M7 17.5A4.5 4.5 0 0 1 6.3 8.55 6 6 0 0 1 17.75 9.1 4 4 0 0 1 17 17.5M12 12v8M9 15l3-3 3 3","file":"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5","image":"M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18M15.5 8.5v.01","more":"M5 12h.01M12 12h.01M19 12h.01","calendar":"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","play":"M7 4.5v15l12-7.5z","pause":"M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z","volume":"M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13","volume-off":"M11 5L6 9H3v6h3l5 4zM16 9.5l5 5M21 9.5l-5 5","external-link":"M20 4l-9 9M15 4h5v5M18 14v5H5V5h5","eye":"M2 12c2.5-4 6-6 10-6s7.5 2 10 6c-2.5 4-6 6-10 6S4.5 16 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z","eye-off":"M4 4l16 16M10.6 6.2A9.6 9.6 0 0 1 12 6c4 0 7.5 2 10 6a16.4 16.4 0 0 1-3.4 3.8M6.9 7.9A16 16 0 0 0 2 12c2.5 4 6 6 10 6a9.7 9.7 0 0 0 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2","menu":"M4 7h16M4 12h16M4 17h16","bell":"M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 20a2 2 0 0 0 4 0","sun":"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4","moon":"M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"});
const _THUMB="[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white dark:[&::-webkit-slider-thumb]:bg-zinc-900 [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 [&::-webkit-slider-thumb]:ease-[cubic-bezier(.34,1.56,.64,1)] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white dark:[&::-moz-range-thumb]:bg-zinc-900 [&::-moz-range-thumb]:transition-transform [&::-moz-range-thumb]:duration-150 [&::-moz-range-thumb]:ease-[cubic-bezier(.34,1.56,.64,1)] focus-visible:[&::-webkit-slider-thumb]:outline-3 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-accent/50 focus-visible:[&::-moz-range-thumb]:outline-3 focus-visible:[&::-moz-range-thumb]:outline-offset-2 focus-visible:[&::-moz-range-thumb]:outline-accent/50 motion-reduce:[&::-webkit-slider-thumb]:transition-none motion-reduce:[&::-moz-range-thumb]:transition-none forced-colors:[&::-webkit-slider-thumb]:forced-color-adjust-none forced-colors:[&::-webkit-slider-thumb]:bg-[color:Canvas] forced-colors:[&::-webkit-slider-thumb]:shadow-[0_0_0_2px_CanvasText] forced-colors:[&::-moz-range-thumb]:forced-color-adjust-none forced-colors:[&::-moz-range-thumb]:bg-[color:Canvas] forced-colors:[&::-moz-range-thumb]:shadow-[0_0_0_2px_CanvasText] ";
function Icon(__props={}){
const name=__props.name;
const size=__props.size??(()=>"md");
const className=__props.className??(()=>"");
const __el1=document.createElementNS("http://www.w3.org/2000/svg","svg");
__rt.effect(()=>__rt.attr(__el1,"class",("shrink-0 "+__rt.str(((size()==="sm")?"size-3.5":((size()==="lg")?"size-5":"size-4"))))));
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
__el1.className="inline-flex items-center gap-2.5 text-sm text-zinc-500 dark:text-zinc-400";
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
__rt.effect(()=>__rt.attr(__el1,"class",("group/button relative isolate inline-flex w-fit shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden font-medium whitespace-nowrap transition duration-150 ease-out select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:translate-y-0 "+__rt.str(ACCENT_RING)+" "+__rt.str(((size()==="sm")?"h-8 rounded-lg px-3 text-xs ":((size()==="lg")?"h-11 rounded-xl px-5 text-base ":"h-9 rounded-lg px-3.5 text-sm ")))+__rt.str(((variant()==="secondary")?"bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 ring-1 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_1px_2px_rgb(24_24_27/0.06)] hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-50 hover:ring-zinc-950/15 dark:hover:ring-white/[0.21] forced-colors:border":((variant()==="soft")?"bg-accent-soft text-accent-ink ring-1 ring-inset ring-accent/10 hover:bg-accent/10 forced-colors:border":((variant()==="ghost")?"text-zinc-600 dark:text-zinc-400 hover:bg-zinc-950/5 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-zinc-50":((variant()==="beam")?"border border-transparent font-semibold text-zinc-900 dark:text-zinc-100 animate-spidder-beam [background:linear-gradient(white,white)_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-200)_0%,var(--color-zinc-200)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-200)_100%)_border-box] dark:[background:linear-gradient(var(--color-zinc-900),var(--color-zinc-900))_padding-box,conic-gradient(from_var(--spidder-angle),var(--color-zinc-700)_0%,var(--color-zinc-700)_55%,var(--color-accent-light)_75%,var(--color-accent)_88%,var(--color-zinc-700)_100%)_border-box] shadow-md shadow-accent/15 hover:shadow-lg hover:shadow-accent/20 motion-reduce:animate-none":((variant()==="danger")?("bg-red-600 bg-linear-to-b from-red-600 to-red-700 text-white ring-1 ring-red-700/70 inset-shadow-[0_1px_0_rgb(255_255_255/0.22)] shadow-[0_1px_2px_rgb(127_29_29/0.25),0_6px_16px_-6px_rgb(220_38_38/0.55)] hover:from-red-700 hover:to-red-800 forced-colors:border "+"before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden"):"bg-accent bg-linear-to-b from-white/15 to-transparent text-accent-contrast ring-1 ring-accent-strong inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] shadow-md shadow-accent/25 hover:shadow-lg hover:shadow-accent/30 forced-colors:border before:absolute before:inset-0 before:-z-10 before:-translate-x-full before:bg-linear-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:before:translate-x-full motion-reduce:before:hidden")))))))));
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
function RadioGroup(__props={}){
const options=__props.options;
const value=__props.value;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const variant=__props.variant??(()=>"list");
const columns=__props.columns??(()=>1);
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const group=__rt.uniqueId("radio");
const items=__rt.computed(()=>options().map((option)=>(__rt.pyIsinstance(option,["str"])?({"value":option,"label":option}):option)));
const cards=__rt.computed(()=>(variant()==="cards"));
const __el1=document.createElement("fieldset");
__el1.className="flex min-w-0 flex-col gap-3";
__rt.effect(()=>__rt.attr(__el1,"disabled",disabled()));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("legend");
__el3.className="mb-3 text-sm font-medium text-zinc-800 dark:text-zinc-200";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(label());});
__el3.appendChild(__txt4);
return __el3;
},null);
__el1.appendChild(__show2);
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("grid gap-3 "+__rt.str(((cards.get()&&(columns()===2))?"sm:grid-cols-2":((cards.get()&&(columns()>=3))?"sm:grid-cols-3":""))))));
const __list6=__rt.each(()=>__rt.pyEnumerate(items.get()),null,(__item1)=>{
const __c7=_RadioChoice({group:()=>group,i:()=>__item1.get().at(0),item:()=>__item1.get().at(1),picked:()=>__rt.eq(__rt.pyKey(__item1.get().at(1),"value"),value()),cards:()=>cards.get(),off:()=>__rt.or(disabled(),()=>__rt.pyGet(__item1.get().at(1),"disabled",false)),on_change:on_change});
return __c7;
});
__el5.appendChild(__list6);
__el1.appendChild(__el5);
return __el1;
}
function _RadioChoice(__props={}){
const group=__props.group;
const i=__props.i;
const item=__props.item;
const picked=__props.picked;
const cards=__props.cards;
const off=__props.off;
const on_change=__props.on_change;
const description=__rt.computed(()=>__rt.pyGet(item(),"description",""));
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",("group relative flex items-start gap-3 select-none "+__rt.str((off()?"cursor-not-allowed opacity-50 ":"cursor-pointer "))+__rt.str((cards()?("rounded-xl p-4 ring-1 transition duration-150 motion-reduce:transition-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent/50 forced-colors:border "+__rt.str((picked()?"bg-accent-soft ring-2 ring-accent forced-colors:border-[color:Highlight] ":("bg-white dark:bg-zinc-900 ring-zinc-950/10 dark:ring-white/[0.14] shadow-[0_1px_2px_rgb(24_24_27/0.05)] "+__rt.str((off()?"":"hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] hover:shadow-sm ")))))):"")))));
const __el2=document.createElement("input");
__el2.className="peer sr-only";
__el2.setAttribute("type","radio");
__rt.effect(()=>__rt.attr(__el2,"name",group()));
__rt.effect(()=>__rt.attr(__el2,"value",__rt.pyKey(item(),"value")));
__rt.effect(()=>__rt.attr(__el2,"checked",picked()));
__rt.effect(()=>__rt.attr(__el2,"disabled",off()));
__rt.effect(()=>__rt.attr(__el2,"aria-label",__rt.pyKey(item(),"label")));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",(__rt.truthy(description.get())?(__rt.str(group())+"-"+__rt.str(i())+"-description"):null)));
__el2.addEventListener("change",(__e)=>{const _=__rt.value(__e);on_change(__rt.pyKey(item(),"value"));});
__el1.appendChild(__el2);
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full transition duration-150 motion-reduce:transition-none forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str((cards()?"order-last ml-auto ":"peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent/50 "))+__rt.str((off()?"":"group-active:scale-90 "))+__rt.str((picked()?"bg-accent bg-linear-to-b from-white/15 to-transparent ring-1 ring-accent-strong shadow-sm shadow-accent/30 forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText]":("bg-white dark:bg-zinc-900 ring-1 ring-zinc-950/15 dark:ring-white/[0.21] shadow-[0_1px_2px_rgb(24_24_27/0.05)] "+__rt.str((off()?"":"group-hover:ring-accent/40"))))))));
const __el4=document.createElement("span");
__rt.effect(()=>__rt.attr(__el4,"class",("size-1.5 rounded-full bg-white dark:bg-zinc-900 transition duration-200 ease-[cubic-bezier(.34,1.56,.64,1)] forced-colors:bg-[color:Canvas] "+__rt.str((picked()?"scale-100 opacity-100":"scale-0 opacity-0")))));
__el3.appendChild(__el4);
__el1.appendChild(__el3);
const __el5=document.createElement("span");
__el5.className="flex min-w-0 flex-col gap-0.5";
const __el6=document.createElement("span");
__rt.effect(()=>__rt.attr(__el6,"class",("text-sm font-medium "+__rt.str(((cards()&&picked())?"text-accent-ink":"text-zinc-900 dark:text-zinc-100")))));
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(__rt.pyKey(item(),"label"));});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __show8=__rt.when(()=>__rt.truthy(description.get()),()=>{
const __el9=document.createElement("span");
__rt.effect(()=>__rt.attr(__el9,"class",("text-sm "+__rt.str(((cards()&&picked())?"text-zinc-600 dark:text-zinc-400":"text-zinc-500 dark:text-zinc-400")))));
__rt.effect(()=>__rt.attr(__el9,"id",(__rt.str(group())+"-"+__rt.str(i())+"-description")));
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(description.get());});
__el9.appendChild(__txt10);
return __el9;
},null);
__el5.appendChild(__show8);
__el1.appendChild(__el5);
return __el1;
}
function Switch(__props={}){
const checked=__props.checked;
const on_change=__props.on_change;
const label=__props.label??(()=>"");
const description=__props.description??(()=>"");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const switch$=__rt.uniqueId("switch");
const __el1=document.createElement("label");
__rt.effect(()=>__rt.attr(__el1,"class",("flex w-fit items-start gap-3"+__rt.str((disabled()?" cursor-not-allowed opacity-50":"")))));
__rt.attr(__el1,"for",(__rt.str(switch$)+"-control"));
const __el2=document.createElement("button");
__rt.effect(()=>__rt.attr(__el2,"class",("group/switch relative mt-px inline-flex h-6 w-11 shrink-0 items-center "+__rt.str((disabled()?"cursor-not-allowed ":"cursor-pointer "))+"rounded-full p-0.5 transition-colors duration-200 ease-out motion-reduce:transition-none "+__rt.str(ACCENT_RING)+" "+"forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:p-px "+__rt.str((checked()?"bg-accent inset-shadow-[0_1px_2px_rgb(0_0_0/0.25)] forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[color:CanvasText] justify-end":("bg-zinc-200 dark:bg-zinc-700 inset-shadow-[0_1px_2px_rgb(0_0_0/0.1)] justify-start"+__rt.str((disabled()?"":" hover:bg-zinc-300 dark:hover:bg-zinc-600"))))))));
__rt.attr(__el2,"id",(__rt.str(switch$)+"-control"));
__el2.setAttribute("type","button");
__el2.setAttribute("role","switch");
__rt.effect(()=>__rt.attr(__el2,"aria-checked",(checked()?"true":"false")));
__rt.effect(()=>__rt.attr(__el2,"aria-label",(label()?label():null)));
__rt.effect(()=>__rt.attr(__el2,"aria-describedby",((description()&&label())?(__rt.str(switch$)+"-description"):null)));
__rt.effect(()=>__rt.attr(__el2,"disabled",disabled()));
__el2.addEventListener("click",()=>((!disabled())?on_change((!checked())):undefined));
const __el3=document.createElement("span");
__rt.effect(()=>__rt.attr(__el3,"class",("h-5 w-5 rounded-full bg-white dark:bg-zinc-900 shadow-[0_1px_3px_rgb(0_0_0/0.25),0_1px_1px_rgb(0_0_0/0.06)] transition-all duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none forced-colors:forced-color-adjust-none "+__rt.str((checked()?"forced-colors:bg-[color:Canvas]":"forced-colors:bg-[color:CanvasText]"))+__rt.str((disabled()?"":" group-active/switch:w-6")))));
__el2.appendChild(__el3);
__el1.appendChild(__el2);
const __show4=__rt.when(()=>label(),()=>{
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("flex flex-col gap-0.5 select-none "+__rt.str((disabled()?"cursor-not-allowed":"cursor-pointer")))));
const __el6=document.createElement("span");
__el6.className="text-sm font-medium text-zinc-900 dark:text-zinc-100";
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=__rt.str(label());});
__el6.appendChild(__txt7);
__el5.appendChild(__el6);
const __show8=__rt.when(()=>description(),()=>{
const __el9=document.createElement("span");
__el9.className="text-sm text-zinc-500 dark:text-zinc-400";
__rt.attr(__el9,"id",(__rt.str(switch$)+"-description"));
const __txt10=document.createTextNode("");
__rt.effect(()=>{__txt10.data=__rt.str(description());});
__el9.appendChild(__txt10);
return __el9;
},null);
__el5.appendChild(__show8);
return __el5;
},null);
__el1.appendChild(__show4);
return __el1;
}
function Slider(__props={}){
const value=__props.value;
const on_input=__props.on_input;
const label=__props.label??(()=>"");
const min=__props.min??(()=>0);
const max=__props.max??(()=>100);
const step=__props.step??(()=>1);
const suffix=__props.suffix??(()=>"");
const variant=__props.variant??(()=>"default");
const disabled=__props.disabled??(()=>false);
const className=__props.className??(()=>"");
const slider=__rt.uniqueId("slider");
const thick=__rt.computed(()=>(variant()==="thick"));
const thumb=__rt.computed(()=>(thick.get()?24:18));
const part=__rt.computed(()=>((max()>min())?__rt.pyMul(__rt.pyDiv(__rt.pySub(__rt.pyMin(__rt.pyMax(value(),min()),max()),min()),__rt.pySub(max(),min())),100):0));
const reach=__rt.computed(()=>(thick.get()?__rt.pySub(thumb.get(),__rt.pyDiv(__rt.pyMul(part.get(),thumb.get()),100)):__rt.pySub(__rt.pyDiv(thumb.get(),2),__rt.pyDiv(__rt.pyMul(part.get(),thumb.get()),100))));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("flex w-full flex-col gap-2.5 "+__rt.str((disabled()?"opacity-50":"")))));
const __show2=__rt.when(()=>label(),()=>{
const __el3=document.createElement("label");
__el3.className="flex items-center justify-between text-sm";
__rt.attr(__el3,"for",slider);
const __el4=document.createElement("span");
__el4.className="font-medium text-zinc-800 dark:text-zinc-200";
const __txt5=document.createTextNode("");
__rt.effect(()=>{__txt5.data=__rt.str(label());});
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("span");
__el6.className="text-zinc-500 dark:text-zinc-400 tabular-nums";
__el6.setAttribute("aria-hidden","true");
const __txt7=document.createTextNode("");
__rt.effect(()=>{__txt7.data=(__rt.str(value())+__rt.str(suffix()));});
__el6.appendChild(__txt7);
__el3.appendChild(__el6);
return __el3;
},null);
__el1.appendChild(__show2);
const __el8=document.createElement("div");
__rt.effect(()=>__rt.attr(__el8,"class",("relative flex items-center "+__rt.str((thick.get()?"h-6":"h-[18px]")))));
const __el9=document.createElement("div");
__rt.effect(()=>__rt.attr(__el9,"class",("absolute inset-x-0 overflow-hidden rounded-full forced-colors:border forced-colors:border-[color:CanvasText] "+__rt.str((thick.get()?"h-6 bg-zinc-950/[0.06] dark:bg-white/[0.07] inset-shadow-[0_1px_2px_rgb(24_24_27/0.1)]":"h-1.5 bg-zinc-950/[0.08] dark:bg-white/10 inset-shadow-[0_1px_1px_rgb(24_24_27/0.08)]")))));
const __el10=document.createElement("div");
__el10.className="h-full rounded-full bg-accent bg-linear-to-b from-white/15 to-transparent forced-colors:forced-color-adjust-none forced-colors:bg-[color:CanvasText] forced-colors:bg-none";
__rt.effect(()=>__rt.attr(__el10,"style",("width: calc("+__rt.str(part.get())+"% + "+__rt.floatStr(reach.get())+"px)")));
__el9.appendChild(__el10);
__el8.appendChild(__el9);
const __el11=document.createElement("input");
__rt.effect(()=>__rt.attr(__el11,"class",("relative m-0 w-full appearance-none bg-transparent focus:outline-none [&::-webkit-slider-runnable-track]:h-full [&::-moz-range-track]:h-full [&::-moz-range-track]:bg-transparent "+__rt.str(_THUMB)+__rt.str((disabled()?"cursor-not-allowed ":"cursor-grab active:cursor-grabbing "))+__rt.str((thick.get()?"h-6 [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-transparent [&::-webkit-slider-thumb]:bg-clip-padding [&::-webkit-slider-thumb]:shadow-[0_1px_3px_rgb(24_24_27/0.3)] [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-transparent [&::-moz-range-thumb]:bg-clip-padding [&::-moz-range-thumb]:shadow-[0_1px_3px_rgb(24_24_27/0.3)] ":"h-[18px] [&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgb(24_24_27/0.12),0_1px_3px_rgb(24_24_27/0.2)] [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-[0_0_0_1px_rgb(24_24_27/0.12),0_1px_3px_rgb(24_24_27/0.2)] "))+__rt.str((disabled()?"":"hover:[&::-webkit-slider-thumb]:scale-110 hover:[&::-moz-range-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-95 active:[&::-moz-range-thumb]:scale-95")))));
__el11.setAttribute("type","range");
__rt.attr(__el11,"id",slider);
__rt.effect(()=>__rt.attr(__el11,"min",min()));
__rt.effect(()=>__rt.attr(__el11,"max",max()));
__rt.effect(()=>__rt.attr(__el11,"step",step()));
__rt.effect(()=>__rt.attr(__el11,"value",value()));
__rt.effect(()=>__rt.attr(__el11,"disabled",disabled()));
__rt.effect(()=>__rt.attr(__el11,"aria-label",(label()?label():null)));
__rt.effect(()=>__rt.attr(__el11,"aria-valuetext",(__rt.str(value())+__rt.str(suffix()))));
__el11.addEventListener("input",(__e)=>{if(on_input)on_input(__rt.value(__e));});
__el8.appendChild(__el11);
__el1.appendChild(__el8);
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
__rt.effect(()=>__rt.attr(__el6,"class",("h-10 w-full cursor-pointer appearance-none rounded-lg bg-white dark:bg-zinc-900 pr-9 pl-3 text-sm "+__rt.str(((placeholder()&&(value()===""))?"text-zinc-500 dark:text-zinc-400 ":"text-zinc-950 dark:text-zinc-50 "))+"shadow-[0_1px_2px_rgb(24_24_27/0.05)] ring-1 ring-inset ring-zinc-950/12 dark:ring-white/[0.17] transition duration-150 hover:ring-zinc-950/20 dark:hover:ring-white/[0.28] focus:outline-4 focus:outline-offset-0 focus:outline-accent/10 focus:ring-accent forced-colors:border")));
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
return{ACCENT_RING,ICONS,_THUMB,Icon,Spinner,Button,RadioGroup,_RadioChoice,Switch,Slider,Select};
})();
const __m_app=(()=>{
const Button=__m_spidder_ui.Button;
const Icon=__m_spidder_ui.Icon;
const RadioGroup=__m_spidder_ui.RadioGroup;
const Select=__m_spidder_ui.Select;
const Slider=__m_spidder_ui.Slider;
const Switch=__m_spidder_ui.Switch;
const DEFAULTS=({"theme":"light","density":"comfortable","text_size":14,"start_page":"Inbox","week_start":"Monday","daily_summary":true,"sounds":false});
const THEMES=[({"value":"light","label":"Light","description":"Dark text on white"}),({"value":"dark","label":"Dark","description":"Light text on near-black"})];
const DENSITIES=[({"value":"comfortable","label":"Comfortable","description":"Room to breathe"}),({"value":"compact","label":"Compact","description":"More on screen"})];
const START_PAGES=["Inbox","Calendar","Projects"];
const WEEK_STARTS=["Monday","Sunday"];
const LABELS=({"theme":"Theme","density":"Density","text_size":"Text size","start_page":"Start page","week_start":"Week starts on","daily_summary":"Daily summary","sounds":"Sounds"});
const APPEARANCE=["theme","density","text_size"];
const MESSAGES=[({"from":"Grace Hopper","subject":"Launch checklist","time":"9:41"}),({"from":"Alan Turing","subject":"Re: Q1 hiring plan","time":"8:15"}),({"from":"Ada Lovelace","subject":"Board deck, final","time":"Mon"})];
function clean(stored){
let valid;
if((!__rt.pyIsinstance(stored,["dict"]))){
return __rt.pyDict(DEFAULTS);
}
valid=({"theme":__rt.contains(THEMES.map((t)=>__rt.pyKey(t,"value")),__rt.pyGet(stored,"theme")),"density":__rt.contains(DENSITIES.map((d)=>__rt.pyKey(d,"value")),__rt.pyGet(stored,"density")),"text_size":(__rt.pyIsinstance(__rt.pyGet(stored,"text_size"),["int"])&&((13<=__rt.pyGet(stored,"text_size",0))&&(__rt.pyGet(stored,"text_size",0)<=17))),"start_page":__rt.contains(START_PAGES,__rt.pyGet(stored,"start_page")),"week_start":__rt.contains(WEEK_STARTS,__rt.pyGet(stored,"week_start")),"daily_summary":__rt.pyIsinstance(__rt.pyGet(stored,"daily_summary"),["bool"]),"sounds":__rt.pyIsinstance(__rt.pyGet(stored,"sounds"),["bool"])});
return __rt.pyDictFrom(__rt.list(DEFAULTS).map((name)=>[name,(__rt.truthy(__rt.pyAt(valid,name))?__rt.pyAt(stored,name):__rt.pyAt(DEFAULTS,name))]));
}
function shown(name,value){
if(__rt.pyIsinstance(value,["bool"])){
return(__rt.truthy(value)?"on":"off");
}
if((name==="text_size")){
return(__rt.str(value)+" px");
}
return __rt.pyCapitalize(__rt.str(value));
}
function Section(__props={}){
const title=__props.title;
const children=__props.children;
const saved=__props.saved??(()=>false);
const __el1=document.createElement("div");
__el1.className="border-t border-zinc-100 dark:border-zinc-800 px-5 py-5 first:border-t-0 sm:px-6";
const __el2=document.createElement("div");
__el2.className="flex items-center justify-between gap-3";
const __el3=document.createElement("h2");
__el3.className="text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(title());});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __show5=__rt.when(()=>saved(),()=>{
const __el6=document.createElement("span");
__el6.className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300";
const __c7=Icon({name:()=>"check",size:()=>"sm"});
__el6.appendChild(__c7);
const __el8=document.createElement("span");
const __txt9=document.createTextNode("Saved");
__el8.appendChild(__txt9);
__el6.appendChild(__el8);
return __el6;
},null);
__el2.appendChild(__show5);
__el1.appendChild(__el2);
const __el10=document.createElement("div");
__el10.className="mt-4 flex flex-col gap-5";
const __slot11=children?children():document.createDocumentFragment();
__el10.appendChild(__slot11);
__el1.appendChild(__el10);
return __el1;
}
function Preview(__props={}){
const prefs=__props.prefs;
const dark=__rt.computed(()=>(__rt.pyKey(prefs(),"theme")==="dark"));
const compact=__rt.computed(()=>(__rt.pyKey(prefs(),"density")==="compact"));
const __el1=document.createElement("div");
__rt.effect(()=>__rt.attr(__el1,"class",("overflow-hidden rounded-xl ring-1 transition-colors "+__rt.str((dark.get()?"bg-zinc-950 text-zinc-100 ring-white/10":"bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 ring-zinc-950/10 dark:ring-white/[0.14]")))));
__el1.setAttribute("aria-label","Preview");
__el1.setAttribute("role","img");
__rt.effect(()=>__rt.attr(__el1,"style",("font-size: "+__rt.str(__rt.pyKey(prefs(),"text_size"))+"px")));
const __el2=document.createElement("div");
__rt.effect(()=>__rt.attr(__el2,"class",("flex items-center justify-between border-b px-4 py-2.5 "+__rt.str((dark.get()?"border-white/10":"border-zinc-100 dark:border-zinc-800")))));
const __el3=document.createElement("span");
__el3.className="font-semibold";
const __txt4=document.createTextNode("");
__rt.effect(()=>{__txt4.data=__rt.str(__rt.pyKey(prefs(),"start_page"));});
__el3.appendChild(__txt4);
__el2.appendChild(__el3);
const __el5=document.createElement("span");
__rt.effect(()=>__rt.attr(__el5,"class",("text-[0.8em] "+__rt.str((dark.get()?"text-zinc-400":"text-zinc-500 dark:text-zinc-400")))));
const __txt6=document.createTextNode("");
__rt.effect(()=>{__txt6.data=__rt.str(((__rt.pyKey(prefs(),"week_start")==="Monday")?"Week of Mon 21":"Week of Sun 20"));});
__el5.appendChild(__txt6);
__el2.appendChild(__el5);
__el1.appendChild(__el2);
const __el7=document.createElement("ul");
__rt.effect(()=>__rt.attr(__el7,"class",("divide-y "+__rt.str((dark.get()?"divide-white/10":"divide-zinc-100 dark:divide-zinc-800")))));
const __list8=__rt.each(()=>MESSAGES,(m)=>__rt.pyKey(m,"subject"),(m)=>{
const __el9=document.createElement("li");
__rt.effect(()=>__rt.attr(__el9,"class",("px-4 "+__rt.str((compact.get()?"py-1.5":"py-3")))));
const __el10=document.createElement("div");
__el10.className="flex items-baseline justify-between gap-3";
const __el11=document.createElement("span");
__el11.className="truncate font-medium";
const __txt12=document.createTextNode("");
__rt.effect(()=>{__txt12.data=__rt.str(__rt.pyKey(m.get(),"from"));});
__el11.appendChild(__txt12);
__el10.appendChild(__el11);
const __el13=document.createElement("span");
__rt.effect(()=>__rt.attr(__el13,"class",("text-[0.8em] "+__rt.str((dark.get()?"text-zinc-400":"text-zinc-500 dark:text-zinc-400")))));
const __txt14=document.createTextNode("");
__rt.effect(()=>{__txt14.data=__rt.str(__rt.pyKey(m.get(),"time"));});
__el13.appendChild(__txt14);
__el10.appendChild(__el13);
__el9.appendChild(__el10);
const __el15=document.createElement("p");
__rt.effect(()=>__rt.attr(__el15,"class",("truncate "+__rt.str((dark.get()?"text-zinc-400":"text-zinc-500 dark:text-zinc-400")))));
const __txt16=document.createTextNode("");
__rt.effect(()=>{__txt16.data=__rt.str(__rt.pyKey(m.get(),"subject"));});
__el15.appendChild(__txt16);
__el9.appendChild(__el15);
return __el9;
});
__el7.appendChild(__list8);
__el1.appendChild(__el7);
return __el1;
}
function Preferences(){
const kept=__rt.savedState("preferences",null);
const set_kept=(v)=>kept.set(v);
const prefs=__rt.computed(()=>clean(kept.get()));
const last=__rt.signal("");
const set_last=(v)=>last.set(v);
const changed=__rt.computed(()=>__rt.len(__rt.list(DEFAULTS).filter((name)=>(!__rt.eq(__rt.pyAt(prefs.get(),name),__rt.pyAt(DEFAULTS,name))))));
const note=__rt.computed(()=>$block1());
const saved=__rt.computed(()=>((kept.get()!==null)&&__rt.contains(LABELS,last.get())));
const saved_here=__rt.computed(()=>(saved.get()&&__rt.contains(APPEARANCE,last.get())));
function $block1(){
let note;
if((kept.get()===null)){
note=((last.get()==="reset")?"Back to the defaults.":"Using the defaults.");
}else if(__rt.contains(LABELS,last.get())){
note=(__rt.str(__rt.pyAt(LABELS,last.get()))+" saved: "+__rt.str(shown(last.get(),__rt.pyAt(prefs.get(),last.get())))+".");
}else{
note="Using your saved settings.";
}
return note;
}
function change(name,value){
set_kept(__rt.pyDictOf([prefs.get()],[name,value]));
set_last(name);
return null;
}
function reset(){
set_kept(null);
set_last("reset");
return null;
}
const __el1=document.createElement("div");
__el1.className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-[0_1px_2px_rgb(24_24_27/0.04),0_16px_40px_-12px_rgb(24_24_27/0.12)] ring-1 ring-zinc-950/[0.07] dark:ring-white/10";
const __el2=document.createElement("div");
__el2.className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-zinc-100 dark:border-zinc-800 px-5 py-5 sm:px-6";
const __el3=document.createElement("div");
__el3.className="min-w-0 flex-1";
const __el4=document.createElement("h1");
__el4.className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50";
const __txt5=document.createTextNode("Preferences");
__el4.appendChild(__txt5);
__el3.appendChild(__el4);
const __el6=document.createElement("p");
__el6.className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400";
__el6.setAttribute("role","status");
const __c7=Icon({name:()=>"check",size:()=>"sm"});
__el6.appendChild(__c7);
const __el8=document.createElement("span");
const __txt9=document.createTextNode("");
__rt.effect(()=>{__txt9.data=__rt.str(note.get());});
__el8.appendChild(__txt9);
__el6.appendChild(__el8);
__el3.appendChild(__el6);
__el2.appendChild(__el3);
const __c10=Button({label:()=>"Reset to defaults",on_click:reset,variant:()=>"secondary",size:()=>"sm",disabled:()=>(changed.get()===0)});
__el2.appendChild(__c10);
__el1.appendChild(__el2);
const __el11=document.createElement("div");
__el11.className="grid md:grid-cols-[minmax(0,1fr)_300px]";
const __el12=document.createElement("div");
const __c13=Section({title:()=>"Appearance",children:()=>{
const __frag14=document.createDocumentFragment();
const __c15=RadioGroup({options:()=>THEMES,value:()=>__rt.pyKey(prefs.get(),"theme"),on_change:(v)=>change("theme",v),label:()=>"Theme",variant:()=>"cards",columns:()=>2});
__frag14.appendChild(__c15);
const __c16=RadioGroup({options:()=>DENSITIES,value:()=>__rt.pyKey(prefs.get(),"density"),on_change:(v)=>change("density",v),label:()=>"Density",variant:()=>"cards",columns:()=>2});
__frag14.appendChild(__c16);
const __c17=Slider({value:()=>__rt.pyKey(prefs.get(),"text_size"),on_input:(v)=>change("text_size",__rt.pyInt(v)),label:()=>"Text size",min:()=>13,max:()=>17,step:()=>1,suffix:()=>" px"});
__frag14.appendChild(__c17);
return __frag14;
},saved:()=>saved_here.get()});
__el12.appendChild(__c13);
const __c18=Section({title:()=>"Calendar and mail",children:()=>{
const __frag19=document.createDocumentFragment();
const __el20=document.createElement("div");
__el20.className="grid gap-4 sm:grid-cols-2";
const __c21=Select({value:()=>__rt.pyKey(prefs.get(),"start_page"),options:()=>START_PAGES,on_change:(v)=>change("start_page",v),label:()=>"Start page"});
__el20.appendChild(__c21);
const __c22=Select({value:()=>__rt.pyKey(prefs.get(),"week_start"),options:()=>WEEK_STARTS,on_change:(v)=>change("week_start",v),label:()=>"Week starts on"});
__el20.appendChild(__c22);
__frag19.appendChild(__el20);
const __c23=Switch({checked:()=>__rt.pyKey(prefs.get(),"daily_summary"),on_change:(v)=>change("daily_summary",v),label:()=>"Daily summary",description:()=>"An email at 8:00 with what's due today."});
__frag19.appendChild(__c23);
const __c24=Switch({checked:()=>__rt.pyKey(prefs.get(),"sounds"),on_change:(v)=>change("sounds",v),label:()=>"Sounds",description:()=>"A soft chime when a message arrives."});
__frag19.appendChild(__c24);
return __frag19;
},saved:()=>(saved.get()&&(!saved_here.get()))});
__el12.appendChild(__c18);
__el11.appendChild(__el12);
const __el25=document.createElement("div");
__el25.className="border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/35 px-5 py-5 md:border-t-0 md:border-l sm:px-6";
const __el26=document.createElement("h2");
__el26.className="text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt27=document.createTextNode("Preview");
__el26.appendChild(__txt27);
__el25.appendChild(__el26);
const __el28=document.createElement("p");
__el28.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __txt29=document.createTextNode("How your inbox looks with these settings.");
__el28.appendChild(__txt29);
__el25.appendChild(__el28);
const __el30=document.createElement("div");
__el30.className="mt-4";
const __c31=Preview({prefs:()=>prefs.get()});
__el30.appendChild(__c31);
__el25.appendChild(__el30);
const __el32=document.createElement("h2");
__el32.className="mt-6 text-sm font-semibold text-zinc-950 dark:text-zinc-50";
const __txt33=document.createTextNode("Kept in this browser");
__el32.appendChild(__txt33);
__el25.appendChild(__el32);
const __el34=document.createElement("p");
__el34.className="mt-1 text-sm text-zinc-500 dark:text-zinc-400";
const __el35=document.createElement("span");
const __txt36=document.createTextNode("Under ");
__el35.appendChild(__txt36);
__el34.appendChild(__el35);
const __el37=document.createElement("span");
__el37.className="font-mono text-[13px] text-zinc-700 dark:text-zinc-300";
const __txt38=document.createTextNode("preferences");
__el37.appendChild(__txt38);
__el34.appendChild(__el37);
__el25.appendChild(__el34);
const __el39=document.createElement("div");
__el39.className="mt-3 overflow-x-auto rounded-lg bg-white dark:bg-zinc-900 px-3 py-2.5 font-mono text-xs leading-5 text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-950/10 dark:ring-white/[0.14]";
const __show40=__rt.when(()=>__rt.truthy(kept.get()),()=>{
const __el41=document.createElement("p");
__el41.className="whitespace-pre";
const __txt42=document.createTextNode("");
__rt.effect(()=>{__txt42.data=__rt.str(__rt.pyJsonDumps(kept.get(),false,true,true,2,null,false));});
__el41.appendChild(__txt42);
return __el41;
},()=>{
const __el43=document.createElement("p");
__el43.className="font-sans text-zinc-500 dark:text-zinc-400";
const __txt44=document.createTextNode("Nothing yet: change a setting.");
__el43.appendChild(__txt44);
return __el43;
});
__el39.appendChild(__show40);
__el25.appendChild(__el39);
__el11.appendChild(__el25);
__el1.appendChild(__el11);
return __el1;
}
return{DEFAULTS,THEMES,DENSITIES,START_PAGES,WEEK_STARTS,LABELS,APPEARANCE,MESSAGES,clean,shown,Section,Preview,Preferences};
})();
const __x_DEFAULTS=__m_app.DEFAULTS;
const __x_THEMES=__m_app.THEMES;
const __x_DENSITIES=__m_app.DENSITIES;
const __x_START_PAGES=__m_app.START_PAGES;
const __x_WEEK_STARTS=__m_app.WEEK_STARTS;
const __x_LABELS=__m_app.LABELS;
const __x_APPEARANCE=__m_app.APPEARANCE;
const __x_MESSAGES=__m_app.MESSAGES;
const __x_clean=__m_app.clean;
const __x_shown=__m_app.shown;
const __x_Section=__m_app.Section;
const __x_Preview=__m_app.Preview;
const __x_Preferences=__m_app.Preferences;
const __x_mount=__rt.mount;
const __x_signal=__rt.signal;
const __x_effect=__rt.effect;
export{__x_DEFAULTS as DEFAULTS,__x_THEMES as THEMES,__x_DENSITIES as DENSITIES,__x_START_PAGES as START_PAGES,__x_WEEK_STARTS as WEEK_STARTS,__x_LABELS as LABELS,__x_APPEARANCE as APPEARANCE,__x_MESSAGES as MESSAGES,__x_clean as clean,__x_shown as shown,__x_Section as Section,__x_Preview as Preview,__x_Preferences as Preferences,__x_mount as mount,__x_signal as signal,__x_effect as effect};
