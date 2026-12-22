import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectar,encabezado,limpiarCurso,sugerirCurso,planificar,aplicar,rutValido,validarEstado} from '../demo/local/modelo.mjs';
import {proteger,recuperar} from '../demo/local/respaldo.mjs';
import {cerrarSeguimiento,crearSeguimiento} from '../src/seguimientos.mjs';
const hoja=(lineas,curso='')=>{
 const filas=lineas.map((celdas,i)=>({numero:i+1,celdas}));
 const cab=encabezado(filas);
 return {filas,curso,cab,activa:true,mapa:detectar(filas[cab]?.celdas||[]),cambios:new Map(),omitidas:new Set(),titulo:'Ejemplo',archivo:'ejemplo.xlsx'};
};
const datos=[['Curso','Nombre','RUN','Teléfono'],['7A','Ejemplo Uno','12.345.678-5','555'],['7° básico B','Ejemplo Dos','','']];
const plan=(h,actuales=[],periodo=2027)=>planificar(h,periodo,actuales);
const cargar=q=>aplicar([],q,()=>crypto.randomUUID());
test('Niveles de enseñanza, letra y nombres de hoja',()=>{
 assert.equal(limpiarCurso('7º A'),'7° básico A');
 assert.equal(limpiarCurso('8B','B'),'8° básico B');
 assert.equal(limpiarCurso('5','A'),'5° básico A');
 assert.equal(limpiarCurso('1° básico A'),'1° básico A');
 assert.equal(limpiarCurso('2do medio','b'),'2° medio B');
 assert.equal(limpiarCurso('3MA'),'3° medio A');
 assert.equal(limpiarCurso('IV° medio B'),'4° medio B');
 assert.equal(limpiarCurso('Séptimo básico A'),'7° básico A');
 assert.equal(sugerirCurso('Nómina_8_A.xlsx'),'8° básico A');
 assert.equal(sugerirCurso('Hoja1'),'');
});
test('Fila de título, nombres, dos apellidos y DV separado',()=>{
 const h=hoja([['Lista de prueba'],['Nombre(s)','Apellido paterno','Apellido materno','RUT','D.V.','Grado','Letra'],['Prueba','Ñandú','Ríos','12345678','5','1','C']]);
 const p=plan([h]);
 assert.equal(h.cab,1);assert.equal(p.errores,0);
 assert.equal(p.filas[0].datos.nombre,'Prueba Ñandú Ríos');
 assert.equal(p.filas[0].datos.curso,'1° medio C');
 assert.equal(p.filas[0].datos.rut,'12345678-5');
 assert.equal(rutValido('12.345.678-1'),'');
 assert.equal(rutValido('0-0'),'');
 assert.equal(rutValido('6-k'),'6-K');
});
test('Una hoja sin RUN requiere curso y acepta nombres sin contacto',()=>{
 const h=hoja([['Nombres'],['Ejemplo Uno']]);
 assert.equal(plan([h]).aplicable,false);h.curso='7A';
 const q=plan([h]);assert.equal(q.sinRut,1);assert.equal(q.aplicable,true);
 h.mapa.rut=h.mapa.nombre;assert.equal(plan([h]).aplicable,false);
});
test('Homónimos y errores de celda se revisan',()=>{
 const h=hoja([['Nombre'],['Ejemplo Uno'],['Ejemplo Uno']],'3A');
 assert.equal(plan([h]).errores,2);
 h.omitidas.add(2);assert.equal(plan([h]).aplicable,true);
 assert.equal(plan([hoja([['Nombre','Apellido'],['Prueba','#ERROR DE CELDA']],'3A')]).errores,1);
});
test('Importación de varios cursos sin reemplazar registros ausentes',()=>{
 const q=plan([hoja(datos)]);
 assert.equal(q.nuevas,2);assert.equal(q.cursos,2);
 const actuales=cargar(q);
 const copia=plan([hoja(datos)],actuales);
 assert.equal(copia.repetidas,2);assert.equal(copia.aplicable,false);
 const actualizado=plan([hoja([datos[0],['7 A','Ejemplo Uno actualizado','12345678-5','']])],actuales);
 assert.equal(actualizado.cambios,1);
 const salida=aplicar(actuales,actualizado,()=>crypto.randomUUID());
 assert.equal(salida.length,2);assert.equal(salida[0].telefono,'555');assert.equal(salida[0].id,actuales[0].id);
 assert.equal(plan([hoja(datos)],actuales,2028).nuevas,2);
});
test('Conflicto de curso para un RUN bloquea toda la carga',()=>{
 const otro=hoja([datos[0],['8A','Ejemplo Uno','12345678-5']]);
 const p=plan([hoja(datos),otro]);assert.equal(p.errores,2);assert.throws(()=>cargar(p));
 assert.equal(plan([otro],cargar(plan([hoja(datos)]))).errores,1);
 assert.equal(plan([hoja([datos[0],datos[1],datos[1]])]).repetidas,1);
});
test('Respaldo cifrado recuperable con frase local y rechazo de copia dañada',async()=>{
 const d={periodo:2027,matriculas:validarEstado(cargar(plan([hoja(datos)])))};
 const frase='Ejemplo local de prueba';
 const blob=await proteger(d,frase);
 assert.deepEqual(await recuperar(blob,frase),d);
 await assert.rejects(recuperar(blob,'Otro ejemplo de prueba'));
 await assert.rejects(recuperar(blob.slice(0,blob.size-1),frase));
 assert.throws(()=>validarEstado([...d.matriculas,...d.matriculas]));
});
test('Cierre limitado al profesional del área y curso con un resultado',()=>{
 const actor={id:'U1',activo:true,rol:'utp',cursos:['C1']};
 const registro=crearSeguimiento({actor,matricula:{cursoId:'C1',estudianteId:'e1'},id:'S1',tipo:'pedagogico',fechaRevision:'2027-03-19',objetivo:'Revisión de prueba'});
 const params={registro,actor,version:1,fechaCierre:'2027-03-19',resultado:'Revisión realizada'};
 assert.throws(()=>cerrarSeguimiento({...params,resultado:''}));
 for(const cambio of [{rol:'docente'},{id:'U2'},{cursos:[]},{activo:false},{rol:'convivencia'}])assert.throws(()=>cerrarSeguimiento({...params,actor:{...actor,...cambio}}));
 const cerrado=cerrarSeguimiento(params);assert.equal(cerrado.estado,'cerrado');
 assert.throws(()=>cerrarSeguimiento({...params,registro:cerrado}));
});
