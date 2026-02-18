// public/js/commission.js
import { setYear, showToast } from "./ui.js";
import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-storage.js";

setYear();

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

const form = document.querySelector("#requestForm");
const refInput = document.querySelector("#refImage");

form.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const fd = new FormData(form);

  try{
    let refUrl = "";
    const file = refInput.files?.[0];
    if (file){
      const key = `references/${Date.now()}_${file.name.replace(/\s+/g,"_")}`;
      const r = ref(storage, key);
      await uploadBytes(r, file);
      refUrl = await getDownloadURL(r);
    }

    const payload = {
      type:"commission",
      requestType: fd.get("requestType"),
      size: fd.get("size"),
      details: fd.get("details"),
      referenceImageUrl: refUrl,
      customer: {
        fullName: fd.get("fullName"),
        email: fd.get("email"),
        phone: fd.get("phone") || "",
        bestContact: fd.get("bestContact"),
        address: {
          address1: fd.get("address1"),
          address2: fd.get("address2") || "",
          city: fd.get("city"),
          state: fd.get("state"),
          zip: fd.get("zip"),
          country: fd.get("country")
        },
        customerPaypal: fd.get("customerPaypal"),
        customerVenmo: fd.get("customerVenmo"),
      },
      status: {
        contacted: false,
        paid: false,
        shipped: false,
        completed: false
      },
      createdAt: serverTimestamp()
    };

    await addDoc(collection(db,"orders"), payload);

    form.reset();
    window.location.href = "./contact.html?complete=request";
  }catch(err){
    showToast(err.message || "Could not submit request.", true);
  }
});
