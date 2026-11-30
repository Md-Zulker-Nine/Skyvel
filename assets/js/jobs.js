/* =========================================================
   Skyvel — job portal logic
   Filtering, sorting, job details, application delivery
   ========================================================= */

import { JOBS } from "./jobs-data.js";
import { initSite, submitToInbox, buildMailto, toast, validPhone, CONFIG } from "./ui.js";

const state = {
  query: "",
  sector: "All",
  location: "All",
  type: "All",
  sort: "newest",
};

const sectorClass = {
  "F&B": "fb",
  Factory: "factory",
  Hospitality: "hospitality",
  Facility: "facility",
  Corporate: "corporate",
};

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

const ICON_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
const ICON_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

const grid = document.getElementById("jobs-grid");
const empty = document.getElementById("jobs-empty");
const countEl = document.getElementById("job-count");
const searchInputs = [
  document.getElementById("hero-search-input"),
  document.getElementById("filter-search"),
].filter(Boolean);
const chips = Array.from(document.querySelectorAll(".chip[data-sector]"));
const locationSelect = document.getElementById("filter-location");
const typeSelect = document.getElementById("filter-type");
const sortSelect = document.getElementById("sort-select");

const jobModal = document.getElementById("job-modal");
const jobDetail = document.getElementById("job-detail");
const applyModal = document.getElementById("apply-modal");
const applyForm = document.getElementById("apply-form");
const applyFormWrap = document.getElementById("apply-form-wrap");
const applySuccess = document.getElementById("apply-success");
const applyStatus = document.getElementById("apply-status");
const applyPosition = document.getElementById("a-position");
const applyRoleLabel = document.getElementById("apply-role-label");
const applySuccessText = document.getElementById("apply-success-text");
const applyRef = document.getElementById("apply-ref");
const applySubmit = document.getElementById("apply-submit");

let currentJob = null;

/* ---------- Rendering ---------- */
function matches(job) {
  const q = state.query.trim().toLowerCase();
  const haystack = [job.title, job.sector, job.location, job.type, job.summary, ...job.tags].join(" ").toLowerCase();

  if (state.sector !== "All" && job.sector !== state.sector) return false;
  if (state.location !== "All" && job.location !== state.location) return false;
  if (state.type !== "All" && job.type !== state.type) return false;
  if (q && !haystack.includes(q)) return false;
  return true;
}

function getResults() {
  const results = JOBS.filter(matches);
  if (state.sort === "salary") results.sort((a, b) => b.salaryMax - a.salaryMax);
  else if (state.sort === "az") results.sort((a, b) => a.title.localeCompare(b.title));
  else results.sort((a, b) => a.postedDays - b.postedDays);
  return results;
}

function cardTemplate(job) {
  const cls = sectorClass[job.sector] || "";
  return `
    <article class="job-card glass spot">
      ${job.urgent ? '<span class="urgent">Urgent hire</span>' : ""}
      <div class="job-top">
        <span class="job-sector ${cls}">${esc(job.sector)}</span>
        <span class="job-posted">${esc(job.posted)}</span>
      </div>
      <h3>${esc(job.title)}</h3>
      <div class="job-meta">
        <span>${ICON_PIN}${esc(job.location)}</span>
        <span>${ICON_CLOCK}${esc(job.type)}</span>
      </div>
      <p class="job-summary">${esc(job.summary)}</p>
      <div class="job-tags">${job.tags.map((tag) => `<span>${esc(tag)}</span>`).join("")}</div>
      <div class="job-foot">
        <div class="salary">${esc(job.salary)}<small>/ month</small></div>
        <div class="job-actions">
          <button class="btn-text" type="button" data-detail="${esc(job.id)}">Details</button>
          <button class="btn btn-primary" type="button" data-apply="${esc(job.id)}">Apply</button>
        </div>
      </div>
    </article>`;
}

function renderJobs() {
  if (!grid) return;
  const results = getResults();
  grid.innerHTML = results.map(cardTemplate).join("");
  if (empty) empty.hidden = results.length > 0;
  if (countEl) countEl.textContent = String(results.length);
}

function syncSearch(value, source) {
  state.query = value;
  searchInputs.forEach((input) => {
    if (input !== source && input.value !== value) input.value = value;
  });
  renderJobs();
}

