document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("actionBtn");
  const status = document.getElementById("status");

  if (btn && status) {
    btn.addEventListener("click", () => {
      status.textContent = "Tombol berhasil diklik!";
    });
  }
});
