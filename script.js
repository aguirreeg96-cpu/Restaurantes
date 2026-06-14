/* ============================================================
   Burger House · Lógica del pedido
   Genera el mensaje dinámicamente y lo envía por WhatsApp.
   ============================================================ */

// Número de WhatsApp del local (formato internacional Argentina, solo dígitos)
// Genera enlaces del tipo: https://wa.me/5491123681155?text=...
const WHATSAPP_NUMBER = "5491123681155";

// Costo fijo del envío a domicilio
const DELIVERY_COST = 1500;

// ---------- Referencias a elementos del DOM ----------
const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
const addressField = document.getElementById("addressField");
const addressInput = document.getElementById("address");
const nameInput = document.getElementById("name");
const notesInput = document.getElementById("notes");
const sendBtn = document.getElementById("sendBtn");
const errorEl = document.getElementById("error");
const summaryList = document.getElementById("summaryList");
const totalAmount = document.getElementById("totalAmount");

// Formatea un número como precio en pesos (ej: 4800 -> "$4.800")
function formatPrice(value) {
  return "$" + value.toLocaleString("es-AR");
}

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
   Recalcular el resumen cada vez que cambia una opción
   ------------------------------------------------------------ */
const allInputs = document.querySelectorAll(
  'input[name="burger"], input[name="extra"], input[name="delivery"]'
);
allInputs.forEach(function (input) {
  input.addEventListener("change", updateSummary);
});

// Mostramos el resumen inicial al cargar la página
updateSummary();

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

// Devuelve un array de objetos { value, price } de los items marcados/elegidos
function getCheckedItems(name) {
  const checked = document.querySelectorAll('input[name="' + name + '"]:checked');
  return Array.from(checked).map(function (el) {
    return { value: el.value, price: Number(el.dataset.price || 0) };
  });
}

/* ------------------------------------------------------------
   Calcular el total del pedido
   ------------------------------------------------------------ */
function calcTotal() {
  let total = 0;

  // Precio de la hamburguesa elegida
  const burger = document.querySelector('input[name="burger"]:checked');
  if (burger) total += Number(burger.dataset.price || 0);

  // Precio de cada extra seleccionado
  getCheckedItems("extra").forEach(function (item) {
    total += item.price;
  });

  // Costo de envío si corresponde
  if (getRadioValue("delivery") === "Envío a domicilio") {
    total += DELIVERY_COST;
  }

  return total;
}

/* ------------------------------------------------------------
   Actualizar el resumen visible y el total en grande
   ------------------------------------------------------------ */
function updateSummary() {
  summaryList.innerHTML = ""; // limpiamos el resumen anterior

  const burger = document.querySelector('input[name="burger"]:checked');
  const extras = getCheckedItems("extra");
  const isDelivery = getRadioValue("delivery") === "Envío a domicilio";

  // Si no eligió nada todavía, mostramos un texto guía
  if (!burger && extras.length === 0 && !isDelivery) {
    addSummaryLine("Todavía no elegiste nada", "", true);
  } else {
    // Hamburguesa
    if (burger) {
      addSummaryLine(burger.value, formatPrice(Number(burger.dataset.price || 0)));
    }
    // Extras
    extras.forEach(function (item) {
      addSummaryLine(item.value, formatPrice(item.price));
    });
    // Envío
    if (isDelivery) {
      addSummaryLine("Envío a domicilio", formatPrice(DELIVERY_COST));
    }
  }

  // Total en grande
  totalAmount.textContent = formatPrice(calcTotal());
}

