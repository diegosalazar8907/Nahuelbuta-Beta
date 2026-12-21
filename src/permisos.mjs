// Política preliminar: aplicar exclusivamente con identidad y asignaciones verificadas en servidor.
const roles={administrador:['usuarios.gestionar','cursos.gestionar','nominas.importar'],docente:['entrevistas.crear','entrevistas.leer','entrevistas.editar','compromisos.gestionar','estudiantes.leer'],utp:['estudiantes.leer','seguimientos.pedagogicos','reportes.pedagogicos'],convivencia:['estudiantes.leer','seguimientos.convivencia','reportes.convivencia']};
export function autorizar(actor,accion,recurso={}){
 if(!actor?.id||actor.activo!==true||!Object.hasOwn(roles,actor.rol)||!roles[actor.rol].includes(accion))return false;
 if(actor.rol==='administrador')return true;
 if(!recurso.cursoId||!Array.isArray(actor.cursos)||!actor.cursos.includes(recurso.cursoId))return false;
 if(['entrevistas.editar','compromisos.gestionar','entrevistas.leer'].includes(accion))return recurso.usuarioId===actor.id;
 return true;
}
