import {autorizar} from './permisos.mjs';
export function crearSeguimiento({actor,matricula,id,tipo,fechaRevision,objetivo}){
 if(!['pedagogico','convivencia'].includes(tipo))throw Error('Tipo inválido');
 if(!autorizar(actor,tipo==='pedagogico'?'seguimientos.pedagogicos':'seguimientos.convivencia',matricula))throw Error('Acceso denegado');
 if(!id||!matricula.estudianteId||!objetivo?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(fechaRevision)||!Number.isFinite(Date.parse(fechaRevision))||new Date(fechaRevision).toISOString().slice(0,10)!==fechaRevision)throw Error('Datos inválidos');
 return {id,estudianteId:matricula.estudianteId,cursoId:matricula.cursoId,usuarioId:actor.id,tipo,fechaRevision,objetivo:objetivo.trim(),estado:'pendiente',version:1};
}

export function cerrarSeguimiento({actor,registro,version,resultado,fechaCierre}){
 const accion=registro.tipo==='pedagogico'?'seguimientos.pedagogicos':registro.tipo==='convivencia'?'seguimientos.convivencia':null;
 if(!accion||!autorizar(actor,accion,registro)||actor.id!==registro.usuarioId)throw Error('Solo puede cerrar el seguimiento quien lo registró y tenga el curso asignado.');
 if(registro.estado!=='pendiente'||registro.version!==version)throw Error('El seguimiento ya cambió. Revisa su estado.');
 if(typeof resultado!=='string'||!resultado.trim()||resultado.trim().length>5000)throw Error('Indica el resultado del seguimiento.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(fechaCierre)||!Number.isFinite(Date.parse(fechaCierre))||new Date(fechaCierre).toISOString().slice(0,10)!==fechaCierre)throw Error('Fecha inválida.');
 return {...registro,estado:'cerrado',version:version+1,resultado:resultado.trim(),fechaCierre};
}
