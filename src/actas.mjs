// La beta crea la vista de impresión en este navegador, con datos ficticios.
const escapar=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fecha=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):'Sin fecha';

export function generarActa({entrevista:e,estudiante,apoderado,funcionario,compromisos=[]}){
 if(e.estado!=='realizada')throw Error('La entrevista debe estar finalizada');
 if(estudiante.id!==e.estudianteId||funcionario.id!==e.usuarioId)throw Error('Identidad inconsistente');
 const personas=[['Estudiante',estudiante.nombre],['Apoderado/a',apoderado.nombre],['Docente',funcionario.nombre]];
 const resumen=[['Motivo',e.motivo],['Antecedentes',e.antecedentes],['Acuerdos',e.acuerdos]];
 const tareas=compromisos.filter(c=>c.entrevistaId===e.id);
 return `<header>
  <svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true">
   <rect width="40" height="40" rx="8" fill="#123e33"/>
   <path d="M5 28L18 10L24 19L29 14L35 28" fill="none" stroke="#f3cf64" stroke-width="1.8"/>
   <path d="M7 29H33" stroke="#fff" stroke-width="1.4"/>
  </svg>
  <div><strong>Liceo Polivalente Nahuelbuta</strong><small>Contulmo · Región del Biobío</small></div>
  <b>Datos ficticios</b>
 </header>
 <h1>Acta de entrevista con apoderado</h1>
 <div class="metaActa">Fecha de entrevista &nbsp; ${fecha(e.fecha)} &nbsp; / &nbsp; Curso &nbsp; ${escapar(estudiante.curso)}</div>
 <dl>${personas.map(([t,v])=>'<dt>'+t+'</dt><dd>'+escapar(v)+'</dd>').join('')}</dl>
 ${resumen.map(([t,v])=>'<h2>'+t+'</h2><p>'+escapar(v||'Sin registro')+'</p>').join('')}
 <h2>Compromisos y plazos</h2>
 ${tareas.length?'<ol>'+tareas.map(c=>'<li>'+escapar(c.descripcion)+'<small>Responsable: '+escapar(c.responsable)+' &nbsp; / &nbsp; Plazo: '+fecha(c.fechaLimite)+' &nbsp; / &nbsp; '+(c.estado==='cumplido'?'Cumplido':'Pendiente')+'</small></li>').join('')+'</ol>':'<p>Sin compromisos registrados.</p>'}
 <footer><span>Firma del apoderado/a</span><span>Firma del docente</span></footer>
 <small class="folio">Folio &nbsp; ${escapar(e.id)}</small>`;
}
