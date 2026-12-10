const $ = s => document.querySelector(s);
let currentOrderId = null;
const money = n => Number(n).toLocaleString("fr-FR") + " FCFA";

$("#buyForm").addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const box = $("#buyResult");
  box.classList.remove("hidden");
  box.textContent = "Création de la commande…";
  $("#proofBox").classList.add("hidden");
  try {
    const r = await fetch("/api/tickets", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    const out = await r.json();
    if (!r.ok) throw new Error(out.error || "Impossible de créer la commande.");
    currentOrderId = out.ticket.id;
    $("#orderRef").textContent = out.payment.reference;
    $("#orderAmount").textContent = money(out.payment.amount);
    $("#orderProvider").textContent = out.payment.provider;
    $("#orderReceiver").textContent = out.payment.receiver;
    box.textContent = "Commande créée. Effectuez le paiement exact, puis envoyez votre preuve ci-dessous.";
    $("#proofBox").classList.remove("hidden");
    $("#proofMessage").textContent = "";
    $("#whatsappLink").classList.add("hidden");
    $("#proofForm").reset();
    $("#verification input[name=id]").value = currentOrderId;
  } catch(err) { box.textContent = err.message; }
});

$("#proofForm").addEventListener("submit", async e => {
  e.preventDefault();
  if (!currentOrderId) return;
  const data = Object.fromEntries(new FormData(e.target));
  $("#proofMessage").textContent = "Envoi de la preuve…";
  try {
    const r = await fetch(`/api/tickets/${encodeURIComponent(currentOrderId)}/proof`, {
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({payerName:data.payerName,payerPhone:data.payerPhone,transactionId:data.transactionId})
    });
    const out = await r.json();
    if (!r.ok) throw new Error(out.error || "Erreur d'envoi.");
    $("#proofMessage").textContent = out.message;
    if (out.whatsappUrl) {
      $("#whatsappLink").href = out.whatsappUrl;
      $("#whatsappLink").classList.remove("hidden");
    }
    $("#proofForm button").disabled = true;
    $("#proofForm button").textContent = "Preuve envoyée";
  } catch(err) { $("#proofMessage").textContent = err.message; }
});

$("#lookupForm").addEventListener("submit", async e => {
  e.preventDefault();
  const id = new FormData(e.target).get("id").trim();
  const box = $("#ticketResult");
  box.textContent = "Vérification…";
  try {
    const r = await fetch(`/api/tickets/${encodeURIComponent(id)}`);
    const t = await r.json();
    if (!r.ok) throw new Error(t.error || "Ticket introuvable.");
    box.replaceChildren();
    const status = document.createElement("p");
    status.textContent = `${t.message} Référence : ${t.reference} — Statut : ${t.status}`;
    box.appendChild(status);
    if (t.qrDataUrl) {
      const code = document.createElement("p"); code.textContent = `Code : ${t.code}`;
      const img = document.createElement("img"); img.src = t.qrDataUrl; img.alt = "QR code du ticket"; img.width = 220;
      box.append(code,img);
    }
  } catch(err) { box.textContent = err.message; }
});
