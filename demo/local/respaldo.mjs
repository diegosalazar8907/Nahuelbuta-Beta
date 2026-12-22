// Archivo local .nhb versión 1. Solo se usa Web Crypto del navegador.
const codificador=new TextEncoder();
const marca=codificador.encode('NHB-CURSOS-1\n');
async function llaveLocal(frase,sal){
 if(!globalThis.crypto?.subtle)throw Error('Abre el archivo descargado en una versión actual de Edge o Chrome.');
 const base=await crypto.subtle.importKey('raw',codificador.encode(frase.normalize('NFC')),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function proteger(datos,frase){
 if(frase.trim().length<12)throw Error('Usa una frase local de al menos 12 caracteres.');
 const sal=crypto.getRandomValues(new Uint8Array(16));
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const clave=await llaveLocal(frase,sal);
 const cuerpo=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:marca},clave,codificador.encode(JSON.stringify(datos)));
 return new Blob([marca,sal,iv,cuerpo],{type:'application/octet-stream'});
}
export async function recuperar(archivo,frase){
 if(!archivo||archivo.size<marca.length+44||archivo.size>64*1024*1024)throw Error('Selecciona un respaldo .nhb de hasta 64 MB.');
 const v=new Uint8Array(await archivo.arrayBuffer()),n=marca.length;
 if(!marca.every((x,i)=>v[i]===x))throw Error('Este archivo no corresponde a un respaldo de cursos de Nahuelbuta.');
 const clave=await llaveLocal(frase,v.slice(n,n+16));
 try{
  const cuerpo=await crypto.subtle.decrypt({name:'AES-GCM',iv:v.slice(n+16,n+28),additionalData:marca},clave,v.slice(n+28));
  return JSON.parse(new TextDecoder().decode(cuerpo));
 }catch{throw Error('No se pudo abrir. Revisa la frase o elige otra copia del respaldo.')}
}
