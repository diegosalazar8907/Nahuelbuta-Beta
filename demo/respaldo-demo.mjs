// Solo acepta el formato exportado por la demostración. El gestor local usa .nhb.
const estructura={
 cursos:['nombre'],
 estudiantes:['nombre','cursoId','fechaMatricula','apoderado','contacto'],
 usuarios:['nombre','activo','rol','cursos'],
 entrevistas:['fecha','motivo','antecedentes','acuerdos','creadoEn','actualizadoEn'],
 compromisos:['entrevistaId','descripcion','responsable','fechaCreacion','fechaLimite','cerradoEn','evidencia'],
 citaciones:['fecha','motivo'],
 seguimientos:['objetivo','tipo','fechaRevision','resultado','fechaCierre']
};
const comunes=['estudianteId','usuarioId','cursoId','estado','version'];
const requeridos={entrevistas:['motivo','fecha'],compromisos:['descripcion','responsable','fechaCreacion','fechaLimite'],citaciones:['fecha','motivo'],seguimientos:['objetivo','fechaRevision']};
const estados={entrevistas:['programada','realizada'],compromisos:['pendiente','cumplido'],citaciones:['programada','anulada','asistencia','inasistencia'],seguimientos:['pendiente','cerrado']};
const texto=v=>typeof v==='string'&&v.trim().length>0&&v.length<=5000;
const fecha=v=>texto(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const objeto=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const comprobar=(condicion,msg)=>{if(!condicion)throw Error(msg||'El archivo no coincide con un respaldo de esta demostración.')};
export function validarDemo(d){
 comprobar(objeto(d)&&Object.keys(d).length===Object.keys(estructura).length);
 const indices={};
 for(const [grupo,forma] of Object.entries(estructura)){
  const lista=d[grupo],campos=['id',...forma,...(estados[grupo]?comunes:[])];
  comprobar(Array.isArray(lista)&&lista.length<=5000);
  const ind=indices[grupo]=new Map();
  for(const r of lista){
   comprobar(objeto(r)&&texto(r.id)&&/^[A-Za-z0-9_-]{1,90}$/.test(r.id)&&!ind.has(r.id));
   for(const [k,v] of Object.entries(r)){
    comprobar(campos.includes(k));
    if(k==='activo'||k==='cursos'||k==='version')continue;
    comprobar(texto(v)&&(!k.startsWith('fecha')||fecha(v)));
   }
   ind.set(r.id,r);
   if(!estados[grupo])comprobar(texto(r.nombre));
   else{
    comprobar(estados[grupo].includes(r.estado)&&Number.isInteger(r.version)&&r.version>0);
    comprobar(requeridos[grupo].every(k=>texto(r[k])));
    const est=indices.estudiantes.get(r.estudianteId),autor=indices.usuarios.get(r.usuarioId);
    comprobar(est&&autor&&est.cursoId===r.cursoId,'Hay registros sin estudiante, curso o profesional válido.');
    if(grupo==='seguimientos'){
     comprobar(r.tipo==='pedagogico'&&autor.rol==='utp'||r.tipo==='convivencia'&&autor.rol==='convivencia');
     if(r.estado==='cerrado')comprobar(fecha(r.fechaCierre)&&texto(r.resultado));
    }else comprobar(autor.rol==='docente');
    if(grupo==='entrevistas'&&r.estado==='realizada')comprobar(texto(r.antecedentes)&&texto(r.acuerdos));
    if(grupo==='compromisos'){
     const ent=indices.entrevistas.get(r.entrevistaId);
     comprobar(ent&&ent.estado==='realizada'&&ent.estudianteId===est.id&&ent.usuarioId===autor.id&&r.fechaLimite>=r.fechaCreacion);
     if(r.estado==='cumplido')comprobar(texto(r.evidencia));
    }
   }
  }
 }
 comprobar(indices.cursos.size>0);
 for(const e of d.estudiantes){
  comprobar(indices.cursos.has(e.cursoId)&&fecha(e.fechaMatricula));
  comprobar(/^estudiante ficticio\b/i.test(e.nombre)&&!/[;,\t"@0-9]/.test(e.nombre)&&e.nombre.length<=100,'Solo se pueden restaurar estudiantes ficticios de la beta.');
  comprobar(!e.apoderado||/^apoderado ficticio\b/i.test(e.apoderado));
  comprobar(!e.contacto||/^[-a-z0-9._]+@example\.invalid$/i.test(e.contacto));
 }
 const base={A1:['administrador','Administrador de prueba'],D1:['docente','Docente ficticio'],U1:['utp','UTP de prueba'],C2:['convivencia','Convivencia de prueba']};
 for(const [id,[rol,nombre]] of Object.entries(base)){
  const u=indices.usuarios.get(id);
  comprobar(u&&u.rol===rol&&u.nombre===nombre,'Faltan los perfiles de demostración.');
 }
 comprobar(indices.usuarios.get('A1').activo);
 for(const u of d.usuarios){
  comprobar(typeof u.activo==='boolean'&&Array.isArray(u.cursos)&&u.cursos.every(k=>indices.cursos.has(k)));
  if(!Object.hasOwn(base,u.id))comprobar(['docente','utp','convivencia'].includes(u.rol)&&/^funcionario ficticio\b/i.test(u.nombre));
 }
 return d;
}
