import {autorizar} from './permisos.mjs';
export function crearCompromiso({actor,entrevista,id,descripcion,responsable,fechaCreacion,fechaLimite}){
 if(!autorizar(actor,'compromisos.gestionar',entrevista))throw Error('Acceso denegado');
 if(entrevista.estado!=='realizada')throw Error('Entrevista no realizada');
 if(!id||!descripcion?.trim()||!responsable?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(fechaCreacion)||!/^\d{4}-\d{2}-\d{2}$/.test(fechaLimite)||fechaLimite<fechaCreacion)throw Error('Datos inválidos');
 return {id,entrevistaId:entrevista.id,estudianteId:entrevista.estudianteId,cursoId:entrevista.cursoId,usuarioId:actor.id,descripcion:descripcion.trim(),responsable:responsable.trim(),fechaCreacion,fechaLimite,estado:'pendiente',version:1};
}
export function cerrarCompromiso({actor,registro,version,evidencia,ahora}){
 if(!autorizar(actor,'compromisos.gestionar',registro))throw Error('Acceso denegado');
 if(registro.version!==version||registro.estado!=='pendiente'||!evidencia?.trim())throw Error('Conflicto o evidencia faltante');
 return {...registro,estado:'cumplido',evidencia:evidencia.trim(),cerradoEn:ahora,version:version+1};
}
