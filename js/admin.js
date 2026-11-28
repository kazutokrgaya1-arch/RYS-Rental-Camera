// Initializes the admin interface and keeps its implementation scoped.
(function () {
    "use strict";

    const R = window.RYS;
    const sb = R?.sb || window.sb;

    if (!R || !sb) {
        console.error("supabase.js and main.js must load before admin.js.");
        return;
    }

    const app = document.getElementById("adminApp");
    if (!app) return;

    function escHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char] || char));
    }

    function statusClassFallback(status) {
        const s = String(status || "").toLowerCase();
        if (s.includes("approved") || s.includes("available") || s.includes("verified") || s.includes("good")) {
            return "status-success";
        }
        if (s.includes("pending") || s.includes("reserved") || s.includes("submitted")) {
            return "status-warn";
        }
        if (s.includes("rejected") || s.includes("cancelled") || s.includes("damaged") || s.includes("missing")) {
            return "status-danger";
        }
        if (s.includes("ongoing") || s.includes("rented") || s.includes("under maintenance")) {
            return "status-info";
        }
        return "";
    }

    function safeArray(value) {
        return Array.isArray(value) ? value : [];
    }

    function bookingItems(booking) {
        if (Array.isArray(booking?.items) && booking.items.length) return booking.items;
        if (booking?.equipmentId) {
            return [{
                equipmentId: booking.equipmentId,
                name: booking.equipmentName,
                quantity: 1,
                dailyPrice: Number(booking.dailyPrice) || 0,
                deposit: Number(booking.deposit) || 0
            }];
        }
        return [];
    }

    function bookingEquipmentSummary(booking) {
        return bookingItems(booking).map((item) =>
            `${item.name || "Equipment"} x${Math.max(1, Number(item.quantity) || 1)}`
        ).join(", ") || booking.equipmentName || "—";
    }

    function normalizeData(data) {
        const base = data && typeof data === "object" ? data : {};
        return {
            ...base,
            equipment: safeArray(base.equipment),
            bookings: safeArray(base.bookings),
            rentals: safeArray(base.rentals),
            returns: safeArray(base.returns),
            conditions: safeArray(base.conditions),
            activities: safeArray(base.activities),
            settings: base.settings && typeof base.settings === "object" ? base.settings : {}
        };
    }

    const content = document.getElementById("adminContent");
    const modal = document.getElementById("adminModal");
    const modalContent = document.getElementById("modalContent");
    const sidebarToggle = document.getElementById("sidebarToggle");
    const sidebarBrand = document.querySelector(".admin-brand");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    if (!content || !modal || !modalContent) return;

    let view = "dashboard";

    function setSidebarVisible(visible) {
        app.classList.toggle("sidebar-hidden", !visible);
        if (sidebarOverlay) {
            const mobile = window.matchMedia("(max-width: 850px)").matches;
            sidebarOverlay.classList.toggle("visible", visible && mobile);
            sidebarOverlay.setAttribute("aria-hidden", String(!(visible && mobile)));
        }
    }

    sidebarToggle?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setSidebarVisible(true);
    });

    sidebarBrand?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        setSidebarVisible(false);
    });

    sidebarOverlay?.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 850px)").matches) {
            setSidebarVisible(false);
        }
    });

    function escapeValue(value) {
        const output = value == null ? "" : String(value);
        return typeof R.esc === "function" ? R.esc(output) : escHtml(output);
    }

    function badge(status) {
        const label = status == null || status === "" ? "—" : String(status);
        const className =
            typeof R.statusClass === "function"
                ? R.statusClass(label)
                : statusClassFallback(label);

        return `<span class="status-badge ${className}">${escapeValue(label)}</span>`;
    }

    function stat(label, value, icon, sub = "") {
        return `
          <article class="stat-card">
            <div class="stat-top">
              <span>${escapeValue(label)}</span>
              <span class="stat-icon">${icon}</span>
            </div>
            <strong>${escapeValue(value)}</strong>
            <small>${escapeValue(sub)}</small>
          </article>
        `;
    }

    function table(headers, rows, empty = "No records found.") {
        const body =
            typeof rows === "string" && rows.trim()
                ? rows
                : `<tr><td colspan="${headers.length}" class="table-empty">${escapeValue(empty)}</td></tr>`;

        return `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>${headers.map((header) => `<th>${escapeValue(header)}</th>`).join("")}</tr>
              </thead>
              <tbody>${body}</tbody>
            </table>
          </div>
        `;
    }

    function openModal(html) {
        modalContent.innerHTML = html;
        modal.classList.remove("hidden");
    }

    function closeModal() {
        modal.classList.add("hidden");
        modalContent.innerHTML = "";
    }

    function money(value) {
        return R.money(Number(value) || 0);
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
    }

    function formatDateTime(value) {
        if (!value) return "—";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
    }

    function getData() {
        return normalizeData(R.getData());
    }

    function saveData(data) {
        const normalized = normalizeData(data);
        R.saveData(normalized);
        return normalized;
    }

    function logActivity(message) {
        R.logActivity(message);
    }

    document.getElementById("closeModal")?.addEventListener("click", closeModal);
    modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal();
    });

    document.getElementById("adminSignOut")?.addEventListener("click", async () => {
        sessionStorage.removeItem("rysAdminSession");
        await sb.auth.signOut();
        R.toast("Signed out.");
        location.href = "admin-login.html";
    });

    document.getElementById("adminNav")?.addEventListener("click", (event) => {
        const button = event.target.closest("[data-view]");
        if (!button) return;

        view = button.dataset.view;
        render();

        if (window.matchMedia("(max-width: 850px)").matches) {
            setSidebarVisible(false);
        }
    });

    window.addEventListener("rys:datachange", render);

    // -------------------------------------------------------------------------
    // ID FILE PREVIEW (SUPABASE STORAGE / URL)
    // -------------------------------------------------------------------------
    function getIdFileKind(type, filename, url) {
        const value = `${type || ""} ${filename || ""} ${url || ""}`.toLowerCase();
        if (type === "application/pdf" || /\.pdf(?:$|[?#])/.test(value)) return "pdf";
        if (["image/jpeg", "image/png"].includes(type) || /\.(?:jpe?g|png)(?:$|[?#])/.test(value)) return "image";
        return "image";
    }

    async function showIdFile(reference) {
        const booking = getData().bookings.find((item) => item.reference === reference);
        if (!booking) {
            R.toast("Booking not found.");
            return;
        }

        let source = booking.idFileUrl || "";
        if (!source) {
            R.toast("No uploaded ID file is available for this booking.");
            return;
        }

        if (!/^https?:\/\//i.test(source)) {
            const { data, error } = await sb.storage
                .from("id-uploads")
                .createSignedUrl(source, 300);

            if (error || !data?.signedUrl) {
                R.toast("Could not load ID file from Supabase Storage.");
                return;
            }
            source = data.signedUrl;
        }

        const kind = getIdFileKind(booking.idFileType, booking.idFileName, source);
        document.getElementById("idFilePreview")?.remove();

        const overlay = document.createElement("div");
        overlay.id = "idFilePreview";
        overlay.className = "id-file-preview";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");

        const panel = document.createElement("section");
        panel.className = "id-file-preview__panel";

        const header = document.createElement("header");
        header.className = "id-file-preview__header";

        const title = document.createElement("h2");
        title.textContent = booking.idFileName || "Customer ID";

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "id-file-preview__close";
        closeButton.innerHTML = "&times;";

        const body = document.createElement("div");
        body.className = "id-file-preview__body";

        if (kind === "pdf") {
            const pdf = document.createElement("iframe");
            pdf.className = "id-file-preview__pdf";
            pdf.src = source;
            body.appendChild(pdf);
        } else {
            const image = document.createElement("img");
            image.className = "id-file-preview__image";
            image.src = source;
            image.alt = booking.idFileName || "Customer ID";
            body.appendChild(image);
        }

        header.append(title, closeButton);
        panel.append(header, body);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);
        document.body.classList.add("id-file-preview-open");

        function closePreview() {
            overlay.classList.remove("is-open");
            document.body.classList.remove("id-file-preview-open");
            setTimeout(() => overlay.remove(), 200);
        }

        closeButton.addEventListener("click", closePreview);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) closePreview();
        });
        requestAnimationFrame(() => overlay.classList.add("is-open"));
    }

    // -------------------------------------------------------------------------
    // DASHBOARD / TABLE RENDERERS
    // -------------------------------------------------------------------------
    function renderDashboard(data) {
        const equipment = safeArray(data.equipment);
        const bookings = safeArray(data.bookings);

        const activeEquipment = equipment.filter((item) => item.active !== false);
        const counts = {
            available: activeEquipment.filter((i) => i.status === "Available").length,
            reserved: activeEquipment.filter((i) => i.status === "Reserved").length,
            rented: activeEquipment.filter((i) => i.status === "Rented").length,
            maintenance: activeEquipment.filter((i) => i.status === "Under Maintenance").length
        };

        const statusCounts = {
            Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0, Ongoing: 0, Completed: 0
        };
        bookings.forEach((b) => {
            if (statusCounts[b.status] !== undefined) statusCounts[b.status] += 1;
        });

        const recent = bookings.slice(0, 6).map((b) => `
          <tr>
            <td>
              <b>${escapeValue(b.reference || "—")}</b>
              <small>${formatDate(b.submittedAt)}</small>
            </td>
            <td>${escapeValue(b.customer?.name || "—")}</td>
            <td>${escapeValue(bookingEquipmentSummary(b))}</td>
            <td>${badge(b.status)}</td>
            <td>${money(b.total)}</td>
            <td>
              <button class="table-action" data-action="booking-detail" data-id="${escapeValue(b.reference || "")}">
                View
              </button>
            </td>
          </tr>
        `).join("");

        return `
          <div class="admin-welcome">
            <div>
              <div class="section-kicker">
                ${new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase()}
              </div>
              <h1>Good day, <em>Administrator.</em></h1>
              <p>Here's what's happening with your adventure gear today.</p>
            </div>
          </div>

          <div class="stat-grid">
            ${stat("Total equipment units", activeEquipment.length, "▣", "Across all categories")}
            ${stat("Available equipment", counts.available, "✓", "Ready for booking")}
            ${stat("Reserved equipment", counts.reserved, "◷", "Status set by admin")}
            ${stat("Currently rented", counts.rented, "↗", "Active rentals")}
            ${stat("Under maintenance", counts.maintenance, "⚒", "Inspection required")}
            ${stat("Total bookings", bookings.length, "▤", "All booking records")}
            ${stat("Pending requests", statusCounts.Pending, "◷", "Awaiting review")}
            ${stat("Approved bookings", statusCounts.Approved, "✓", "Not yet released")}
            ${stat("Rejected requests", statusCounts.Rejected, "✕", "Not accepted")}
            ${stat("Ongoing rentals", statusCounts.Ongoing, "↔", "Currently with customers")}
            ${stat("Completed rentals", statusCounts.Completed, "▤", "Returned transactions")}
            ${stat("Cancelled bookings", statusCounts.Cancelled, "−", "Withdrawn or voided")}
          </div>

          <div class="admin-panel">
            <div class="panel-heading">
              <div>
                <h2>Recent booking requests</h2>
                <p>Review requests and keep the rental flow moving.</p>
              </div>
              <button class="text-button" data-view="bookings">View all →</button>
            </div>
            ${table(["Reference", "Customer", "Equipment", "Status", "Estimate", ""], recent, "No booking requests yet.")}
          </div>
        `;
    }

    function renderEquipment(data) {
        const equipment = safeArray(data.equipment);
        const rows = equipment.map((item) => `
          <tr>
            <td>
              <b>${escapeValue(item.id || "—")}</b>
              <small>${escapeValue(item.brand || "—")} · ${escapeValue(item.model || "—")}</small>
            </td>
            <td>
              <div class="mini-product">
                <img
                  src="${escapeValue(R.imageFallback(item.image))}"
                  alt="${escapeValue(item.name || "Equipment image")}"
                  onerror="this.onerror=null; this.src='assets/images/GoPro-Hero.jpg';"
                >
                <span>${escapeValue(item.name || "Unnamed equipment")}</span>
              </div>
            </td>
            <td>${escapeValue(item.category || "—")}</td>
            <td>
              ${money(item.price)}
              <small>Deposit ${money(item.deposit)}</small>
            </td>
            <td>${badge(item.status)}</td>
            <td>
              <button class="table-action" data-action="edit-equipment" data-id="${escapeValue(item.id || "")}">Edit</button>
              <button class="table-action" data-action="toggle-equipment" data-id="${escapeValue(item.id || "")}">
                ${item.active === false ? "Activate" : "Deactivate"}
              </button>
              <button class="table-action" data-action="delete-equipment" data-id="${escapeValue(item.id || "")}">Delete</button>
            </td>
          </tr>
        `).join("");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">YOUR GEAR, ALL IN ONE PLACE</div>
              <h1>Equipment <em>Management.</em></h1>
              <p>Add and maintain individual equipment units and their rental details.</p>
            </div>
            <button class="button button-primary" data-action="add-equipment">+ Add equipment</button>
          </div>

          <div class="admin-panel">
            <div class="panel-heading">
              <div>
                <h2>Equipment inventory</h2>
                <p>${equipment.length} unit(s) synced with Supabase.</p>
              </div>
              <input class="table-search" id="equipmentSearch" placeholder="Search inventory..." />
            </div>
            <div id="equipmentTable">
              ${table(["Unit / ID", "Equipment", "Category", "Rental rate", "Status", "Actions"], rows)}
            </div>
          </div>
        `;
    }

    function equipmentForm(id = null) {
        const data = getData();
        const existing = data.equipment.find((item) => item.id === id);

        const equipment = existing || {
            id: "RYS-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
            name: "",
            brand: "",
            model: "",
            serial: "",
            category: "Action Cameras",
            price: 0,
            deposit: 0,
            description: "",
            specs: "",
            accessories: [],
            condition: "Good",
            status: "Available",
            image: "assets/images/GoPro-Hero.jpg",
            active: true
        };

        openModal(`
          <div class="section-kicker">INVENTORY RECORD</div>
          <h2>${id ? "Edit equipment" : "Add equipment"}</h2>
          <form id="equipmentForm" class="modal-form">
            <div class="two-col">
              <label>
                Equipment ID
                <input name="id" required value="${escapeValue(equipment.id)}" ${id ? "readonly" : ""} />
              </label>
              <label>
                Serial number
                <input name="serial" value="${escapeValue(equipment.serial || "")}" placeholder="Optional serial" />
              </label>
            </div>
            <label>
              Equipment name
              <input name="name" required value="${escapeValue(equipment.name || "")}" />
            </label>
            <div class="two-col">
              <label>
                Brand
                <input name="brand" required value="${escapeValue(equipment.brand || "")}" />
              </label>
              <label>
                Model
                <input name="model" required value="${escapeValue(equipment.model || "")}" />
              </label>
            </div>
            <label>
              Category
              <select name="category">
                ${["Action Cameras", "360 Cameras", "Camera Accessories", "Diving Accessories"]
                    .map((cat) => `<option ${equipment.category === cat ? "selected" : ""}>${cat}</option>`)
                    .join("")}
              </select>
            </label>
            <div class="two-col">
              <label>
                Daily price (₱)
                <input name="price" type="number" min="0" step="0.01" required value="${Number(equipment.price) || 0}" />
              </label>
              <label>
                Deposit (₱)
                <input name="deposit" type="number" min="0" step="0.01" required value="${Number(equipment.deposit) || 0}" />
              </label>
              <label>
                Available units
                <input name="quantity" type="number" min="1" step="1" required value="${Math.max(1, Number(equipment.quantity) || 1)}" />
              </label>
            </div>
            <label>
              Description
              <textarea name="description" required>${escapeValue(equipment.description || "")}</textarea>
            </label>
            <label>
              Specifications
              <input name="specs" value="${escapeValue(equipment.specs || "")}" />
            </label>
            <label>
              Included accessories <small>(comma-separated)</small>
              <input name="accessories" value="${escapeValue((equipment.accessories || []).join(", "))}" />
            </label>
            <label>
              Image URL
              <input name="image" value="${escapeValue(equipment.image || "")}" />
            </label>
            <div class="two-col">
              <label>
                Condition
                <select name="condition">
                  ${["Good", "Minor Damage", "Damaged", "Missing Accessories", "Under Maintenance"]
                      .map((c) => `<option ${equipment.condition === c ? "selected" : ""}>${c}</option>`)
                      .join("")}
                </select>
              </label>
              <label>
                Unit status
                <select name="status">
                  ${["Available", "Reserved", "Rented", "Unavailable", "Under Maintenance"]
                      .map((s) => `<option ${equipment.status === s ? "selected" : ""}>${s}</option>`)
                      .join("")}
                </select>
              </label>
            </div>
            <button class="button button-primary button-full" type="submit">Save equipment</button>
          </form>
        `);

        document.getElementById("equipmentForm")?.addEventListener("submit", (event) => {
            event.preventDefault();

            const form = new FormData(event.target);
            const current = getData();
            const newId = String(form.get("id")).trim();

            if (!newId) {
                R.toast("Equipment ID is required.");
                return;
            }

            if (current.equipment.some((item) => item.id === newId && item.id !== id)) {
                R.toast("That equipment ID already exists.");
                return;
            }

            const item = {
                ...(current.equipment.find((x) => x.id === id) || {}),
                id: newId,
                serial: String(form.get("serial") || "").trim(),
                name: String(form.get("name") || "").trim(),
                brand: String(form.get("brand") || "").trim(),
                model: String(form.get("model") || "").trim(),
                category: String(form.get("category")),
                price: Number(form.get("price")) || 0,
                deposit: Number(form.get("deposit")) || 0,
                quantity: Math.max(1, Number(form.get("quantity")) || 1),
                description: String(form.get("description") || "").trim(),
                specs: String(form.get("specs") || "").trim(),
                accessories: String(form.get("accessories") || "")
                    .split(",")
                    .map((v) => v.trim())
                    .filter(Boolean),
                image: String(form.get("image") || "").trim(),
                condition: String(form.get("condition")),
                status: String(form.get("status")),
                active: existing ? existing.active !== false : true,
                updatedAt: new Date().toISOString()
            };

            const index = current.equipment.findIndex((row) => row.id === id);
            if (index >= 0) {
                current.equipment[index] = item;
            } else {
                current.equipment.push(item);
            }

            saveData(current);
            logActivity(`${id ? "Updated" : "Added"} equipment: ${item.name}`);

            closeModal();
            R.toast("Equipment saved.");
            render();
        });
    }

    async function deleteEquipment(id) {
        if (!id) return;

        const data = getData();
        const unit = data.equipment.find((item) => item.id === id);
        if (!unit) return;

        const hasLinkedBooking = data.bookings.some(
            (booking) =>
                booking.equipmentId === id &&
                ["Pending", "Approved", "Ongoing"].includes(booking.status)
        );

        if (hasLinkedBooking) {
            R.toast("This equipment cannot be deleted because it has an active rental or booking.");
            return;
        }

        if (!confirm(`Delete equipment ${unit.name} (${unit.id})? This cannot be undone.`)) return;

        const { error } = await sb.from("equipment").delete().eq("id", id);
        if (error) {
            R.toast("Delete failed: " + error.message);
            return;
        }

        data.equipment = data.equipment.filter((item) => item.id !== id);
        saveData(data);
        logActivity(`Deleted equipment: ${unit.name}`);
        R.toast("Equipment deleted.");
        render();
    }

    function renderAvailability(data) {
        const equipment = safeArray(data.equipment);
        const bookings = safeArray(data.bookings);

        const rows = equipment.map((item) => {
            const booking = bookings.find(
                (entry) =>
                    entry.equipmentId === item.id &&
                    ["Approved", "Ongoing"].includes(entry.status)
            );

            return `
              <tr>
                <td><b>${escapeValue(item.id || "—")}</b></td>
                <td>${escapeValue(item.name || "—")}</td>
                <td>${badge(item.status)}</td>
                <td>${booking ? escapeValue(booking.reference || "—") : "—"}</td>
                <td>${booking ? `${escapeValue(booking.startDate || "—")} – ${escapeValue(booking.endDate || "—")}` : "—"}</td>
                <td>${escapeValue(item.condition || "Good")}</td>
                <td>
                  <button class="table-action" data-action="edit-equipment" data-id="${escapeValue(item.id || "")}">Manage</button>
                </td>
              </tr>
            `;
        }).join("");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">LIVE INVENTORY VIEW</div>
              <h1>Availability <em>Management.</em></h1>
              <p>Approved bookings and active rentals affect date availability.</p>
            </div>
          </div>
          <div class="admin-panel">
            ${table(["Equipment ID", "Equipment", "Current status", "Booking reference", "Rental period", "Condition", ""], rows)}
          </div>
        `;
    }

    function renderBookings(data) {
        const bookings = safeArray(data.bookings);
        const rows = bookings.map((booking) => `
          <tr>
            <td>
              <b>${escapeValue(booking.reference || "—")}</b>
              <small>${formatDate(booking.submittedAt)}</small>
            </td>
            <td>
              ${escapeValue(booking.customer?.name || "—")}
              <small>${escapeValue(booking.customer?.email || "—")}</small>
            </td>
            <td>
              ${escapeValue(bookingEquipmentSummary(booking))}
              <small>${escapeValue(booking.startDate || "—")} – ${escapeValue(booking.endDate || "—")} · ${Number(booking.days) || 0} day(s)</small>
            </td>
            <td>${badge(booking.idStatus)}</td>
            <td>${badge(booking.status)}</td>
            <td>${money(booking.total)}</td>
            <td>
              ${booking.idFileUrl
                  ? `<button type="button" class="table-action" data-id-file="${escapeValue(booking.reference || "")}">
                       ${escapeValue(booking.idFileName || "View ID")}
                     </button>`
                  : "—"}
            </td>
            <td>
              <button class="table-action" data-action="booking-detail" data-id="${escapeValue(booking.reference || "")}">Review</button>
            </td>
          </tr>
        `).join("");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">CUSTOMER REQUESTS</div>
              <h1>Booking <em>Management.</em></h1>
              <p>Verify customer information and ID status before approving a request.</p>
            </div>
          </div>
          <div class="admin-panel">
            <div class="panel-heading">
              <div>
                <h2>All booking requests</h2>
                <p>${bookings.length} total request(s).</p>
              </div>
              <select id="bookingFilter" class="table-search">
                <option value="all">All statuses</option>
                ${["Pending", "Approved", "Rejected", "Cancelled", "Ongoing", "Completed"]
                    .map((status) => `<option value="${status}">${status}</option>`)
                    .join("")}
              </select>
            </div>
            <div id="bookingTable">
              ${table(["Reference", "Customer", "Equipment / dates", "ID status", "Booking status", "Estimate", "ID file", ""], rows, "No bookings submitted yet.")}
            </div>
          </div>
        `;
    }

    function renderCustomers(data) {
        const customerMap = new Map();
        safeArray(data.bookings).forEach((booking) => {
            const customer = booking.customer || {};
            const email = String(customer.email || "").toLowerCase();
            if (!email) return;
            if (!customerMap.has(email)) {
                customerMap.set(email, { customer, bookings: [] });
            }
            customerMap.get(email).bookings.push(booking);
        });

        const rows = [...customerMap.values()].map((record) => {
            const { customer, bookings } = record;
            const idBooking = bookings.find((b) => b.idFileUrl);
            const verified = bookings.some((b) => b.idStatus === "Verified");
            const idStatus = verified ? "Verified" : bookings[0]?.idStatus || "Not Submitted";

            return `
              <tr>
                <td><b>${escapeValue(customer.name || "—")}</b><small>${escapeValue(customer.id || "Customer record")}</small></td>
                <td>${escapeValue(customer.email || "—")}</td>
                <td>${escapeValue(customer.phone || "—")}</td>
                <td>${escapeValue(customer.address || "—")}</td>
                <td>${badge(idStatus)}</td>
                <td>${bookings.length}</td>
                <td>${bookings.filter((i) => i.status === "Ongoing").length}</td>
                <td>${bookings.filter((i) => i.status === "Completed").length}</td>
                <td>
                  ${idBooking
                      ? `<button type="button" class="table-action" data-id-file="${escapeValue(idBooking.reference || "")}">
                           ${escapeValue(idBooking.idFileName || "View ID")}
                         </button>`
                      : "—"}
                </td>
                <td>
                  <button class="table-action" data-action="customer-detail" data-id="${encodeURIComponent(customer.email || "")}">History</button>
                </td>
              </tr>
            `;
        }).join("");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">BOOKING-LINKED RECORDS</div>
              <h1>Customer <em>Records.</em></h1>
              <p>Customer records are generated from submitted bookings.</p>
            </div>
          </div>
          <div class="admin-panel">
            ${table(["Customer", "Email", "Contact", "Address", "ID status", "Bookings", "Active rentals", "Completed", "ID file", ""], rows, "Customer records appear when a booking is submitted.")}
          </div>
        `;
    }

    function customerDetail(encodedEmail) {
        const email = decodeURIComponent(encodedEmail).toLowerCase();
        const bookings = getData().bookings.filter(
            (booking) => String(booking.customer?.email || "").toLowerCase() === email
        );

        if (!bookings.length) return;

        openModal(`
          <div class="section-kicker">CUSTOMER HISTORY</div>
          <h2>${escapeValue(bookings[0].customer?.name || "Customer")}</h2>
          <p>${escapeValue(bookings[0].customer?.email || "—")} · ${escapeValue(bookings[0].customer?.phone || "—")}</p>
          ${table(
              ["Reference", "Equipment", "Dates", "Booking status", "ID status", "ID file", "Actions"],
              bookings.map((booking) => `
                <tr>
                  <td>${escapeValue(booking.reference || "—")}</td>
                  <td>${escapeValue(bookingEquipmentSummary(booking))}</td>
                  <td>${escapeValue(booking.startDate || "—")} – ${escapeValue(booking.endDate || "—")}</td>
                  <td>${badge(booking.status)}</td>
                  <td>${badge(booking.idStatus)}</td>
                  <td>
                    ${booking.idFileUrl
                        ? `<button type="button" class="table-action" data-id-file="${escapeValue(booking.reference || "")}">${escapeValue(booking.idFileName || "View ID")}</button>`
                        : "—"}
                  </td>
                  <td>
                    <button type="button" class="table-action table-action-danger" data-action="delete-customer-transaction" data-id="${escapeValue(booking.reference || "")}">
                      Delete
                    </button>
                  </td>
                </tr>
              `).join("")
          )}
        `);
    }

    async function deleteCustomerTransaction(reference) {
        const data = getData();
        const booking = data.bookings.find((item) => item.reference === reference);
        if (!booking) return;

        if (booking.status === "Ongoing") {
            R.toast("Cannot delete a transaction with an ongoing rental.");
            return;
        }

        if (!confirm(`Delete transaction ${reference}? This cannot be undone.`)) return;

        const { error } = await sb.from("bookings").delete().eq("reference", reference);
        if (error) {
            R.toast("Delete failed: " + error.message);
            return;
        }

        data.bookings = data.bookings.filter((item) => item.reference !== reference);
        data.rentals = data.rentals.filter((rental) => rental.reference !== reference);
        data.returns = data.returns.filter((record) => record.reference !== reference);
        data.conditions = data.conditions.filter((record) => record.reference !== reference);

        saveData(data);
        logActivity(`Deleted customer transaction: ${reference}`);
        R.toast("Transaction deleted.");

        const email = encodeURIComponent(booking.customer?.email || "");
        closeModal();
        if (email) customerDetail(email);
        render();
    }

    function bookingDetail(reference) {
        const data = getData();
        const booking = data.bookings.find((item) => item.reference === reference);
        if (!booking) return;

        openModal(`
          <div class="section-kicker">REQUEST REVIEW</div>
          <h2>${escapeValue(booking.reference || "—")}</h2>
          <div class="modal-status-row">
            ${badge(booking.status)}
            ${badge(booking.idStatus)}
          </div>
          <div class="review-grid">
            <div><span>Customer</span><b>${escapeValue(booking.customer?.name || "—")}</b></div>
            <div><span>Email</span><b>${escapeValue(booking.customer?.email || "—")}</b></div>
            <div><span>Contact</span><b>${escapeValue(booking.customer?.phone || "—")}</b></div>
            <div><span>Address</span><b>${escapeValue(booking.customer?.address || "Not provided")}</b></div>
            <div><span>Equipment</span><b>${escapeValue(bookingEquipmentSummary(booking))}</b></div>
            <div><span>Rental period</span><b>${escapeValue(booking.startDate || "—")} – ${escapeValue(booking.endDate || "—")} (${Number(booking.days) || 0} day(s))</b></div>
            <div><span>Purpose</span><b>${escapeValue(booking.purpose || "—")}</b></div>
            <div>
              <span>ID file (${escapeValue(booking.idType || "ID")})</span>
              ${booking.idFileUrl
                  ? `<button type="button" class="table-action" data-id-file="${escapeValue(reference)}">${escapeValue(booking.idFileName || "View ID file")}</button>`
                  : `<b>${escapeValue(booking.idFileName || "No file submitted")}</b>`}
            </div>
            <div><span>Estimate</span><b>${money(booking.total)}</b></div>
            <div><span>Submitted</span><b>${formatDateTime(booking.submittedAt)}</b></div>
          </div>

          <label>
            ID verification status
            <select id="reviewIdStatus">
              ${["Not Submitted", "Submitted for Review", "Verified", "Requires Resubmission"]
                  .map((status) => `<option value="${status}" ${booking.idStatus === status ? "selected" : ""}>${status}</option>`)
                  .join("")}
            </select>
          </label>

          <label>
            Administrator remarks
            <textarea id="reviewRemarks" placeholder="Add a note for the customer">${escapeValue(booking.remarks || "")}</textarea>
          </label>

          <div class="modal-actions">
            <button class="button button-light" data-modal-action="save-review" data-id="${escapeValue(reference)}">Save review</button>
            <button class="button button-danger" data-modal-action="reject-booking" data-id="${escapeValue(reference)}">Reject</button>
            <button class="button button-primary" data-modal-action="approve-booking" data-id="${escapeValue(reference)}">Approve booking</button>
          </div>
        `);
    }

    function handleBookingAction(action, reference) {
        const data = getData();
        const booking = data.bookings.find((item) => item.reference === reference);
        if (!booking) return;

        const idStatus = document.getElementById("reviewIdStatus")?.value || booking.idStatus;
        const remarks = document.getElementById("reviewRemarks")?.value.trim() || "";

        if (action === "save-review") {
            booking.idStatus = idStatus;
            booking.remarks = remarks;
            saveData(data);
            logActivity(`Updated review for ${reference}`);
            closeModal();
            R.toast("Booking review saved.");
            render();
            return;
        }

        if (action === "reject-booking") {
            if (["Ongoing", "Completed"].includes(booking.status)) {
                R.toast("This rental cannot be rejected.");
                return;
            }
            booking.idStatus = idStatus;
            booking.remarks = remarks || "Request rejected by administrator.";
            booking.status = "Rejected";
            saveData(data);
            logActivity(`Booking ${reference} rejected`);
            closeModal();
            R.toast("Booking rejected.");
            render();
            return;
        }

        if (action === "approve-booking") {
            if (booking.status !== "Pending") {
                R.toast("Only pending requests can be approved.");
                return;
            }
            if (idStatus !== "Verified") {
                R.toast("Verify the customer ID before approval.");
                return;
            }

            const unavailableItems = bookingItems(booking).filter((item) => {
                const unit = data.equipment.find((equipment) =>
                    equipment.id === item.equipmentId);
                return !unit || !R.quantityAvailable(
                    unit,
                    item.quantity || 1,
                    booking.startDate,
                    booking.endDate,
                    booking.reference
                );
            });
            if (unavailableItems.length) {
                R.toast("Unavailable item(s): " +
                    unavailableItems.map((item) => item.name || item.equipmentId).join(", "));
                return;
            }

            booking.idStatus = idStatus;
            booking.remarks = remarks;
            booking.status = "Approved";

            saveData(data);
            logActivity(`Booking ${reference} approved`);
            closeModal();
            R.toast("Booking approved.");
            render();
        }
    }

    function renderRentals(data) {
        const rentals = safeArray(data.rentals);
        const bookings = safeArray(data.bookings);

        const displayRentals = rentals.length
            ? rentals
            : bookings
                .filter((b) => ["Ongoing", "Completed"].includes(b.status))
                .map((b) => ({
                    id: "RNT-" + b.reference.slice(-6),
                    reference: b.reference,
                    customerName: b.customer?.name || "—",
                    equipmentName: b.equipmentName,
                    releaseAt: b.submittedAt,
                    expectedReturn: b.endDate,
                    status: b.status,
                    returnAt: b.status === "Completed" ? b.submittedAt : null
                }));

        const rows = displayRentals.map((rental) => `
          <tr>
            <td><b>${escapeValue(rental.id || "—")}</b><small>${escapeValue(rental.reference || "—")}</small></td>
            <td>${escapeValue(rental.customerName || "—")}</td>
            <td>${escapeValue(rental.equipmentName || "—")}</td>
            <td>${formatDateTime(rental.releaseAt)}</td>
            <td>${escapeValue(rental.expectedReturn || "—")}</td>
            <td>${badge(rental.status)}</td>
            <td>${formatDateTime(rental.returnAt)}</td>
            <td>
              ${rental.status === "Ongoing"
                  ? `<button class="table-action" data-action="return-rental" data-id="${escapeValue(rental.reference || "")}">Record return</button>`
                  : "—"}
            </td>
          </tr>
        `).join("");

        const eligible = bookings.filter((b) => b.status === "Approved");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">HANDOVER AND RETURN</div>
              <h1>Rentals <em>& Returns.</em></h1>
              <p>Release approved bookings and record the condition when gear comes back.</p>
            </div>
          </div>

          <div class="admin-panel">
            <div class="panel-heading">
              <div>
                <h2>Ready for release</h2>
                <p>Only approved requests can be released.</p>
              </div>
            </div>
            ${eligible.length
                ? eligible.map((booking) => `
                    <div class="release-row">
                      <div>
                        <b>${escapeValue(booking.reference)} · ${escapeValue(booking.equipmentName)}</b>
                        <span>${escapeValue(booking.customer?.name || "—")} · Return by ${escapeValue(booking.endDate)}</span>
                      </div>
                      <button class="button button-small button-primary" data-action="release-rental" data-id="${escapeValue(booking.reference)}">
                        Release equipment
                      </button>
                    </div>
                  `).join("")
                : '<p class="empty-inline">No approved bookings are waiting for release.</p>'}
          </div>

          <div class="admin-panel">
            <div class="panel-heading">
              <div>
                <h2>Rental transactions</h2>
                <p>Release records, returns, and charges.</p>
              </div>
            </div>
            ${table(["Transaction", "Customer", "Equipment", "Released", "Expected return", "Status", "Actual return", ""], rows, "No rental transactions yet.")}
          </div>
        `;
    }

    function releaseRental(reference) {
        const data = getData();
        const booking = data.bookings.find((item) => item.reference === reference);
        if (!booking || booking.status !== "Approved") return;

        const unit = data.equipment.find((item) => item.id === booking.equipmentId);
        if (!unit) return;

        openModal(`
          <div class="section-kicker">EQUIPMENT HANDOVER</div>
          <h2>Release ${escapeValue(booking.equipmentName)}</h2>
          <p>Booking ${escapeValue(booking.reference)} · Customer ${escapeValue(booking.customer?.name || "—")}</p>
          <form id="releaseForm" class="modal-form">
            <label>
              Release condition
              <select name="condition">
                <option>Good</option>
                <option>Minor Damage</option>
                <option>Damaged</option>
                <option>Missing Accessories</option>
              </select>
            </label>
            <label>
              Released accessories
              <input name="accessories" value="${escapeValue((unit.accessories || []).join(", "))}" />
            </label>
            <label>
              Expected return date
              <input name="expectedReturn" type="date" required value="${escapeValue(booking.endDate || "")}" />
            </label>
            <label>
              Release remarks
              <textarea name="remarks"></textarea>
            </label>
            <button class="button button-primary button-full" type="submit">Confirm equipment release</button>
          </form>
        `);

        document.getElementById("releaseForm")?.addEventListener("submit", (event) => {
            event.preventDefault();
            const form = new FormData(event.target);
            const current = getData();
            const currentBooking = current.bookings.find((i) => i.reference === reference);
            const now = new Date().toISOString();
            const condition = String(form.get("condition"));
            const items = bookingItems(currentBooking);

            items.forEach((item) => {
                const currentUnit = current.equipment.find((equipment) =>
                    equipment.id === item.equipmentId);
                if (!currentUnit) return;

                current.rentals.unshift({
                    id: "RNT-" + Date.now().toString(36).toUpperCase(),
                    reference,
                    equipmentId: currentUnit.id,
                    equipmentName: currentUnit.name,
                    customerName: currentBooking.customer?.name || "Customer",
                    quantity: Math.max(1, Number(item.quantity) || 1),
                    releaseAt: now,
                    expectedReturn: String(form.get("expectedReturn")),
                    status: "Ongoing"
                });
                currentUnit.status = "Rented";
                currentUnit.condition = condition;
                current.conditions.unshift({
                    id: "CON-" + Date.now(),
                    equipmentId: currentUnit.id,
                    equipmentName: currentUnit.name,
                    reference,
                    customerName: currentBooking.customer?.name || "Customer",
                    type: "Before rental",
                    condition,
                    description: String(form.get("remarks") || ""),
                    at: now
                });
            });

            currentBooking.status = "Ongoing";

            saveData(current);
            logActivity(`Equipment released for ${reference}`);
            closeModal();
            R.toast("Rental released and recorded.");
            view = "rentals";
            render();
        });
    }

    function returnRental(reference) {
        const data = getData();
        const booking = data.bookings.find((item) => item.reference === reference);
        if (!booking || booking.status !== "Ongoing") return;

        openModal(`
          <div class="section-kicker">RETURN INSPECTION</div>
          <h2>Record equipment return</h2>
          <p>${escapeValue(booking.equipmentName)} · ${escapeValue(booking.reference)}</p>
          <form id="returnForm" class="modal-form">
            <label>
              After-return condition
              <select name="condition">
                ${["Good", "Minor Damage", "Damaged", "Missing Accessories", "Under Maintenance"]
                    .map((c) => `<option>${c}</option>`)
                    .join("")}
              </select>
            </label>
            <label>
              Return remarks / damage notes
              <textarea name="remarks"></textarea>
            </label>
            <button class="button button-primary button-full" type="submit">Save return inspection</button>
          </form>
        `);

        document.getElementById("returnForm")?.addEventListener("submit", (event) => {
            event.preventDefault();
            const form = new FormData(event.target);
            const current = getData();
            const currentBooking = current.bookings.find((i) => i.reference === reference);
            const now = new Date().toISOString();
            const condition = String(form.get("condition"));
            const remarks = String(form.get("remarks") || "").trim();

            currentBooking.status = "Completed";
            if (remarks) {
                currentBooking.remarks = `${currentBooking.remarks ? currentBooking.remarks + " | " : ""}Return (${condition}): ${remarks}`;
            }

            bookingItems(currentBooking).forEach((item) => {
                const unit = current.equipment.find((equipment) =>
                    equipment.id === item.equipmentId);
                const rental = current.rentals.find((entry) =>
                    entry.reference === reference &&
                    entry.equipmentId === item.equipmentId &&
                    entry.status === "Ongoing");

                if (rental) {
                    rental.status = "Completed";
                    rental.returnAt = now;
                }
                if (unit) {
                    unit.condition = condition;
                    unit.status = ["Damaged", "Missing Accessories", "Under Maintenance"].includes(condition)
                        ? "Under Maintenance"
                        : "Available";
                }
                current.conditions.unshift({
                    id: "CON-" + Date.now(),
                    equipmentId: item.equipmentId,
                    equipmentName: item.name || unit?.name || "Equipment",
                    reference,
                    customerName: currentBooking.customer?.name || "Customer",
                    type: "After return",
                    condition,
                    description: remarks,
                    at: now
                });
            });

            saveData(current);
            logActivity(`Return recorded for ${reference} (${condition})`);
            closeModal();
            R.toast("Return inspection saved.");
            render();
        });
    }

    function renderConditions(data) {
        const conditions = safeArray(data.conditions);
        const rows = conditions.map((condition) => `
          <tr>
            <td><b>${escapeValue(condition.id || "—")}</b><small>${escapeValue(condition.type || "—")}</small></td>
            <td>${escapeValue(condition.equipmentName || "—")}<small>${escapeValue(condition.equipmentId || "—")}</small></td>
            <td>${escapeValue(condition.reference || "—")}</td>
            <td>${escapeValue(condition.customerName || "—")}</td>
            <td>${badge(condition.condition)}</td>
            <td>${escapeValue(condition.description || "—")}</td>
            <td>${formatDateTime(condition.at)}</td>
          </tr>
        `).join("");

        return `
          <div class="admin-page-heading">
            <div>
              <div class="section-kicker">INSPECTION HISTORY</div>
              <h1>Equipment <em>Condition Records.</em></h1>
              <p>Before-and-after inspections are retained as separate records.</p>
            </div>
          </div>
          <div class="admin-panel">
            ${table(["Record / type", "Equipment", "Booking", "Customer", "Condition", "Notes", "Inspection date"], rows, "Condition inspections appear when equipment is released or returned.")}
          </div>
        `;
    }

    function bindViewControls() {
        document.getElementById("equipmentSearch")?.addEventListener("input", (event) => {
            const query = event.target.value.toLowerCase();
            document.querySelectorAll("#equipmentTable tbody tr").forEach((row) => {
                row.style.display = row.textContent.toLowerCase().includes(query) ? "" : "none";
            });
        });

        document.getElementById("bookingFilter")?.addEventListener("change", (event) => {
            const selected = event.target.value;
            document.querySelectorAll("#bookingTable tbody tr").forEach((row) => {
                const status = row.children[4]?.textContent.trim();
                row.style.display = selected === "all" || status === selected ? "" : "none";
            });
        });
    }

    function render() {
        const data = getData();

        document.querySelectorAll("#adminNav [data-view]").forEach((button) => {
            button.classList.toggle("active", button.dataset.view === view);
        });

        const renderers = {
            dashboard: renderDashboard,
            equipment: renderEquipment,
            availability: renderAvailability,
            bookings: renderBookings,
            customers: renderCustomers,
            rentals: renderRentals,
            conditions: renderConditions
        };

        content.innerHTML = (renderers[view] || renderDashboard)(data);
        bindViewControls();
    }

    document.addEventListener("click", async (event) => {
        const idFileButton = event.target.closest("[data-id-file]");
        if (idFileButton) {
            event.preventDefault();
            await showIdFile(idFileButton.dataset.idFile);
            return;
        }

        const viewButton = event.target.closest("[data-view]");
        if (viewButton) {
            view = viewButton.dataset.view;
            render();
            return;
        }

        const button = event.target.closest("[data-action]");
        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        switch (action) {
            case "add-equipment":
                equipmentForm();
                break;
            case "edit-equipment":
                equipmentForm(id);
                break;
            case "delete-equipment":
                await deleteEquipment(id);
                break;
            case "toggle-equipment": {
                const data = getData();
                const unit = data.equipment.find((item) => item.id === id);
                if (!unit) return;
                unit.active = unit.active === false;
                saveData(data);
                R.toast(unit.active ? "Equipment activated." : "Equipment deactivated.");
                render();
                break;
            }
            case "booking-detail":
                bookingDetail(id);
                break;
            case "release-rental":
                releaseRental(id);
                break;
            case "return-rental":
                returnRental(id);
                break;
            case "customer-detail":
                customerDetail(id);
                break;
            case "delete-customer-transaction":
                await deleteCustomerTransaction(id);
                break;
        }
    });

    modalContent.addEventListener("click", (event) => {
        const idFileButton = event.target.closest("[data-id-file]");
        if (idFileButton) {
            event.preventDefault();
            showIdFile(idFileButton.dataset.idFile);
            return;
        }

        const actionButton = event.target.closest("[data-modal-action]");
        if (!actionButton) return;

        handleBookingAction(actionButton.dataset.modalAction, actionButton.dataset.id);
    });

    // Render immediately from cache, then verify Supabase Auth session and sync live data.
    (async function initAdmin() {
        render();

        const { data, error } = await sb.auth.getSession();
        if (error || !data?.session) {
            location.replace("admin-login.html");
            return;
        }

        sb.auth.onAuthStateChange((event, session) => {
            if (!session || event === "SIGNED_OUT") {
                location.replace("admin-login.html");
            }
        });

        await R.syncFromSupabase();
        render();
    })();
})();