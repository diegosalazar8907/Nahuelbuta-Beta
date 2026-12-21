// Fechas civiles ISO YYYY-MM-DD en zona institucional; hoy debe proporcionarse explícitamente.
const dia = s => Date.parse(s + 'T00:00:00Z') / 86400000;
const meses = (s,n) => {const [y,m,d]=s.split('-').map(Number); const t=new Date(Date.UTC(y,m-1+n,1)); const max=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate(); t.setUTCDate(Math.min(d,max)); return t.toISOString().slice(0,10);};
export function generarAlertas({hoy, estudiantes=[], entrevistas=[], compromisos=[], citaciones=[], seguimientos=[]}) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(hoy)||!Number.isFinite(dia(hoy))) throw new Error('Fecha inválida');
 const resultado=[];
 const agregar=(tipo,id,estudianteId)=>resultado.push({id:tipo+':'+id,tipo,estudianteId});
 const activos=new Set(estudiantes.filter(e=>e.activo!==false).map(e=>e.id));
 for(const e of estudiantes.filter(e=>activos.has(e.id))){
 const fechas=entrevistas.filter(r=>r.estudianteId===e.id&&r.estado==='realizada'&&r.fecha<=hoy).map(r=>r.fecha).sort();
 const base=[e.fechaMatricula,e.inicioPeriodo,fechas.at(-1)].filter(Boolean).sort().at(-1);
 if(base&&meses(base,3)<=hoy) agregar('sin_entrevista',e.id,e.id);
 const ausencias=new Set(citaciones.filter(r=>r.estudianteId===e.id&&r.estado==='inasistencia'&&r.fecha<=hoy).map(r=>r.id));
 if(ausencias.size>=2) agregar('inasistencias',e.id,e.id);
 }
 for(const r of compromisos) if(activos.has(r.estudianteId)&&r.estado==='pendiente'&&dia(hoy)-dia(r.fechaCreacion)>=7) agregar('compromiso',r.id,r.estudianteId);
 for(const r of entrevistas) if(activos.has(r.estudianteId)&&r.estado==='programada'&&dia(r.fecha)-dia(hoy)===1) agregar('entrevista_manana',r.id,r.estudianteId);
 for(const r of seguimientos) if(activos.has(r.estudianteId)&&r.estado==='pendiente'&&r.fechaRevision&&r.fechaRevision<=hoy) agregar('seguimiento',r.id,r.estudianteId);
 return [...new Map(resultado.map(r=>[r.id,r])).values()];
}
