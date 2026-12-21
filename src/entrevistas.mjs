import {autorizar} from './permisos.mjs';
const texto=(v,max)=>{const s=String(v??'').trim();if(!s||s.length>max)throw Error('Campo obligatorio o demasiado largo');return s;};
const fecha=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Fecha inválida');return v;};
// actor y matrícula deben provenir del servidor, nunca del formulario.
export function crearEntrevista({actor,matricula,datos,id,ahora}){
 if(!autorizar(actor,'entrevistas.crear',{cursoId:matricula.cursoId}))throw Error('Acceso denegado');
 if(!id||!ahora||!matricula.estudianteId)throw Error('Identificadores obligatorios');
 return {id,estudianteId:matricula.estudianteId,cursoId:matricula.cursoId,usuarioId:actor.id,fecha:fecha(datos.fecha),motivo:texto(datos.motivo,500),estado:'programada',creadoEn:ahora,version:1};
}
export function finalizarEntrevista({actor,entrevista,datos,version,ahora}){
 if(!autorizar(actor,'entrevistas.editar',entrevista))throw Error('Acceso denegado');
 if(entrevista.version!==version||entrevista.estado!=='programada')throw Error('Conflicto de estado o versión');
 return {...entrevista,estado:'realizada',antecedentes:texto(datos.antecedentes,5000),acuerdos:texto(datos.acuerdos,5000),actualizadoEn:ahora,version:version+1};
}
