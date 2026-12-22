// El organizador se abre como archivo local. Los datos existen solo en memoria.
if(location.protocol==='file:' && globalThis.XLSX){
 const $=id=>document.getElementById(id);
 const el=(tag,padre,t,clase)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(clase)n.className=clase;padre.append(n);return n};
 function boton(p,t,fn,clase='borde'){const b=el('button',p,t,clase);b.type='button';b.onclick=fn;return b}
 function opcion(p,t,v){const o=el('option',p,t);o.value=v;return o}
 function entrada(p,t,tipo='text',v=''){
  const l=el('label',p,t),i=el(tipo==='select'?'select':tipo==='textarea'?'textarea':'input',l);
  if(i.tagName==='INPUT')i.type=tipo;
  i.value=v;i.autocomplete='off';i.spellcheck=false;return i;
 }
 function mensaje(t='',nivel=''){const m=$('mensaje');m.textContent=t;m.className='aviso '+nivel;m.hidden=!t;if(t)m.scrollIntoView({block:'nearest'})}
 const toast=(p,t,color)=>el('p',p,t,'aviso '+(color||''));
 const inicio=()=>window.scrollTo(0,0);
 const anio=()=>Number($('periodo').value);
 const valido=()=>Number.isInteger(anio())&&anio()>=2000&&anio()<=2100;
 const fecha=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const crearId=()=>crypto.randomUUID();
 const orden=(a,b)=>a.localeCompare(b,'es',{numeric:true,sensitivity:'base'});
 const mascarar=(rut,mostrar)=>rut?(mostrar?rut:'••••'+rut.slice(-5)):'Sin RUN';
 let matriculas=[],hojas=[],plan=null,anterior=null,sucio=false,ocupado=false,abierto='importar';
 let paginaCarga=0,paginaLista=0;
 const camposEditar=[['curso','Curso'],['rut','RUN con dígito'],['nombre','Nombre completo'],['apoderado','Apoderado/a'],['telefono','Teléfono de contacto'],['correo','Correo de contacto']];
 const porPeriodo=()=>matriculas.filter(d=>d.periodo===anio());
 function situacion(){
  $('guardar').disabled=!matriculas.length||ocupado;
  $('deshacer').hidden=!anterior;
  $('situacion').classList.toggle('sucio',sucio||hojas.length>0);
  $('textoEstado').textContent=hojas.length?'Hay una selección por confirmar. El respaldo solo incluye matrículas ya confirmadas.':sucio?'Hay cambios sin respaldar. Guarda el archivo protegido antes de cerrar.':matriculas.length?'Esta sesión reúne '+matriculas.length+' matrículas entre todos los años. Conserva el archivo .nhb para volver a abrirlas.':'Los datos se mantienen en esta ventana. Guarda un respaldo antes de cerrarla.';
  $('totalCursos').textContent=new Set(porPeriodo().map(x=>x.curso)).size;
 }
 function pestaña(id){
  abierto=id;
  for(const k of ['importar','cursos']){
   $(k).hidden=id!==k;
   $('tab'+k[0].toUpperCase()+k.slice(1)).setAttribute('aria-current',k===id?'page':'false');
  }
  if(id==='cursos')listar();else dibujarHojas();
  situacion();inicio();
 }
 function descargar(blob,nombre){
  const link=el('a',document.body);const u=URL.createObjectURL(blob);
  link.href=u;link.download=nombre;link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
 }
 function dialogo(titulo,accion,contenido,aceptar){
  const d=$('dialogo'),c=$('cuerpoDlg'),b=$('aceptar');
  $('tituloDlg').textContent=titulo;$('errorDlg').textContent='';c.replaceChildren();
  b.hidden=!accion;b.disabled=false;b.textContent=accion||'';
  $('cancelar').textContent=accion?'Cancelar':'Cerrar';
  $('cerrar').onclick=$('cancelar').onclick=()=>{if(!b.disabled)d.close()};
  d.oncancel=e=>{if(b.disabled)e.preventDefault()};
  d.onclose=()=>{if(!d.open){c.replaceChildren();$('formDlg').onsubmit=null}};
  const controles=contenido(c);
  $('formDlg').onsubmit=async e=>{
   e.preventDefault();if(!accion||b.disabled)return;
   b.disabled=true;b.textContent='Procesando…';$('errorDlg').textContent='';
   try{
    const siguiente=await aceptar(controles);
    d.close();
    if(typeof siguiente==='function')setTimeout(siguiente,30);
   }catch(err){$('errorDlg').textContent=err.message||'No se pudo completar la operación.'}
   finally{b.disabled=false;b.textContent=accion}
  };
  d.showModal();
 }
 function actualizar(nuevos){
  anterior={matriculas,periodo:anio(),sucio};
  matriculas=nuevos;sucio=true;situacion();
 }
 function cargarHojas(lista,agregar=true){
  if(!lista.length)return;
  if(!agregar)hojas=[];
  hojas.push(...lista);
  $('filtrar').value='';$('buscarFila').value='';paginaCarga=0;
  pestaña('importar');
 }
 async function leerArchivos(files){
  if(ocupado||!files.length)return;
  ocupado=true;mensaje('Leyendo las planillas en este equipo…');
  const nuevas=[],fallos=[];
  try{
   if(files.length>40||files.reduce((s,f)=>s+f.size,0)>48*1024*1024)throw Error('Divide la carga en grupos de hasta 40 archivos y 48 MB en total.');
   for(const archivo of files){
    if(archivo.size>12*1024*1024){fallos.push(archivo.name+' supera 12 MB.');continue}
    try{
     const b=new Uint8Array(await archivo.arrayBuffer());
     nuevas.push(...leerHojas(XLSX,b,archivo.name));
    }catch(err){
     const causa=/^(Elige|Cada archivo|La hoja|No se encontraron|Guarda el CSV|El formato)/.test(err.message)?err.message:'Usa una copia .xlsx sin contraseña, con los datos como valores.';
     fallos.push(archivo.name+' — '+causa)
    }
   }
   if(hojas.length+nuevas.length>100)throw Error('Divide la carga en lotes de hasta 100 hojas.');
   cargarHojas(nuevas);
   mensaje(fallos.length?'Archivos que no se incorporaron a la revisión\n'+fallos.join('\n'):'', 'error');
  }catch(err){mensaje(err.message,'error')}
  finally{ocupado=false;$('archivos').value='';situacion()}
 }
 function restablecer(h,fn){
  if((h.cambios.size||h.omitidas.size)&&!confirm('Se reiniciarán las correcciones y exclusiones de esta hoja. ¿Continuar?')){dibujarHojas();return}
  h.cambios.clear();h.omitidas.clear();fn();paginaCarga=0;dibujarHojas()
 }
 function dibujarHojas(){
  $('inicio').hidden=!!hojas.length;$('revision').hidden=!hojas.length;
  $('hojas').replaceChildren();situacion();
  if(!hojas.length){plan=null;return}
  $('contadorHojas').textContent=hojas.filter(h=>h.activa).length+' de '+hojas.length+' hojas seleccionadas';
  for(const [i,h] of hojas.entries()){
   const panel=el('div',$('hojas'),null,'hoja'+(h.activa?'':' inactiva'));
   const row=el('div',panel,null,'resumenHoja');
   const l=el('label',row,null,'check'),check=el('input',l);check.type='checkbox';check.checked=h.activa;
   const ref=el('span',l,h.titulo+(h.oculta?' (oculta)':''));el('small',ref,h.archivo);
   check.onchange=()=>{h.activa=check.checked;paginaCarga=0;dibujarHojas()};
   if(!h.activa)continue;
   const cab=entrada(row,'Encabezados','select');
   opcion(cab,'Sin encabezado',-1);
   h.filas.slice(0,Math.max(50,h.cab+1)).forEach((r,j)=>opcion(cab,'Fila '+r.numero+' · '+r.celdas.filter(Boolean).slice(0,3).join(' / ').slice(0,60),j));
   cab.value=h.cab;
   cab.onchange=()=>restablecer(h,()=>{h.cab=Number(cab.value);h.mapa=detectar(h.filas[h.cab]?.celdas||[])});
   const grupo=entrada(row,'Curso para toda esta hoja','text',h.curso);
   grupo.maxLength=60;grupo.placeholder=h.mapa.curso>=0?'Según columna de curso':'Ej. 7° básico A';grupo.dataset.hoja=i;
   grupo.onchange=()=>{
    const cambio=()=>{h.curso=limpio(grupo.value);paginaCarga=0;revisar()};
    if(h.cambios.size||h.omitidas.size)restablecer(h,cambio);else cambio()
   };
   const info=el('details',panel);
   info.open=h.desplegada??(h.mapa.nombre<0||hojas.length===1);
   info.ontoggle=()=>{h.desplegada=info.open};
   const titulo=el('summary',info);
   const mapa=el('div',info,null,'mapa');
   const textoMapa=()=>{titulo.textContent='Revisar columnas · '+Object.values(h.mapa).filter(k=>k!==-1).length+' identificadas'};
   textoMapa();
   for(const [k,nombre] of campos){
    const s=entrada(mapa,nombre,'select');s.dataset.campo=k;
    opcion(s,'Sin asignar',-1);
    const cabecera=h.filas[h.cab]?.celdas;
    const muestra=h.filas[h.cab+1]?.celdas;
    h.filas[0].celdas.forEach((_,j)=>{
      const letra=XLSX.utils.encode_col(j);
      const etiqueta=cabecera?.[j]||muestra?.[j]||'Sin título';
      opcion(s,letra+' · '+etiqueta.slice(0,58),j)
    });
    s.value=h.mapa[k];
    s.onchange=()=>{
     const aplicarCambio=()=>{h.mapa[k]=Number(s.value);grupo.placeholder=h.mapa.curso>=0?'Según columna de curso':'Ej. 7° básico A';textoMapa();paginaCarga=0;revisar()};
     if(h.cambios.size||h.omitidas.size)restablecer(h,aplicarCambio);else aplicarCambio()
    }
   }
   if(h.desplegada===undefined)h.desplegada=info.open;
  }
  revisar()
 }
 function tarjetas(id,items){
  const p=$(id);p.replaceChildren();
  for(const [k,v,clase] of items){
   const item=el('article',p,null,clase);el('b',item,String(v));el('small',item,k)
  }
 }
 function revisar(){
  if(!hojas.length)return;
  plan=planificar(hojas,anio(),matriculas);
  $('resumenCarga').textContent='Vista previa · '+anio();
  tarjetas('conteos',[['Nuevas',plan.nuevas],['Cambios',plan.cambios],['Por corregir',plan.errores,plan.errores?'error':''],['Repetidas',plan.repetidas],['Excluidas',plan.omitidas]]);
  const estado=$('avisos');estado.replaceChildren();
  if(plan.avisos.length)toast(estado,plan.avisos.join('\n'),'error');
  if(!plan.filas.length&&!plan.avisos.length)toast(estado,'Selecciona una hoja con datos debajo del encabezado.','atencion');
  if(plan.errores)toast(estado,'Filtra por «Por corregir». Puedes editar o excluir cada fila antes de confirmar.','error');
  if(plan.sinRut)toast(estado,plan.sinRut+' sin RUN. Revisa los nombres y el curso para evitar confundir a dos estudiantes.','atencion');
  if(plan.repetidas)toast(estado,'Las filas repetidas se omiten. Comprueba en especial los nombres iguales sin RUN.','atencion');
  if(hojas.some(h=>h.activa&&h.curso&&h.mapa.curso>=0))toast(estado,'Se usará el curso escrito para toda la hoja en lugar de los cursos de la columna.','atencion');
  $('totales').textContent=(plan.nuevas+plan.cambios)+' matrículas para incorporar o actualizar en '+plan.cursos+(plan.cursos===1?' curso':' cursos');
  $('confirmar').disabled=!plan.aplicable;tablaCarga();
 }
 function tabla(id,encabezados,lista,pag,ir,fn){
  const target=$(id);target.replaceChildren();
  if(!lista.length){el('p',target,'No hay filas para esta selección.');return}
  const tam=40;
  pag=Math.min(pag,Math.ceil(lista.length/tam)-1);
  const div=el('div',target,null,'tabla'),tb=el('table',div);
  const head=el('tr',el('thead',tb));
  for(const k of encabezados)el('th',head,k).scope='col';
  const body=el('tbody',tb);
  lista.slice(pag*tam,pag*tam+tam).forEach((d,i)=>fn(el('tr',body),d,i+1+pag*tam));
  const nav=el('div',target,null,'bar paginas');
  el('span',nav,(pag*tam+1)+'–'+Math.min(lista.length,(pag+1)*tam)+' de '+lista.length+' filas');
  if(lista.length>tam){
   const g=el('div',nav,null,'grupo');
   boton(g,'Anterior',()=>ir(pag-1)).disabled=pag===0;
   boton(g,'Siguiente',()=>ir(pag+1)).disabled=(pag+1)*tam>=lista.length
  }
 }
 function coincide(d,txt){return !txt||simple([d.nombre,d.curso,d.rut].join(' ')).includes(simple(txt))||Boolean(/^[0-9.\s-]+[Kk]?$/.test(txt)&&txt.replace(/\D/g,'')&&d.rut.replace(/\D/g,'').includes(txt.replace(/\D/g,'')))}
 function tablaCarga(){
  if(!plan)return;
  const flt=$('filtrar').value,txt=$('buscarFila').value;
  const tipos={nueva:'Nueva',error:'Por corregir',cambio:'Cambio',omitida:'Excluida',repetida:'Repetida'};
  const filas=plan.filas.filter(f=>(!flt||f.tipo===flt||flt==='sin'&&!f.datos.rut)&&coincide(f.datos,txt));
  tabla('tablaRevision',['Origen','Estudiante','Curso','Revisión','Acciones'],filas,paginaCarga,n=>{paginaCarga=n;tablaCarga()},(tr,f)=>{
   const d=f.datos;
   const origen=el('td',tr,'Fila '+f.numero);el('small',origen,f.h.titulo);origen.title=f.h.archivo;
   const nom=el('td',tr,d.nombre||'Sin nombre');el('small',nom,mascarar(d.rut,$('verRun').checked));el('td',tr,d.curso||'Sin curso');
   const campo=el('td',tr);el('span',campo,tipos[f.tipo],'etiqueta '+f.tipo);if(f.motivo)el('small',campo,f.motivo);
   const acciones=el('td',tr,null,'acciones');
   if(!f.omitir)boton(acciones,'Revisar',()=>editor(d,datos=>{f.h.cambios.set(f.numero,datos);revisar()},f.prev));
   boton(acciones,f.omitir?'Incluir':'Excluir',()=>{const omitidas=f.h.omitidas;if(f.omitir)omitidas.delete(f.numero);else omitidas.add(f.numero);revisar()},'enlace');
  })
 }
 function editor(f,fn,prev,titulo='Revisar matrícula'){
  dialogo(titulo,'Aplicar',c=>{
   if(prev)toast(c,'Matrícula anterior · '+[prev.nombre,prev.curso,prev.apoderado,prev.telefono,prev.correo].filter(Boolean).join(' · ')+'. Los contactos en blanco se conservarán.','atencion');
   const g=el('div',c,null,'grilla'),inputs={};
   for(const [k,nombre] of camposEditar){const i=entrada(g,nombre,'text',f[k]||'');i.required=['curso','nombre'].includes(k);i.maxLength=220;inputs[k]=i}
   return inputs;
  },inputs=>{
   const d={periodo:f.periodo};
   for(const [k] of camposEditar)d[k]=limpio(inputs[k].value);
   d.curso=limpiarCurso(d.curso);
   const error=validarAlumno(d);
   if(error)throw Error(error);
   d.rut=rutValido(d.rut);
   fn(d);
  })
 }
 function confirmarImportacion(){
  revisar();if(!plan?.aplicable||ocupado)return;
  dialogo('Confirmar importación','Incorporar a Mis cursos',c=>{
   el('p',c,anio()+' · '+plan.nuevas+' matrículas nuevas, '+plan.cambios+' actualizaciones y '+plan.cursos+' cursos involucrados.');
   const porCurso=new Map();
   for(const f of plan.filas.filter(f=>f.tipo==='nueva'||f.tipo==='cambio'))porCurso.set(f.datos.curso,(porCurso.get(f.datos.curso)||0)+1);
   for(const [curso,n] of porCurso)el('div',c,curso+' · '+n);
   if(plan.cambios)toast(c,'Revisa los cambios de nombre o contacto antes de continuar.','atencion');
   if(plan.omitidas+plan.repetidas)el('p',c,(plan.omitidas+plan.repetidas)+' filas repetidas o excluidas no se incorporan.');
   toast(c,'La planilla original queda intacta. El siguiente paso será guardar tu respaldo.','');
  },()=>{
   const n=plan.nuevas,a=plan.cambios;
   actualizar(aplicar(matriculas,plan,crearId));
   quitarHojas();$('cursoLista').value='';$('buscar').value='';paginaLista=0;pestaña('cursos');
   mensaje('Importación completada. '+n+' matrículas nuevas y '+a+' actualizaciones. Guarda un respaldo para abrir tus cursos otro día.');
  })
 }
 function quitarHojas(){hojas=[];plan=null;$('tablaRevision').replaceChildren();$('hojas').replaceChildren();$('buscarFila').value='';$('verRun').checked=false;dibujarHojas()}


 function listaFiltrada(){
  return porPeriodo().filter(d=>(!$('cursoLista').value||d.curso===$('cursoLista').value)&&coincide(d,$('buscar').value))
   .sort((a,b)=>orden(a.curso,b.curso)||orden(a.nombre,b.nombre));
 }
 function listar(){
  const datos=porPeriodo(),grupos=new Map();
  for(const d of datos)grupos.set(d.curso,(grupos.get(d.curso)||0)+1);
  const filtro=$('cursoLista'),antes=filtro.value;
  filtro.replaceChildren();opcion(filtro,'Todos los cursos','');
  for(const curso of [...grupos.keys()].sort(orden))opcion(filtro,curso+' · '+grupos.get(curso),curso);
  if(grupos.has(antes))filtro.value=antes;
  $('conCursos').hidden=!datos.length;$('sinCursos').hidden=!!datos.length;
  tarjetas('stats',[['Cursos',grupos.size],['Estudiantes',datos.length],['Con RUN validado',datos.filter(d=>d.rut).length],['Sin RUN',datos.filter(d=>!d.rut).length]]);
  tablaCursos();situacion()
 }
 function tablaCursos(){
  const lista=listaFiltrada();
  $('tituloLista').textContent=($('cursoLista').value||'Todos los cursos')+' · '+lista.length+ (lista.length===1?' estudiante':' estudiantes');
  $('imprimir').disabled=!lista.length;
  tabla('tablaLista',['N.º','Estudiante','Curso','Apoderado/a','Acción'],lista,paginaLista,n=>{paginaLista=n;tablaCursos()},(tr,d,n)=>{
   el('td',tr,n);
   const nombre=el('td',tr,d.nombre);
   el('small',nombre,mascarar(d.rut,$('verRunLista').checked));
   el('td',tr,d.curso);
   el('td',tr,d.apoderado||'Sin registro');
   boton(el('td',tr),'Editar',()=>edicionLocal(d))
  })
 }
 function edicionLocal(actual){
  if(!valido())return mensaje('Revisa el año escolar.','error');
  editor(actual||{periodo:anio(),curso:$('cursoLista').value},d=>{
   const conflicto=matriculas.find(a=>a.id!==actual?.id&&a.periodo===d.periodo&&((d.rut&&a.rut===d.rut)||((!d.rut||!a.rut)&&simple(a.nombre)===simple(d.nombre)&&simple(a.curso)===simple(d.curso))));
   if(conflicto)throw Error('Ya hay una coincidencia en '+conflicto.curso+'. Revisa el RUN y los nombres.');
   const f={...d,id:actual?.id||crearId()};
   const otra=matriculas.find(a=>a.periodo===d.periodo&&simple(a.curso)===simple(d.curso));
   if(otra)f.curso=otra.curso;
   if(actual&&actual.curso!==f.curso&&!confirm('¿Mover esta matrícula de '+actual.curso+' a '+f.curso+'?'))return;
   actualizar(actual?matriculas.map(a=>a.id===actual.id?f:a):[...matriculas,f]);
   if(actual?.curso!==f.curso)$('cursoLista').value='';
   $('buscar').value='';paginaLista=0;listar();mensaje('Matrícula guardada en esta sesión.')
  },null,actual?'Editar matrícula':'Agregar estudiante')
 }
 function guardar(){
  if(!matriculas.length)return;
  dialogo('Guardar respaldo protegido','Descargar respaldo',c=>{
   el('p',c,'Incluye las '+matriculas.length+' matrículas confirmadas de todos los años. Elige una frase propia de al menos 12 caracteres, distinta de tus contraseñas de correo.');
   if(hojas.length)toast(c,'Las filas en revisión no forman parte del archivo.','atencion');
   const frase=entrada(c,'Frase del respaldo','password'),repite=entrada(c,'Repite la frase','password');
   for(const i of [frase,repite]){i.required=true;i.minLength=12;i.maxLength=256;i.autocomplete='new-password'}
   toast(c,'Guarda la frase por separado. Si la olvidas, no se puede recuperar el contenido de la copia.','atencion');
   return {frase,repite}
  },async({frase,repite})=>{
   if(frase.value!==repite.value)throw Error('Las frases no coinciden.');
   const paquete={periodo:anio(),matriculas:validarEstado(matriculas)};
   const blob=await proteger(paquete,frase.value);
   const verificado=await recuperar(blob,frase.value);
   if(JSON.stringify(verificado)!==JSON.stringify(paquete))throw Error('No se pudo comprobar el respaldo. Intenta nuevamente.');
   descargar(blob,'Cursos_Nahuelbuta_'+fecha()+'_'+new Date().toTimeString().slice(0,8).replaceAll(':','')+'.nhb');
   sucio=false;situacion();
   mensaje('Respaldo generado y comprobado en memoria. Verifica que el archivo .nhb esté en Descargas y guárdalo en una ubicación autorizada. Abre la copia en otra ventana para comprobarla antes de cerrar.')
  })
 }
 function abrir(){
  dialogo('Abrir un respaldo','Revisar respaldo',c=>{
   el('p',c,'Selecciona una copia .nhb y escribe la frase que usaste al guardarla. Podrás revisar el resumen antes de abrirla.');
   const archivo=entrada(c,'Archivo de cursos','file');archivo.accept='.nhb';archivo.required=true;
   const frase=entrada(c,'Frase del respaldo','password');frase.required=true;
   return {archivo,frase}
  },async({archivo,frase})=>{
   const datos=await recuperar(archivo.files[0],frase.value);
   const lista=validarEstado(datos.matriculas);
   if(!lista.length)throw Error('El respaldo no tiene matrículas.');
   const años=[...new Set(lista.map(d=>d.periodo))].sort();
   const destino=años.includes(datos.periodo)?datos.periodo:años.at(-1);
   return ()=>dialogo('Revisar respaldo','Abrir estas nóminas',c=>{
    for(const año of años){
     const conjunto=lista.filter(d=>d.periodo===año);
     el('p',c,año+' · '+new Set(conjunto.map(d=>d.curso)).size+' cursos · '+conjunto.length+' matrículas');
    }
    if(matriculas.length||hojas.length)toast(c,'Este respaldo reemplazará las nóminas y la selección de esta ventana. Si tienes cambios sin guardar, cancela y guárdalos primero.','atencion')
   },()=>{
    anterior=matriculas.length?{matriculas,periodo:anio(),sucio}:null;
    matriculas=lista;sucio=false;$('periodo').value=destino;quitarHojas();
    $('cursoLista').value='';$('verRunLista').checked=false;$('buscar').value='';paginaLista=0;
    pestaña('cursos');mensaje('Respaldo abierto. Puedes importar más cursos o actualizar las mismas matrículas.');
   })
  })
 }
 $('deshacer').onclick=()=>{
  if(!anterior||!confirm('¿Recuperar la nómina anterior al último cambio?'))return;
  matriculas=anterior.matriculas;$('periodo').value=anterior.periodo;sucio=true;anterior=null;
  $('buscar').value='';$('cursoLista').value='';paginaLista=0;pestaña('cursos');mensaje('Se recuperó la versión anterior en esta ventana.')
 };
 $('imprimir').onclick=()=>{
  const p=$('papel');p.replaceChildren();
  el('b',p,'Liceo Polivalente Nahuelbuta · Contulmo');
  el('h1',p,'Lista de estudiantes · '+anio());
  el('p',p,($('cursoLista').value||'Todos los cursos')+' · '+listaFiltrada().length+' estudiantes'+($('buscar').value?' · Lista filtrada':''));
  const tbl=el('table',p),cab=el('tr',el('thead',tbl));
  for(const k of ['N.º','Nombre','Curso','Observación'])el('th',cab,k);
  const body=el('tbody',tbl);listaFiltrada().forEach((d,i)=>{const tr=el('tr',body);for(const v of [i+1,d.nombre,d.curso,''])el('td',tr,v)});
  window.print()
 };
 window.addEventListener('afterprint',()=>$('papel').replaceChildren());
 $('ayuda').onclick=()=>dialogo('Cómo organizar los cursos',null,c=>{
  for(const [titulo,t] of [
   ['1. Abre o importa','Si ya tienes una copia .nhb, ábrela antes de importar. Conserva tus Excel originales. Selecciona el año escolar.'],
   ['2. Verifica las columnas','Usa una columna con el curso o escribe un curso por hoja. Puedes combinar nombres y dos apellidos, además de RUN y dígito verificador. Los niveles abreviados de 1° a 4° se interpretan como enseñanza media.'],
   ['3. Corrige y confirma','Revisa los nombres, los cursos y las filas repetidas. Dos RUN iguales en cursos diferentes del mismo año requieren revisión. Puedes editar la matrícula original en Mis cursos.'],
   ['4. Guarda tu avance','Selecciona Guardar respaldo y elige una frase local. Guarda el archivo .nhb en una carpeta autorizada y conserva la frase por separado. Para seguir otro día abre este HTML y luego Abrir respaldo.'],
   ['5. Resguarda la nómina','Esta edición funciona en memoria y no sincroniza con Drive ni con la beta pública. Usa solo datos autorizados por tu establecimiento. Cierra la ventana cuando termines.']
  ]){el('b',c,titulo);el('p',c,t)}
 });
 $('licencia').onclick=()=>dialogo('Licencia de SheetJS',null,c=>el('pre',c,$('textoLicencia').textContent));
 $('plantilla').onclick=()=>descargar(new Blob([Uint8Array.from(atob('%%PLANTILLA%%'),c=>c.charCodeAt(0))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Plantilla_Nahuelbuta_2027.xlsx');
 $('pegar').onclick=()=>dialogo('Pegar desde Excel','Revisar filas',c=>{
  el('p',c,'Copia las celdas junto con los títulos de las columnas. Una selección equivale a una hoja.');
  const t=entrada(c,'Celdas copiadas','textarea');t.required=true;t.maxLength=1200000;
  return t
 },t=>{const hojas=leerHojas(XLSX,new TextEncoder().encode(t.value),'Pegado.csv');cargarHojas(hojas);mensaje()});
 $('prueba').onclick=()=>{
  const txt='Curso;Estudiante;Apoderado;Correo\n7° A;Estudiante ficticio Alfa;Apoderado ficticio Alfa;alfa@example.invalid\n7° A;Estudiante ficticio Beta;;\n8° B;Estudiante ficticio Gamma;;\n1° medio A;Estudiante ficticio Delta;;';
  cargarHojas(leerHojas(XLSX,new TextEncoder().encode(txt),'Ejemplo ficticio.csv'));mensaje('Solo datos ficticios. Para trabajar con tus planillas usa Quitar selección antes de confirmar.','atencion')
 };
 $('elegir').onclick=$('sumar').onclick=()=>$('archivos').click();
 $('archivos').onchange=()=>leerArchivos([...$('archivos').files]);
 $('zona').ondragover=e=>{e.preventDefault();$('zona').classList.add('arrastre')};
 $('zona').ondragleave=()=>$('zona').classList.remove('arrastre');
 $('zona').ondrop=e=>{e.preventDefault();$('zona').classList.remove('arrastre');leerArchivos([...e.dataTransfer.files])};
 for(const evento of ['dragover','drop'])document.addEventListener(evento,e=>e.preventDefault());
 $('periodo').onchange=()=>{
  if(!valido()){mensaje('Elige un año entre 2000 y 2100.','error');$('periodo').value=2027}
  paginaCarga=paginaLista=0;$('cursoLista').value='';$('buscar').value='';
  if(abierto==='cursos')listar();else revisar();situacion()
 };
 $('tabImportar').onclick=$('primeraCarga').onclick=()=>{mensaje();pestaña('importar')};
 $('tabCursos').onclick=()=>{mensaje();pestaña('cursos')};
 $('reiniciar').onclick=()=>{if(!hojas.length||confirm('¿Quitar las hojas en revisión? Se mantienen los cursos ya importados.')){quitarHojas();mensaje();inicio()}};
 $('filtrar').onchange=$('verRun').onchange=$('buscarFila').oninput=()=>{paginaCarga=0;tablaCarga()};
 $('cursoLista').onchange=$('verRunLista').onchange=$('buscar').oninput=()=>{paginaLista=0;tablaCursos()};
 $('manual').onclick=$('agregar').onclick=()=>edicionLocal();
 $('confirmar').onclick=confirmarImportacion;$('guardar').onclick=guardar;$('abrir').onclick=abrir;
 window.addEventListener('beforeunload',e=>{if(sucio||hojas.length||ocupado){e.preventDefault();e.returnValue=true}});
 $('espacio').hidden=false;$('arranque').hidden=true;
 pestaña('importar');
}
