import { gameOrigin } from './src/gameOrigin.ts'
import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

// The Basis WASM is unchanged. Replace only the Emscripten glue that
// constructs JS at runtime. Blob workers inherit the page's script-src.
// Refuse an upstream revision until the two call signatures are reviewed.
export function basisGlue() {
  const original = readFileSync(
    new URL('../../node_modules/three/examples/jsm/libs/basis/basis_transcoder.js', import.meta.url),
    'utf8',
  )
  if (
    createHash('sha256').update(original).digest('hex') !==
    '8478b5b6d6b74e7d3082b89f6417321d8d1dc0307f2b30d4484bb11b441696a1'
  )
    throw Error('Review Basis glue and update CSP adapter')
  const safe = original
    .replace(
      /function createJsInvoker\(.*?var __embind_register_class_constructor=/s,
      `
function craftInvokerFunction(humanName,types,classType,invoke,target){
 const start=types[1]!==null && classType!==null ? 1 : 2;
 const needsStack=usesDestructorStack(types);
 return createNamedFunction(humanName,function(...args){
   if(args.length!==types.length-2)throwBindingError('Incorrect argument count for '+humanName);
   const stack=needsStack ? [] : null, values=[];
   for(let i=start;i<types.length;i++)values.push(types[i].toWireType(stack,i===1?this:args[i-2]));
   const result=invoke(target,...values);
   if(stack)runDestructors(stack);
   else for(let i=start;i<types.length;i++){
     const release=types[i].destructorFunction;
     if(release!==null)release(values[i-start]);
   }
   if(types[0].name!=='void')return types[0].fromWireType(result);
 });
}
var __embind_register_class_constructor=`,
    )
    .replace(
      /var __emval_get_method_caller=.*?var __emval_get_module_property=/s,
      `
var __emval_get_method_caller=(count,pointer,kind)=>{
 const [ret,...types]=emval_lookupTypes(count,pointer);
 return emval_addMethodCaller((obj,func,destructorsRef,ptr)=>{
   const args=types.map(t=>{
     const value=t.readValueFromPointer(ptr);
     ptr+=t.argPackAdvance;
     return value;
   });
   const result=kind===1?Reflect.construct(func,args):func.apply(obj,args);
   if(!ret.isVoid)return emval_returnValue(ret,destructorsRef,result);
 });
};
var __emval_get_module_property=`,
    )
    .replace('return function(){return Function}()("return this")()', 'return self')
  if (safe.includes('newFunc(Function,') || safe.includes('return Function}'))
    throw Error('Dynamic Basis wrapper')
  return '/* Basis Universal, Apache-2.0. CROSSLINE CSP binding modification. */\n' + safe
}
export default defineConfig({
  envPrefix: 'VITE_GAME_SERVER_URL',
  plugins: [
    {
      name: 'crossline-public-origin',
      configResolved(config) {
        const target = config.env.VITE_GAME_SERVER_URL
        if (config.mode !== 'practice' && target) gameOrigin(target, 'http://localhost')
      },
    },
    {
      name: 'crossline-basis-bindings',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('/loaders/KTX2Loader.js')) return
        const load = 'jsContent = jsLoader.loadAsync( WASM_JS_URL );'
        if (!source.includes(load)) throw Error('Review updated KTX2 loader')
        return source
          .replace(/const WASM_JS_URL = .*?;\n/, '')
          .replace(load, () => 'jsContent = Promise.resolve(' + JSON.stringify(basisGlue()) + ');')
      },
    },
  ],
})
