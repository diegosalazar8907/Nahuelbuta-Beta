// Une los mismos recursos para la edición descargable y las pruebas locales.
async function huella(bytes){
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return {hex:[...hash].map(b=>b.toString(16).padStart(2,'0')).join(''),base64:btoa(String.fromCharCode(...hash))};
}
export async function armarLocal(leer){
 const rutas=['local/interfaz.html','local/cursos.css','local/modelo.mjs','local/respaldo.mjs','local/interaccion.js','local/LICENSE-SheetJS.txt','../vendor/xlsx.full.min.js','local/plantilla.txt'];
 const [html,css,modelo,backup,app,licencia,lib,plantilla]=await Promise.all(rutas.map(leer));
 const enc=new TextEncoder();
 if((await huella(enc.encode(lib))).hex!=='cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41')throw Error('No se pudo verificar la versión del lector Excel.');
 const js="(function(){'use strict';\n"+[modelo,backup,app.replace('%%PLANTILLA%%',()=>plantilla.trim())].join('\n').replace(/^export /gm,'')+'\n})();';
 const scripts=[lib,js].map(s=>s.replace(/\r\n?/g,'\n'));
 const hashes=await Promise.all(scripts.map(async s=>"'sha256-"+(await huella(enc.encode(s))).base64+"'"));
 return html.replace('%%HASHES%%',()=>hashes.join(' ')).replace('%%CSS%%',()=>css)
   .replace('%%LICENSE%%',()=>licencia.replace(/</g,'&lt;'))
   .replace('%%APP%%',()=>scripts[1]).replace('%%SHEETJS%%',()=>scripts[0]);
}
export async function descargarGestor(){
 const html=await armarLocal(async path=>{
  const r=await fetch(new URL(path,import.meta.url),{credentials:'omit',cache:'no-cache'});
  if(!r.ok)throw Error('La descarga requiere conexión. Inténtalo nuevamente.');
  return r.text()
 });
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 a.download='Nahuelbuta_Cursos_2027.html';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
