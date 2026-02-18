// public/js/shop.js
import { setYear, showToast } from "./ui.js";
import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import {
  getFirestore, collection, query, where, orderBy, getDocs, doc, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

setYear();

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const shopGrid = document.querySelector("#shopGrid");
const selectedItem = document.querySelector("#selectedItem");
const purchaseForm = document.querySelector("#purchaseForm");

let selectedListingId = null;
let selectedListing = null;

async function loadListings(){
  shopGrid.innerHTML = `<div class="small" style="color:var(--muted)">Loading listings...</div>`;
  const q = query(collection(db,"listings"), orderBy("createdAt","desc"));
  const snap = await getDocs(q);

  const items = snap.docs.map(d=>({id:d.id, ...d.data()}));
  if (items.length === 0){
    shopGrid.innerHTML = `<div class="small" style="color:var(--muted)">No listings yet. Mike will add items from the admin dashboard.</div>`;
    return;
  }

  shopGrid.innerHTML = items.map(it=>{
    const sold = !!it.sold;
    return `
      <div class="card" data-id="${it.id}" style="cursor:pointer; opacity:${sold?0.55:1}">
        <div class="thumb">
          <img src="${it.imageUrl || ""}" alt="${it.title || "Listing"}" onerror="this.style.display='none'">
        </div>
        <div class="body">
          <div class="t">${it.title || "Untitled"}</div>
          <div class="m">
            <span class="badge">$${Number(it.price||0).toFixed(2)}</span>
            <span class="badge">${it.size || "Size N/A"}</span>
            ${sold ? `<span class="badge" style="border-color:var(--danger);color:var(--danger)">SOLD</span>` : ``}
          </div>
          <div class="m" style="margin-top:8px">${it.description || ""}</div>
        </div>
      </div>
    `;
  }).join("");
}

shopGrid.addEventListener("click",(e)=>{
  const card = e.target.closest(".card");
  if (!card) return;
  const id = card.dataset.id;
  // selection is allowed even if sold, but purchase will block
  selectedListingId = id;
  selectedItem.value = "Selected listing ID: " + id;
  showToast("Selected item. Complete the purchase form below.");
});

purchaseForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  if (!selectedListingId){
    showToast("Please select an item first by clicking a listing.", true);
    return;
  }

  const fd = new FormData(purchaseForm);
  const payload = Object.fromEntries(fd.entries());

  try{
    await runTransaction(db, async (tx)=>{
      const listingRef = doc(db,"listings",selectedListingId);
      const listingSnap = await tx.get(listingRef);
      if (!listingSnap.exists()) throw new Error("Listing no longer exists.");
      const listing = listingSnap.data();
      if (listing.sold) throw new Error("This item is already sold.");

      const orderRef = doc(collection(db,"orders"));
      tx.set(orderRef,{
        type:"purchase",
        listingId:selectedListingId,
        listingTitle: listing.title || "",
        listingPrice: listing.price || 0,
        buyer: {
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone || "",
          bestContact: payload.bestContact,
          address: {
            address1: payload.address1,
            address2: payload.address2 || "",
            city: payload.city,
            state: payload.state,
            zip: payload.zip,
            country: payload.country
          },
          customerPaypal: payload.customerPaypal,
          customerVenmo: payload.customerVenmo,
        },
        notes: payload.notes || "",
        status: {
          contacted: false,
          paid: false,
          shipped: false,
          completed: false
        },
        createdAt: serverTimestamp()
      });

      tx.update(listingRef, { sold:true, soldAt: serverTimestamp() });
    });

    purchaseForm.reset();
    selectedListingId = null;
    selectedItem.value = "";
    window.location.href = "./contact.html?complete=purchase";
  }catch(err){
    showToast(err.message || "Could not submit purchase.", true);
  }
});

loadListings();
