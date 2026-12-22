(function () {
  "use strict";

  const cfg = window.LinnkMigratorConfig || {};
  const $ = (id) => document.getElementById(id);

  let scannedPages = [];
  let selectedIds = new Set();
  let pageStatusMap = new Map();
  let migrationReport = [];
  let stopRequested = false;
  let migrating = false;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getFormOptions() {
    return {
      target_url: ($("lm-target-url").value || "").trim().replace(/\/+$/, ""),
      secret: ($("lm-secret").value || "").trim(),
      default_password: ($("lm-default-pass").value || "").trim(),
      default_theme: $("lm-theme").value,
      button_style: $("lm-btn-style").value,
      import_mode: $("lm-mode").value,
      batch_size: parseInt($("lm-batch-size").value, 10) || 5,
      embed_images: $("lm-embed-images").checked ? "1" : "",
      auto_theme_dark: $("lm-auto-dark").checked ? "1" : "",
      feature_first: $("lm-feature-first").checked ? "1" : "",
    };
  }

  async function ajaxPost(action, data) {
    const body = new URLSearchParams();
    body.append("action", action);
    body.append("nonce", cfg.nonce || "");
    Object.keys(data || {}).forEach((key) => {
      const val = data[key];
      body.append(key, typeof val === "object" ? JSON.stringify(val) : String(val));
    });

    const res = await fetch(cfg.ajaxUrl, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: body.toString(),
    });
    const json = await res.json();
    if (!json || !json.success) {
      const msg = (json && json.data && json.data.message) || "Error inesperado en el servidor.";
      throw new Error(msg);
    }
    return json.data;
  }

  function updateSelectedCount() {
    $("lm-selected-count").textContent = String(selectedIds.size);
    $("lm-btn-migrate").disabled = migrating || selectedIds.size === 0;
    $("lm-btn-export-json").disabled = migrating || selectedIds.size === 0;
  }

  function getFilteredPages() {
    const q = ($("lm-search").value || "").trim().toLowerCase();
    if (!q) return scannedPages;
    return scannedPages.filter(
      (p) =>
        p.slug.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q)
    );
  }

  function renderStatusBadge(page) {
    const st = pageStatusMap.get(page.postId);
    if (st) {
      const map = {
        created: ["Creado", "linnk-pill-created"],
        updated: ["Actualizado", "linnk-pill-updated"],
        skipped: ["Omitido", "linnk-pill-skipped"],
        error: ["Error", "linnk-pill-error"],
      };
      const pair = map[st.status] || [st.status, "linnk-pill-idle"];
      const titleAttr = st.reason ? ` title="${escapeHtml(st.reason)}"` : "";
      return `<span class="linnk-pill ${pair[1]}"${titleAttr}>${escapeHtml(pair[0])}</span>`;
    }
    if (page.isSystem) {
      return '<span class="linnk-pill linnk-pill-system">Sistema</span>';
    }
    return '<span class="linnk-pill linnk-pill-idle">Pendiente</span>';
  }

  function renderTable() {
    const tbody = $("lm-pages-tbody");
    const visible = getFilteredPages();
    tbody.innerHTML = visible
      .map((p) => {
        const checked = selectedIds.has(p.postId) ? "checked" : "";
        const avatarHtml = p.thumbUrl
          ? `<img class="linnk-avatar-thumb" src="${escapeHtml(p.thumbUrl)}" alt="" loading="lazy" />`
          : `<div class="linnk-avatar-empty">${escapeHtml((p.displayName || p.slug || "?").slice(0, 2).toUpperCase())}</div>`;

        const bgHtml = p.bgThumbUrl
          ? `<img class="linnk-rect-thumb" src="${escapeHtml(p.bgThumbUrl)}" alt="" loading="lazy" />`
          : '<span style="color:#94a3b8;">&mdash;</span>';

        const qrHtml = p.qrThumbUrl
          ? `<img class="linnk-qr-thumb" src="${escapeHtml(p.qrThumbUrl)}" alt="" loading="lazy" />`
          : '<span style="color:#94a3b8;">&mdash;</span>';

        return `
          <tr>
            <th scope="row" class="check-column">
              <input type="checkbox" class="lm-row-check" data-id="${p.postId}" ${checked} />
            </th>
            <td>${avatarHtml}</td>
            <td>${bgHtml}</td>
            <td>${qrHtml}</td>
            <td>
              <strong>/${escapeHtml(p.slug || p.rawSlug)}</strong>
              ${p.isElementor ? '<div style="font-size:11px;color:#6d28d9;">Elementor</div>' : '<div style="font-size:11px;color:#64748b;">HTML</div>'}
            </td>
            <td>
              <div><strong>${escapeHtml(p.displayName || p.title)}</strong></div>
              <div style="font-size:11px;color:#64748b;">${escapeHtml(p.title)}</div>
            </td>
            <td><strong>${p.linksCount}</strong></td>
            <td>${p.socialsCount}</td>
            <td>${renderStatusBadge(p)}</td>
            <td>
              <button type="button" class="button button-small lm-btn-preview" data-id="${p.postId}">
                Ver datos
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll(".lm-row-check").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const id = parseInt(e.target.dataset.id, 10);
        if (e.target.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        updateSelectedCount();
      });
    });

    tbody.querySelectorAll(".lm-btn-preview").forEach((btn) => {
      btn.addEventListener("click", () => openPreviewModal(parseInt(btn.dataset.id, 10)));
    });

    updateSelectedCount();
  }

  async function openPreviewModal(postId) {
    const modal = $("lm-modal");
    const body = $("lm-modal-body");
    $("lm-modal-title").textContent = "Cargando extracción...";
    body.innerHTML = "<p>Analizando Elementor e imagen...</p>";
    modal.style.display = "flex";

    try {
      const opts = getFormOptions();
      const data = await ajaxPost("linnk_migrator_preview", {
        post_id: postId,
        default_theme: opts.default_theme,
        button_style: opts.button_style,
        embed_images: opts.embed_images,
        auto_theme_dark: opts.auto_theme_dark,
        feature_first: opts.feature_first,
      });

      const p = data.profile;
      $("lm-modal-title").textContent = `Vista previa: linnk.pro/${p.username}`;

      const avatarImg = p.avatarUrl
        ? `<img src="${escapeHtml(p.avatarUrl)}" alt="" />`
        : `<div class="linnk-avatar-empty" style="width:64px;height:64px;font-size:20px;">${escapeHtml((p.displayName || "?").slice(0, 2).toUpperCase())}</div>`;

      const linksHtml = p.links.length
        ? `<ul class="linnk-preview-list">${p.links
            .map(
              (l) => `<li><strong>${escapeHtml(l.icon)} ${escapeHtml(l.title)}</strong>${l.featured ? ' <span class="linnk-pill linnk-pill-updated">Destacado</span>' : ""}<br/><a href="${escapeHtml(l.url)}" target="_blank" rel="noopener">${escapeHtml(l.url)}</a>${l.subtitle ? `<div style="color:#64748b;font-size:12px;">${escapeHtml(l.subtitle)}</div>` : ""}</li>`
            )
            .join("")}</ul>`
        : "<p><em>No se detectaron enlaces principales.</em></p>";

      const socialsHtml = p.socials.length
        ? `<ul class="linnk-preview-list">${p.socials
            .map(
              (s) => `<li><strong>${escapeHtml(s.platform)}</strong>: <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.url)}</a></li>`
            )
            .join("")}</ul>`
        : "<p><em>Sin iconos de redes sociales separados.</em></p>";

      const mediaCardsHtml = `
        <div class="linnk-preview-media">
          <div class="linnk-preview-media-item">
            <div class="linnk-preview-media-label">Imagen de fondo</div>
            ${
              p.backgroundImageUrl
                ? `<img src="${escapeHtml(p.backgroundImageUrl)}" alt="Fondo" style="width:100%;height:92px;object-fit:cover;border-radius:8px;border:1px solid #e2e8f0;" />`
                : '<div class="linnk-preview-media-empty">Sin fondo detectado</div>'
            }
          </div>
          <div class="linnk-preview-media-item">
            <div class="linnk-preview-media-label">Imagen QR</div>
            ${
              p.qrImageUrl
                ? `<img src="${escapeHtml(p.qrImageUrl)}" alt="QR" style="width:92px;height:92px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0;background:#fff;padding:4px;" />`
                : '<div class="linnk-preview-media-empty">Sin QR detectado</div>'
            }
          </div>
        </div>
      `;

      body.innerHTML = `
        <div class="linnk-preview-profile">
          ${avatarImg}
          <div>
            <div style="font-size:16px;font-weight:700;">${escapeHtml(p.displayName)}</div>
            <div style="color:#6d28d9;font-weight:600;">linnk.pro/${escapeHtml(p.username)}</div>
            <div style="color:#475569;margin-top:4px;">${escapeHtml(p.bio || "(Sin biografía)")}</div>
            <div style="color:#64748b;font-size:12px;margin-top:4px;">Tema: <strong>${escapeHtml(p.themeId)}</strong> &bull; Foto: <strong>${p.avatarUrl ? "Sí" : "No"}</strong> &bull; Fondo: <strong>${p.backgroundImageUrl ? "Sí" : "No"}</strong> &bull; QR: <strong>${p.qrImageUrl ? "Sí" : "No"}</strong></div>
          </div>
        </div>
        ${mediaCardsHtml}
        <h4>Enlaces (${p.links.length})</h4>
        ${linksHtml}
        <h4>Redes sociales (${p.socials.length})</h4>
        ${socialsHtml}
      `;
    } catch (err) {
      body.innerHTML = `<p class="linnk-status-err">${escapeHtml(err.message)}</p>`;
    }
  }

  async function handleTestConnection() {
    const statusEl = $("lm-test-status");
    const btn = $("lm-btn-test");
    const opts = getFormOptions();

    statusEl.className = "linnk-status-text";
    statusEl.textContent = "Probando conexión...";
    btn.disabled = true;

    try {
      const data = await ajaxPost("linnk_migrator_test", opts);
      statusEl.className = "linnk-status-text linnk-status-ok";
      statusEl.textContent = data.message;
    } catch (err) {
      statusEl.className = "linnk-status-text linnk-status-err";
      statusEl.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleScanPages() {
    const btn = $("lm-btn-scan");
    btn.disabled = true;
    btn.textContent = "Escaneando páginas...";

    try {
      const data = await ajaxPost("linnk_migrator_scan", {});
      scannedPages = data.pages || [];
      selectedIds = new Set();
      pageStatusMap = new Map();

      let withPhoto = 0;
      let withBg = 0;
      let withQr = 0;
      let totalLinks = 0;
      scannedPages.forEach((p) => {
        if (p.suggested) selectedIds.add(p.postId);
        if (p.hasAvatar) withPhoto += 1;
        if (p.hasBackground) withBg += 1;
        if (p.hasQr) withQr += 1;
        totalLinks += p.linksCount;
      });

      const summary = $("lm-scan-summary");
      summary.style.display = "block";
      summary.innerHTML = `Se encontraron <strong>${scannedPages.length}</strong> páginas publicadas: <strong>${selectedIds.size}</strong> perfiles seleccionados, <strong>${withPhoto}</strong> con foto, <strong>${withBg}</strong> con fondo, <strong>${withQr}</strong> con QR y <strong>${totalLinks}</strong> enlaces totales.`;

      $("lm-table-controls").style.display = "flex";
      $("lm-table-wrap").style.display = "block";
      renderTable();
    } catch (err) {
      alert("Error al escanear páginas: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Volver a escanear";
    }
  }

  async function handleStartMigration() {
    const opts = getFormOptions();
    if (!opts.target_url || !opts.secret) {
      alert("Primero ingresa la URL de tu app linnk.pro y la clave MIGRATION_SECRET.");
      return;
    }

    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    migrating = true;
    stopRequested = false;
    migrationReport = [];

    const progressBox = $("lm-progress-box");
    const fill = $("lm-progress-fill");
    const label = $("lm-progress-label");
    const pctEl = $("lm-progress-pct");
    const statsEl = $("lm-progress-stats");
    const stopBtn = $("lm-btn-stop");
    const csvBtn = $("lm-btn-download-csv");

    progressBox.style.display = "block";
    stopBtn.style.display = "inline-block";
    csvBtn.style.display = "none";
    updateSelectedCount();

    const totals = { created: 0, updated: 0, skipped: 0, errors: 0 };
    let processed = 0;
    const batchSize = opts.batch_size;

    for (let i = 0; i < ids.length; i += batchSize) {
      if (stopRequested) {
        label.textContent = `Migración detenida por el usuario (${processed}/${ids.length}).`;
        break;
      }

      const chunk = ids.slice(i, i + batchSize);
      label.textContent = `Migrando lote ${Math.floor(i / batchSize) + 1} de ${Math.ceil(ids.length / batchSize)} (${processed}/${ids.length})...`;

      try {
        const res = await ajaxPost("linnk_migrator_batch", {
          ...opts,
          post_ids: chunk,
        });

        const results = res.results || [];
        results.forEach((r) => {
          if (r.status === "created") totals.created += 1;
          else if (r.status === "updated") totals.updated += 1;
          else if (r.status === "skipped") totals.skipped += 1;
          else totals.errors += 1;

          if (r.postId) {
            pageStatusMap.set(r.postId, r);
          }
          migrationReport.push(r);
        });
      } catch (err) {
        chunk.forEach((pid) => {
          totals.errors += 1;
          const page = scannedPages.find((x) => x.postId === pid);
          const item = {
            postId: pid,
            username: page ? page.slug : String(pid),
            displayName: page ? page.displayName : "",
            status: "error",
            linksImported: 0,
            socialsImported: 0,
            hasAvatar: false,
            reason: err.message,
          };
          pageStatusMap.set(pid, item);
          migrationReport.push(item);
        });
      }

      processed += chunk.length;
      const pct = Math.round((processed / ids.length) * 100);
      fill.style.width = `${pct}%`;
      pctEl.textContent = `${pct}%`;
      statsEl.innerHTML = `Procesados: <strong>${processed}/${ids.length}</strong> &bull; Creados: <strong style="color:#047857">${totals.created}</strong> &bull; Actualizados: <strong style="color:#1d4ed8">${totals.updated}</strong> &bull; Omitidos: <strong>${totals.skipped}</strong> &bull; Errores: <strong style="color:#b91c1c">${totals.errors}</strong>`;
      renderTable();
    }

    if (!stopRequested) {
      label.textContent = "¡Migración finalizada!";
    }

    migrating = false;
    stopBtn.style.display = "none";
    if (migrationReport.length > 0) {
      csvBtn.style.display = "inline-block";
    }
    updateSelectedCount();
  }

  function handleDownloadCsv() {
    if (!migrationReport.length) return;
    const headers = [
      "username",
      "displayName",
      "status",
      "email",
      "tempPassword",
      "linksImported",
      "socialsImported",
      "hasAvatar",
      "hasBackground",
      "hasQr",
      "reason",
    ];

    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const rows = [headers.join(",")];
    migrationReport.forEach((r) => {
      rows.push(
        [
          r.username,
          r.displayName,
          r.status,
          r.email || "",
          r.tempPassword || "",
          r.linksImported || 0,
          r.socialsImported || 0,
          r.hasAvatar ? "si" : "no",
          r.hasBackground ? "si" : "no",
          r.hasQr ? "si" : "no",
          r.reason || "",
        ]
          .map(esc)
          .join(",")
      );
    });

    const blob = new Blob(["\uFEFF" + rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `linnk-pro-migracion-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  async function handleExportJson() {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;

    const btn = $("lm-btn-export-json");
    btn.disabled = true;
    btn.textContent = "Generando JSON...";

    try {
      const opts = getFormOptions();
      const allProfiles = [];
      for (let i = 0; i < ids.length; i += 10) {
        const chunk = ids.slice(i, i + 10);
        btn.textContent = `Generando JSON (${Math.min(i + 10, ids.length)}/${ids.length})...`;
        const data = await ajaxPost("linnk_migrator_export_json", {
          ...opts,
          post_ids: chunk,
        });
        if (Array.isArray(data.profiles)) {
          allProfiles.push(...data.profiles);
        }
      }

      const blob = new Blob(
        [
          JSON.stringify(
            {
              exportedAt: new Date().toISOString(),
              count: allProfiles.length,
              profiles: allProfiles,
            },
            null,
            2
          ),
        ],
        { type: "application/json;charset=utf-8;" }
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `linnk-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } catch (err) {
      alert("Error al exportar JSON: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Descargar respaldo JSON";
      updateSelectedCount();
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("lm-btn-test").addEventListener("click", handleTestConnection);
    $("lm-btn-scan").addEventListener("click", handleScanPages);
    $("lm-btn-migrate").addEventListener("click", handleStartMigration);
    $("lm-btn-stop").addEventListener("click", () => {
      stopRequested = true;
    });
    $("lm-btn-download-csv").addEventListener("click", handleDownloadCsv);
    $("lm-btn-export-json").addEventListener("click", handleExportJson);

    $("lm-search").addEventListener("input", renderTable);
    $("lm-select-all").addEventListener("click", () => {
      getFilteredPages().forEach((p) => selectedIds.add(p.postId));
      renderTable();
    });
    $("lm-deselect-all").addEventListener("click", () => {
      getFilteredPages().forEach((p) => selectedIds.delete(p.postId));
      renderTable();
    });
    $("lm-check-all-top").addEventListener("change", (e) => {
      getFilteredPages().forEach((p) => {
        if (e.target.checked) selectedIds.add(p.postId);
        else selectedIds.delete(p.postId);
      });
      renderTable();
    });

    $("lm-modal-close").addEventListener("click", () => {
      $("lm-modal").style.display = "none";
    });
    $("lm-modal").addEventListener("click", (e) => {
      if (e.target === $("lm-modal")) {
        $("lm-modal").style.display = "none";
      }
    });
  });
})();
