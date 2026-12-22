import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ejemploMasivo,planFicticio} from '../demo/lotes-demo.mjs';
test('330 estudiantes ficticios forman 12 cursos, se reutiliza la abreviatura existente',()=>{
 const ejemplo=ejemploMasivo(),cursos=[{id:'C1',nombre:'7° A'}],m=[];
 const p=planFicticio(ejemplo,cursos,m);
 assert.deepEqual([p.cursosNuevos,p.nuevas,p.repetidas],[11,330,0]);
 for(const g of p.grupos){
  const id=g.cursoId||'nuevo-'+g.nombre;
  if(!g.cursoId)cursos.push({id,nombre:g.nombre});
  for(const nombre of g.nombres)m.push({cursoId:id,nombre})
 }
 const q=planFicticio(ejemplo,cursos,m);
 assert.deepEqual([q.cursosNuevos,q.nuevas,q.repetidas],[0,0,330]);
});
test('dos cursos equivalentes preexistentes bloquean la confirmación',()=>{
 const p=planFicticio(ejemploMasivo(),[{id:'C1',nombre:'7A'},{id:'C2',nombre:'7° básico A'}],[]);
 assert.ok(p.errores.length);
});
