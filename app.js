const KEY='tractor_entregas_v1';
const blank=()=>({clients:[],routes:[],lastKm:null,settings:{startAddress:''}});
function loadDatabase(){
  try {
    const raw=localStorage.getItem(KEY);
    const parsed=raw?JSON.parse(raw):null;
    if(!parsed || typeof parsed!=='object') return blank();
    return {clients:Array.isArray(parsed.clients)?parsed.clients:[],routes:Array.isArray(parsed.routes)?parsed.routes:[],lastKm:Number.isFinite(parsed.lastKm)?parsed.lastKm:null,settings:{startAddress:String(parsed.settings?.startAddress||'')}};
  } catch(err) {
    console.warn('Dados locais inválidos; iniciando uma base segura.',err);
    return blank();
  }
}
let db=loadDatabase();
let page='home', deferredInstall=null;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));return true}catch(err){console.error('Falha ao salvar dados',err);toast('Não foi possível salvar neste navegador. Verifique o espaço disponível.');return false}}
function toast(t){let e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2800)}
function dateNow(){return new Date().toLocaleDateString('pt-BR')}
function timeNow(){return new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function km(n){return Number(n||0).toLocaleString('pt-BR')}
function setPage(p){page=p;document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));render()}
function modal(html){$('#modalContent').innerHTML=html;$('#modal').classList.remove('hidden')}
function closeModal(){$('#modal').classList.add('hidden')}
$('#modalClose').onclick=closeModal;$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
$('#tabs').addEventListener('click',e=>{let b=e.target.closest('[data-page]');if(b)setPage(b.dataset.page)});
function render(){let v=$('#view');if(page==='home')v.innerHTML=home();if(page==='clients')v.innerHTML=clientsPage();if(page==='routes')v.innerHTML=routesPage();if(page==='history')v.innerHTML=historyPage();bindPage()}
function home(){let pending=db.routes.filter(r=>!r.finishedAt).length, done=db.routes.filter(r=>r.finishedAt).length, delivered=db.routes.reduce((a,r)=>a+(r.stops||[]).filter(s=>s.done).length,0);
return `<h1>Painel operacional</h1><p class="sub">${dateNow()} · Visão geral das entregas</p>
<div class="grid">
<div class="stat"><label>Clientes cadastrados</label><strong>${db.clients.length}</strong><small>Base de clientes</small></div>
<div class="stat"><label>Rotas em andamento</label><strong>${pending}</strong><small>Operações abertas</small></div>
<div class="stat"><label>Rotas concluídas</label><strong>${done}</strong><small>Histórico registrado</small></div>
<div class="stat"><label>Entregas realizadas</label><strong>${delivered}</strong><small>Total registrado</small></div>
</div>
<div class="dashboard-layout"><section><div class="actions"><button class="btn primary" data-action="newclient">+ Cadastrar cliente</button><button class="btn secondary" data-go="routes">Planejar rota</button></div>
<div class="panel"><h2>Quilometragem</h2><div class="metric-row"><div class="metric"><span>Último KM final</span><b>${db.lastKm===null?'—':km(db.lastKm)+' km'}</b></div><div class="metric"><span>Status</span><b style="font-size:15px">${pending?'Rota em aberto':'Disponível'}</b></div></div><p class="muted">O KM inicial da próxima rota será preenchido automaticamente com o último KM final registrado.</p></div></section>
<section class="panel"><h2>Acesso rápido</h2><div class="list">
<button class="btn secondary block" data-go="clients">Consultar clientes</button><button class="btn secondary block" data-go="routes">Planejar / iniciar rota</button><button class="btn secondary block" data-go="history">Consultar histórico detalhado</button>
</div></section></div>`}
function clientsPage(){return `<h1>Clientes</h1><p class="sub">Cadastro e localização dos destinatários</p><div class="actions"><button class="btn primary" data-action="newclient">+ Novo cliente</button><input class="search" id="clientSearch" placeholder="Pesquisar por nome, empresa ou cidade"></div><div id="clientList" class="list">${clientRows(db.clients)}</div>`}
function clientRows(arr){if(!arr.length)return `<div class="empty">Nenhum cliente cadastrado.</div>`;return arr.map(c=>`<div class="list-item"><div><strong>${esc(c.name)} ${c.company?'· '+esc(c.company):''}</strong><div class="muted">${esc([c.address,c.number,c.city,c.state].filter(Boolean).join(', '))}</div><div class="muted">${esc(c.phone||'')}</div></div><div class="item-actions"><button class="btn mini secondary" data-action="navigate" data-id="${c.id}">Abrir Maps</button><button class="btn mini secondary" data-action="editclient" data-id="${c.id}">Editar</button><button class="btn mini danger" data-action="deleteclient" data-id="${c.id}">Excluir</button></div></div>`).join('')}
function routesPage(){let open=db.routes.find(r=>!r.finishedAt);return `<h1>Rotas e entregas</h1><p class="sub">Selecione os clientes e abra a navegação do percurso pelo Google Maps.</p>${open?activeRoute(open):newRouteForm()}`}
function newRouteForm(){return `<div class="panel"><h2>1. Ponto de partida e retorno</h2><div class="field"><label>Endereço de saída *</label><input id="origin" value="${esc(db.settings.startAddress)}" placeholder="Informe o endereço inicial"></div><div class="field"><label>Ou utilizar minha localização atual</label><button class="btn secondary" data-action="getorigin">Usar GPS atual</button></div><div class="notice">O Google Maps utilizará os endereços cadastrados para traçar o percurso. Quanto mais completo o endereço, melhor a navegação.</div></div><div class="panel"><h2>2. Selecione os clientes</h2><input id="routeSearch" class="search" placeholder="Pesquisar cliente"><div id="routeClients">${db.clients.length?db.clients.map(c=>`<label class="checkrow"><input type="checkbox" name="stop" value="${c.id}"><span><b>${esc(c.name)}</b><br><small class="muted">${esc([c.address,c.number,c.city].filter(Boolean).join(', '))}</small></span></label>`).join(''):'<div class="empty">Cadastre clientes antes de planejar uma rota.</div>'}</div></div><button class="btn primary block" data-action="buildroute" ${db.clients.length?'':'disabled'}>Calcular sequência e criar rota</button>`}
function activeRoute(r){let next=r.stops.find(s=>!s.done);let completed=r.stops.filter(s=>s.done).length;return `<div class="panel"><div class="metric-row"><div class="metric"><span>Início</span><b>${esc(r.startedDate)} ${esc(r.startedTime)}</b></div><div class="metric"><span>KM inicial</span><b>${km(r.startKm)}</b></div><div class="metric"><span>Progresso</span><b>${completed}/${r.stops.length}</b></div></div><h2 style="margin-top:18px">Rota em andamento</h2><div class="map-launch-card"><div class="map-launch-icon">↗</div><div class="map-launch-copy"><b>${next?'Próxima entrega: '+esc(next.name):'Todas as entregas concluídas'}</b><span>${next?esc(next.address):'Você já concluiu todas as paradas desta rota.'}</span></div></div><div class="actions map-actions">${next?`<button class="btn primary" data-action="navigate-next" data-id="${r.id}">▶ Navegar até próxima entrega</button>`:''}<button class="btn secondary" data-action="fullmaps" data-id="${r.id}">Ver percurso completo no Google Maps</button></div><p class="muted">A navegação abre o Google Maps (ou o app instalado), com trajeto de carro e as paradas na sequência registrada.</p>${r.stops.map((s,i)=>`<div class="route-stop"><span class="number">${i+1}</span><div style="flex:1"><b>${esc(s.name)}</b><div class="route-line">${esc(s.address||'Endereço não informado')}</div><span class="pill ${s.done?'ok':'warn'}">${s.done?'Entregue':'Pendente'}</span></div><button class="btn mini secondary" data-action="stopdone" data-id="${s.clientId}">${s.done?'Desfazer':'Concluir'}</button><button class="btn mini secondary" data-action="navigate-stop" data-id="${s.clientId}">Maps</button></div>`).join('')}<div class="notice">Ao concluir a rota, informe o KM final do painel. Esse valor será obrigatório e passará a ser o KM inicial da próxima rota.</div><button class="btn primary block" data-action="finishroute" data-id="${r.id}">Finalizar rota e registrar KM final</button></div>`}
function historyPage(){let rows=db.routes.slice().reverse();let totalKm=rows.filter(r=>r.finishedAt).reduce((a,r)=>a+(Number(r.endKm)-Number(r.startKm)),0);let delivered=rows.reduce((a,r)=>a+(r.stops||[]).filter(s=>s.done).length,0);return `<h1>Histórico de entregas</h1><p class="sub">Registro das rotas, quilometragem e clientes atendidos</p><div class="grid"><div class="stat"><label>Rotas registradas</label><strong>${rows.length}</strong></div><div class="stat"><label>Entregas concluídas</label><strong>${delivered}</strong></div><div class="stat"><label>KM percorridos</label><strong>${km(totalKm)}</strong><small>Rotas finalizadas</small></div><div class="stat"><label>Último KM</label><strong>${db.lastKm===null?'—':km(db.lastKm)}</strong></div></div><div class="list" style="margin-top:18px">${rows.length?rows.map(r=>`<div class="panel"><div class="list-item" style="padding:0;border:0;background:none"><div><strong>${esc(r.startedDate)} · ${esc(r.startedTime)}</strong><div class="muted">${r.finishedAt?'Finalizada em '+esc(r.finishedDate)+' às '+esc(r.finishedTime):'Em andamento'}</div></div><span class="pill ${r.finishedAt?'ok':'warn'}">${r.finishedAt?'Concluída':'Aberta'}</span></div><div class="metric-row" style="margin:12px 0"><div class="metric"><span>KM inicial</span><b>${km(r.startKm)}</b></div><div class="metric"><span>KM final</span><b>${r.endKm==null?'—':km(r.endKm)}</b></div><div class="metric"><span>Percorridos</span><b>${r.endKm==null?'—':km(r.endKm-r.startKm)+' km'}</b></div></div><div class="muted">Clientes: ${r.stops.map(s=>esc(s.name)+(s.done?' ✓':'')).join(' · ')}</div></div>`).join(''):'<div class="empty">Nenhuma rota registrada até o momento.</div>'}</div>`}
function bindPage(){
  // Os botões data-go são atalhos de navegação entre as telas.
  document.querySelectorAll('[data-go]').forEach(button=>{
    button.onclick=()=>setPage(button.dataset.go);
  });
}
function clientForm(c={}){modal(`<h2>${c.id?'Editar':'Cadastrar'} cliente</h2><form id="clientForm"><input type="hidden" name="id" value="${esc(c.id||'')}"><div class="form-grid">
${field('Nome do cliente *','name',c.name,'text',true)}${field('Empresa / razão social','company',c.company)}${field('CPF / CNPJ','document',c.document)}${field('Telefone / WhatsApp','phone',c.phone,'tel')}
${field('Endereço *','address',c.address,'text',true)}${field('Número','number',c.number)}${field('Bairro','district',c.district)}${field('Cidade *','city',c.city,'text',true)}${field('Estado','state',c.state||'MT')}${field('CEP','zip',c.zip)}
<div class="field span2"><label>Coordenadas GPS (recomendado para otimizar rotas)</label><div class="form-grid"><input name="lat" placeholder="Latitude" value="${esc(c.lat||'')}"><input name="lng" placeholder="Longitude" value="${esc(c.lng||'')}"></div><button type="button" class="btn secondary mini" id="captureGps">Capturar minha localização</button></div>
<div class="field span2"><label>Observações</label><textarea name="notes">${esc(c.notes||'')}</textarea></div></div><div class="actions"><button class="btn primary" type="submit">Salvar cliente</button><button class="btn secondary" type="button" id="cancelForm">Cancelar</button></div></form>`);
$('#cancelForm').onclick=closeModal;$('#captureGps').onclick=()=>navigator.geolocation?.getCurrentPosition(p=>{let f=$('#clientForm');f.lat.value=p.coords.latitude.toFixed(7);f.lng.value=p.coords.longitude.toFixed(7);toast('Localização capturada')},()=>toast('Não foi possível obter GPS. Verifique a permissão.'));
$('#clientForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));if(!d.name||!d.address||!d.city){toast('Preencha nome, endereço e cidade.');return}let obj={...d,id:d.id||crypto.randomUUID(),lat:d.lat?Number(d.lat):null,lng:d.lng?Number(d.lng):null};if(d.id)db.clients=db.clients.map(x=>x.id===d.id?obj:x);else db.clients.push(obj);save();closeModal();render();toast('Cliente salvo com sucesso')}}
function field(label,name,value='',type='text',required=false){return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value||'')}" ${required?'required':''}></div>`}
function mapsDirectionsUrl({origin,destination,waypoints=[],navigate=false}){
  const params=new URLSearchParams();
  params.set('api','1');
  params.set('travelmode','driving');
  params.set('destination',destination);
  if(origin) params.set('origin',origin);
  if(waypoints.length) params.set('waypoints',waypoints.slice(0,9).join('|'));
  if(navigate) params.set('dir_action','navigate');
  return 'https://www.google.com/maps/dir/?'+params.toString();
}
function openMaps(url){
  // Safari/iPhone pode bloquear window.open em PWAs; navegar na mesma aba é confiável.
  window.location.assign(url);
}
function currentPositionForMaps(callback){
  if(!navigator.geolocation){callback('');return}
  navigator.geolocation.getCurrentPosition(
    pos=>callback(`${pos.coords.latitude},${pos.coords.longitude}`),
    ()=>callback(''),
    {enableHighAccuracy:true,timeout:12000,maximumAge:60000}
  );
}
function goMaps(address,origin=''){
  if(!address) return toast('Endereço de entrega não informado.');
  if(origin){
    openMaps(mapsDirectionsUrl({origin,destination:address,navigate:true}));
    return;
  }
  toast('Obtendo ponto de partida pelo GPS…');
  currentPositionForMaps(gpsOrigin=>{
    const start=gpsOrigin||db.settings.startAddress||'';
    openMaps(mapsDirectionsUrl({origin:start,destination:address,navigate:true}));
  });
}
function getClient(id){return db.clients.find(c=>c.id===id)}
function routeBuild(){let ids=[...document.querySelectorAll('input[name="stop"]:checked')].map(x=>x.value);let origin=$('#origin').value.trim();if(!origin){toast('Informe o endereço de saída.');return}if(!ids.length){toast('Selecione pelo menos um cliente.');return}if(db.lastKm===null){modal(`<h2>Primeira quilometragem</h2><p class="sub">Informe o KM atual do painel para iniciar o controle sequencial.</p><form id="firstKm"><div class="field"><label>KM inicial obrigatório</label><input name="km" type="number" min="0" step="1" required></div><button class="btn primary block">Confirmar KM e continuar</button></form>`);$('#firstKm').onsubmit=e=>{e.preventDefault();let n=Number(new FormData(e.target).get('km'));if(!Number.isFinite(n)||n<0)return;db.lastKm=n;save();closeModal();routeBuildWith(ids,origin)};return}routeBuildWith(ids,origin)}
function routeBuildWith(ids,origin){let stops=ids.map(id=>getClient(id)).filter(Boolean).map(c=>({clientId:c.id,name:c.name,address:[c.address,c.number,c.district,c.city,c.state].filter(Boolean).join(', '),lat:c.lat,lng:c.lng,done:false}));let ordered=optimize(stops);let startKm=db.lastKm;db.settings.startAddress=origin;let r={id:crypto.randomUUID(),origin,startedDate:dateNow(),startedTime:timeNow(),startKm,stops:ordered,finishedAt:null};db.routes.push(r);save();page='routes';render();toast('Rota iniciada com KM inicial '+km(startKm))}
function optimize(stops){let pending=stops.slice();if(pending.length<2)return pending;let all=pending.every(s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng));if(!all)return pending;let originCoord=null; // The origin address is not geocoded here; optimize from the first selected stop as a practical approximation.
let out=[],cur=pending.shift();out.push(cur);while(pending.length){let best=0,dist=Infinity;pending.forEach((s,i)=>{let d=haversine(cur,s);if(d<dist){dist=d;best=i}});cur=pending.splice(best,1)[0];out.push(cur)}return out}
function haversine(a,b){let rad=x=>x*Math.PI/180,dLat=rad(b.lat-a.lat),dLon=rad(b.lng-a.lng),x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
function finishRoute(id){let r=db.routes.find(x=>x.id===id);if(!r)return;modal(`<h2>Finalizar rota</h2><p class="sub">Informe exatamente a quilometragem indicada no painel do veículo.</p><div class="notice">KM inicial registrado: <b>${km(r.startKm)}</b>. O KM final não pode ser inferior ao inicial.</div><form id="finishForm"><div class="field"><label>KM final obrigatório *</label><input name="endKm" type="number" min="${r.startKm}" step="1" required></div><div class="field"><label>Observações</label><textarea name="notes"></textarea></div><button class="btn primary block">Confirmar finalização</button></form>`);$('#finishForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target)),n=Number(d.endKm);if(!Number.isFinite(n)||n<r.startKm){toast('KM final inválido.');return}r.endKm=n;r.finishedAt=new Date().toISOString();r.finishedDate=dateNow();r.finishedTime=timeNow();r.notes=d.notes;db.lastKm=n;save();closeModal();render();toast('Rota finalizada. KM atualizado para a próxima saída.')}}
document.addEventListener('click',e=>{
let go=e.target.closest('[data-go]');
if(go){e.preventDefault();setPage(go.dataset.go);return;}
let b=e.target.closest('[data-action]');if(!b)return;
e.preventDefault();
let a=b.dataset.action,id=b.dataset.id;
if(a==='newclient')clientForm();if(a==='editclient')clientForm(getClient(id));if(a==='deleteclient'){if(confirm('Excluir este cliente?')){db.clients=db.clients.filter(c=>c.id!==id);save();render()}}
if(a==='navigate'){let c=getClient(id);goMaps([c?.address,c?.number,c?.district,c?.city,c?.state].filter(Boolean).join(', '),db.settings.startAddress||'');}
if(a==='navigate-stop'){let c=getClient(id);let r=db.routes.find(x=>!x.finishedAt);goMaps([c?.address,c?.number,c?.district,c?.city,c?.state].filter(Boolean).join(', '),r?.origin||db.settings.startAddress||'')}
if(a==='getorigin'){
  if(!navigator.geolocation){toast('Este navegador não oferece localização GPS. Digite o endereço de saída.');return}
  toast('Obtendo localização GPS…');
  navigator.geolocation.getCurrentPosition(p=>{
    const value=`${p.coords.latitude},${p.coords.longitude}`;
    const field=$('#origin');if(field)field.value=value;
    db.settings.startAddress=value;save();toast('Ponto de partida GPS definido.');
  },()=>toast('Não foi possível obter GPS. Permita a localização ou digite o endereço.'),{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
}
if(a==='buildroute')routeBuild();
if(a==='stopdone'){let r=db.routes.find(x=>!x.finishedAt);let s=r?.stops.find(x=>x.clientId===id);if(s){s.done=!s.done;save();render()}}
if(a==='finishroute')finishRoute(id);
if(a==='navigate-next'){let r=db.routes.find(x=>x.id===id);let next=r?.stops.find(s=>!s.done);if(r&&next){const address=next.address||'';if(!address)return toast('O endereço da próxima entrega não foi informado.');openMaps(mapsDirectionsUrl({origin:r.origin||'',destination:address,navigate:true}))}}
if(a==='fullmaps'){let r=db.routes.find(x=>x.id===id);if(r){let remaining=r.stops.filter(s=>!s.done&&s.address);if(!remaining.length)return toast('Não há paradas pendentes com endereço.');let last=remaining[remaining.length-1],waypoints=remaining.slice(0,-1).map(s=>s.address);let url=mapsDirectionsUrl({origin:r.origin||undefined,destination:last.address,waypoints,navigate:false});openMaps(url)}}
});
document.addEventListener('input',e=>{if(e.target.id==='clientSearch'){$('#clientList').innerHTML=clientRows(db.clients.filter(c=>(c.name+' '+c.company+' '+c.city).toLowerCase().includes(e.target.value.toLowerCase())))}if(e.target.id==='routeSearch'){let q=e.target.value.toLowerCase();document.querySelectorAll('#routeClients .checkrow').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(q)?'flex':'none')}})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('#installBtn').classList.remove('hidden')});
$('#installBtn').onclick=async()=>{if(deferredInstall){deferredInstall.prompt();deferredInstall=null}else toast('No iPhone: use Compartilhar > Adicionar à Tela de Início.')};
// Inicialização resiliente: a tela principal é exibida mesmo se houver falha ao renderizar dados antigos.
function startApplication(){
  const splash=$('#splash'), app=$('#app');
  try {
    render();
  } catch(err) {
    console.error('Erro ao iniciar o aplicativo:',err);
    $('#view').innerHTML='<section class="panel"><h1>Aplicativo iniciado com aviso</h1><p class="sub">Não foi possível carregar algum dado salvo. Recarregue a página; seus dados locais não foram apagados.</p><button class="btn primary" onclick="location.reload()">Recarregar aplicativo</button></section>';
  }
  // Exibe a abertura da marca por um instante antes de mostrar o painel.
  window.setTimeout(()=>{
    splash.classList.add('hidden');
    app.classList.remove('hidden');
  }, 1100);
}
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(err=>console.warn('Service worker indisponível:',err)));
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',startApplication,{once:true});
else startApplication();
