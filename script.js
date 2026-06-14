/* ============================================================
   Burger House · Lógica del pedido
   Genera el mensaje dinámicamente y lo envía por WhatsApp.
   ============================================================ */

// Número de WhatsApp de prueba (formato internacional, solo dígitos)
const WHATSAPP_NUMBER = "5491112345678";

// ---------- Referencias a elementos del DOM ----------
const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
const addressField = document.getElementById("addressField");
const addressInput = document.getElementById("address");
const nameInput = document.getElementById("name");
const notesInput = document.getElementById("notes");
const sendBtn = document.getElementById("sendBtn");
const errorEl = document.getElementById("error");

/* ------------------------------------------------------------
   1. Mostrar/ocultar el campo de dirección según la entrega
   ------------------------------------------------------------ */
deliveryRadios.forEach(function (radio) {
  radio.addEventListener("change", function () {
    if (radio.value === "Envío a domicilio" && radio.checked) {
      addressField.style.display = "block"; // mostramos la dirección
    } else {
      addressField.style.display = "none";  // la ocultamos
      addressInput.value = "";               // y limpiamos el valor
    }
  });
});

/* ------------------------------------------------------------
   Helpers para leer las selecciones
   ------------------------------------------------------------ */

// Devuelve el valor de un grupo de radios (o null si no hay nada elegido)
function getRadioValue(name) {
  const selected = document.querySelector('input[name="' + name + '"]:checked');
  return selected ? selected.value : null;
}

// Devuelve un array con los valores de los checkboxes marcados
function getCheckedValues(name) {
  const checked = document.querySelectorAll('input[name="' + name + '"]:checked');
  return Array.from(checked).map(function (el) {
    return el.value;
  });
}

/* ------------------------------------------------------------
   2. Validar y enviar el pedido
   ------------------------------------------------------------ */
sendBtn.addEventListener("click", function () {
  errorEl.textContent = ""; // limpiamos errores previos

  // Leemos todas las selecciones
  const burger = getRadioValue("burger");
  const extras = getCheckedValues("extra");
  const sauces = getCheckedValues("sauce");
  const payment = getRadioValue("payment");
  const delivery = getRadioValue("delivery");
  const address = addressInput.value.trim();
  const name = nameInput.value.trim();
  const notes = notesInput.value.trim();

  // --- Validación 1: tiene que haber elegido una hamburguesa ---
  if (!burger) {
    showError("Elegí al menos una hamburguesa para continuar. 🍔");
    return;
  }

  // --- Validación 2: si es envío a domicilio, debe haber dirección ---
  if (delivery === "Envío a domicilio" && address === "") {
    showError("Escribí tu dirección para el envío a domicilio. 🛵");
    addressInput.focus();
    return;
  }

  // --- Armamos el mensaje ordenado ---
  const message = buildMessage({
    name: name,
    burger: burger,
    extras: extras,
    sauces: sauces,
    payment: payment,
    delivery: delivery,
    address: address,
    notes: notes,
  });

  // --- Abrimos WhatsApp con el mensaje codificado ---
  const url =
    "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  window.open(url, "_blank");
});

/* ------------------------------------------------------------
   3. Construir el texto del pedido
   ------------------------------------------------------------ */
function buildMessage(data) {
  const lines = [];

  lines.push("🍔 *NUEVO PEDIDO - BURGER HOUSE*");
  lines.push("");

  // Nombre del cliente (si lo cargó)
  if (data.name) {
    lines.push("👤 *Cliente:* " + data.name);
  }

  // Hamburguesa elegida
  lines.push("🍔 *Hamburguesa:* " + data.burger);

  // Extras (solo si eligió alguno)
  if (data.extras.length > 0) {
    lines.push("➕ *Extras:* " + data.extras.join(", "));
  }

  // Aderezos (solo si eligió alguno)
  if (data.sauces.length > 0) {
    lines.push("🥫 *Aderezos:* " + data.sauces.join(", "));
  }

  // Medio de pago (si lo eligió)
  if (data.payment) {
    lines.push("💳 *Pago:* " + data.payment);
  }

  // Entrega
  if (data.delivery) {
    lines.push("📦 *Entrega:* " + data.delivery);
    // Dirección solo si corresponde
    if (data.delivery === "Envío a domicilio" && data.address) {
      lines.push("📍 *Dirección:* " + data.address);
    }
  }

  // Aclaraciones (si las escribió)
  if (data.notes) {
    lines.push("📝 *Aclaraciones:* " + data.notes);
  }

  lines.push("");
  lines.push("¡Gracias! 🙌");

  return lines.join("\n");
}

/* ------------------------------------------------------------
   Mostrar mensaje de error
   ------------------------------------------------------------ */
function showError(text) {
  errorEl.textContent = text;
  // Llevamos la vista al mensaje para que el usuario lo vea
  errorEl.scrollIntoView({ behavior: "smooth", block: "center" });
}
