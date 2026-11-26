const pairingForm = document.getElementById("pairingForm");
const phoneInput = document.getElementById("phoneNumber");
const tosCheck = document.getElementById("tosCheck");
const errorArea = document.getElementById("errorArea");
const resultArea = document.getElementById("resultArea");
const pairingCodeDisplay = document.getElementById("pairingCodeDisplay");
const btnCopy = document.getElementById("btnCopy");
const btnSubmit = document.getElementById("btnSubmit");

function showError(msg) {
  errorArea.textContent = msg;
  errorArea.classList.remove("d-none");
  resultArea.classList.add("d-none");
}

function clearError() {
  errorArea.textContent = "";
  errorArea.classList.add("d-none");
}

async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback di bawah
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  return copied;
}

btnCopy?.addEventListener("click", async () => {
  const code = pairingCodeDisplay.textContent.trim();
  if (!code || code === "----") return;

  const ok = await copyToClipboard(code);
  if (ok) {
    const originalText = btnCopy.textContent;
    btnCopy.textContent = "✅";
    setTimeout(() => {
      btnCopy.textContent = originalText;
    }, 1500);
  } else {
    errorArea.textContent = "Gagal menyalin otomatis. Salin kode secara manual.";
    errorArea.classList.remove("d-none");
  }
});

pairingForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const phoneNumber = phoneInput.value.replace(/\D/g, "");
  phoneInput.value = phoneNumber;

  if (!phoneNumber.startsWith("62") && !phoneNumber.startsWith("60")) {
    return showError("Nomor WhatsApp wajib diawali dengan 62 atau 60.");
  }

  btnSubmit.disabled = true;
  btnSubmit.textContent = "Memproses...";

  try {
    const res = await fetch("/api/pairing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber }),
    });

    const data = await res.json();

    if (!res.ok || data.status === false) {
      return showError(data.message || "Gagal mendapatkan kode pairing.");
    }

    const code = data?.data?.pairingCode || data?.pairingCode || data?.code;
    if (!code) {
      return showError("Kode pairing tidak ditemukan pada respons server.");
    }

    pairingCodeDisplay.textContent = code;
    resultArea.classList.remove("d-none");
  } catch (err) {
    showError("Terjadi kesalahan jaringan saat menghubungi server.");
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = "Dapatkan Kode Pairing";
  }
});
