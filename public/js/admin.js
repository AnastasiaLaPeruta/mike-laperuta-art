// public/js/admin.js
import { setYear, showToast } from "./ui.js";
import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import {
  getFirestore, collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import {
  getStorage, ref, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-storage.js";

setYear();

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

const loginBox = document.querySelector("#loginBox");
const adminBox = document.querySelector("#adminBox");
const logoutBtn = document.querySelector("#logoutBtn");

const loginForm = document.querySelector("#loginForm");
const listingForm = document.querySelector("#listingForm");
const listingImage = document.querySelector("#listingImage");
const listingList = document.querySelector("#listingList");
const ordersBody = document.querySelector("#ordersBody");

loginForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const fd = new FormData(loginForm);
  try{
    await signInWithEmailAndPassword(auth, fd.get("email"), fd.get("password"));
    loginForm.reset();
  }catch(err){
    showToast(err.message || "Login failed.", true);
  }
});

logoutBtn.addEventListener("click", async ()=>{
  await signOut(auth);
});

onAuthStateChanged(auth, (user)=>{
  const loggedIn = !!user;
  loginBox.style.display = loggedIn ? "none" : "block";
  adminBox.style.display = loggedIn ? "block" : "none";
  logoutBtn.style.display = loggedIn ? "inline-flex" : "none";

  if (loggedIn){
    wireListings();
    wireOrders();
  }
});

async function wireListings(){
  const q = query(collection(db,"listings"), orderBy("createdAt","desc"));
  onSnapshot(q, (snap)=>{
    const items = snap.docs.map(d=>({id:d.id,...d.data()}));
    listingList.innerHTML = items.map(it=>{
      return `
        <div style="padding:8px 0;border-bottom:1px solid var(--line)">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
            <div>
              <b>${it.title || "Untitled"}</b>
              <span class="badge">$${Number(it.price||0).toFixed(2)}</span>
              <span class="badge">${it.size || "Size N/A"}</span>
              ${it.sold ? `<span class="badge" style="border-color:var(--danger);color:var(--danger)">SOLD</span>` : ``}
            </div>
            <div class="actions">
              <button class="chip" data-toggle-sold="${it.id}">${it.sold ? "Mark Unsold" : "Mark Sold"}</button>
            </div>
          </div>
        </div>
      `;
    }).join("") || `<div class="small" style="color:var(--muted)">No listings yet.</div>`;
  });

  listingList.addEventListener("click", async (e)=>{
    const btn = e.target.closest("[data-toggle-sold]");
    if (!btn) return;
    const id = btn.getAttribute("data-toggle-sold");
    const row = btn.closest("div");
    try{
      const refDoc = doc(db,"listings", id);
      // We do not read current state here, we toggle by trusting button label.
      const willMarkSold = btn.textContent.includes("Mark Sold");
      await updateDoc(refDoc, { sold: willMarkSold, soldAt: willMarkSold ? serverTimestamp() : null });
      showToast("Updated listing status.");
    }catch(err){
      showToast(err.message || "Could not update listing.", true);
    }
  });
}

listingForm?.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const file = listingImage.files?.[0];
  if (!file){
    showToast("Please select an image.", true);
    return;
  }

  const fd = new FormData(listingForm);

  try{
    const key = `listings/${Date.now()}_${file.name.replace(/\s+/g,"_")}`;
    const r = ref(storage, key);
    await uploadBytes(r, file);
    const url = await getDownloadURL(r);

    await addDoc(collection(db,"listings"),{
      title: fd.get("title"),
      price: Number(fd.get("price")),
      size: fd.get("size"),
      description: fd.get("description") || "",
      imageUrl: url,
      sold: false,
      createdAt: serverTimestamp()
    });

    listingForm.reset();
    listingImage.value = "";
    showToast("Listing published.");
  }catch(err){
    showToast(err.message || "Could not publish listing.", true);
  }
});

function wireOrders(){
  const q = query(collection(db,"orders"), orderBy("createdAt","desc"));
  onSnapshot(q, (snap)=>{
    const rows = snap.docs.map(d=>({id:d.id,...d.data()}));
    ordersBody.innerHTML = rows.map(o=>{
      const cust = o.customer || o.buyer || {};
      const addr = (cust.address) ? `${cust.address.address1}, ${cust.address.city} ${cust.address.state} ${cust.address.zip}` : "";
      const payment = `
        PayPal: ${cust.customerPaypal || ""}<br/>
        Venmo: ${cust.customerVenmo || ""}
      `;

      const type = o.type === "purchase" ? `Purchase<br/><span class="badge">${o.listingTitle||""}</span>` : `Request<br/><span class="badge">${o.requestType||""}</span>`;
      const details = o.type === "purchase"
        ? `Price: $${Number(o.listingPrice||0).toFixed(2)}<br/>Ship: ${addr}<br/>Notes: ${(o.notes||"")}`
        : `Size: ${o.size||""}<br/>Details: ${(o.details||"")}<br/>Ref: ${o.referenceImageUrl ? `<a class="pill" href="${o.referenceImageUrl}" target="_blank">Open</a>` : "None"}`;

      const st = o.status || {};
      const statusHtml = `
        <div class="small">
          Contacted: <b class="${st.contacted?'ok':''}">${st.contacted?'Yes':'No'}</b><br/>
          Paid: <b class="${st.paid?'ok':''}">${st.paid?'Yes':'No'}</b><br/>
          Shipped: <b class="${st.shipped?'ok':''}">${st.shipped?'Yes':'No'}</b><br/>
          Completed: <b class="${st.completed?'ok':''}">${st.completed?'Yes':'No'}</b>
        </div>
      `;

      return `
        <tr>
          <td>${type}</td>
          <td>
            <b>${cust.fullName || ""}</b><br/>
            ${cust.email || ""}<br/>
            ${cust.phone || ""}<br/>
            <span class="badge">${cust.bestContact || ""}</span>
          </td>
          <td>${details}</td>
          <td class="small">${payment}</td>
          <td>${statusHtml}</td>
          <td>
            <div class="actions">
              <button class="chip" data-st="contacted" data-id="${o.id}">Toggle Contacted</button>
              <button class="chip" data-st="paid" data-id="${o.id}">Toggle Paid</button>
              <button class="chip" data-st="shipped" data-id="${o.id}">Toggle Shipped</button>
              <button class="chip" data-st="completed" data-id="${o.id}">Toggle Completed</button>
            </div>
          </td>
        </tr>
      `;
    }).join("") || `<tr><td colspan="6" class="small" style="color:var(--muted)">No orders yet.</td></tr>`;
  });

  ordersBody.addEventListener("click", async (e)=>{
    const btn = e.target.closest("button[data-st]");
    if (!btn) return;

    const id = btn.getAttribute("data-id");
    const field = btn.getAttribute("data-st");

    try{
      const refDoc = doc(db,"orders", id);

      // Toggle by reading DOM is risky, but simplest starter:
      // We set it to true if it looks false in the table; otherwise false.
      // In production you would read current doc first.
      const cell = btn.closest("tr").querySelector("td:nth-child(5)");
      const text = cell?.innerText || "";
      const line = text.split("\n").find(x=>x.toLowerCase().startsWith(field));
      const isYes = (line || "").toLowerCase().includes("yes");
      const next = !isYes;

      await updateDoc(refDoc, { [`status.${field}`]: next });
      showToast("Updated order status.");
    }catch(err){
      showToast(err.message || "Could not update status.", true);
    }
  });
}