function scrollToPortal() {
  const portal = document.getElementById("jobs");
  if (portal) portal.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- Job detail ---------- */
function openJob(job) {
  if (!job || !jobModal || !jobDetail) return;
  const cls = sectorClass[job.sector] || "";

  jobDetail.innerHTML = `
    <div class="job-detail-head">
      <span class="job-sector ${cls}">${esc(job.sector)}</span>
      <h2 id="job-modal-title">${esc(job.title)}</h2>
      <div class="job-meta">
        <span>${ICON_PIN}${esc(job.location)}</span>
        <span>${ICON_CLOCK}${esc(job.type)}</span>
        <span>Posted ${esc(job.posted)}</span>
        ${job.urgent ? '<span style="color:#ffc4c4">Urgent hire</span>' : ""}
      </div>
    </div>

    <div class="job-detail-meta">
      <div><span class="mono">Salary</span><b>${esc(job.salary)}</b></div>
      <div><span class="mono">Location</span><b>${esc(job.location)}</b></div>
      <div><span class="mono">Type</span><b>${esc(job.type)}</b></div>
      <div><span class="mono">Sector</span><b>${esc(job.sector)}</b></div>
    </div>

    <div class="detail-section">
      <h4>About the role</h4>
      <p>${esc(job.summary)}</p>
    </div>
    <div class="detail-section">
      <h4>What you&rsquo;ll do</h4>
      <ul class="detail-list">${job.responsibilities.map((item) => `<li>${ICON_CHECK}<span>${esc(item)}</span></li>`).join("")}</ul>
    </div>
    <div class="detail-section">
      <h4>What we&rsquo;re looking for</h4>
      <ul class="detail-list">${job.requirements.map((item) => `<li>${ICON_CHECK}<span>${esc(item)}</span></li>`).join("")}</ul>
    </div>
    <div class="detail-section">
      <h4>What you&rsquo;ll get</h4>
      <ul class="detail-list perks">${job.perks.map((item) => `<li>${ICON_CHECK}<span>${esc(item)}</span></li>`).join("")}</ul>
    </div>

    <div class="modal-foot">
      <div class="salary">${esc(job.salary)}<small>per month · negotiable</small></div>
      <button class="btn btn-primary" type="button" data-apply-detail="${esc(job.id)}">
        Apply for this role ${ICON_ARROW}
      </button>
    </div>`;

  document.body.classList.add("modal-open");
  jobModal.showModal();
  jobModal.querySelector(".modal-panel").scrollTop = 0;
}

/* ---------- Apply ---------- */
function buildPositionOptions() {
  if (!applyPosition) return;
  const options = [
    '<option value="general">General application — any suitable role</option>',
    ...JOBS.map((job) => `<option value="${esc(job.id)}">${esc(job.title)} — ${esc(job.location)}</option>`),
  ];
  applyPosition.innerHTML = options.join("");
}

function resetApplyUI() {
  if (!applyForm) return;
  applyForm.reset();
  if (applyStatus) applyStatus.className = "form-status";
  if (applyFormWrap) applyFormWrap.hidden = false;
  if (applySuccess) applySuccess.classList.remove("show");
  if (applySubmit) {
    applySubmit.disabled = false;
    applySubmit.innerHTML = `Submit application ${ICON_ARROW}`;
  }
}

function openApply(job) {
  if (!applyModal) return;
  currentJob = job || null;
  resetApplyUI();

  if (applyPosition) applyPosition.value = job ? job.id : "general";
  if (applyRoleLabel) {
    applyRoleLabel.textContent = job ? `${job.title} · ${job.location}` : "General application — any suitable role";
  }

  document.body.classList.add("modal-open");
  applyModal.showModal();
  applyModal.querySelector(".modal-panel").scrollTop = 0;
  window.setTimeout(() => {
    const first = document.getElementById("a-name");
    if (first) first.focus({ preventScroll: true });
  }, 120);
}

function currentRoleName() {
  if (!currentJob) return "General application";
  return `${currentJob.title} — ${currentJob.location}`;
}

function reference() {
  const now = new Date();
  const stamp = [
    String(now.getFullYear()).slice(2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SKV-${stamp}-${rand}`;
}

function bindApplyForm() {
  if (!applyForm) return;

  applyPosition?.addEventListener("change", () => {
    currentJob = JOBS.find((job) => job.id === applyPosition.value) || null;
    if (applyRoleLabel) {
      applyRoleLabel.textContent = currentJob
        ? `${currentJob.title} · ${currentJob.location}`
        : "General application — any suitable role";
    }
  });

  applyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (applyStatus) applyStatus.className = "form-status";

    if (!applyForm.checkValidity()) {
      applyForm.reportValidity();
      return;
    }

    const phone = applyForm.querySelector('input[type="tel"]');
    if (phone && !validPhone(phone.value)) {
      if (applyStatus) {
        applyStatus.className = "form-status show error";
        applyStatus.textContent = "Please enter a valid phone number, including the country code if outside Malaysia.";
      }
      phone.focus();
      return;
    }

    const fileInput = document.getElementById("a-resume");
    if (fileInput?.files?.[0] && fileInput.files[0].size > 5 * 1024 * 1024) {
      if (applyStatus) {
        applyStatus.className = "form-status show error";
        applyStatus.textContent = "That file is over 5 MB. Please upload a smaller PDF or paste a resume link instead.";
      }
      return;
    }

    const honey = applyForm.querySelector('input[name="_honey"]');
    if (honey && honey.value.trim()) {
      if (applyFormWrap) applyFormWrap.hidden = true;
      if (applySuccess) applySuccess.classList.add("show");
      return;
    }

    const ref = reference();
    const data = new FormData(applyForm);
    data.set("position", currentRoleName());
    data.set("job_id", currentJob ? currentJob.id : "general");
    data.set("reference", ref);
    data.set("page", "Job portal application");
    data.set("submitted_at", new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }));

    if (!fileInput?.files?.length || fileInput.files[0].size === 0) data.delete("attachment");

    const original = applySubmit ? applySubmit.innerHTML : "";
    if (applySubmit) {
      applySubmit.disabled = true;
      applySubmit.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
    }

    try {
      await submitToInbox(data);
      if (applyFormWrap) applyFormWrap.hidden = true;
      if (applySuccess) applySuccess.classList.add("show");
      if (applyRef) applyRef.textContent = `REF: ${ref}`;
      if (applySuccessText) {
        applySuccessText.textContent = `Thank you. Your application for ${currentRoleName()} has been received. Our team will review it and reply within 3 working days.`;
      }
      applyModal.querySelector(".modal-panel").scrollTop = 0;
      toast("Application sent — good luck!");
    } catch (error) {
      const mailto = buildMailto(data, `Job application — ${currentRoleName()}`);
      if (applyStatus) {
        applyStatus.className = "form-status show error";
        applyStatus.innerHTML = `We couldn&rsquo;t send the form just now. <a href="${mailto}">Send it through your email app instead</a> and attach your resume manually, or WhatsApp us at <a href="https://wa.me/${CONFIG.whatsapp}" target="_blank" rel="noopener">+60 16-222 5212</a>.`;
      }
      toast("Application failed to send — use the email fallback.", "error");
      console.error("[Skyvel] Application error:", error);
    } finally {
      if (applySubmit) {
        applySubmit.disabled = false;
        applySubmit.innerHTML = original;
      }
    }
  });
}

/* ---------- Bindings ---------- */
function bindFilters() {
  const heroForm = document.getElementById("hero-search");
  heroForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.getElementById("hero-search-input");
    syncSearch(input ? input.value : "", input);
    scrollToPortal();
  });

  searchInputs.forEach((input) => {
    input.addEventListener("input", () => syncSearch(input.value, input));
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.sector = chip.dataset.sector || "All";
      chips.forEach((other) => {
        const active = other === chip;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      renderJobs();
    });
  });

  locationSelect?.addEventListener("change", () => {
    state.location = locationSelect.value;
    renderJobs();
  });
  typeSelect?.addEventListener("change", () => {
    state.type = typeSelect.value;
    renderJobs();
  });
  sortSelect?.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderJobs();
  });

  document.getElementById("filter-clear")?.addEventListener("click", () => {
    state.query = "";
    state.sector = "All";
    state.location = "All";
    state.type = "All";
    state.sort = "newest";

    searchInputs.forEach((input) => { input.value = ""; });
    chips.forEach((chip) => {
      const active = chip.dataset.sector === "All";
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    if (locationSelect) locationSelect.value = "All";
    if (typeSelect) typeSelect.value = "All";
    if (sortSelect) sortSelect.value = "newest";
    renderJobs();
  });

  document.querySelectorAll("[data-quick]").forEach((button) => {
    button.addEventListener("click", () => {
      const value = button.dataset.quick || "";
      syncSearch(value, null);
      scrollToPortal();
    });
  });
}

function bindPortalActions() {
  grid?.addEventListener("click", (event) => {
    const detailBtn = event.target.closest("[data-detail]");
    const applyBtn = event.target.closest("[data-apply]");

    if (detailBtn) {
      openJob(JOBS.find((job) => job.id === detailBtn.dataset.detail));
      return;
    }
    if (applyBtn) {
      openApply(JOBS.find((job) => job.id === applyBtn.dataset.apply));
    }
  });

  jobDetail?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-apply-detail]");
    if (!button) return;
    const job = JOBS.find((item) => item.id === button.dataset.applyDetail);
    jobModal.close();
    openApply(job);
  });

  document.getElementById("general-apply")?.addEventListener("click", () => openApply(null));
  document.getElementById("empty-apply")?.addEventListener("click", () => openApply(null));

  document.querySelectorAll('a[href="#apply"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openApply(null);
    });
  });
}

function bindDialogs() {
  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog")?.close());
  });

  document.querySelectorAll("dialog.modal").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]")) document.body.classList.remove("modal-open");
    });
  });
}

/* ---------- Init ---------- */
initSite();
buildPositionOptions();
renderJobs();
bindFilters();
bindPortalActions();
bindDialogs();
bindApplyForm();

if (window.location.hash === "#apply") {
  window.setTimeout(() => openApply(null), 300);
}
