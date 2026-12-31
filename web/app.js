(function () {
  "use strict";

  var PER_PAGE = 12;

  var ICONS = {
    download:
      '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/><path d="M7 11l5 5l5 -5"/><path d="M12 4l0 12"/>',
    palette:
      '<path d="M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25"/><path d="M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>',
    back: '<path d="M5 12l14 0"/><path d="M5 12l6 6"/><path d="M5 12l6 -6"/>',
    external:
      '<path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6"/><path d="M11 13l9 -9"/><path d="M15 4h5v5"/>',
  };

  var CAPS = [
    ["colours", "Colours"],
    ["fonts", "Fonts"],
    ["icons", "Icons"],
    ["css", "Custom CSS"],
  ];

  function icon(name) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICONS[name] || "") + "</svg>"
    );
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function colourOf(flavor, token) {
    var p = flavor.palette || [];
    for (var i = 0; i < p.length; i++) if (p[i].token === token) return p[i].value;
    return "";
  }

  // A flavor drawn as its background with a dot of its accent colour.
  function swatch(flavor) {
    var s = el("span", "swatch swatch-" + flavor.base);
    var bg = colourOf(flavor, "surface-base");
    var accent = colourOf(flavor, "accent");
    if (bg) s.style.background = bg;
    var dot = el("span", "swatch-dot");
    if (accent) dot.style.background = accent;
    s.appendChild(dot);
    return s;
  }

  function flavorLabel(theme, flavor) {
    var name = flavor.name || "";
    if (theme.multi && name.indexOf(theme.name) === 0 && name.length > theme.name.length)
      name = name.slice(theme.name.length).replace(/^[\s:,-]+/, "");
    return name || flavor.name || flavor.file;
  }

  function capList(caps) {
    var names = [];
    caps = caps || {};
    CAPS.forEach(function (c) { if (caps[c[0]]) names.push(c[1]); });
    return names;
  }

  function fileSize(bytes) {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function placeholder() {
    var ph = el("div", "placeholder");
    ph.innerHTML = icon("palette");
    return ph;
  }

  function card(t, index) {
    var c = el("a", "card");
    c.href = t.url;

    var shot = el("div", "shot");
    if (t.previews && t.previews.length) {
      var img = el("img");
      if (index >= 6) img.loading = "lazy";
      img.src = t.previews[0];
      img.alt = "";
      shot.appendChild(img);
    } else {
      shot.appendChild(placeholder());
    }
    c.appendChild(shot);

    var body = el("div", "card-body");
    var head = el("div", "card-head");
    head.appendChild(el("h2", null, t.name));
    var swatches = el("span", "swatches");
    (t.flavors || []).forEach(function (f) { swatches.appendChild(swatch(f)); });
    head.appendChild(swatches);
    body.appendChild(head);

    if (t.author) body.appendChild(el("p", "byline", "by " + t.author));
    if (t.description) body.appendChild(el("p", "desc", t.description));

    var meta = [];
    if (t.multi) meta.push(t.flavors.length + " flavors");
    else if (t.bases && t.bases[0]) meta.push(t.bases[0] === "dark" ? "Dark" : "Light");
    meta = meta.concat(capList(t.caps));
    body.appendChild(el("p", "card-meta", meta.join(" · ")));

    c.appendChild(body);
    return c;
  }

  function runGallery(themes) {
    var grid = document.getElementById("grid");
    var pager = document.getElementById("pagination");
    var search = document.getElementById("search");
    var filter = document.getElementById("base-filter");
    var countEl = document.getElementById("count");
    var state = { page: 1, query: "", base: "" };

    function filtered() {
      var q = state.query.trim().toLowerCase();
      return themes.filter(function (t) {
        if (state.base && (t.bases || []).indexOf(state.base) === -1) return false;
        if (!q) return true;
        var hay = [t.name, t.author, t.description]
          .concat((t.flavors || []).map(function (f) { return f.name; }))
          .join(" ").toLowerCase();
        return hay.indexOf(q) !== -1;
      });
    }

    function pageButton(label, page, opts) {
      opts = opts || {};
      var b = el("button", null, label);
      b.type = "button";
      if (opts.label) b.setAttribute("aria-label", opts.label);
      if (opts.current) b.setAttribute("aria-current", "true");
      if (opts.disabled) b.disabled = true;
      else b.addEventListener("click", function () {
        state.page = page; render();
        window.scrollTo({ top: grid.offsetTop - 90, behavior: "smooth" });
      });
      return b;
    }

    function renderPagination(total) {
      pager.innerHTML = "";
      var pages = Math.ceil(total / PER_PAGE);
      if (pages <= 1) return;
      pager.appendChild(pageButton("‹", state.page - 1, { disabled: state.page === 1, label: "Previous page" }));
      for (var p = 1; p <= pages; p++)
        pager.appendChild(pageButton(String(p), p, { current: p === state.page }));
      pager.appendChild(pageButton("›", state.page + 1, { disabled: state.page === pages, label: "Next page" }));
    }

    function syncFilter() {
      if (!filter) return;
      for (var i = 0; i < filter.children.length; i++) {
        var b = filter.children[i];
        b.setAttribute("aria-pressed", b.getAttribute("data-base") === state.base ? "true" : "false");
      }
    }

    function render() {
      var items = filtered();
      var pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
      if (state.page > pages) state.page = pages;
      countEl.textContent = items.length + (items.length === 1 ? " theme" : " themes");
      grid.innerHTML = "";
      if (items.length === 0) {
        var empty = el("div", "empty");
        empty.appendChild(el("p", null, "No theme matches."));
        var reset = el("button", "btn btn-ghost", "Show all themes");
        reset.type = "button";
        reset.addEventListener("click", function () {
          state.query = ""; state.base = ""; state.page = 1;
          if (search) search.value = "";
          syncFilter(); render();
        });
        empty.appendChild(reset);
        grid.appendChild(empty);
        pager.innerHTML = "";
        return;
      }
      var start = (state.page - 1) * PER_PAGE;
      items.slice(start, start + PER_PAGE).forEach(function (t, i) { grid.appendChild(card(t, i)); });
      renderPagination(items.length);
    }

    if (search) search.addEventListener("input", function () { state.query = search.value; state.page = 1; render(); });
    if (filter) filter.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      state.base = b.getAttribute("data-base") || "";
      state.page = 1;
      syncFilter(); render();
    });
    render();
  }

  function fact(list, label, value) {
    if (!value) return;
    list.appendChild(el("dt", null, label));
    list.appendChild(el("dd", null, value));
  }

  function runDetail(t) {
    var page = document.getElementById("theme-page");
    var flavors = t.flavors || [];
    var current = flavors[0];

    var back = el("a", "back");
    back.href = "./";
    back.innerHTML = icon("back") + "<span>All themes</span>";
    page.appendChild(back);

    var head = el("header", "detail-head");
    head.appendChild(el("h1", null, t.name));
    var authors = t.authors && t.authors.length ? t.authors : (t.author ? [t.author] : []);
    if (authors.length) head.appendChild(el("p", "byline", "by " + authors.join(", ")));
    if (t.description) head.appendChild(el("p", "detail-desc", t.description));
    page.appendChild(head);

    var gridEl = el("div", "detail-grid");
    var main = el("div", "detail-main");

    var shot = el("div", "shot shot-large");
    var shotImg = el("img");
    shotImg.alt = "";
    shot.appendChild(shotImg);
    var shotEmpty = placeholder();
    shot.appendChild(shotEmpty);
    main.appendChild(shot);

    var tabs = el("div", "flavors");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Flavor");
    if (flavors.length > 1) main.appendChild(tabs);

    var paletteEl = el("div", "palette");
    main.appendChild(paletteEl);

    if (t.readme) {
      var rm = el("div", "detail-readme");
      rm.innerHTML = t.readme;
      main.appendChild(rm);
    }
    gridEl.appendChild(main);

    var side = el("aside", "detail-side");
    var sc = el("div", "side-card");

    var dlBtn = el("button", "btn btn-primary btn-download");
    dlBtn.type = "button";
    dlBtn.addEventListener("click", function () { openModal(current); });
    sc.appendChild(dlBtn);
    var dlNote = el("p", "side-note");
    sc.appendChild(dlNote);

    var steps = el("ol", "side-steps");
    steps.appendChild(el("li", null, "Download the file."));
    steps.appendChild(el("li", null, "In Pelton, open Settings, then Appearance, and choose Import theme."));
    steps.appendChild(el("li", null, "Check what it changes and install it."));
    sc.appendChild(steps);

    var facts = el("dl", "facts");
    sc.appendChild(facts);

    var src = el("a", "side-link");
    src.href = t.folder; src.target = "_blank"; src.rel = "noreferrer noopener";
    src.innerHTML = icon("external") + "<span>Source on GitHub</span>";
    sc.appendChild(src);

    side.appendChild(sc);
    gridEl.appendChild(side);
    page.appendChild(gridEl);

    function show(flavor) {
      current = flavor;
      var image = flavor.preview || (t.previews && t.previews[0]) || "";
      if (image) {
        if (shotImg.getAttribute("src") !== image) shotImg.src = image;
        shotImg.alt = flavor.name + " in Pelton";
      }
      shotImg.hidden = !image;
      shotEmpty.hidden = !!image;

      for (var i = 0; i < tabs.children.length; i++)
        tabs.children[i].setAttribute("aria-pressed", tabs.children[i]._flavor === flavor ? "true" : "false");

      paletteEl.innerHTML = "";
      (flavor.palette || []).forEach(function (p) {
        var chip = el("div", "chip");
        var colour = el("span", "chip-colour");
        colour.style.background = p.value;
        chip.appendChild(colour);
        var text = el("span", "chip-text");
        text.appendChild(el("span", "chip-token", p.token));
        text.appendChild(el("span", "chip-value", p.value));
        chip.appendChild(text);
        paletteEl.appendChild(chip);
      });
      paletteEl.hidden = !paletteEl.children.length;

      dlBtn.innerHTML = icon("download");
      dlBtn.appendChild(el("span", null, flavors.length > 1 ? "Download " + flavorLabel(t, flavor) : "Download"));
      dlNote.textContent = [flavor.file, fileSize(flavor.size)].filter(Boolean).join(" · ");

      facts.innerHTML = "";
      fact(facts, "Version", flavor.version);
      fact(facts, "Made for", flavor.peltonMin ? "Pelton " + flavor.peltonMin + " or newer" : "");
      fact(facts, "Appearance", flavor.base === "dark" ? "Dark" : "Light");
      fact(facts, "Changes", capList(t.caps).join(", "));
      var licenses = t.licenses && t.licenses.length ? t.licenses : (t.license ? [t.license] : []);
      fact(facts, "License", licenses.join(", "));
      if (t.caps && t.caps.external)
        fact(facts, "Note", "Tries to load files from the internet. Pelton removes these on import.");
    }

    flavors.forEach(function (f) {
      var b = el("button", "flavor");
      b.type = "button";
      b._flavor = f;
      b.appendChild(swatch(f));
      b.appendChild(el("span", "flavor-name", flavorLabel(t, f)));
      b.appendChild(el("span", "flavor-base", f.base === "dark" ? "Dark" : "Light"));
      b.addEventListener("click", function () { show(f); });
      tabs.appendChild(b);
    });

    if (current) show(current);
  }

  var backdrop = document.getElementById("modal-backdrop");
  var modalTheme = document.getElementById("modal-theme");
  var modalConfirm = document.getElementById("modal-confirm");
  var modalCancel = document.getElementById("modal-cancel");
  var pending = null;
  var opener = null;

  function openModal(flavor) {
    if (!flavor || !backdrop) return;
    pending = flavor;
    opener = document.activeElement;
    modalTheme.textContent = [flavor.name, flavor.file].filter(Boolean).join(" · ");
    backdrop.classList.add("open");
    modalConfirm.focus();
  }
  function closeModal() {
    if (!backdrop || !backdrop.classList.contains("open")) return;
    backdrop.classList.remove("open");
    pending = null;
    if (opener && opener.focus) opener.focus();
  }
  if (modalCancel) modalCancel.addEventListener("click", closeModal);
  if (backdrop) backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (!backdrop || !backdrop.classList.contains("open")) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") {
      e.preventDefault();
      (document.activeElement === modalConfirm ? modalCancel : modalConfirm).focus();
    }
  });
  if (modalConfirm) modalConfirm.addEventListener("click", function () {
    if (!pending) return;
    var a = document.createElement("a");
    a.href = pending.download; a.download = pending.file;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    closeModal();
  });

  if (document.getElementById("grid") && window.__THEMES__) runGallery(window.__THEMES__);
  if (document.getElementById("theme-page") && window.__THEME__) runDetail(window.__THEME__);
})();
