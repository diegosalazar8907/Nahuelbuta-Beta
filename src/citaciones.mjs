import {autorizar} from './permisos.mjs';
export function registrarCitacion({actor,matricula,id,fecha,motivo}){
 if(!autorizar(actor,'entrevistas.crear',matricula))throw Error('Acceso denegado');
 if(!id||!matricula.estudianteId||!motivo?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(fecha)||!Number.isFinite(Date.parse(fecha))||new Date(fecha).toISOString().slice(0,10)!==fecha)throw Error('Datos inválidos');
 return {id,estudianteId:matricula.estudianteId,cursoId:matricula.cursoId,usuarioId:actor.id,fecha,motivo:motivo.trim(),estado:'programada',version:1};
}
export function resolverCitacion({actor,registro,estado,version,hoy}){
 if(!autorizar(actor,'entrevistas.editar',registro))throw Error('Acceso denegado');
 if(registro.version!==version||registro.estado!=='programada'||!['asistencia','inasistencia','anulada'].includes(estado)||(estado!=='anulada'&&registro.fecha>hoy))throw Error('Transición inválida');
 return {...registro,estado,version:version+1};
}
