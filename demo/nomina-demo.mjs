// Datos ficticios solamente. No se transmiten archivos.
export function validarFilas(filas){
 if(!Array.isArray(filas)||!filas.length)throw Error('Archivo vacío.');
 const cab=filas[0].map(v=>String(v??'').replace(/^\uFEFF/,'').trim().toLowerCase());
 if(cab[0]!=='nombre'||cab.some((v,i)=>i>0&&v))throw Error('La primera fila debe contener únicamente nombre.');
 const nombres=[];
 for(let i=1;i<filas.length;i++){
  const row=filas[i];if(!row.some(v=>String(v??'').trim()))continue;
  const nombre=String(row[0]??'').trim();
  if(!nombre||nombre.length>100||!/^estudiante ficticio\b/i.test(nombre)||/[;,\t"@0-9]/.test(nombre)||row.some((v,j)=>j>0&&String(v??'').trim()))throw Error('Fila '+(i+1)+': use Estudiante ficticio seguido de un nombre inventado, sin otras columnas.');
  nombres.push(nombre);
 }
 if(!nombres.length||nombres.length>100)throw Error('Se permiten entre 1 y 100 filas ficticias.');
 return nombres;
}
let carga;
export function bibliotecaExcel(){
 if(globalThis.XLSX)return Promise.resolve(globalThis.XLSX);
 if(!carga)carga=new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=new URL('../vendor/xlsx.full.min.js',import.meta.url).href;el.onload=()=>globalThis.XLSX?resolve(globalThis.XLSX):reject(Error('No se pudo iniciar el lector Excel.'));el.onerror=()=>reject(Error('Lector Excel no disponible en esta publicación. Use CSV.'));document.head.append(el)}).catch(e=>{carga=null;throw e});
 return carga;
}
export async function leerNomina(file){
 if(!file||file.size>500000)throw Error('Seleccione un archivo de máximo 500 KB.');
 if(/\.csv$/i.test(file.name))return validarFilas((await file.text()).split(/\r?\n/).map(s=>[s.trim()]));
 if(!/\.xlsx$/i.test(file.name))throw Error('Formato permitido: CSV o XLSX.');
 const X=await bibliotecaExcel(),book=X.read(await file.arrayBuffer(),{type:'array',sheetRows:102});
 if(book.SheetNames.length!==1)throw Error('Use un archivo con una sola hoja.');
 const sheet=book.Sheets[book.SheetNames[0]],range=sheet['!fullref']||sheet['!ref'];
 if(!range)throw Error('Hoja vacía.');
 const bounds=X.utils.decode_range(range);
 if(bounds.e.r>100||bounds.e.c>0||bounds.s.r!==0||bounds.s.c!==0)throw Error('Use solamente la columna A, hasta 100 estudiantes.');
 for(const k of Object.keys(sheet))if(sheet[k]?.f)throw Error('No se admiten fórmulas.');
 return validarFilas(X.utils.sheet_to_json(sheet,{header:1,defval:'',blankrows:true}));
}
