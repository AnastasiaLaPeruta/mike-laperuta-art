// public/js/gallery.js
import { setYear, openModal, closeModal } from "./ui.js";

setYear();

const sample = [
  { title:"Piece One", size:"11x14", year:"2025", img:"https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=60", desc:"Replace with your real art." },
  { title:"Piece Two", size:"9x12", year:"2025", img:"https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=900&q=60", desc:"Add your description." },
  { title:"Piece Three", size:"Sketchcard", year:"2024", img:"https://images.unsplash.com/photo-1456081445129-830eb8d4bfc6?auto=format&fit=crop&w=900&q=60", desc:"Add your description." },
  { title:"Piece Four", size:"Comic Cover", year:"2024", img:"https://images.unsplash.com/photo-1526566762798-8fac9c07aaaf?auto=format&fit=crop&w=900&q=60", desc:"Add your description." }
];

const grid = document.querySelector("#galleryGrid");
grid.innerHTML = sample.map((x,i)=>`
  <div class="tile" data-i="${i}">
    <img src="${x.img}" alt="${x.title}">
    <div class="meta">
      <div class="name">${x.title}</div>
      <div class="mini">
        <span class="badge">${x.size}</span>
        <span class="badge">${x.year}</span>
      </div>
    </div>
  </div>
`).join("");

grid.addEventListener("click",(e)=>{
  const tile = e.target.closest(".tile");
  if (!tile) return;
  const item = sample[Number(tile.dataset.i)];
  document.querySelector("#modalTitle").textContent = item.title;
  document.querySelector("#modalH3").textContent = item.title;
  document.querySelector("#modalImg").src = item.img;
  document.querySelector("#modalDesc").textContent = item.desc;
  openModal();
});

document.querySelector("#closeModal")?.addEventListener("click", closeModal);
document.querySelector("#modal")?.addEventListener("click",(e)=>{
  if (e.target.id === "modal") closeModal();
});
