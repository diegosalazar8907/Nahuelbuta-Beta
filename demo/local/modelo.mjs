// Funciones puras del organizador de cursos. No almacenan ni transmiten datos.
export const campos = [
 ['nombre','Nombre o nombres'],['paterno','Primer apellido'],['materno','Segundo apellido'],
 ['rut','RUN o RUT'],['dv','Dígito verificador'],['curso','Curso o grado'],['letra','Letra o sección'],
 ['apoderado','Apoderado/a'],['telefono','Teléfono de contacto'],['correo','Correo de contacto']
];
const alias={
 nombre:['nombre completo','nombre estudiante','nombre del estudiante','nombre alumno','nombre del alumno','nombre completo estudiante','nombre completo del estudiante','nombre completo alumno','nombre completo del alumno','nombre y apellidos','nombres y apellidos','apellidos y nombres','estudiante','alumno','alumno a','alumna','apellidos nombres','nombres alumno','nombres del alumno','nombres estudiante','nombres del estudiante','nombres','nombre','nom alumno','nombre s','nombre s alumno','nombre s estudiante','nombre s del estudiante','nombres y apellidos del estudiante','nombre y apellido','apellidos y nombre','nombre s y apellidos'],
 paterno:['apellido paterno','apellido paterno alumno','apellido paterno estudiante','primer apellido','1er apellido','apellido 1','apellido paterno del alumno','apellido paterno del estudiante','paterno','apellidos','apellido','ap paterno','ape paterno','apellidos estudiante'],
 materno:['apellido materno','apellido materno alumno','apellido materno estudiante','segundo apellido','2do apellido','apellido 2','apellido materno del alumno','apellido materno del estudiante','materno','ap materno','ape materno'],
 rut:['run estudiante','run del estudiante','rut estudiante','rut del estudiante','rut del alumno','rut alumno','run del alumno','run alumno','rut completo','run completo','run dv','rut dv','run','rut','rut sin dv','run sin dv','r u t','r u n','rut alumnos','run alumnos','run ipe','rut ipe'],
 dv:['dv','d v','digito verificador','dv alumno','dv estudiante','digito','dig ver','digito verificador alumno','dv run'],
 curso:['curso','nombre curso','nombre del curso','curso actual','curso 2027','curso matricula','curso alumno','nivel curso','grado','grado curso','nivel','nivel escolar','curso y letra'],
 letra:['letra','letra curso','letra del curso','seccion','paralelo','division','grupo curso'],
 apoderado:['apoderado','apoderado a','nombre apoderado','nombre del apoderado','apoderado titular','nombre apoderado titular','nombre completo apoderado','apoderada','nombre apoderada'],
 telefono:['telefono apoderado','celular apoderado','fono apoderado','telefono del apoderado','telefono contacto','telefono de contacto','celular','telefono','fono','movil','fono contacto'],
 correo:['correo apoderado','correo del apoderado','mail apoderado','correo electronico apoderado','email apoderado','e mail apoderado','correo electronico','correo','email','e mail','mail','correo de contacto']
};
export const limpio=v=>String(v??'').replace(/\s+/g,' ').trim();
export const simple=v=>limpio(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const nombreClave=v=>limpio(v).normalize('NFC').toLocaleLowerCase('es');
export function rutValido(v){
 const s=limpio(v).replace(/[.\s-]/g,'').toUpperCase();
 if(!/^\d{1,8}[\dK]$/.test(s))return '';
 const n=String(Number(s.slice(0,-1)));
 if(n==='0')return '';
 let suma=0,f=2;
 for(let i=n.length-1;i>=0;i--){suma+=Number(n[i])*f;f=f===7?2:f+1}
 const r=11-suma%11,ver=r===11?'0':r===10?'K':String(r);
 return ver===s.at(-1)?n+'-'+ver:'';
}
export function detectar(fila){
 const normalizada=fila.map(x=>simple(x).replace(/^curso 20[0-9]{2}$/,'curso'));
 const mapa={};
 for(const [k] of campos){
  mapa[k]=-1;
  for(const a of alias[k]){
   const idx=normalizada.indexOf(a);
   if(idx!==-1){mapa[k]=idx;break}
  }
 }
 return mapa;
}
export function encabezado(filas){
 let linea=-1,max=0;
 filas.slice(0,45).forEach((f,i)=>{
  const m=detectar(f.celdas);
  const score=Object.values(m).filter(x=>x!==-1).length+(m.nombre!==-1?4:0);
  if(score>max && score>=2){linea=i;max=score}
 });
 return linea;
}
const nivelesEscritos={primero:1,segundo:2,tercero:3,cuarto:4,quinto:5,sexto:6,septimo:7,octavo:8,i:1,ii:2,iii:3,iv:4};
function nivelEnNumeros(v){
 return limpio(v).replace(/^(primero|segundo|tercero|cuarto|quinto|sexto|s[eé]ptimo|octavo|iv|iii|ii|i)(?=\s|[º°]|$)/i,x=>String(nivelesEscritos[simple(x)]));
}
export function sugerirCurso(valor){
 const s=nivelEnNumeros(valor).replace(/\.(xls[x]?|csv)$/i,'').replace(/[_]+/g,' ');
 const m=s.match(/(?:^|\s)([1-8])\s*(?:[º°ª]|ro|do|to|mo|vo|ero|er)?\s*(b[aá]sico|media|medio|basica|básica)?\s*[- ]?\s*([a-z]|ayen|paihu[eé]n)?$/i);
 if(!m||(!m[2]&&!m[3]&&s!==m[1]))return '';
 return limpiarCurso(m[1]+(m[2]?' '+m[2]:'')+(m[3]?' '+m[3]:''));
}
export function limpiarCurso(v,letra=''){
 const curso=nivelEnNumeros(v), suf=limpio(letra);
 if(!curso)return '';
 const c=suf&&simple(curso).split(' ').at(-1)!==simple(suf)&&!(/^\d[°º]?[a-z]$/i.test(curso)&&simple(curso.at(-1))===simple(suf))?curso+' '+suf:curso;
 const texto=c.replace(/^([1-4])\s*[°º]?\s*m\s*[- ]?\s*([A-Z])$/i,'$1 medio $2')
  .replace(/^([5-8])\s*[°º]?\s*b\s*[- ]?\s*([A-Z])$/i,'$1 básico $2');
 const partes=texto.match(/^([1-8])\s*(?:[º°ª]|ro|do|to|mo|vo|ero|er)?\s*(b[aá]sic[ao]|medi[ao])?\s*[- ]?\s*([a-z]|ayen|paihu[eé]n)?$/i);
 if(!partes)return c;
 const nivel=partes[2]?(/^m/i.test(partes[2])?'medio':'básico'):Number(partes[1])>=5?'básico':'medio';
 const seccion=partes[3]?partes[3].length===1?partes[3].toUpperCase():partes[3][0].toUpperCase()+partes[3].slice(1).toLowerCase():'';
 return partes[1]+'° '+nivel+(seccion?' '+seccion:'');
}
export function leerHojas(X,bytes,archivo){
 if(!/\.(xlsx|xls|csv)$/i.test(archivo))throw Error('Elige un archivo Excel .xlsx, .xls o .csv.');
 if(!bytes.length||bytes.length>12*1024*1024)throw Error('Cada archivo debe tener contenido y pesar hasta 12 MB.');
 const csv=/\.csv$/i.test(archivo);
 let fuente=bytes;
 if(csv){
  try{fuente=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{fuente=new TextDecoder('windows-1252').decode(bytes)}
  if(fuente.includes('\0'))throw Error('Guarda el CSV con codificación UTF-8.');
 }else if(!((bytes[0]===80&&bytes[1]===75)||(bytes[0]===208&&bytes[1]===207)))throw Error('El formato no coincide con el archivo. Guarda una copia como .xlsx.');
 const libro=X.read(fuente,{type:csv?'string':'array',cellHTML:false,cellFormula:true,cellText:false,bookVBA:false,raw:true,sheetRows:10002});
 const hojas=[];
 for(const [indice,titulo] of libro.SheetNames.entries()){
  const ws=libro.Sheets[titulo];
  if(!ws?.['!ref'])continue;
  if(ws['!fullref']&&X.utils.decode_range(ws['!fullref']).e.r>=10002)throw Error('La hoja supera las 10.000 filas. Divide el archivo antes de importarlo.');
  const filasPorNumero=new Map();
  let maxCol=0;
  for(const k of Object.keys(ws)){
   if(!/^[A-Z]+\d+$/.test(k))continue;
   const c=ws[k];if(!c)continue;
   const texto=c.t==='e'||(c.f&&c.v==null)?'#ERROR DE CELDA':limpio(c.v);
   if(!texto)continue;
   const {r,c:idx}=X.utils.decode_cell(k);
   if(idx>=256||r>=10002)throw Error('La hoja tiene datos fuera de las primeras 256 columnas o 10.000 filas.');
   if(!filasPorNumero.has(r))filasPorNumero.set(r,[]);
   filasPorNumero.get(r)[idx]=texto;
   maxCol=Math.max(maxCol,idx);
  }
  const filas=[...filasPorNumero].sort(([a],[b])=>a-b).map(([r,v])=>({numero:r+1,celdas:Array.from({length:maxCol+1},(_,i)=>v[i]||'')}));
  if(!filas.length)continue;
  const cab=encabezado(filas),mapa=detectar(filas[cab]?.celdas||[]);
  if(cab===-1&&maxCol===0)mapa.nombre=0;
  const oculta=Boolean(libro.Workbook?.Sheets?.[indice]?.Hidden);
  const sugerencia=sugerirCurso(titulo)||sugerirCurso(archivo);
  const activa=!oculta&&(mapa.nombre>=0||libro.SheetNames.length===1);
  hojas.push({titulo,archivo,filas,cab,mapa,oculta,activa,curso:mapa.curso<0?sugerencia:'',cambios:new Map(),omitidas:new Set()});
 }
 if(!hojas.length)throw Error('No se encontraron hojas con datos.');
 return hojas;
}
export function extraer(hojas,periodo){
 const candidatos=[],avisos=[];
 for(const h of hojas.filter(h=>h.activa)){
  const m=h.mapa,fuente=h.archivo+' · '+h.titulo;
  const elegidas=Object.values(m).filter(v=>v>=0);
  if(m.nombre<0||new Set(elegidas).size!==elegidas.length||m.dv>=0&&m.rut<0||(!limpio(h.curso)&&m.curso<0)){
   avisos.push(fuente+' — '+(m.nombre<0?'elige la columna de nombres.':new Set(elegidas).size!==elegidas.length?'hay una columna asignada a dos campos.':m.dv>=0&&m.rut<0?'elige el RUN asociado al dígito verificador.':'indica el curso o elige su columna.'));
   continue;
  }
  for(const fila of h.filas.slice(h.cab+1)){
   const leer=k=>fila.celdas[m[k]]||'';
   const valores=Object.keys(m).map(leer);
   if(!valores.some(Boolean))continue;
   const rut=leer('rut'),dv=leer('dv');
   const nombre=[leer('nombre'),leer('paterno'),leer('materno')].filter(Boolean).join(' ');
   const datos={periodo,nombre:leer('nombre')?nombre:'',rut:rut&&dv?(rutValido(rut)&&rutValido(rut).endsWith('-'+dv.toUpperCase())&&rut.includes('-')?rut:rut+'-'+dv):rut,
    curso:limpio(h.curso)||limpiarCurso(leer('curso'),leer('letra')),apoderado:leer('apoderado'),telefono:leer('telefono'),correo:leer('correo')};
   const editado=h.cambios.get(fila.numero);
   const incompleto=m.rut>=0&&/sin dv$/.test(simple(h.filas[h.cab]?.celdas[m.rut]));
   const problema=!editado&&((!rut&&dv)||(rut&&(m.dv>=0||incompleto)&&!dv&&!rut.includes('-')))?'Revisa el RUN y su dígito verificador.':'';
   candidatos.push({h,numero:fila.numero,datos:{...datos,...editado,periodo},omitir:h.omitidas.has(fila.numero),problema});
  }
 }
 return {candidatos,avisos};
}
const claves=['nombre','rut','curso','apoderado','telefono','correo'];
export function validarAlumno(d){
 if(!Number.isInteger(d.periodo)||d.periodo<2000||d.periodo>2100)return 'Revisa el año escolar.';
 if(!d.nombre||d.nombre.length>200||!/\p{L}/u.test(d.nombre))return 'Falta un nombre válido.';
 if(!d.curso||!simple(d.curso)||d.curso.length>60)return 'Indica el curso.';
 if(d.rut&&!rutValido(d.rut))return 'El RUN no coincide con su dígito verificador.';
 if(d.correo&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo))return 'Revisa el correo de contacto.';
 if(claves.some(k=>typeof d[k]!=='string'||d[k].length>220||d[k].includes('#ERROR DE CELDA')))return 'Revisa la celda o su fórmula.';
 return '';
}
function normal(d){
 const datos={periodo:d.periodo};
 for(const k of claves)datos[k]=limpio(d[k]);
 datos.rut=rutValido(datos.rut)||datos.rut;
 datos.curso=limpiarCurso(datos.curso);
 return datos;
}
const porRut=d=>d.periodo+'|'+d.rut;
const porNombre=d=>d.periodo+'|'+simple(d.curso)+'|'+nombreClave(d.nombre);
const iguales=(a,b)=>claves.every(k=>nombreClave(a[k])===nombreClave(b[k]));
export function planificar(hojas,periodo,actuales){
 const {candidatos,avisos}=extraer(hojas,periodo);
 const ruts=new Map(),nombres=new Map(),vistosRut=new Map(),vistosNombre=new Map();
 for(const a of actuales){
  if(a.rut)ruts.set(porRut(a),a);
  const k=porNombre(a);
  if(!nombres.has(k))nombres.set(k,[]);
  nombres.get(k).push(a);
 }
 const filas=candidatos.map(c=>{
  const d=normal(c.datos);
  const f={...c,datos:d,tipo:'nueva',motivo:''};
  function marcar(tipo,motivo){return Object.assign(f,{tipo,motivo})}
  if(c.omitir)return marcar('omitida','Excluida por ti.');
  const error=c.problema||validarAlumno(d);
  if(error)return marcar('error',error);
  const rk=porRut(d),nk=porNombre(d);
  const anterior=(d.rut&&vistosRut.get(rk))||vistosNombre.get(nk)?.find(v=>!d.rut||!v.datos.rut);
  if(anterior){
   if(iguales(anterior.datos,d)&&d.rut)return marcar('repetida','Misma fila y RUN. Se incluye una sola vez.');
   const mensaje=d.rut&&anterior.datos.rut?'El mismo RUN aparece con datos distintos.':'Coinciden nombre y curso. Agrega el RUN o excluye una fila.';
   anterior.tipo='error';anterior.motivo=mensaje;
   return marcar('error',mensaje);
  }
  if(d.rut)vistosRut.set(rk,f);
  if(!vistosNombre.has(nk))vistosNombre.set(nk,[]);
  vistosNombre.get(nk).push(f);
  const prev=d.rut?ruts.get(rk):null;
  const ns=nombres.get(nk)||[];
  if(prev&&simple(prev.curso)!==simple(d.curso))return marcar('error','Ya figura en '+prev.curso+' este año. Revisa el curso antes de continuar.');
  if(!prev&&ns.some(a=>!a.rut||!d.rut)){
   if(!d.rut&&ns.length===1&&iguales(d,ns[0]))return marcar('repetida','Mismo nombre y curso sin RUN. Se conserva el registro anterior.');
   return marcar('error','Coincide con un registro sin identificación suficiente. Revisa la matrícula existente.');
  }
  if(prev){
   const unido={...prev,...d,curso:prev.curso};
   for(const k of ['apoderado','telefono','correo'])if(!d[k])unido[k]=prev[k];
   f.prev=prev;f.final=unido;
   if(iguales(unido,prev))return marcar('repetida','Los datos ya están guardados.');
   return marcar('cambio','Se actualizará '+claves.filter(k=>nombreClave(unido[k])!==nombreClave(prev[k])).join(', ')+'.');
  }
  if(!d.rut)f.motivo='Sin RUN. Se comprobará el nombre dentro del curso.';
  return f;
 });
 const contar=tipo=>filas.filter(f=>f.tipo===tipo).length;
 const nuevas=contar('nueva'),cambios=contar('cambio'),errores=contar('error'),omitidas=contar('omitida'),repetidas=contar('repetida');
 const cursos=new Set(filas.filter(f=>['nueva','cambio'].includes(f.tipo)).map(f=>simple(f.datos.curso)));
 const sinRut=filas.filter(f=>f.tipo==='nueva'&&!f.datos.rut).length;
 if(!Number.isInteger(periodo)||periodo<2000||periodo>2100)avisos.push('Indica un año escolar válido.');
 if(filas.length>10000||actuales.length+nuevas>20000)avisos.push('Divide la carga en grupos de hasta 10.000 filas. El proyecto admite 20.000 matrículas.');
 return {filas,avisos,nuevas,cambios,errores,omitidas,repetidas,cursos:cursos.size,sinRut,aplicable:!avisos.length&&!errores&&nuevas+cambios>0};
}
export function aplicar(estado,plan,crearId){
 if(!plan.aplicable)throw Error('Revisa la selección antes de importar.');
 const indice=new Map(estado.map(a=>[a.id,a]));
 const cursos=new Map(estado.map(a=>[a.periodo+'|'+simple(a.curso),a.curso]));
 for(const f of plan.filas){
  if(f.tipo==='cambio')indice.set(f.prev.id,f.final);
  if(f.tipo==='nueva'){
   const a={...f.datos,id:crearId()};
   const k=a.periodo+'|'+simple(a.curso);
   if(!cursos.has(k))cursos.set(k,a.curso);
   a.curso=cursos.get(k);indice.set(a.id,a);
  }
 }
 return [...indice.values()];
}
export function validarEstado(datos){
 if(!Array.isArray(datos)||datos.length>20000)throw Error('No se puede recuperar esta nómina.');
 const ids=new Set(),ruts=new Set();
 return datos.map(raw=>{
  const a=normal(raw);
  if(typeof raw.id!=='string'||!/^[a-zA-Z0-9-]{5,80}$/.test(raw.id)||ids.has(raw.id)||validarAlumno(a)||a.rut&&ruts.has(porRut(a)))throw Error('El respaldo contiene filas inconsistentes.');
  ids.add(raw.id);if(a.rut)ruts.add(porRut(a));
  return {...a,id:raw.id};
 });
}
