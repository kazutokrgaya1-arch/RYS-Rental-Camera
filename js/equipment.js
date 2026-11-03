(function () {
    const R = window.RYS;

    if (!R) return;

    const grid = document.getElementById("equipmentGrid");
    const details = document.getElementById("equipmentDetails");

    function renderCard(e) {
        const busy =
            ["Rented", "Unavailable", "Under Maintenance"].includes(e.status) ||
            e.active === false;

        const available = !busy;

        return `
      <article class="equipment-card">
        <a class="equipment-photo" href="equipment-details.html?id=${encodeURIComponent(e.id)}">
          <img
            src="${R.esc(R.imageFallback(e.image))}"
            alt="${R.esc(e.name)}"
            loading="lazy"
            onerror="this.onerror=null; this.src='assets/images/GoPro-Hero.jpg';"
          />
          <span class="category-pill">${R.esc(e.category || "Equipment")}</span>
        </a>

        <div class="equipment-card-body">
          <div class="card-meta">
            <span>${R.esc(e.brand || "Brand")} · ${R.esc(e.model || "Model")}</span>
            <span class="availability-dot ${available ? "" : "unavailable"}">
              ${available ? "Available" : "Unavailable"}
            </span>
          </div>

          <h3>${R.esc(e.name || "Unnamed equipment")}</h3>
          <p>${R.esc(e.description || "No description available.")}</p>

          <div class="card-bottom">
            <div>
              <strong>${R.money(e.price || 0)}</strong>
              <small>/ day</small>
            </div>

            <a
              class="button button-small button-dark"
              href="equipment-details.html?id=${encodeURIComponent(e.id)}"
            >
              View details ↗
            </a>
          </div>
        </div>
      </article>
    `;
    }

    function renderCatalog() {
        if (!grid) return;

        const d = R.getData();

        const q = (document.getElementById("searchEquipment")?.value || "").trim().toLowerCase();
        const cat = document.getElementById("categoryFilter")?.value || "all";
        const av = document.getElementById("availabilityFilter")?.value || "all";
        const sort = document.getElementById("sortEquipment")?.value || "featured";

        let list = d.equipment.filter(e => {
            if (e.active === false) return false;

            const matchesQuery =
                [e.name, e.brand, e.model, e.category, e.description]
                    .join(" ")
                    .toLowerCase()
                    .includes(q);

            const matchesCategory = cat === "all" || e.category === cat;

            const matchesAvailability =
                av === "all" ||
                (av === "available" &&
                    !["Rented", "Unavailable", "Under Maintenance"].includes(e.status)) ||
                (av === "unavailable" &&
                    ["Rented", "Unavailable", "Under Maintenance"].includes(e.status));

            return matchesQuery && matchesCategory && matchesAvailability;
        });

        if (sort === "price-low") list.sort((a, b) => (a.price || 0) - (b.price || 0));
        if (sort === "price-high") list.sort((a, b) => (b.price || 0) - (a.price || 0));
        if (sort === "name") list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        if (sort === "featured") {
            list.sort((a, b) => Number(b.featured || 0) - Number(a.featured || 0));
        }

        grid.innerHTML = list.map(renderCard).join("");

        const empty = document.getElementById("catalogEmpty");
        if (empty) {
            empty.classList.toggle("hidden", list.length > 0);
        }
    }

    function renderDetails() {
        if (!details) return;

        const d = R.getData();
        const e = d.equipment.find(item => item.id === R.params("id"));

        if (!e) {
            details.innerHTML = `
        <div class="empty-state">
          <h2>Equipment not found</h2>
          <p>This item may have been removed or the link is incorrect.</p>
          <a class="button button-dark" href="equipment.html">Browse equipment</a>
        </div>
      `;
            return;
        }

        details.innerHTML = `
      <div class="details-image">
        <img
          src="${R.esc(R.imageFallback(e.image))}"
          alt="${R.esc(e.name)}"
          onerror="this.onerror=null; this.src='assets/images/GoPro-Hero.jpg';"
        />
        <span class="category-pill">${R.esc(e.category || "Equipment")}</span>
      </div>

      <div class="details-copy">
        <div class="section-kicker">${R.esc(e.brand || "Brand")} · ${R.esc(e.model || "Model")}</div>

        <h1>${R.esc(e.name || "Unnamed equipment")}</h1>

        <p>${R.esc(e.description || "No description available.")}</p>

        <div class="details-prices">
          <div>
            <strong>${R.money(e.price || 0)}</strong>
            <small>per rental day</small>
          </div>

          <div>
            <strong>${R.money(e.deposit || 0)}</strong>
            <small>refundable deposit</small>
          </div>
        </div>

        <h3>Specifications</h3>
        <p>${R.esc(e.specs || "Adventure-ready equipment")}</p>

        <h3>Included accessories</h3>
        <ul class="accessory-list">
          ${(e.accessories || []).map(item => `<li>${R.esc(item)}</li>`).join("") || "<li>No accessories listed.</li>"}
        </ul>

        <div class="detail-condition">
          <span>Condition</span>
          <b>${R.esc(e.condition || "Good")}</b>

          <span>Unit status</span>
          <b>${R.esc(e.status || "Available")}</b>
        </div>

        <div class="date-check">
          <h3>Check your dates</h3>

          <div class="two-col">
            <label>
              Start date
              <input id="detailStart" type="date" />
            </label>

            <label>
              End date
              <input id="detailEnd" type="date" />
            </label>
          </div>

          <p id="detailAvailability" class="inline-message">Choose dates to check availability.</p>

          <div class="cost-total">
            <span>Estimated total</span>
            <strong id="detailTotal">—</strong>
          </div>

          <a
            id="bookNow"
            class="button button-primary button-full"
            href="booking.html?equipmentId=${encodeURIComponent(e.id)}"
          >
            BOOK THIS GEAR ⟶
          </a>
        </div>
      </div>
    `;

        const s = document.getElementById("detailStart");
        const en = document.getElementById("detailEnd");
        const msg = document.getElementById("detailAvailability");
        const tot = document.getElementById("detailTotal");
        const btn = document.getElementById("bookNow");

        if (!s || !en || !msg || !tot || !btn) return;

        const today = new Date().toISOString().slice(0, 10);

        s.min = today;
        en.min = today;

        function check() {
            const n = R.daysBetween(s.value, en.value);

            if (!s.value || !en.value) {
                msg.textContent = "Choose dates to check availability.";
                msg.className = "inline-message";
                tot.textContent = "—";

                btn.href = "booking.html?equipmentId=" + encodeURIComponent(e.id);
                return;
            }

            if (en.value < s.value) {
                msg.textContent = "End date must be the same as or later than start date.";
                msg.className = "inline-message error";
                tot.textContent = "—";
                return;
            }

            const ok = R.available(e, s.value, en.value);

            msg.textContent = ok
                ? "These dates look available. Your request will still need approval."
                : "This unit is not available for those dates. Try another date or item.";

            msg.className = "inline-message " + (ok ? "success" : "error");
            tot.textContent = R.money((e.price || 0) * n + (e.deposit || 0));

            btn.href =
                "booking.html?equipmentId=" + encodeURIComponent(e.id) +
                `&start=${s.value}&end=${en.value}`;
        }

        s.addEventListener("change", () => {
            en.min = s.value || today;
            check();
        });

        en.addEventListener("change", check);
    }

    [
        "searchEquipment",
        "categoryFilter",
        "availabilityFilter",
        "sortEquipment"
    ].forEach(id => {
        document.getElementById(id)?.addEventListener(
            id === "searchEquipment" ? "input" : "change",
            renderCatalog
        );
    });

    document.getElementById("clearFilters")?.addEventListener("click", () => {
        [
            "searchEquipment",
            "categoryFilter",
            "availabilityFilter",
            "sortEquipment"
        ].forEach((id, i) => {
            const el = document.getElementById(id);
            if (el) {
                el.value = ["", "all", "all", "featured"][i];
            }
        });

        renderCatalog();
    });

    window.addEventListener("rys:datachange", () => {
        renderCatalog();
        renderDetails();
    });

    if (grid) {
        renderCatalog();
    }

    if (details) {
        renderDetails();
    }
})();