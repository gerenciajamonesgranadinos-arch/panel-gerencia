'use strict';
const PG={}; // lo que comparten la puerta y las pantallas
{
// La puerta: usuario, contraseña y código en equipos nuevos. Quien decide es el servidor; aquí no hay ningún dato.
const $=i=>document.getElementById(i),INACTIVO=30*6e4;
const g={lee:(s,k)=>{try{return s.getItem(k)||''}catch{return''}},pon:(s,k,v)=>{try{v?s.setItem(k,v):s.removeItem(k)}catch{}}};
let srv=g.lee(localStorage,'pg_srv'),tok=g.lee(sessionStorage,'pg_t'),reto='',otro='',ultimo=Date.now();
const m=location.hash.match(/^#s=([\w-]{20,200})$/);
if(m){history.replaceState(null,'',location.pathname);if(!srv||srv===m[1]){srv=m[1];g.pon(localStorage,'pg_srv',srv)}else otro=m[1]}

async function llama(o){
  let r;try{r=await fetch(`https://script.google.com/macros/s/${srv}/exec`,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)})}catch{return{ok:false,e:'red'}}
  try{return await r.json()}catch{return{ok:false,e:'fallo'}}
}
PG.pide=async o=>{const r=await llama({...o,t:tok});if(r.ok)return r;if(r.e==='sesion')fuera('La sesión se ha cerrado. Vuelve a entrar.');throw r.e};
function fuera(t){tok='';g.pon(sessionStorage,'pg_t','');if(t)g.pon(sessionStorage,'pg_m',t);location.reload()} // recargar borra de la memoria todo lo leído

const TXT={mal:'El usuario o la contraseña no son correctos.',codigo:'El código no es correcto.',alta:'El código de alta no es correcto o ha caducado. Saca otro con «Ver mi enlace».',caducado:'El código ha caducado. Vuelve a entrar para recibir otro.',usuario:'El usuario necesita entre 3 y 40 letras.',corta:'La contraseña necesita 12 caracteres o más.',facil:'Esa contraseña es demasiado fácil. No uses tu usuario ni números seguidos.',yaexiste:'Ya hay un usuario creado. Recarga la página.',correo:'No se ha podido mandar el código a tu correo. Prueba dentro de un rato.',red:'Sin conexión. Tu contraseña no se ha guardado: prueba otra vez cuando haya internet.',ocupado:'El servidor está ocupado. Espera un momento y prueba otra vez.'};
const dice=r=>r.e==='bloqueado'?`Demasiados intentos. Espera ${r.min} ${r.min===1?'minuto':'minutos'}.`:(TXT[r.e]||'No se ha podido entrar. Prueba otra vez.')+(r.quedan?` ${r.quedan===1?'Queda 1 intento':`Quedan ${r.quedan} intentos`}.`:'');
const pinta=h=>{$('puerta').innerHTML=h;$('puerta').querySelector('input')?.focus()};
const err='<p class="er" id="ee" role="alert" hidden></p>',ver='<label class="ver"><input type="checkbox" id="ver"> Ver la contraseña</label>';
const mal=t=>{const e=$('ee');e.textContent=t;e.hidden=false};
function envia(f){const F=$('puerta').querySelector('form');let va=false;F.addEventListener('submit',async e=>{e.preventDefault();if(va)return;va=true;const b=F.querySelector('.pr'),t=b.textContent;b.disabled=true;b.textContent='Un momento…';$('ee').hidden=true;try{await f()}finally{va=false;if(b.isConnected){b.disabled=false;b.textContent=t}}});
  $('ver')?.addEventListener('change',e=>F.querySelectorAll('[data-c]').forEach(i=>i.type=e.target.checked?'text':'password'))}
function dentro(r){if(r.t){tok=r.t;g.pon(sessionStorage,'pg_t',tok)}if(r.d)g.pon(localStorage,'pg_d',r.d);ultimo=Date.now();carga()}

// Las pantallas no están publicadas: llegan del servidor cuando ya se ha entrado
const blob=(t,x)=>URL.createObjectURL(new Blob([t],{type:x+';charset=utf-8'}));
async function carga(){
  nota('Abriendo el panel…');let P;
  try{P=(await PG.pide({a:'datos',q:'pantallas'})).d}catch(e){if(e==='sesion')return;nota(e==='red'?'Sin conexión. El panel necesita internet.':'No se ha podido abrir el panel.','<button class="btn pr" id="ot">Probar otra vez</button>');$('ot').onclick=carga;return}
  const base=new URL('.',location.href).href;PG.marco=n=>blob(P[n].html.replace('@@fuentes.css',base+'fuentes.css').replace('@@js',blob(P[n].js,'text/javascript')),'text/html');
  $('app').innerHTML=P.panel.html;$('sal').onclick=sale;
  const s=document.createElement('script');s.src=blob(P.panel.js,'text/javascript');s.onload=()=>{$('puerta').innerHTML='';$('puerta').hidden=true;$('app').hidden=false;PG.empieza()};document.body.append(s)}
