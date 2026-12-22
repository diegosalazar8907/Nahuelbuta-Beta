// Esta demostración solamente procesa nóminas inventadas. El gestor descargable se usa aparte.
import {leerHojas,limpiarCurso,sugerirCurso,simple} from './local/modelo.mjs?v=09';
import {bibliotecaExcel,validarFilas} from './nomina-demo.mjs';
const canon=s=>simple(limpiarCurso(s));
const nombreValido=n=>{try{validarFilas([['nombre'],[n]]);return true}catch{return false}};
function cursoSeguro(c){
 const s=limpiarCurso(c);
 return /^[1-8]° (?:básico|medio)(?: (?:[A-Z]|Ayen|Paihu[eé]n))?$/i.test(s)?s:'';
}
export function prepararFicticios(lib,archivos){
 const alumnos=[],errores=[];
 for(const {bytes,nombre} of archivos){
  try{
   const hojas=leerHojas(lib,bytes,nombre);
   for(const h of hojas){
    if(h.oculta)continue;
    const cab=h.filas[h.cab]?.celdas.map(simple)||[];
    const n=cab.indexOf('nombre'),c=cab.indexOf('curso');
    if(n<0||cab.filter(Boolean).some(x=>!['nombre','curso'].includes(x))||cab.filter(Boolean).length!==(c<0?1:2)||h.cab!==0)throw Error('Cada hoja debe comenzar con Nombre y, opcionalmente, Curso. No incluyas identificadores ni contactos.');
    const sugerencia=c<0?cursoSeguro(sugerirCurso(h.titulo)||sugerirCurso(nombre)):'';
    for(const f of h.filas.slice(h.cab+1)){
     const nom=f.celdas[n]||'',grupo=cursoSeguro(c<0?sugerencia:f.celdas[c]);
     if(!nombreValido(nom)||!grupo||f.celdas.some((x,i)=>x&&i!==n&&i!==c))throw Error('Revisa la fila '+f.numero+'. Usa únicamente un curso y un nombre que comience por Estudiante ficticio.');
     alumnos.push({nombre:nom,curso:grupo});
    }
   }
  }catch(err){errores.push(nombre+' · '+err.message)}
 }
 if(!alumnos.length&&!errores.length)errores.push('No hay filas ficticias.');
 if(alumnos.length>500)errores.push('La demostración admite hasta 500 estudiantes por carga.');
 return {alumnos,errores};
}
export function planFicticio(alumnos,cursos,estudiantes){
 const porCurso=new Map(),vistos=new Map(),errores=[];
 for(const c of cursos){
  const k=canon(c.nombre);
  if(porCurso.has(k))porCurso.set(k,null);else porCurso.set(k,c)
 }
 for(const e of estudiantes){
  if(!vistos.has(e.cursoId))vistos.set(e.cursoId,new Set());
  vistos.get(e.cursoId).add(e.nombre.toLowerCase());
 }
 const grupos=new Map();
 let nuevas=0,repetidas=0;
 for(const a of alumnos){
  const k=canon(a.curso),prev=porCurso.get(k);
  if(prev===null){errores.push('Dos cursos existentes tienen el mismo nombre normalizado.');continue}
  if(!grupos.has(k))grupos.set(k,{nombre:prev?.nombre||a.curso,cursoId:prev?.id||null,nombres:[],repetidas:0,vistos:new Set(vistos.get(prev?.id)||[])});
  const g=grupos.get(k),n=a.nombre.toLowerCase();
  if(g.vistos.has(n)){g.repetidas++;repetidas++;continue}
  g.vistos.add(n);g.nombres.push(a.nombre);nuevas++;
 }
 return {grupos:[...grupos.values()],nuevas,repetidas,errores,cursosNuevos:[...grupos.values()].filter(x=>!x.cursoId&&x.nombres.length).length};
}
function letras(i){return String.fromCharCode(65+Math.floor(i/26))+String.fromCharCode(65+i%26)}
export function ejemploMasivo(){
 return Array.from({length:330},(_,i)=>({curso:['7° básico A','7° básico B','8° básico A','8° básico B','1° medio A','1° medio B','2° medio A','2° medio B','3° medio A','3° medio B','4° medio A','4° medio B'][i%12],nombre:'Estudiante ficticio Nómina '+letras(i)}));
}
export function conectarLotesDemo({esAdmin,cursos,estudiantes,guardar,hoy}){
 const $=id=>document.getElementById(id),crear=(t,p,v)=>{const e=document.createElement(t);if(v!=null)e.textContent=v;p.append(e);return e};
 let alumnos=null,version=0;
 const estado=$('estadoMasivoDemo');
 function limpiar(){version++;alumnos=null;$('vistaMasivoDemo').replaceChildren();$('confirmarMasivoDemo').disabled=true;estado.textContent='';$('archivoMasivoDemo').value=''}
 function dibujar(){
  const c=$('vistaMasivoDemo');c.replaceChildren();const q=planFicticio(alumnos,cursos,estudiantes);
  if(q.errores.length){estado.textContent=q.errores.join(' ');$('confirmarMasivoDemo').disabled=true;return}
  estado.textContent=q.cursosNuevos+' cursos por crear · '+q.nuevas+' matrículas nuevas · '+q.repetidas+' repetidas.';
  const wrap=crear('div',c);wrap.className='tabla-scroll';const t=crear('table',wrap),tr=crear('tr',crear('thead',t));
  for(const k of ['Curso','Crear','Nuevas','Repetidas'])crear('th',tr,k);
  for(const g of q.grupos){const fila=crear('tr',t);for(const v of [g.nombre,g.cursoId?'No':'Sí',g.nombres.length,g.repetidas])crear('td',fila,String(v))}
  $('confirmarMasivoDemo').disabled=!q.nuevas;
  return q;
 }
 $('ejemploMasivoDemo').onclick=()=>{if(!esAdmin())return;limpiar();alumnos=ejemploMasivo();dibujar()};
 $('descargarMasivoDemo').onclick=async()=>{
  if(!esAdmin())return;
  try{
   const X=await bibliotecaExcel(),libro=X.utils.book_new(),filas=ejemploMasivo();
   for(const nivel of ['7° básico','8° básico','1° medio','2° medio','3° medio','4° medio']){
    const datos=filas.filter(a=>a.curso.startsWith(nivel));
    X.utils.book_append_sheet(libro,X.utils.aoa_to_sheet([['Curso','Nombre'],...datos.map(a=>[a.curso,a.nombre])]),nivel);
   }
   X.writeFile(libro,'Nomina_ficticia_330.xlsx');
  }catch(err){estado.textContent=err.message}
 };
 $('archivoMasivoDemo').onchange=async()=>{
  if(!esAdmin())return;
  const archivos=[...$('archivoMasivoDemo').files];
  limpiar();const v=version;
  if(!archivos.length)return;
  if(archivos.length>20||archivos.reduce((n,f)=>n+f.size,0)>3*1024*1024){estado.textContent='Selecciona hasta 20 archivos ficticios y 3 MB en total.';return}
  estado.textContent='Leyendo la nómina en este navegador…';
  try{
   const X=await bibliotecaExcel();
   const datos=await Promise.all(archivos.map(async f=>({nombre:f.name,bytes:new Uint8Array(await f.arrayBuffer())})));
   if(v!==version||!esAdmin())return;
   const p=prepararFicticios(X,datos);
   if(p.errores.length){estado.textContent=p.errores.join('\n');return}
   alumnos=p.alumnos;dibujar();
  }catch(err){if(v===version)estado.textContent=err.message}
 };
 $('confirmarMasivoDemo').onclick=()=>{
  if(!esAdmin()||!alumnos)return;
  const q=dibujar();
  if(!q?.nuevas||!confirm('¿Crear '+q.cursosNuevos+' cursos y agregar '+q.nuevas+' estudiantes ficticios a esta demostración?'))return;
  for(const g of q.grupos){
   if(!g.nombres.length)continue;
   const id=g.cursoId||crypto.randomUUID();
   if(!g.cursoId)cursos.push({id,nombre:g.nombre});
   for(const nombre of g.nombres)estudiantes.push({id:crypto.randomUUID(),nombre,cursoId:id,fechaMatricula:hoy()});
  }
  limpiar();guardar();estado.textContent=q.nuevas+' estudiantes ficticios guardados en '+q.grupos.length+' cursos. Puedes asignarlos a funcionarios.';
 };
 return limpiar;
}
