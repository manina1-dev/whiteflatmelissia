(function () {
  const H = window.FLAT || {};
  const photos = H.photos || [];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Small copies for the gallery grid, full files everywhere else
  const sized = (src, w) => (w <= 720 ? src.replace("images/", "images/thumbs/") : src);
  const GREETING = {
    el: "Γεια σας! Σας γράφω για το White Flat Melissia. ",
    en: "Hello! I'm writing about White Flat Melissia. ",
  };

  // ---------- contact links (removed when empty in config) ----------
  const link = (sel, href) => $$(sel).forEach(a => { if (href) a.href = href; else a.remove(); });
  link(".airbnb-link", H.airbnbUrl);
  link(".contact-whatsapp", H.whatsapp && "https://wa.me/" + H.whatsapp);
  link(".contact-email", H.email && "mailto:" + H.email);
  link(".contact-phone", H.phone && "tel:" + H.phone.replace(/\s/g, ""));
  link(".contact-instagram", H.instagram);
  $$(".phone-num").forEach(e => (e.textContent = H.phone));

  // ---------- language: Greek is the page text, English sits in data-en ----------
  const texts = $$("[data-en]").map(el => ({ el, gr: el.textContent, en: el.dataset.en }));
  let lang = "el";
  try { lang = localStorage.getItem("wf-lang") || (navigator.language.startsWith("el") ? "el" : "en"); } catch (e) {}
  function setLang(l) {
    lang = l;
    texts.forEach(t => (t.el.textContent = l === "en" ? t.en : t.gr));
    document.documentElement.lang = l;
    $("#langToggle").textContent = l === "en" ? "Ελληνικά" : "English";
    try { localStorage.setItem("wf-lang", l); } catch (e) {}
    if (H.whatsapp) $$(".contact-whatsapp").forEach(a => (a.href = "https://wa.me/" + H.whatsapp + "?text=" + encodeURIComponent(GREETING[l])));
    if (H.rating) $("#rating").textContent = l === "en" ? `${H.rating} out of 5 on Airbnb, ${H.reviews} reviews` : `${H.rating.replace(".", ",")} στα 5 στο Airbnb, ${H.reviews} κριτικές`;
    placePhotos(); buildGallery(); renderCalendar();
  }
  $("#langToggle").addEventListener("click", () => setLang(lang === "en" ? "el" : "en"));

  // ---------- photos ----------
  function placePhotos() {
    $$("[data-photo]").forEach(img => {
      const p = photos.find(x => x.id === img.dataset.photo); if (!p) return;
      const src = p.src;
      if (img.getAttribute("src") !== src) img.src = src;
      img.alt = p[lang];
    });
  }
  function buildGallery() {
    const grid = $("#galleryGrid"); grid.innerHTML = "";
    photos.forEach((p, i) => {
      const b = document.createElement("button"); b.type = "button"; if (p.tall) b.className = "tall";
      const img = document.createElement("img"); img.loading = "lazy"; img.src = sized(p.src, 720); img.alt = p[lang];
      b.appendChild(img); b.addEventListener("click", () => openLb(i)); grid.appendChild(b);
    });
  }

  // ---------- lightbox ----------
  const lb = $("#lightbox"); let cur = 0;
  function show(i) {
    cur = (i + photos.length) % photos.length;
    const p = photos[cur]; $("img", lb).src = sized(p.src, 1440); $("figcaption", lb).textContent = p[lang] || p.el;
  }
  function openLb(i) { show(i); lb.hidden = false; }
  $(".lb-close", lb).onclick = () => (lb.hidden = true);
  $(".lb-prev", lb).onclick = () => show(cur - 1);
  $(".lb-next", lb).onclick = () => show(cur + 1);
  lb.addEventListener("click", e => { if (e.target === lb) lb.hidden = true; });
  document.addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") lb.hidden = true;
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  });

  // ---------- availability calendar (data/availability.json, synced from Airbnb) ----------
  // Tap arrival, then departure: the stay is highlighted and the WhatsApp button sends the dates.
  const calMonths = $("#calMonths"), calPrev = $("#calPrev"), calNext = $("#calNext"), calUpdated = $("#calUpdated");
  const calHint = $("#calHint"), calWa = $("#calWa"), selGuests = $("#selGuests");
  const MAX_AHEAD = 12; // months shown ahead
  let booked = [], updatedAt = null, offset = 0, selIn = null, selOut = null, hintKey = "pickIn";
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isBooked = k => booked.some(([s, e]) => k >= s && k < e); // nights: the check-out day stays free
  const freeNight = d => d >= today && !isBooked(iso(d));
  const nightsBetween = (x, y) => Math.round((y - x) / 86400000);
  function canCheckout(d) {
    if (!selIn || d <= selIn) return false;
    for (let x = new Date(selIn); x < d; x.setDate(x.getDate() + 1)) if (!freeNight(x)) return false;
    return true;
  }
  const HINT = {
    el: { pickIn: "Πατήστε την ημερομηνία άφιξης.", pickOut: "Τώρα πατήστε την ημερομηνία αναχώρησης.", done: "Οι ημερομηνίες σας επιλέχθηκαν. Πατήστε «Ρωτήστε για τις ημερομηνίες σας» για να μας στείλετε μήνυμα.", gap: "Κάποιες από αυτές τις μέρες είναι κλεισμένες. Διαλέξτε άλλη ημερομηνία." },
    en: { pickIn: "Tap your arrival date.", pickOut: "Now tap your departure date.", done: "Your dates are selected. Tap “Ask about your dates” to send us a message.", gap: "Some of those days are booked. Please choose another date." },
  };
  const setHint = k => { hintKey = k; if (calHint) calHint.textContent = HINT[lang][k]; };
  const WDAY = { el: ["Κυρ", "Δευ", "Τρι", "Τετ", "Πεμ", "Παρ", "Σαβ"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
  const fmt = d => `${WDAY[lang][d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  // The selected dates under the calendar, and a WhatsApp message that carries them
  function updateSel() {
    if (!calMonths) return;
    $("#selIn").textContent = selIn ? fmt(selIn) : "—";
    $("#selOut").textContent = selOut ? fmt(selOut) : "—";
    $("#selNights").textContent = selIn && selOut ? String(nightsBetween(selIn, selOut)) : "—";
    $("#selClear").hidden = !selIn;
    if (!calWa || !H.whatsapp) return;
    let text = GREETING[lang];
    if (selIn && selOut) {
      const L = lang === "en"
        ? ["Hello! I'd like to book White Flat Melissia for these dates:", "Arrival", "Departure", "Nights", "Guests"]
        : ["Γεια σας! Θα ήθελα να κλείσω το White Flat Melissia για αυτές τις ημερομηνίες:", "Άφιξη", "Αναχώρηση", "Βράδια", "Άτομα"];
      text = [L[0], "", `${L[1]}: ${fmt(selIn)}`, `${L[2]}: ${fmt(selOut)}`, `${L[3]}: ${nightsBetween(selIn, selOut)}`, `${L[4]}: ${selGuests.value}`].join("\n");
    }
    calWa.href = "https://wa.me/" + H.whatsapp + (text ? "?text=" + encodeURIComponent(text) : "");
  }
  const perView = () => (matchMedia("(max-width: 900px)").matches ? 1 : 2);
  function renderCalendar() {
    if (!calMonths) return;
    const loc = lang === "en" ? "en-GB" : "el-GR";
    const todayKey = iso(today), n = perView();
    offset = Math.max(0, Math.min(offset, MAX_AHEAD - n));
    calPrev.disabled = offset === 0; calNext.disabled = offset >= MAX_AHEAD - n;
    const dows = [];
    for (let i = 0; i < 7; i++) dows.push(new Date(2024, 0, 1 + i).toLocaleDateString(loc, { weekday: "short" })); // Mon..Sun
    calMonths.innerHTML = "";
    for (let m = 0; m < n; m++) {
      const first = new Date(today.getFullYear(), today.getMonth() + offset + m, 1);
      const box = document.createElement("div"); box.className = "cal-month";
      const h = document.createElement("h3");
      h.textContent = first.toLocaleDateString(loc, { month: "long", year: "numeric" });
      const grid = document.createElement("div"); grid.className = "cal-grid";
      dows.forEach(w => { const c = document.createElement("div"); c.className = "dow"; c.textContent = w.replace(".", ""); grid.appendChild(c); });
      for (let i = 0; i < (first.getDay() + 6) % 7; i++) grid.appendChild(document.createElement("div"));
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const date = new Date(first.getFullYear(), first.getMonth(), d), k = iso(date), t = date.getTime();
        const c = document.createElement("div"); c.className = "d"; c.textContent = d;
        const past = date < today, bk = !past && isBooked(k);
        if (past) c.classList.add("past");
        else if (bk) { c.classList.add("booked"); c.title = lang === "en" ? "Booked" : "Κλεισμένο"; }
        if (k === todayKey) c.classList.add("today");
        if (selIn && t === selIn.getTime()) c.classList.add("sel-in");
        else if (selOut && t === selOut.getTime()) c.classList.add("sel-out");
        else if (selIn && selOut && date > selIn && date < selOut) c.classList.add("sel-mid");
        // a booked day can still be a departure day, when the nights before it are free
        if ((!past && !bk) || (selIn && !selOut && canCheckout(date))) {
          c.dataset.k = k; c.tabIndex = 0; c.setAttribute("role", "button"); c.classList.add("pick");
        }
        grid.appendChild(c);
      }
      box.append(h, grid); calMonths.appendChild(box);
    }
    calUpdated.textContent = updatedAt
      ? (lang === "en" ? "Last updated: " : "Τελευταία ενημέρωση: ") +
        updatedAt.toLocaleString(loc, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
      : (lang === "en" ? "The calendar does not show booked dates yet. We will confirm availability when you message us." : "Το ημερολόγιο δεν δείχνει ακόμα τις κλεισμένες ημερομηνίες. Θα επιβεβαιώσουμε τη διαθεσιμότητα στο μήνυμά σας.");
    $(".cal-legend").hidden = !updatedAt;
    setHint(hintKey); updateSel();
  }
  function pick(k) {
    const d = parseKey(k);
    if (!selIn || selOut) { selIn = d; selOut = null; setHint("pickOut"); }
    else if (canCheckout(d)) { selOut = d; setHint("done"); }
    else if (freeNight(d)) { selIn = d; setHint("pickOut"); }
    else { setHint("gap"); return; }
    renderCalendar();
  }
  if (calMonths) {
    calPrev.addEventListener("click", () => { offset -= perView(); renderCalendar(); });
    calNext.addEventListener("click", () => { offset += perView(); renderCalendar(); });
    matchMedia("(max-width: 900px)").addEventListener("change", renderCalendar);
    calMonths.addEventListener("click", e => { const c = e.target.closest("[data-k]"); if (c) pick(c.dataset.k); });
    calMonths.addEventListener("keydown", e => { const c = e.target.closest("[data-k]"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(c.dataset.k); } });
    $("#selClear").addEventListener("click", () => { selIn = selOut = null; setHint("pickIn"); renderCalendar(); });
    selGuests.addEventListener("change", updateSel);
    fetch("data/availability.json?t=" + Date.now(), { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (!j) return;
        booked = Array.isArray(j.booked) ? j.booked : [];
        updatedAt = j.updated ? new Date(j.updated) : null;
        renderCalendar();
      })
      .catch(() => {});
  }

  // ---------- menu ----------
  const menu = $("#menu");
  $("#menuOpen").onclick = () => { menu.hidden = false; $("#menuClose").focus(); };
  $("#menuClose").onclick = () => { menu.hidden = true; $("#menuOpen").focus(); };
  $$("a", menu).forEach(a => a.addEventListener("click", () => (menu.hidden = true)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") menu.hidden = true; });

  if (H.ama) $("#ama").textContent = H.ama; else $(".ama-wrap").remove();
  $("#year").textContent = new Date().getFullYear();
  setLang(lang);
})();
