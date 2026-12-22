import {conectarLotesDemo} from './lotes-demo.mjs?v=091';
import {leerNomina,bibliotecaExcel} from './nomina-demo.mjs';
import {registrarCitacion,resolverCitacion} from '../src/citaciones.mjs';
import {crearSeguimiento,cerrarSeguimiento} from '../src/seguimientos.mjs?v=09';
import {validarDemo} from './respaldo-demo.mjs?v=09';
import {crearEntrevista,finalizarEntrevista} from '../src/entrevistas.mjs';
import {crearCompromiso,cerrarCompromiso} from '../src/compromisos.mjs';
import {generarActa} from '../src/actas.mjs?v=08';
import {generarAlertas} from '../src/alertas.mjs';
const $=id=>document.getElementById(id);
const hoy=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
const actor={id:'D1',nombre:'Docente ficticio',rol:'docente',activo:true,cursos:['C1']};
const baseEstudiantes=[{id:'E1',nombre:'Estudiante ficticio A',fechaMatricula:hoy(),cursoId:'C1'},{id:'E2',nombre:'Estudiante ficticio B',fechaMatricula:hoy(),cursoId:'C1'}];
const claveLocal='nahuelbuta-demo-v2';
let guardado={};try{guardado=JSON.parse(localStorage.getItem(claveLocal)||'{}')}catch{}
const cursos=Array.isArray(guardado.cursos)?guardado.cursos:[{id:'C1',nombre:'7° A'}];
const estudiantes=Array.isArray(guardado.estudiantes)?guardado.estudiantes:baseEstudiantes.slice();
const cursoDe=id=>estudiantes.find(e=>e.id===id)?.cursoId;
const nombreCurso=id=>cursos.find(c=>c.id===id)?.nombre||'7° A';
const usuarios=Array.isArray(guardado.usuarios)?guardado.usuarios:[{id:'A1',nombre:'Administrador de prueba',rol:'administrador',activo:true,cursos:[]},{id:'D1',nombre:'Docente ficticio',rol:'docente',activo:true,cursos:['C1']},{id:'U1',nombre:'UTP de prueba',rol:'utp',activo:true,cursos:['C1']},{id:'C2',nombre:'Convivencia de prueba',rol:'convivencia',activo:true,cursos:['C1']}];
const esAdmin=()=>actor.rol==='administrador';
const esDocente=()=>actor.rol==='docente';
const cursosVisibles=()=>cursos.filter(c=>esAdmin()||actor.cursos.includes(c.id));
const estudiantesVisibles=()=>estudiantes.filter(e=>esAdmin()||actor.cursos.includes(e.cursoId));
const registrosVisibles=(arr)=>arr.filter(e=>(esAdmin()||actor.cursos.includes(e.cursoId))&&(!esDocente()||e.usuarioId===actor.id));
const entrevistasVisibles=()=>esAdmin()||esDocente()?registrosVisibles(entrevistas):[];
const compromisosVisibles=()=>esAdmin()||esDocente()?registrosVisibles(compromisos):[];
const citacionesVisibles=()=>esAdmin()||esDocente()?registrosVisibles(citaciones):[];
const seguimientosVisibles=()=>registrosVisibles(seguimientos).filter(e=>esAdmin()||actor.rol==='utp'&&e.tipo==='pedagogico'||actor.rol==='convivencia'&&e.tipo==='convivencia');
const alertasVisibles=()=>generarAlertas({hoy:hoy(),estudiantes:estudiantesVisibles(),entrevistas:esAdmin()||esDocente()?entrevistasVisibles():[],compromisos:esAdmin()||esDocente()?compromisosVisibles():[],citaciones:esAdmin()||esDocente()?citacionesVisibles():[],seguimientos:seguimientosVisibles()}).filter(a=>esAdmin()||esDocente()||a.tipo==='seguimiento');
const entrevistas=Array.isArray(guardado.entrevistas)?guardado.entrevistas:[];
const compromisos=Array.isArray(guardado.compromisos)?guardado.compromisos:[];
const citaciones=Array.isArray(guardado.citaciones)?guardado.citaciones:[];
const seguimientos=Array.isArray(guardado.seguimientos)?guardado.seguimientos:[];
const secciones={inicio:'Panel principal',alumnos:'Estudiantes',agenda:'Entrevistas',tareas:'Compromisos',avisos:'Alertas',calendario:'Calendario',citaciones:'Citaciones',seguimientos:'Seguimientos',nominas:'Cursos y nóminas',funcionarios:'Funcionarios',estadisticas:'Estadísticas',ajustes:'Configuración'};
function navegar(id){if($('nav-'+id)?.hidden)return;$('ficha').hidden=true;for(const k of Object.keys(secciones)){$(k).hidden=k!==id;$('nav-'+k).classList.toggle('active',k===id)}$('titulo').textContent=secciones[id]}
for(const [id,nombre] of Object.entries(secciones)){const b=document.createElement('button');b.id='nav-'+id;b.textContent=nombre;b.onclick=()=>navegar(id);$('nav').append(b)}
navegar('inicio');
function alumnos(){const ul=$('listaAlumnos');ul.replaceChildren();for(const e of estudiantesVisibles().filter(e=>(!$('filtroCurso').value||e.cursoId===$('filtroCurso').value)&&e.nombre.toLowerCase().includes($('buscar').value.toLowerCase()))){const li=document.createElement('li');li.textContent=e.nombre+' · '+nombreCurso(e.cursoId)+' · '+entrevistasVisibles().filter(r=>r.estudianteId===e.id).length+' entrevistas';const b=document.createElement('button');b.textContent='Programar entrevista';b.onclick=()=>{$('estudiante').value=e.id;navegar('agenda')};const ficha=document.createElement('button');ficha.textContent='Ver ficha';ficha.onclick=()=>abrirFicha(e);if(esDocente())li.append(b);li.append(ficha);ul.append(li)}}
$('buscar').oninput=alumnos;$('filtroCurso').onchange=alumnos;
function panel(){sincronizarNominas();renderUsuarios();estadisticas();calendario();renderExtras();prepararPendientes();guardarDemo();const avisos=alertasVisibles();$('indicadores').replaceChildren();for(const [nombre,n] of [['Estudiantes',estudiantesVisibles().length],['Programadas',entrevistasVisibles().filter(e=>e.estado==='programada').length],['Realizadas',entrevistasVisibles().filter(e=>e.estado==='realizada').length],['Compromisos pendientes',compromisosVisibles().filter(c=>c.estado==='pendiente').length],['Alertas',avisos.length]]){const a=document.createElement('article'),v=document.createElement('strong');v.textContent=n;a.append(v,nombre);$('indicadores').append(a)}mostrar('recientes',entrevistasVisibles().slice(-5).reverse().map(e=>e.fecha+' · '+e.motivo+' · '+e.estado));mostrar('listaCompromisos',compromisosVisibles().map(c=>c.descripcion+' · '+c.responsable+' · '+c.fechaLimite+' · '+c.estado));alumnos()}
$('exportar').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({entrevistas,compromisos,citaciones,seguimientos,cursos,estudiantes,usuarios},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='respaldo-demo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('borrar').onclick=()=>{if(confirm('¿Eliminar todos los registros ficticios?')){entrevistas.length=0;compromisos.length=0;citaciones.length=0;seguimientos.length=0;render()}};
function mostrar(id,items){const ul=$(id);ul.replaceChildren();for(const item of items.length?items:['Sin registros']){const li=document.createElement('li');li.textContent=item;ul.append(li);}}
function render(){panel();const ul=$('entrevistas');ul.replaceChildren();if(!entrevistasVisibles().length)mostrar('entrevistas',[]);for(const e of entrevistasVisibles()){const li=document.createElement('li');li.textContent=(estudiantes.find(s=>s.id===e.estudianteId)?.nombre||'Estudiante no disponible')+' · '+e.fecha+' · '+e.motivo+' · '+e.estado+' ';const b=document.createElement('button');b.textContent=e.estado==='programada'?'Finalizar':'Ver acta';b.onclick=()=>{try{if(e.estado==='programada'){editar('Finalizar entrevista',[['antecedentes','Antecedentes','textarea'],['acuerdos','Acuerdos','textarea']],datos=>{entrevistas[entrevistas.indexOf(e)]=finalizarEntrevista({actor,entrevista:e,datos,version:e.version,ahora:new Date().toISOString()});render()});}else{const html=generarActa({entrevista:e,estudiante:{...estudiantes.find(s=>s.id===e.estudianteId),curso:nombreCurso(cursoDe(e.estudianteId))},apoderado:{nombre:estudiantes.find(s=>s.id===e.estudianteId)?.apoderado||'Apoderado ficticio'},funcionario:{id:e.usuarioId,nombre:usuarios.find(u=>u.id===e.usuarioId)?.nombre||'Docente ficticio'},compromisos});verActa(html);}}catch(err){$('mensaje').textContent=err.message;}};if(esDocente()||e.estado==='realizada')li.append(b);if(e.estado==='realizada'&&esDocente()){const add=document.createElement('button');add.textContent='Añadir compromiso';add.onclick=()=>{try{editar('Nuevo compromiso',[['descripcion','Descripción','textarea'],['responsable','Responsable','text'],['fechaLimite','Fecha límite','date',hoy()]],datos=>{compromisos.push(crearCompromiso({actor,entrevista:e,id:crypto.randomUUID(),fechaCreacion:hoy(),...datos}));render()});}catch(err){$('mensaje').textContent=err.message;}};li.append(' ',add);for(const c of compromisos.filter(c=>c.entrevistaId===e.id)){const p=document.createElement('p');p.textContent=c.descripcion+' · '+c.responsable+' · '+c.fechaLimite+' · '+c.estado+' ';if(c.estado==='pendiente'){const close=document.createElement('button');close.textContent='Marcar cumplido';close.onclick=()=>{try{editar('Cerrar compromiso',[['evidencia','Evidencia de cumplimiento','textarea']],({evidencia})=>{compromisos[compromisos.indexOf(c)]=cerrarCompromiso({actor,registro:c,version:c.version,evidencia,ahora:new Date().toISOString()});render()});}catch(err){$('mensaje').textContent=err.message;}};p.append(close);}li.append(p);}}ul.append(li);}mostrar('alertas',alertasVisibles().map(a=>({entrevista_manana:'Entrevista mañana',sin_entrevista:'Tres meses sin entrevista',inasistencias:'Dos o más citaciones sin asistencia',compromiso:'Compromiso pendiente hace siete días',seguimiento:'Seguimiento requiere revisión'}[a.tipo]||a.tipo)+' · '+(estudiantes.find(s=>s.id===a.estudianteId)?.nombre||'Estudiante')));}
$('fecha').value=hoy();
$('form').addEventListener('submit',e=>{e.preventDefault();try{entrevistas.push(crearEntrevista({actor,matricula:{cursoId:cursoDe($('estudiante').value),estudianteId:$('estudiante').value},datos:{fecha:$('fecha').value,motivo:$('motivo').value},id:crypto.randomUUID(),ahora:new Date().toISOString()}));$('motivo').value='';$('mensaje').textContent='Entrevista registrada.';render();}catch(err){$('mensaje').textContent=err.message;}});
$('citFecha').value=hoy();$('segFecha').value=hoy();
// Render inicial al final del módulo.

function abrirFicha(e){navegar('alumnos');$('alumnos').hidden=true;$('ficha').hidden=false;$('titulo').textContent='Ficha individual';$('nombreFicha').textContent=e.nombre+' · '+nombreCurso(e.cursoId);$('datosFicha').textContent='Apoderado: '+(e.apoderado||'No registrado')+' · Contacto de prueba: '+(e.contacto||'No registrado');$('editarFicha').hidden=!esAdmin();$('editarFicha').onclick=()=>editar('Datos ficticios del apoderado',[['apoderado','Apoderado ficticio','text',e.apoderado||'Apoderado ficticio'],['contacto','Correo de prueba (example.invalid)','text',e.contacto||'familia@example.invalid']],d=>{if(!/^apoderado ficticio\b/i.test(d.apoderado)||!/^[-a-z0-9._]+@example\.invalid$/i.test(d.contacto))throw Error('Utilice un apoderado ficticio y un correo example.invalid.');Object.assign(e,d);render();abrirFicha(e)});mostrar('citFicha',citacionesVisibles().filter(r=>r.estudianteId===e.id).map(r=>r.fecha+' · '+r.motivo+' · '+r.estado));mostrar('segFicha',seguimientosVisibles().filter(r=>r.estudianteId===e.id).map(r=>[fechaCL(r.fechaRevision),r.objetivo,r.estado,r.resultado].filter(Boolean).join(' · ')));mostrar('historialFicha',entrevistasVisibles().filter(r=>r.estudianteId===e.id).sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(r=>[r.fecha,r.motivo,r.estado,r.antecedentes,r.acuerdos].filter(Boolean).join(' · ')));mostrar('compromisosFicha',compromisosVisibles().filter(c=>c.estudianteId===e.id).map(c=>[c.descripcion,c.responsable,c.fechaLimite,c.estado].join(' · ')))}
$('volverAlumnos').onclick=()=>navegar('alumnos');
function calendario(){const mes=$('mesAgenda').value||hoy().slice(0,7);$('mesAgenda').value=mes;const [y,m]=mes.split('-').map(Number);const grid=$('diasAgenda');grid.replaceChildren();for(const d of ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']){const el=document.createElement('div');el.className='cab';el.textContent=d;grid.append(el)}const offset=(new Date(y,m-1,1).getDay()+6)%7;for(let i=0;i<offset;i++)grid.append(document.createElement('div'));const lista=entrevistasVisibles().filter(e=>e.fecha.startsWith(mes)).sort((a,b)=>a.fecha.localeCompare(b.fecha));for(let d=1;d<=new Date(y,m,0).getDate();d++){const el=document.createElement('div');el.textContent=d;const eventos=lista.filter(e=>Number(e.fecha.slice(-2))===d);if(eventos.length){el.className='evento';const t=document.createElement('small');t.textContent=eventos.length+' entrevista(s)';el.append(t)}grid.append(el)}mostrar('listaAgenda',lista.map(e=>e.fecha+' · '+estudiantes.find(s=>s.id===e.estudianteId)?.nombre+' · '+e.motivo+' · '+e.estado))}
$('mesAgenda').onchange=calendario;

function renderExtras(){const ul=$('listaCit');ul.replaceChildren();if(!citacionesVisibles().length)mostrar('listaCit',[]);for(const c of citacionesVisibles()){const li=document.createElement('li');li.textContent=c.fecha+' · '+estudiantes.find(e=>e.id===c.estudianteId)?.nombre+' · '+c.motivo+' · '+c.estado;if(c.estado==='programada'&&esDocente()){for(const [estado,label] of [['asistencia','Asistió'],['inasistencia','No asistió'],['anulada','Anular']]){const b=document.createElement('button');b.textContent=label;b.disabled=estado!=='anulada'&&c.fecha>hoy();b.onclick=()=>{try{citaciones[citaciones.indexOf(c)]=resolverCitacion({actor,registro:c,estado,version:c.version,hoy:hoy()});render()}catch(e){$('mensaje').textContent=e.message}};li.append(b)}}ul.append(li)}pintarSeguimientos()}
$('formCit').onsubmit=e=>{e.preventDefault();try{citaciones.push(registrarCitacion({actor,matricula:{cursoId:cursoDe($('citAlumno').value),estudianteId:$('citAlumno').value},id:crypto.randomUUID(),fecha:$('citFecha').value,motivo:$('citMotivo').value}));$('citMotivo').value='';render()}catch(e){$('mensaje').textContent=e.message}};
$('formSeg').onsubmit=e=>{e.preventDefault();try{const tipo=$('segTipo').value;const profesional=actor;seguimientos.push(crearSeguimiento({actor:profesional,matricula:{cursoId:cursoDe($('segAlumno').value),estudianteId:$('segAlumno').value},id:crypto.randomUUID(),tipo,fechaRevision:$('segFecha').value,objetivo:$('segObjetivo').value}));$('segObjetivo').value='';render()}catch(e){$('mensaje').textContent=e.message}};

function editar(titulo,campos,guardar){$('editorTitulo').textContent=titulo;$('editorError').textContent='';$('editorCampos').replaceChildren();for(const [nombre,label,tipo,valor=''] of campos){const l=document.createElement('label');l.textContent=label;const i=document.createElement(tipo==='textarea'?'textarea':'input');if(tipo!=='textarea')i.type=tipo;i.name=nombre;i.required=true;i.value=valor;i.maxLength=5000;l.append(i);$('editorCampos').append(l)}$('formEditor').onsubmit=e=>{e.preventDefault();try{guardar(Object.fromEntries(new FormData(e.target)));$('editor').close()}catch(err){$('editorError').textContent=err.message}};$('editor').showModal()}
$('editorCancelar').onclick=()=>$('editor').close();

function opciones(id,items){const el=$(id),prev=el.value;el.replaceChildren();for(const [v,t] of items){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}if(items.some(([v])=>v===prev))el.value=prev}
function sincronizarNominas(){for(const id of ['form','formCit','formSeg'])$(id).querySelector('button[type=submit],button:not([type])').disabled=!estudiantesVisibles().length;opciones('filtroCurso',[['','Todos los cursos'],...cursosVisibles().map(c=>[c.id,c.nombre])]);for(const id of ['estudiante','citAlumno','segAlumno'])opciones(id,estudiantesVisibles().map(e=>[e.id,e.nombre+' · '+nombreCurso(e.cursoId)]));opciones('cursoNomina',cursos.map(c=>[c.id,c.nombre]));mostrar('listaCursos',cursos.map(c=>c.nombre+' · '+estudiantes.filter(e=>e.cursoId===c.id).length+' estudiantes'))}
$('formCurso').onsubmit=e=>{e.preventDefault();if(!esAdmin())return;const nombre=$('nuevoCurso').value.trim();if(!nombre||cursos.some(c=>c.nombre.toLowerCase()===nombre.toLowerCase())){$('estadoNomina').textContent='Curso vacío o repetido.';return}cursos.push({id:crypto.randomUUID(),nombre});$('nuevoCurso').value='';render();$('estadoNomina').textContent='Curso creado.'};
let lote=null;
function limpiarVista(){lote=null;$('vistaNomina').replaceChildren();$('confirmarNomina').disabled=true;}
$('cursoNomina').addEventListener('change',limpiarVista);$('archivoNomina').addEventListener('change',limpiarVista);
$('formNomina').onsubmit=async e=>{e.preventDefault();if(!esAdmin())return;limpiarVista();try{const archivo=$('archivoNomina').files[0],cursoId=$('cursoNomina').value;if(!cursos.some(c=>c.id===cursoId))throw Error('Seleccione un curso.');const nombres=await leerNomina(archivo);if(archivo!==$('archivoNomina').files[0]||cursoId!==$('cursoNomina').value)return;const vistos=new Set(estudiantes.filter(e=>e.cursoId===cursoId).map(e=>e.nombre.toLowerCase()));const nuevos=[];for(const nombre of nombres){if(!vistos.has(nombre.toLowerCase())){nuevos.push(nombre);vistos.add(nombre.toLowerCase())}}lote={cursoId,nuevos};mostrar('vistaNomina',nuevos);$('confirmarNomina').disabled=!nuevos.length;$('estadoNomina').textContent=nuevos.length+' nuevos; '+(nombres.length-nuevos.length)+' duplicados omitidos. Revise antes de guardar.'}catch(err){$('estadoNomina').textContent=err.message}};
$('confirmarNomina').onclick=()=>{if(!esAdmin()||!lote)return;const {cursoId,nuevos}=lote;for(const nombre of nuevos)estudiantes.push({id:crypto.randomUUID(),nombre,cursoId,fechaMatricula:hoy()});limpiarVista();$('archivoNomina').value='';render();$('estadoNomina').textContent=nuevos.length+' estudiantes ficticios guardados.'};
$('plantillaXLSX').onclick=async()=>{try{const X=await bibliotecaExcel(),w=X.utils.book_new();X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([['nombre'],['Estudiante ficticio Alfa'],['Estudiante ficticio Beta']]),'Nomina');X.writeFile(w,'plantilla-nomina-ficticia.xlsx')}catch(err){$('estadoNomina').textContent=err.message}};
$('accesoDemo').addEventListener('cancel',e=>e.preventDefault());
$('entrarDemo').onclick=()=>{const u=usuarios.find(u=>u.id===$('perfilDemo').value&&u.activo);if(!u)return;Object.assign(actor,{...u,cursos:[...u.cursos]});aplicarPerfil();render();navegar('inicio');$('accesoDemo').close()};
$('salirDemo').onclick=()=>{limpiarVista();limpiarMasivo();actualizarAccesos();$('accesoDemo').showModal()};

function filasEstadisticas(){return cursosVisibles().map(c=>{const es=estudiantesVisibles().filter(e=>e.cursoId===c.id),ids=new Set(es.map(e=>e.id)),ent=entrevistasVisibles().filter(e=>ids.has(e.estudianteId)),real=ent.filter(e=>e.estado==='realizada');return [c.nombre,es.length,ent.filter(e=>e.estado==='programada').length,real.length,new Set(real.map(e=>e.estudianteId)).size,compromisosVisibles().filter(e=>ids.has(e.estudianteId)&&e.estado==='pendiente').length,citacionesVisibles().filter(e=>ids.has(e.estudianteId)&&e.estado==='inasistencia').length]})}
function estadisticas(){const wrap=$('tablaEstadisticas');wrap.className='tabla-scroll';const t=document.createElement('table');for(const [i,fila] of [['Curso','Estudiantes','Programadas','Realizadas','Estudiantes entrevistados','Compromisos pendientes','Inasistencias'],...filasEstadisticas()].entries()){const tr=document.createElement('tr');for(const v of fila){const cell=document.createElement(i?'td':'th');cell.textContent=v;tr.append(cell)}t.append(tr)}wrap.replaceChildren(t);const cobertura=$('coberturaCursos');cobertura.replaceChildren();for(const r of filasEstadisticas()){const div=document.createElement('div'),label=document.createElement('p'),bar=document.createElement('progress');label.textContent=r[0]+' · '+r[4]+' de '+r[1]+' estudiantes entrevistados ('+(r[1]?Math.round(r[4]*100/r[1]):0)+'%)';bar.max=Math.max(r[1],1);bar.value=r[4];div.append(label,bar);cobertura.append(div)}}
function descargarCSV(nombre,filas){const csv='\uFEFF'+filas.map(f=>f.map(v=>{let x=String(v);if(/^[=+@-]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportarEstadisticas').onclick=()=>descargarCSV('estadisticas-demo.csv',[['Curso','Estudiantes','Programadas','Realizadas','Estudiantes entrevistados','Compromisos pendientes','Inasistencias'],...filasEstadisticas()]);
$('plantillaCSV').onclick=()=>{const url=URL.createObjectURL(new Blob(['\uFEFFnombre\r\nEstudiante ficticio Alfa\r\nEstudiante ficticio Beta\r\n'],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='plantilla-nomina-ficticia.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};

const rolesDemo={administrador:'Administrador',docente:'Docente',utp:'UTP',convivencia:'Convivencia escolar'};
function actualizarAccesos(){opciones('perfilDemo',usuarios.filter(u=>u.activo).map(u=>[u.id,['A1','D1','U1','C2'].includes(u.id)?u.nombre:u.nombre+' · '+rolesDemo[u.rol]]))}
function aplicarPerfil(){paginaPend=0;for(const id of ['actividadPend','plazoPend','cursoPend'])$(id).value='';$('cargarEjemplo').hidden=!esAdmin();$('mensaje').textContent='';$('buscar').value='';const menu=esAdmin()?['inicio','alumnos','agenda','tareas','avisos','calendario','citaciones','seguimientos','nominas','funcionarios','estadisticas','ajustes']:esDocente()?['inicio','alumnos','agenda','tareas','avisos','calendario','citaciones','estadisticas']:['inicio','alumnos','avisos','seguimientos','estadisticas'];for(const k of Object.keys(secciones))$('nav-'+k).hidden=!menu.includes(k);$('form').hidden=!esDocente();$('formCit').hidden=!esDocente();$('formSeg').hidden=!['utp','convivencia'].includes(actor.rol);$('segTipo').value=actor.rol==='convivencia'?'convivencia':'pedagogico';$('segTipo').disabled=true;$('usuarioActivo').textContent=actor.nombre+' · '+rolesDemo[actor.rol]}
function renderUsuarios(){const ul=$('listaFuncionarios');ul.replaceChildren();opciones('cursoFuncionario',cursos.map(c=>[c.id,c.nombre]));for(const u of usuarios){const li=document.createElement('li');li.textContent=u.nombre+' · '+rolesDemo[u.rol]+' · '+(u.activo?'Activo':'Inactivo')+' · '+(u.rol==='administrador'?'Todos los cursos':u.cursos.map(nombreCurso).join(', ')||'Sin cursos');if(u.rol!=='administrador'){const b=document.createElement('button');b.textContent='Editar asignaciones';b.onclick=()=>{if(!esAdmin())return;$('editarFuncionario').value=u.id;for(const o of $('cursoFuncionario').options)o.selected=u.cursos.includes(o.value);$('estadoFuncionario').textContent='Editando '+u.nombre};const t=document.createElement('button');t.textContent=u.activo?'Desactivar':'Activar';t.onclick=()=>{if(!esAdmin())return;u.activo=!u.activo;render()};li.append(b,t)}ul.append(li)}}
$('formFuncionario').onsubmit=e=>{e.preventDefault();if(!esAdmin())return;const nombre=$('nombreFuncionario').value.trim(),rol=$('rolFuncionario').value;if(!/^funcionario ficticio\b/i.test(nombre)||nombre.length>100||!['docente','utp','convivencia'].includes(rol)){ $('estadoFuncionario').textContent='Use Funcionario ficticio seguido de un nombre inventado.';return}if(usuarios.some(u=>u.nombre.toLowerCase()===nombre.toLowerCase())){$('estadoFuncionario').textContent='Nombre duplicado.';return}usuarios.push({id:crypto.randomUUID(),nombre,rol,activo:true,cursos:[]});$('nombreFuncionario').value='';render();$('estadoFuncionario').textContent='Funcionario creado. Edite sus asignaciones.'};
$('formAsignaciones').onsubmit=e=>{e.preventDefault();if(!esAdmin())return;const u=usuarios.find(u=>u.id===$('editarFuncionario').value&&u.rol!=='administrador');if(!u){$('estadoFuncionario').textContent='Seleccione un funcionario.';return}u.cursos=[...$('cursoFuncionario').selectedOptions].map(o=>o.value);render();$('estadoFuncionario').textContent='Asignaciones guardadas.'};
$('cargarEjemplo').onclick=()=>{
 if(!esAdmin())return;
 if(cursos.some(c=>c.id.startsWith('MUESTRA-'))){$('mensaje').textContent='La muestra ya fue incorporada. No se duplicarán datos.';return;}
 if(!confirm('Agregar tres cursos ficticios con registros de ejemplo, sin eliminar los existentes.'))return;
 const civil=n=>{const t=new Date(hoy()+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
 const nuevosCursos=['7° B','8° B','1° medio B'].map((nombre,i)=>({id:'MUESTRA-'+i,nombre:nombre+' (ejemplo)'}));
 cursos.push(...nuevosCursos);
 for(const u of usuarios.filter(u=>['D1','U1','C2'].includes(u.id)))u.cursos=[...new Set([...u.cursos,...nuevosCursos.map(c=>c.id)])];
 nuevosCursos.forEach((c,i)=>{
  for(let j=0;j<8;j++){
   const id=c.id+'-E'+j,nombre='Estudiante ficticio '+String.fromCharCode(65+i)+String.fromCharCode(65+j);
   estudiantes.push({id,nombre,cursoId:c.id,fechaMatricula:civil(-120),apoderado:'Apoderado ficticio '+String.fromCharCode(65+i)+String.fromCharCode(65+j),contacto:'familia'+i+j+'@example.invalid'});
   if(j<5){const e={id:id+'-ENT',estudianteId:id,cursoId:c.id,usuarioId:'D1',fecha:civil(j===4?1:-10-j),motivo:'Revisión de trayectoria escolar (ejemplo)',estado:j===4?'programada':'realizada',version: j===4?1:2,antecedentes:'Antecedentes ficticios de asistencia y participación.',acuerdos:'Revisar avances en la próxima entrevista.'};entrevistas.push(e);if(j===0)compromisos.push({id:id+'-COM',entrevistaId:e.id,estudianteId:id,cursoId:c.id,usuarioId:'D1',descripcion:'Revisar acuerdos de la entrevista',responsable:'Docente ficticio',fechaCreacion:civil(-9),fechaLimite:civil(5),estado:'pendiente',version:1});}
   if(j===5)for(let k=0;k<2;k++)citaciones.push({id:id+'-CIT'+k,estudianteId:id,cursoId:c.id,usuarioId:'D1',fecha:civil(-5-k),motivo:'Citación de ejemplo',estado:'inasistencia',version:2});
   if(j===6)seguimientos.push({id:id+'-SEG',estudianteId:id,cursoId:c.id,usuarioId:'U1',tipo:'pedagogico',fechaRevision:civil(-1),objetivo:'Seguimiento pedagógico ficticio',estado:'pendiente',version:1});
  }
 });
 render();$('mensaje').textContent='Muestra incorporada: 3 cursos, 24 estudiantes, 15 entrevistas y registros asociados.';
};

function vincularGestor(){
 for(const b of document.querySelectorAll('[data-gestor]')){
  b.onclick=async()=>{
   const estado=b.parentNode.querySelector('.descargaEstado');
   b.disabled=true;
   estado.classList.remove('fallo');
   estado.textContent='Preparando el archivo para usarlo sin internet…';
   try{
    const {descargarGestor}=await import('./armar-local.mjs?v=09');
    await descargarGestor();
    estado.textContent='Busca Nahuelbuta_Cursos_2027.html en Descargas y ábrelo con doble clic. La selección del Excel se hace allí.';
   }catch(err){
    estado.classList.add('fallo');
    estado.textContent='No se pudo preparar el archivo. Comprueba tu conexión y vuelve a intentarlo.';
   }finally{b.disabled=false}
  }
 }
}
function nodo(p,tag,t){
 const n=document.createElement(tag);
 if(t!=null)n.textContent=t;
 p.append(n);
 return n;
}
function accionLista(p,t,fn){
 const b=nodo(p,'button',t);
 b.type='button';b.onclick=fn;
}
function fechaCL(f){return f.split('-').reverse().join('/')}
function puedeCerrar(s){
 return s.estado==='pendiente'&&actor.id===s.usuarioId&&actor.cursos.includes(s.cursoId)&&
  (actor.rol==='utp'&&s.tipo==='pedagogico'||actor.rol==='convivencia'&&s.tipo==='convivencia')
}
function pedirCierre(s){
 editar('Cerrar seguimiento',[['resultado','Resultado y decisión tomada','textarea']],({resultado})=>{
  const i=seguimientos.indexOf(s);
  if(i<0)throw Error('Revisa la versión del seguimiento.');
  seguimientos[i]=cerrarSeguimiento({actor,registro:s,version:s.version,resultado,fechaCierre:hoy()});
  render();
  $('mensaje').textContent='Seguimiento cerrado. El resultado está disponible en la ficha del estudiante.';
 });
}
function pintarSeguimientos(){
 const ul=$('listaSeg');ul.replaceChildren();
 const lista=seguimientosVisibles().sort((a,b)=>Number(a.estado==='cerrado')-Number(b.estado==='cerrado')||a.fechaRevision.localeCompare(b.fechaRevision));
 if(!lista.length)mostrar('listaSeg',[]);
 for(const s of lista){
  const e=estudiantes.find(x=>x.id===s.estudianteId);
  const li=nodo(ul,'li'),texto=nodo(li,'div');
  nodo(texto,'strong',e?.nombre+' · '+nombreCurso(s.cursoId));
  nodo(texto,'span',fechaCL(s.fechaRevision)+' · '+(s.tipo==='pedagogico'?'Pedagógico':'Convivencia')+' · '+s.estado);
  nodo(texto,'div',s.objetivo);
  if(s.estado==='cerrado')nodo(texto,'span','Cierre del '+fechaCL(s.fechaCierre)+' · '+s.resultado);
  if(puedeCerrar(s))accionLista(li,'Cerrar seguimiento',()=>pedirCierre(s));
  if(e)accionLista(li,'Ver ficha',()=>abrirFicha(e));
 }
}
let paginaPend=0;
function prepararPendientes(){
 const actividades=esAdmin()?['Entrevista','Citación','Compromiso','Seguimiento']:esDocente()?['Entrevista','Citación','Compromiso']:['Seguimiento'];
 opciones('actividadPend',[['','Todas las actividades'],...actividades.map(a=>[a,a])]);
 opciones('cursoPend',[['','Todos los cursos'],...cursosVisibles().map(c=>[c.id,c.nombre])]);
 dibujarPendientes();
}
function dibujarPendientes(){
 const lista=[],fecha=hoy(),curso=$('cursoPend').value,actividad=$('actividadPend').value,plazo=$('plazoPend').value;
 const porId=new Map(estudiantesVisibles().map(e=>[e.id,e]));
 const agregar=(grupo,tipo,estado,clave,detalle)=>{
  if(actividad&&actividad!==tipo)return;
  for(const r of grupo){
   const e=porId.get(r.estudianteId);
   if(!e||r.estado!==estado||curso&&curso!==r.cursoId)continue;
   const dia=r[clave],cuando=dia<fecha?'pasado':dia===fecha?'hoy':'futuro';
   if(plazo&&plazo!==cuando)continue;
   lista.push({r,e,dia,cuando,tipo,detalle:r[detalle]});
  }
 };
 agregar(entrevistasVisibles(),'Entrevista','programada','fecha','motivo');
 agregar(citacionesVisibles(),'Citación','programada','fecha','motivo');
 agregar(compromisosVisibles(),'Compromiso','pendiente','fechaLimite','descripcion');
 agregar(seguimientosVisibles(),'Seguimiento','pendiente','fechaRevision','objetivo');
 lista.sort((a,b)=>a.dia.localeCompare(b.dia)||a.e.nombre.localeCompare(b.e.nombre,'es'));
 const total=lista.length,tam=6;
 paginaPend=Math.max(0,Math.min(paginaPend,Math.ceil(total/tam)-1));
 const inicio=paginaPend*tam,fin=Math.min(total,inicio+tam);
 $('cantidadPend').textContent=total>tam?(inicio+1)+'–'+fin+' de '+total:total+(total===1?' pendiente':' pendientes');
 const ul=$('listaPend');ul.replaceChildren();
 if(!total)nodo(ul,'li','No hay pendientes para esta selección.');
 for(const {r,e,dia,cuando,tipo,detalle} of lista.slice(inicio,fin)){
  const li=nodo(ul,'li');
  const f=nodo(li,'time',cuando==='hoy'?'Hoy':fechaCL(dia));f.dateTime=dia;f.className=cuando;
  const texto=nodo(li,'div');
  nodo(texto,'strong',e.nombre+' · '+nombreCurso(r.cursoId));
  nodo(texto,'span',tipo+' · '+detalle);
  if(tipo==='Seguimiento'&&puedeCerrar(r))accionLista(li,'Cerrar seguimiento',()=>pedirCierre(r));
  if(tipo==='Compromiso'&&esDocente())accionLista(li,'Marcar cumplido',()=>editar('Cerrar compromiso',[['evidencia','Evidencia de cumplimiento','textarea']],({evidencia})=>{
   const i=compromisos.indexOf(r);
   if(i<0)throw Error('Revisa el estado del compromiso.');
   compromisos[i]=cerrarCompromiso({actor,registro:r,version:r.version,evidencia,ahora:new Date().toISOString()});
   render()
  }));
  accionLista(li,'Ver ficha',()=>abrirFicha(e));
 }
 $('paginadorPend').hidden=total<=tam;
 $('anteriorPend').disabled=inicio===0;$('siguientePend').disabled=fin===total;
}
for(const id of ['cursoPend','actividadPend','plazoPend'])$(id).onchange=()=>{paginaPend=0;dibujarPendientes()};
$('anteriorPend').onclick=()=>{paginaPend--;dibujarPendientes()};
$('siguientePend').onclick=()=>{paginaPend++;dibujarPendientes()};
vincularGestor();
const limpiarMasivo=conectarLotesDemo({esAdmin,cursos,estudiantes,guardar:render,hoy});


function datosDemo(){return {entrevistas,compromisos,citaciones,seguimientos,cursos,estudiantes,usuarios}}
let ultimaCopia;
try{ultimaCopia=localStorage.getItem(claveLocal)}catch{}
function guardarDemo(){
 try{
  if(localStorage.getItem(claveLocal)!==ultimaCopia){
   $('mensaje').textContent='La demostración cambió en otra pestaña. Esta ventana dejó de guardar. Exporta una copia si la necesitas y recarga la página.';
   return;
  }
  const nueva=JSON.stringify(datosDemo());
  if(nueva!==ultimaCopia)localStorage.setItem(claveLocal,nueva);
  ultimaCopia=nueva;
 }catch{$('mensaje').textContent='No se pudo guardar en este navegador. Exporta una copia antes de salir.'}
}
let restauracion=null;
function recuperarDemo(d,deshacer=false){
 if(!esAdmin())return;
 const estado=$('resultadoDemo');
 const actual=JSON.stringify(datosDemo());
 const nueva=JSON.stringify(d);
 if(actual===nueva){estado.textContent='Este respaldo coincide con los registros actuales.';return}
 const detalle=d.cursos.length+' cursos, '+d.estudiantes.length+' estudiantes ficticios, '+d.entrevistas.length+' entrevistas, '+d.compromisos.length+' compromisos, '+d.citaciones.length+' citaciones y '+d.seguimientos.length+' seguimientos.';
 if(!confirm((deshacer?'Volver a la sesión anterior':'Restaurar la demostración')+'\n\n'+detalle+'\n\nLos datos de prueba de este navegador se reemplazarán. ¿Continuar?'))return;
 if(localStorage.getItem(claveLocal)!==ultimaCopia)throw Error('Los datos cambiaron en otra pestaña. Recarga la página antes de restaurar.');
 localStorage.setItem(claveLocal,nueva);
 ultimaCopia=nueva;
 restauracion=deshacer?null:JSON.parse(actual);
 for(const [k,a] of Object.entries(datosDemo()))a.splice(0,a.length,...d[k]);
 Object.assign(actor,usuarios.find(u=>u.id==='A1'));
 limpiarVista();limpiarMasivo();$('archivoNomina').value='';$('editarFuncionario').value='';$('estadoFuncionario').textContent='';
 actualizarAccesos();aplicarPerfil();render();navegar('ajustes');
 $('revertirDemo').hidden=!restauracion;
 estado.textContent=(deshacer?'Restauración deshecha. ':'Respaldo restaurado. ')+detalle;
}
$('restaurar').onclick=()=>{if(esAdmin())$('archivoDemo').click()};
$('archivoDemo').onchange=async()=>{
 const f=$('archivoDemo').files[0],estado=$('resultadoDemo');
 $('archivoDemo').value='';
 if(!esAdmin()||!f)return;
 try{
  if(!/\.json$/i.test(f.name)||!f.size||f.size>4*1024*1024)throw Error('Selecciona un archivo JSON de demostración de hasta 4 MB.');
  const d=validarDemo(JSON.parse(await f.text()));
  recuperarDemo(d);
 }catch(err){estado.textContent=err instanceof SyntaxError?'El archivo no contiene JSON válido.':err.message}
};
$('revertirDemo').onclick=()=>{
 if(!restauracion||!esAdmin())return;
 try{recuperarDemo(restauracion,true)}catch(err){$('resultadoDemo').textContent=err.message}
};


aplicarPerfil();render();actualizarAccesos();$('accesoDemo').showModal();


const actaEjemplo={
 "entrevista":{"id":"DEMO-2027-001","estudianteId":"E1","usuarioId":"D1","cursoId":"C1","estado":"realizada","fecha":"2027-03-15","motivo":"Organizar la entrega de dos actividades pendientes de Historia y acordar cómo revisar los avances en casa.","antecedentes":"El estudiante completó la línea de tiempo en clases. Le falta explicar dos hechos y ubicar las rutas comerciales en el mapa. El apoderado comenta que pueden revisar la agenda los lunes y jueves.","acuerdos":"El docente entregará una pauta breve con un ejemplo resuelto. El estudiante llevará el mapa y la línea de tiempo el lunes 22 de marzo. Ese día se revisarán ambos trabajos y se dejará constancia en la agenda."},
 "estudiante":{"id":"E1","curso":"7° básico A","nombre":"Estudiante ficticio A"},
 "apoderado":{"nombre":"Apoderado ficticio A"},
 "funcionario":{"id":"D1","nombre":"Docente de prueba"},
 "compromisos":[{"entrevistaId":"DEMO-2027-001","descripcion":"Entregar la pauta y señalar las dos explicaciones que faltan.","responsable":"Docente","estado":"pendiente","fechaLimite":"2027-03-16"},
 {"entrevistaId":"DEMO-2027-001","descripcion":"Revisar la agenda y confirmar que ambas actividades estén listas.","responsable":"Apoderado","estado":"pendiente","fechaLimite":"2027-03-18"}]
};
let volverAlIngreso=false, anterior=null, desplazamiento=0;
function verActa(html,ejemplo=false){
 volverAlIngreso=$('accesoDemo').open;
 anterior=document.activeElement;
 desplazamiento=window.scrollY;
 if(volverAlIngreso)$('accesoDemo').close();
 $('pdfEjemplo').hidden=!ejemplo;
 $('driveEjemplo').hidden=!ejemplo;
 $('notaActa').textContent=ejemplo?'Solo datos ficticios. En «Probar con Drive» puedes guardar una copia del ejemplo con tu cuenta de Google.':'Esta acta se genera en tu navegador. En la ventana de impresión elige guardar como PDF.';
 $('hojaActa').innerHTML=html;
 document.body.classList.add('leyendo');
 $('vistaActa').hidden=false;
 document.title='Acta de entrevista · Nahuelbuta';
 $('volverActa').focus();
 window.scrollTo(0,0);
}
function cerrarActa(){
 if($('vistaActa').hidden)return;
 $('vistaActa').hidden=true;
 $('hojaActa').replaceChildren();
 document.body.classList.remove('leyendo');
 document.title='Gestión Nahuelbuta';
 if(location.hash==='#acta')history.replaceState(null,'',location.pathname+location.search);
 if(volverAlIngreso)$('accesoDemo').showModal();
 anterior?.focus({preventScroll:true});
 window.scrollTo(0,desplazamiento);
}
const verEjemplo=()=>verActa(generarActa(actaEjemplo),true);
$('verEjemplo').onclick=verEjemplo;
$('abrirEjemplo').onclick=verEjemplo;
$('imprimirActa').onclick=()=>window.print();
$('volverActa').onclick=cerrarActa;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('vistaActa').hidden){e.preventDefault();cerrarActa()}});
if(location.hash==='#acta')verEjemplo();