async function sale(){const t=tok;tok='';await Promise.race([llama({a:'salir',t}),new Promise(r=>setTimeout(r,3000))]);fuera()}

function pideEntrar(aviso){
  pinta(`<form><h1>Panel de gerencia</h1><p class="note">Jamones Granadinos</p>${err}<label for="u">Usuario</label><input id="u" autocomplete="username" autocapitalize="none" spellcheck="false" required><label for="p">Contraseña</label><input id="p" type="password" data-c autocomplete="current-password" required>${ver}<button class="btn pr">Entrar</button><details><summary>He olvidado la contraseña</summary><p class="note">Abre con tu cuenta de Google la hoja «Panel de gerencia» y pulsa el menú Panel de gerencia › Borrar la contraseña. Después, Ver mi enlace.</p></details></form>`);
  if(aviso)mal(aviso);
  envia(async()=>{const r=await llama({a:'entrar',u:$('u').value,p:$('p').value,d:g.lee(localStorage,'pg_d')});if(!r.ok)return mal(dice(r));if(r.codigo){reto=r.r;return pideCodigo()}dentro(r)})}
function pideCodigo(){
  pinta(`<form><h1>Equipo nuevo</h1><p>Te he mandado un código de 6 números a tu correo de Google. Vale 10 minutos.</p>${err}<label for="c">Código</label><input id="c" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required><button class="btn pr">Entrar</button><button type="button" class="li" id="vol">Volver</button></form>`);
  $('vol').onclick=()=>pideEntrar();
  envia(async()=>{const r=await llama({a:'codigo',r:reto,c:$('c').value});if(r.ok)return dentro(r);if(r.e==='caducado')return pideEntrar(dice(r));mal(dice(r))})}
function pideCrear(){
  pinta(`<form><h1>Crea tu usuario</h1><p class="note">Solo se hace una vez. No le digas la contraseña a nadie, tampoco en un chat.</p>${err}<label for="c">Código de alta</label><input id="c" autocomplete="off" autocapitalize="characters" spellcheck="false" required><label for="u">Usuario</label><input id="u" autocomplete="username" autocapitalize="none" spellcheck="false" required><label for="p">Contraseña, 12 caracteres o más</label><input id="p" type="password" data-c autocomplete="new-password" required><label for="p2">Repite la contraseña</label><input id="p2" type="password" data-c autocomplete="new-password" required>${ver}<button class="btn pr">Crear y entrar</button></form>`);
  envia(async()=>{if($('p').value!==$('p2').value)return mal('Las dos contraseñas no son iguales.');const r=await llama({a:'crear',c:$('c').value,u:$('u').value,p:$('p').value});r.ok?dentro(r):mal(dice(r))})}
const nota=(t,b='')=>pinta(`<div class="c"><h1>Panel de gerencia</h1><p>${t}</p>${b}</div>`);
async function abre(){
  if(otro){nota('Este enlace lleva a un servidor distinto del que usa este equipo. Acéptalo solo si acabas de sacarlo tú de tu hoja.','<button class="btn pr" id="si">Usar el nuevo</button><button class="btn pr" id="no">Seguir con el de siempre</button>');
    $('si').onclick=()=>{srv=otro;otro='';tok='';g.pon(localStorage,'pg_srv',srv);g.pon(localStorage,'pg_d','');g.pon(sessionStorage,'pg_t','');abre()};$('no').onclick=()=>{otro='';abre()};return}
  if(!srv)return nota('Abre tu enlace personal. Está en tu hoja «Panel de gerencia», en el menú Panel de gerencia › Ver mi enlace.');
  if(tok)return dentro({});
  nota('Conectando…');const r=await llama({a:'estado'});
  if(!r.ok)return nota(r.e==='red'?'Sin conexión. El panel necesita internet.':'El servidor no responde.','<button class="btn pr" id="ot">Probar otra vez</button>'),$('ot').onclick=abre;
  const a=g.lee(sessionStorage,'pg_m');g.pon(sessionStorage,'pg_m','');r.alta?pideCrear():pideEntrar(a)}
for(const e of['pointerdown','keydown','wheel','touchmove'])addEventListener(e,()=>ultimo=Date.now(),{passive:true});
addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='pg-activo')ultimo=Date.now()});
const vigila=()=>{if(tok&&!$('app').hidden&&Date.now()-ultimo>INACTIVO)fuera('Se ha cerrado sola tras 30 minutos sin usarla.')};
setInterval(vigila,2e4);document.addEventListener('visibilitychange',()=>{if(!document.hidden)vigila()});
abre();
}
