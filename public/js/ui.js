// public/js/ui.js
export function setYear() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

export function showToast(msg, isError=false){
  const holder = document.querySelector("#toast");
  if (!holder) return alert(msg);
  holder.textContent = msg;
  holder.className = isError ? "notice err" : "notice ok";
  holder.style.display = "block";
  setTimeout(()=>{ holder.style.display="none"; }, 5000);
}

export function openModal(){
  document.querySelector("#modal")?.classList.add("open");
}
export function closeModal(){
  document.querySelector("#modal")?.classList.remove("open");
}
