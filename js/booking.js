(function () {
    const R = window.RYS;

    const form = document.getElementById("bookingForm");
    if (!form) return;

    const d = R.getData();
    const select = document.getElementById("bookingEquipment");
    const start = document.getElementById("startDate");
    const end = document.getElementById("endDate");
    const file = document.getElementById("idFile");
    const fileBox = document.getElementById("selectedFile");

    let selectedFile = null;

    const requested = R.params("equipmentId");

    select.innerHTML =
        '<option value="">Select equipment</option>' +
        d.equipment
            .filter(e => e.active !== false)
            .map(
                e =>
                    `<option value="${R.esc(e.id)}">${R.esc(e.name)} — ${R.money(e.price)}/day</option>`
            )
            .join("");

    if (requested) {
        select.value = requested;
    }

    if (R.params("start")) start.value = R.params("start");
    if (R.params("end")) end.value = R.params("end");

    const today = new Date().toISOString().slice(0, 10);
    start.min = today;
    end.min = start.value || today;

    function estimate() {
        const data = R.getData();
        const e = data.equipment.find(x => x.id === select.value);
        const days = R.daysBetween(start.value, end.value);
        const valid = days > 0;

        document.getElementById("rentalDays").textContent =
            valid ? `${days} day${days === 1 ? "" : "s"}` : "—";

        document.getElementById("rentalSubtotal").textContent =
            R.money(valid && e ? e.price * days : 0);

        document.getElementById("rentalDeposit").textContent =
            R.money(e ? e.deposit : 0);

        document.getElementById("rentalTotal").textContent =
            R.money(valid && e ? e.price * days + e.deposit : 0);

        const msg = document.getElementById("availabilityMessage");

        if (!e || !start.value || !end.value) {
            msg.textContent = "Choose equipment and rental dates to check availability.";
            msg.className = "inline-message";
            return false;
        }

        if (!valid) {
            msg.textContent = "End date must be the same as or later than start date.";
            msg.className = "inline-message error";
            return false;
        }

        const ok = R.available(e, start.value, end.value);

        msg.textContent = ok
            ? "Dates appear available. Final approval is subject to ID verification and an admin review."
            : "This equipment unit is unavailable for these dates. Please choose another date or item.";

        msg.className = "inline-message " + (ok ? "success" : "error");
        return ok;
    }

    [select, start, end].forEach(el => {
        el.addEventListener("change", () => {
            if (el === start) {
                end.min = start.value || today;
            }

            estimate();
        });
    });

    file.addEventListener("change", () => {
        const f = file.files[0];
        selectedFile = null;

        if (!f) {
            fileBox.classList.add("hidden");
            return;
        }

        const allowed = ["image/jpeg", "image/png", "application/pdf"];
        const ext = f.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!allowed.includes(f.type) && !["jpg", "jpeg", "png", "pdf"].includes(ext)) {
            R.toast("Choose a JPG, PNG, or PDF file.");
            file.value = "";
            fileBox.classList.add("hidden");
            return;
        }

        if (f.size > 5 * 1024 * 1024) {
            R.toast("The selected file is larger than 5 MB.");
            file.value = "";
            fileBox.classList.add("hidden");
            return;
        }

        selectedFile = {
            name: f.name,
            size: f.size
        };

        fileBox.innerHTML = `
      <span>
        📎 ${R.esc(f.name)}
        <small>(${(f.size / 1024 / 1024).toFixed(2)} MB)</small>
      </span>

      <button type="button" class="remove-file">
        Remove
      </button>
    `;

        fileBox.classList.remove("hidden");

        fileBox.querySelector("button")?.addEventListener("click", () => {
            file.value = "";
            selectedFile = null;
            fileBox.classList.add("hidden");
        });
    });

    form.addEventListener("submit", ev => {
        ev.preventDefault();

        if (!form.reportValidity()) return;

        const data = R.getData();
        const e = data.equipment.find(x => x.id === select.value);

        if (!e) {
            R.toast("Please select valid equipment.");
            return;
        }

        if (!estimate()) return;

        if (!form.elements.termsAccepted.checked) {
            R.toast("Please accept the rental terms.");
            return;
        }

        const f = new FormData(form);
        const reference = R.ref();
        const days = R.daysBetween(start.value, end.value);

        const booking = {
            reference,
            equipmentId: e.id,
            equipmentName: e.name,
            startDate: start.value,
            endDate: end.value,
            days,
            dailyPrice: e.price,
            subtotal: e.price * days,
            deposit: e.deposit,
            total: e.price * days + e.deposit,
            customer: {
                id: "CUS-" + reference.slice(-8),
                name: String(f.get("fullName") || "").trim(),
                phone: String(f.get("phone") || "").trim(),
                email: String(f.get("email") || "").trim().toLowerCase(),
                address: String(f.get("address") || "").trim(),
                emergencyContact: String(f.get("emergencyContact") || "").trim()
            },
            purpose: String(f.get("purpose") || ""),
            specialRequests: String(f.get("specialRequests") || "").trim(),
            idFileName: selectedFile ? selectedFile.name : "",
            idStatus: selectedFile ? "Submitted for Review" : "Not Submitted",
            status: "Pending",
            remarks: "",
            submittedAt: new Date().toISOString(),
            termsAccepted: true
        };

        data.bookings.unshift(booking);

        data.activities.unshift({
            id: "ACT-" + Date.now(),
            message: `New booking request ${reference} submitted`,
            at: new Date().toISOString()
        });

        R.saveData(data);

        form.classList.add("hidden");

        const conf = document.getElementById("bookingConfirmation");
        conf.classList.remove("hidden");

        conf.innerHTML = `
      <div class="confirmation-icon">✓</div>

      <div class="section-kicker">REQUEST RECEIVED</div>

      <h2>Your adventure is in the works.</h2>

      <p>
        Your request has been saved. It is
        <strong>not yet approved</strong>;
        an administrator must review availability
        and your ID status.
      </p>

      <div class="reference-box">
        <span>YOUR BOOKING REFERENCE</span>
        <strong>${R.esc(reference)}</strong>

        <button type="button" id="copyReference" class="button button-light">
          Copy reference
        </button>
      </div>

      <div class="confirmation-summary">
        <div>
          <span>Equipment</span>
          <strong>${R.esc(e.name)}</strong>
        </div>

        <div>
          <span>Rental period</span>
          <strong>${R.esc(start.value)} to ${R.esc(end.value)}</strong>
        </div>

        <div>
          <span>Rental subtotal</span>
          <strong>${R.money(booking.subtotal)}</strong>
        </div>

        <div>
          <span>Security deposit</span>
          <strong>${R.money(booking.deposit)}</strong>
        </div>

        <div>
          <span>Estimated total</span>
          <strong>${R.money(booking.total)}</strong>
        </div>

        <div>
          <span>Booking status</span>
          <strong><span class="status-badge pending">Pending</span></strong>
        </div>

        <div>
          <span>ID status</span>
          <strong>${R.esc(booking.idStatus)}</strong>
        </div>
      </div>

      <p class="field-note">
        Keep your reference and use the same email address when tracking.
        ID file contents are not stored; only the filename and mock status are saved.
      </p>

      <a class="button button-primary" href="track-booking.html">
        TRACK MY BOOKING ⟶
      </a>

      <a class="button button-light" href="index.html#equipment">
        Browse more gear
      </a>
    `;

        document.getElementById("copyReference")?.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(reference);
                R.toast("Booking reference copied.");
            } catch (error) {
                R.toast("Your reference is " + reference);
            }
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });

    estimate();
})();