// Agrega una línea al resumen (concepto + precio)
function addSummaryLine(label, price, isEmpty) {
  const li = document.createElement("li");
  if (isEmpty) {
    li.className = "summary__empty";
    li.textContent = label;
  } else {
    li.innerHTML = "<span>" + label + "</span><span>" + price + "</span>";
  }
  summaryList.appendChild(li);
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
    showError("Elegí al menos una hamburguesa para continuar.");
    return;
  }

  // --- Validación 2: si es envío a domicilio, debe haber dirección ---
  if (delivery === "Envío a domicilio" && address === "") {
    showError("Escribí tu dirección para el envío a domicilio.");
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
    total: calcTotal(), // total final calculado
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
  const divider = "————————————————";

  // Encabezado limpio (un solo ícono, opcional)
  lines.push("*NUEVO PEDIDO · BURGER HOUSE*");
  lines.push(divider);

  // Nombre del cliente (si lo cargó)
  if (data.name) {
    lines.push("Cliente: " + data.name);
  }

  // Hamburguesa elegida
  lines.push("Hamburguesa: " + data.burger);

  // Extras (solo si eligió alguno)
  if (data.extras.length > 0) {
    lines.push("Extras: " + data.extras.join(", "));
  }

  // Aderezos (solo si eligió alguno)
  if (data.sauces.length > 0) {
    lines.push("Aderezos: " + data.sauces.join(", "));
  }

  // Medio de pago (si lo eligió)
  if (data.payment) {
    lines.push("Pago: " + data.payment);
  }

  // Entrega
  if (data.delivery) {
    lines.push("Entrega: " + data.delivery);
    // Dirección solo si corresponde
    if (data.delivery === "Envío a domicilio" && data.address) {
      lines.push("Dirección: " + data.address);
    }
  }

  // Aclaraciones (si las escribió)
  if (data.notes) {
    lines.push("Aclaraciones: " + data.notes);
  }

  // Total final del pedido
  lines.push(divider);
  lines.push("*TOTAL: " + formatPrice(data.total) + "*");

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

/* ------------------------------------------------------------
   4. Respaldo de imágenes
   Si alguna foto externa no carga, mostramos una ilustración
   de hamburguesa hecha en SVG (no depende de internet),
   así nunca se ve una imagen rota.
   ------------------------------------------------------------ */
const FALLBACK_IMG =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80">' +
      '<rect width="120" height="80" fill="#211d18"/>' +
      '<path d="M44 34c0-10 32-10 32 0z" fill="#ffce1f"/>' +
      '<circle cx="54" cy="29" r="1.2" fill="#211d18"/>' +
      '<circle cx="60" cy="27.6" r="1.2" fill="#211d18"/>' +
      '<circle cx="66" cy="29" r="1.2" fill="#211d18"/>' +
      '<rect x="44" y="36" width="32" height="5" rx="2.5" fill="#e63725"/>' +
      '<path d="M44 43c0 9 32 9 32 0z" fill="#ffce1f"/>' +
      '<text x="60" y="62" font-family="Arial, sans-serif" font-size="6" ' +
      'fill="#9a958c" text-anchor="middle">Burger House</text>' +
    "</svg>"
  );

// Reemplaza una imagen por el respaldo (evitando bucles)
function applyImageFallback(img) {
  if (img.dataset.fallback) return; // ya tiene respaldo
  img.dataset.fallback = "1";
  img.src = FALLBACK_IMG;
}

document.querySelectorAll("img").forEach(function (img) {
  // Si falla la carga, usamos el respaldo
  img.addEventListener("error", function () {
    applyImageFallback(img);
  });
  // Si la imagen ya terminó de cargar rota antes de este script, también
  if (img.complete && img.naturalWidth === 0) {
    applyImageFallback(img);
  }
});

/* ------------------------------------------------------------
   5. Animación de aparición al hacer scroll
   Agrega la clase .is-visible a los elementos .reveal cuando
   entran en pantalla. Es solo visual, no toca la lógica.
   ------------------------------------------------------------ */
(function setupReveal() {
  const revealEls = document.querySelectorAll(".reveal");

  // Si el navegador no soporta IntersectionObserver, mostramos todo
  if (!("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // se anima una sola vez
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  revealEls.forEach(function (el, index) {
    // Pequeño retardo escalonado entre elementos vecinos para un efecto elegante
    const parent = el.parentElement;
    const siblings = parent ? parent.querySelectorAll(":scope > .reveal") : [el];
    const position = Array.prototype.indexOf.call(siblings, el);
    el.style.transitionDelay = (Math.max(position, 0) % 6) * 0.08 + "s";
    observer.observe(el);
  });
})();
