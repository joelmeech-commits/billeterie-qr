const $ = s => document.querySelector(s);
const money = n => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
let scanner = null;
$("#buyForm").addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const box = $("#buyResult"); box.classList.remove("hidden"); box.textContent = "Création de la demande…";
  try {
    const r = await fetch("/api/tickets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    const j = await r.json(); if(!r.ok) throw new Error(j.error);
    box.innerHTML = `<b>Demande enregistrée !</b><br>Identifiant : <code>${j.ticket.id}</code><br>Numéro : ${j.ticket.code}<br>Montant : ${money(j.ticket.amount)}<br><br>${j.paymentInstructions}<br><br><b>Important :</b> conservez cet identifiant. Votre QR Code apparaîtra après confirmation du paiement.`;
  } catch(err){box.textContent=err.message;}
});
$("#lookupForm").addEventListener("submit", async e => {
  e.preventDefault(); const id = new FormData(e.target).get("id");
  const box=$("#ticketResult"); box.textContent="Recherche…";
  try {
    const r=await fetch("/api/tickets/"+encodeURIComponent(id)); const t=await r.json(); if(!r.ok) throw new Error(t.error);
    box.innerHTML=`<div class="notice"><b>${t.name}</b><br>Ticket : ${t.code}<br>Montant : ${money(t.amount)}<br>Statut : <b>${t.status}</b>${t.qrDataUrl?`<p>Présentez ce QR Code à l'entrée :</p><img width="220" alt="QR Code du ticket" src="${t.qrDataUrl}">`:"<p>Le QR Code sera disponible après confirmation du paiement par l'organisateur.</p>"}</div>`;
  }catch(err){box.textContent=err.message;}
});
function headers(){return {"Content-Type":"application/json","x-admin-password":$("#adminPassword").value};}
$("#loadTickets").addEventListener("click", async()=>{
  const box=$("#ticketList"); box.textContent="Chargement…";
  try{
    const r=await fetch("/api/admin/tickets",{headers:headers()}); const list=await r.json(); if(!r.ok) throw new Error(list.error);
    box.innerHTML=list.length?list.map(t=>`<div class="ticket"><div><b>${escapeHtml(t.name)}</b><br><small>${escapeHtml(t.code)} · ${escapeHtml(t.provider)} · ${money(t.amount)} · ${t.status}</small></div>${t.status==="pending"?`<button class="button confirm" data-id="${t.id}">Confirmer paiement</button>`:""}</div>`).join(""):"Aucun ticket pour le moment.";
    document.querySelectorAll(".confirm").forEach(b=>b.addEventListener("click",()=>confirmTicket(b.dataset.id)));
  }catch(err){box.textContent=err.message;}
});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function confirmTicket(id){
  if(!confirm("Avez-vous vérifié que le paiement est bien arrivé sur le compte marchand ?"))return;
  const r=await fetch(`/api/admin/tickets/${id}/confirm`,{method:"POST",headers:headers()});const j=await r.json();alert(j.message||j.error);$("#loadTickets").click();
}
$("#startScan").addEventListener("click",async()=>{
  $("#scanResult").textContent="Autorisez l'accès à la caméra. Placez le QR Code dans le cadre.";
  if(scanner){await scanner.stop().catch(()=>{});scanner=null;}
  scanner=new Html5Qrcode("reader");
  try{
    await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:240,height:240}},async decoded=>{
      await scanner.stop();scanner=null;
      try{
        const r=await fetch("/api/scan",{method:"POST",headers:headers(),body:JSON.stringify({ticketId:decoded})});
        const j=await r.json();$("#scanResult").textContent=j.valid?`✅ ${j.message} Nom : ${j.name} — ${j.code}`:`⛔ ${j.message}`;
      }catch(err){$("#scanResult").textContent=err.message;}
    });
  }catch(err){$("#scanResult").textContent="Impossible d'ouvrir la caméra : "+err;}
});