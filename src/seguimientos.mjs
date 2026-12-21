import {autorizar} from './permisos.mjs';
export function crearSeguimiento({actor,matricula,id,tipo,fechaRevision,objetivo}){
 if(!['pedagogico','convivencia'].includes(tipo))throw Error('Tipo inválido');
 if(!autorizar(actor,tipo==='pedagogico'?'seguimientos.pedagogicos':'seguimientos.convivencia',matricula))throw Error('Acceso denegado');
 if(!id||!matricula.estudianteId||!objetivo?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(fechaRevision)||!Number.isFinite(Date.parse(fechaRevision))||new Date(fechaRevision).toISOString().slice(0,10)!==fechaRevision)throw Error('Datos inválidos');
 return {id,estudianteId:matricula.estudianteId,cursoId:matricula.cursoId,usuarioId:actor.id,tipo,fechaRevision,objetivo:objetivo.trim(),estado:'pendiente',version:1};
}
