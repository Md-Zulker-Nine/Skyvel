/* =========================================================
   Skyvel — shared UI + form delivery
   Change the inbox in CONFIG below to route enquiries.
   ========================================================= */

export const CONFIG = {
  inbox: "headhunter@skyvelsdnbhd.com",
  formEndpoint: "https://formsubmit.co/ajax/headhunter@skyvelsdnbhd.com",
  phone: "+60162225212",
  whatsapp: "60162225212",
};

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Toast ---------- */
export function toast(message, type = "success") {
  const stack = document.getElementById("toast-stack");
  if (!stack) return;

  const el = document.createElement("div");
  el.className = `toast${type === "error" ? " error" : ""}`;
  el.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      ${type === "error" ? '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/>' : '<path d="M20 6 9 17l-5-5"/>'}
    </svg>
    <span></span>`;
  el.querySelector("span").textContent = message;
  stack.appendChild(el);

  requestAnimationFrame(() => el.classList.add("show"));
  window.setTimeout(() => {
    el.classList.remove("show");
    window.setTimeout(() => el.remove(), 400);
  }, 4800);
}

/* ---------- FormSubmit delivery ---------- */
export async function submitToInbox(formData) {
  const response = await fetch(CONFIG.formEndpoint, {
    method: "POST",
    body: formData,
    headers: { Accept: "application/json" },
  });

  let data = {};
  try { data = await response.json(); } catch (_) { /* non-JSON response */ }

  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  if (data.success === false || data.success === "false") {
    throw new Error(data.message || "The form service rejected the submission.");
  }
  return data;
}

/* Build a mailto fallback so a message is never lost */
export function buildMailto(formData, subject) {
  const lines = [];
  formData.forEach((value, key) => {
    if (key.startsWith("_") || key === "attachment") return;
    if (typeof value === "string" && value.trim()) {
      lines.push(`${key.replace(/_/g, " ")}: ${value}`);
    }
  });
  const body = encodeURIComponent(lines.join("\n"));
  return `mailto:${CONFIG.inbox}?subject=${encodeURIComponent(subject)}&body=${body}`;
}

/* ---------- Phone sanity check ---------- */
export function validPhone(value) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 && /^[+\d][\d\s\-()]*$/.test(value.trim());
}

/* ---------- Navigation ---------- */
function initNav() {
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("nav-toggle");
  const menu = document.getElementById("mobile-menu");

  if (nav) {
    const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (toggle && menu) {
    let closeTimer = 0;
    const close = () => {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        if (!menu.classList.contains("is-open")) menu.hidden = true;
      }, 450);
    };
    const open = () => {
      window.clearTimeout(closeTimer);
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
      menu.hidden = false;
      document.body.classList.add("menu-open");
      requestAnimationFrame(() => menu.classList.add("is-open"));
    };

    toggle.addEventListener("click", () => {
      if (toggle.getAttribute("aria-expanded") === "true") close();
      else open();
    });

    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));

    document.addEventListener("click", (event) => {
      if (menu.hidden) return;
      if (!menu.contains(event.target) && !toggle.contains(event.target)) close();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        close();
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) close();
    });
  }
}

/* ---------- Scroll reveal ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -48px 0px" });

  items.forEach((el) => observer.observe(el));
}

/* ---------- Counters ---------- */
function initCounters() {
  const stats = document.querySelector(".stats");
  if (!stats) return;
  const nums = stats.querySelectorAll("[data-count]");
  if (!nums.length) return;

  const run = () => {
    nums.forEach((el) => {
      const target = Number(el.dataset.count || 0);
      if (reducedMotion || target === 0) { el.textContent = String(target); return; }
      const duration = 1300;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };

  if (!("IntersectionObserver" in window)) { run(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      run();
      observer.disconnect();
    }
  }, { threshold: 0.35 });
  observer.observe(stats);
}

/* ---------- 3D tilt + cursor spotlight ---------- */
function initInteractiveCards() {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (!finePointer || reducedMotion) return;

  document.querySelectorAll(".tilt").forEach((card) => {
    let frame = null;
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
    });
    card.addEventListener("pointerleave", () => {
      if (frame) cancelAnimationFrame(frame);
      card.style.transform = "";
    });
  });

  document.querySelectorAll(".spot").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    });
  });
}

/* ---------- FAQ accordion ---------- */
function initFaq() {
  const accordion = document.getElementById("faq-accordion");
  if (!accordion) return;

  const items = Array.from(accordion.querySelectorAll(".acc-item"));

  const closeItem = (item) => {
    item.classList.remove("is-open");
    const button = item.querySelector(".acc-btn");
    const panel = item.querySelector(".acc-panel");
    if (button) button.setAttribute("aria-expanded", "false");
    if (panel) panel.style.maxHeight = "0px";
  };

  items.forEach((item) => {
    const button = item.querySelector(".acc-btn");
    const panel = item.querySelector(".acc-panel");
    if (!button || !panel) return;

    button.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      items.forEach(closeItem);
      if (!isOpen) {
        item.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = `${panel.scrollHeight}px`;
      }
    });
  });

  window.addEventListener("resize", () => {
    const open = accordion.querySelector(".acc-item.is-open .acc-panel");
    if (open) open.style.maxHeight = `${open.scrollHeight}px`;
  });
}

/* ---------- Contact form ---------- */
function initContactForm() {
  const form = document.getElementById("contact-form");
  const status = document.getElementById("contact-status");
  const success = document.getElementById("contact-success");
  const again = document.getElementById("contact-again");
  if (!form) return;

  const button = form.querySelector('button[type="submit"]');
  const originalMarkup = button ? button.innerHTML : "";

  const showStatus = (message, kind) => {
    if (!status) return;
    status.className = `form-status show ${kind}`;
    status.innerHTML = message;
  };
  const hideStatus = () => {
    if (status) status.className = "form-status";
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideStatus();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const phone = form.querySelector('input[type="tel"]');
    if (phone && !validPhone(phone.value)) {
      showStatus("Please enter a valid phone number, including the country code if outside Malaysia.", "error");
      phone.focus();
      return;
    }

    const honey = form.querySelector('input[name="_honey"]');
    if (honey && honey.value.trim()) {
      form.hidden = true;
      if (success) success.classList.add("show");
      return;
    }

    const data = new FormData(form);
    data.set("page", "Homepage contact form");
    data.set("submitted_at", new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }));

    if (button) {
      button.disabled = true;
      button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
    }

    try {
      await submitToInbox(data);
      form.reset();
      form.hidden = true;
      if (success) success.classList.add("show");
      toast("Message sent — we will reply within one business day.");
    } catch (error) {
      form.hidden = false;
      if (success) success.classList.remove("show");
      const mailto = buildMailto(data, "Website enquiry — Skyvel");
      showStatus(
        `We couldn't reach the form service just now. You can <a href="${mailto}">send this message through your email app</a>, or WhatsApp us at <a href="https://wa.me/${CONFIG.whatsapp}" target="_blank" rel="noopener">+60 16-222 5212</a>.`,
        "error"
      );
      toast("Sending failed — use the email fallback.", "error");
      console.error("[Skyvel] Contact form error:", error);
    } finally {
      if (button) {
        button.disabled = false;
        button.innerHTML = originalMarkup;
      }
    }
  });

  if (again) {
    again.addEventListener("click", () => {
      if (success) success.classList.remove("show");
      form.hidden = false;
      hideStatus();
      const first = form.querySelector("input, select, textarea");
      if (first) first.focus();
    });
  }
}

/* ---------- Init ---------- */
export function initSite() {
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  initNav();
  initReveal();
  initCounters();
  initInteractiveCards();
  initFaq();
  initContactForm();
}
