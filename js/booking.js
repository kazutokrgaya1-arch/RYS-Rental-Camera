(function () {
    "use strict";

    const R = window.RYS;
    const form = document.getElementById("bookingForm");
    if (!R || !form) return;

    const start = document.getElementById("startDate");
    const end = document.getElementById("endDate");
    const file = document.getElementById("idFile");
    const idTypeSelect = document.getElementById("idType");
    const fileBox = document.getElementById("selectedFile");
    const phoneInput = form.elements.phone;
    const equipmentList = document.getElementById("bookingEquipmentList");
    const hiddenSelect = document.getElementById("bookingEquipment");
    const today = new Date().toISOString().slice(0, 10);

    start.min = today;
    end.min = today;

    if (R.params("start")) start.value = R.params("start");
    if (R.params("end")) {
        end.min = start.value || today;
        end.value = R.params("end");
    }

    phoneInput?.addEventListener("input", () => {
        phoneInput.value = phoneInput.value.replace(/[^0-9]/g, "").slice(0, 11);
        phoneInput.setCustomValidity("");
    });

    function getSelectedItems() {
        const data = R.getData();
        let cart = R.getCart();
        const urlId = R.params("equipmentId");

        if (!cart.length && urlId) {
            cart = [{ equipmentId: urlId, quantity: 1 }];
        }

        return cart.map((entry) => ({
            ...entry,
            equipment: data.equipment.find((item) => item.id === entry.equipmentId)
        })).filter((entry) => entry.equipment);
    }

    let selectedItems = getSelectedItems();

    function renderSelectedItems() {
        selectedItems = getSelectedItems();
        if (!selectedItems.length) {
            equipmentList.innerHTML = `
                <div class="inline-message error">
                    No equipment is selected. <a href="equipment.html"><strong>Browse equipment</strong></a>.
                </div>`;
            return;
        }

        hiddenSelect.innerHTML = selectedItems.map((entry) =>
            `<option value="${R.esc(entry.equipmentId)}" selected>${R.esc(entry.equipment.name)}</option>`
        ).join("");

        equipmentList.innerHTML = `
            <div class="booking-items-heading">
                <div>
                    <h3>Selected equipment</h3>
                    <p>${selectedItems.length} item type(s) in this booking</p>
                </div>
                <a class="text-link" href="cart.html">Edit cart</a>
            </div>
            ${selectedItems.map(({ equipment, quantity }) => `
                <article class="booking-item">
                    <img src="${R.esc(R.imageFallback(equipment.image))}" alt="${R.esc(equipment.name)}"
                        onerror="this.onerror=null; this.src='assets/images/GoPro-Hero.jpg';" />
                    <div>
                        <span>${R.esc(equipment.category || "Equipment")}</span>
                        <strong>${R.esc(equipment.name)}</strong>
                    </div>
                    <div class="booking-item-values">
                        <span>${quantity} unit(s)</span>
                        <b>${R.money(equipment.price)} / day</b>
                    </div>
                </article>
            `).join("")}`;
    }

    function estimate() {
        const days = R.daysBetween(start.value, end.value);
        const valid = days > 0;
        let subtotal = 0;
        let deposit = 0;

        selectedItems.forEach(({ equipment, quantity }) => {
            const count = Math.max(1, Number(quantity) || 1);
            subtotal += (Number(equipment.price) || 0) * count * (valid ? days : 0);
            deposit += (Number(equipment.deposit) || 0) * count;
        });

        document.getElementById("rentalDays").textContent =
            valid ? `${days} day${days === 1 ? "" : "s"}` : "—";
        document.getElementById("rentalSubtotal").textContent = R.money(subtotal);
        document.getElementById("rentalDeposit").textContent = R.money(deposit);
        document.getElementById("rentalTotal").textContent = R.money(subtotal + deposit);

        const message = document.getElementById("availabilityMessage");
        if (!selectedItems.length) {
            message.textContent = "Select equipment before submitting a booking.";
            message.className = "inline-message error";
            return false;
        }
        if (!start.value || !end.value) {
            message.textContent = "Choose rental dates to check availability.";
            message.className = "inline-message";
            return false;
        }
        if (!valid) {
            message.textContent = "End date must be the same as or later than start date.";
            message.className = "inline-message error";
            return false;
        }

        const unavailable = selectedItems
            .filter(({ equipment, quantity }) =>
                !R.quantityAvailable(equipment, quantity, start.value, end.value))
            .map(({ equipment }) => equipment.name);

        if (unavailable.length) {
            message.textContent =
                "Unavailable for these dates: " + unavailable.join(", ") +
                ". Please adjust dates or remove the conflicting items.";
            message.className = "inline-message error";
            return false;
        }

        message.textContent =
            "All selected equipment appears available. Final approval is subject to ID verification.";
        message.className = "inline-message success";
        return true;
    }

    [start, end].forEach((element) => {
        element.addEventListener("change", () => {
            if (element === start) end.min = start.value || today;
            estimate();
        });
    });

    window.addEventListener("rys:cartchange", () => {
        renderSelectedItems();
        estimate();
    });

    file.addEventListener("change", () => {
        const selected = file.files[0];
        if (!selected) {
            fileBox.classList.add("hidden");
            fileBox.innerHTML = "";
            return;
        }

        const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
        const extension = (selected.name.split(".").pop() || "").toLowerCase();
        const allowedExtensions = ["jpg", "jpeg", "png", "pdf"];

        if (!allowedTypes.includes(selected.type) && !allowedExtensions.includes(extension)) {
            R.toast("Choose a JPG, JPEG, PNG, or PDF file.");
            file.value = "";
            fileBox.classList.add("hidden");
            fileBox.innerHTML = "";
            return;
        }
        if (selected.size > 5 * 1024 * 1024) {
            R.toast("The selected file is larger than 5 MB.");
            file.value = "";
            fileBox.classList.add("hidden");
            fileBox.innerHTML = "";
            return;
        }

        fileBox.innerHTML = `
            <span>📎 ${R.esc(selected.name)}
                <small>(${(selected.size / 1024 / 1024).toFixed(2)} MB)</small>
            </span>
            <button type="button" class="remove-file">Remove</button>`;
        fileBox.classList.remove("hidden");
        fileBox.querySelector(".remove-file")?.addEventListener("click", () => {
            file.value = "";
            fileBox.innerHTML = "";
            fileBox.classList.add("hidden");
        });
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const phone = String(form.elements.phone?.value || "").trim();
        if (!/^[0-9]{11}$/.test(phone)) {
            phoneInput.setCustomValidity("Enter exactly 11 digits.");
            phoneInput.reportValidity();
            phoneInput.focus();
            R.toast("Contact number must contain exactly 11 digits.");
            return;
        }

        const idType = idTypeSelect?.value || "";
        const selectedIdFile = file.files[0] || null;
        if (!idType) {
            R.toast("Please select the type of ID you are submitting.");
            idTypeSelect?.focus();
            return;
        }
        if (!selectedIdFile) {
            R.toast("Please upload a photo or PDF of your ID before submitting.");
            file.focus();
            return;
        }
        if (!estimate()) return;
        if (!form.elements.termsAccepted.checked) {
            R.toast("Please accept the rental terms.");
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "SUBMITTING REQUEST...";
        }

        const formData = new FormData(form);
        const reference = R.ref();
        const days = R.daysBetween(start.value, end.value);
        let idFileUrl = "";

        if (R.sb) {
            const ext = (selectedIdFile.name.split(".").pop() || "file").toLowerCase();
            const filePath = `${reference}/${Date.now()}.${ext}`;
            const { error: uploadError } = await R.sb.storage
                .from("id-uploads")
                .upload(filePath, selectedIdFile, { upsert: true });
            if (uploadError) {
                console.warn("ID storage upload warning:", uploadError.message);
            } else {
                idFileUrl = filePath;
            }
        }

        const items = selectedItems.map(({ equipment, quantity }) => {
            const count = Math.max(1, Number(quantity) || 1);
            return {
                equipmentId: equipment.id,
                name: equipment.name,
                category: equipment.category || "Equipment",
                quantity: count,
                dailyPrice: Number(equipment.price) || 0,
                deposit: (Number(equipment.deposit) || 0) * count
            };
        });

        const subtotal = items.reduce((total, item) =>
            total + item.dailyPrice * item.quantity * days, 0);
        const deposit = items.reduce((total, item) => total + item.deposit, 0);
        const primary = items[0];

        const booking = {
            reference,
            equipmentId: primary.equipmentId,
            equipmentName: items.length === 1
                ? primary.name
                : items.map((item) => `${item.name} x${item.quantity}`).join(", "),
            startDate: start.value,
            endDate: end.value,
            days,
            dailyPrice: primary.dailyPrice,
            subtotal,
            deposit,
            total: subtotal + deposit,
            items,
            customer: {
                id: "CUS-" + reference.slice(-8),
                name: String(formData.get("fullName") || "").trim(),
                phone: String(formData.get("phone") || "").trim(),
                email: String(formData.get("email") || "").trim().toLowerCase(),
                address: String(formData.get("address") || "").trim(),
                emergencyContact: String(formData.get("emergencyContact") || "").trim()
            },
            purpose: String(formData.get("purpose") || ""),
            specialRequests: String(formData.get("specialRequests") || "").trim(),
            idType,
            idFileName: selectedIdFile.name,
            idFileType: selectedIdFile.type,
            idFileId: reference,
            idFileUrl,
            idStatus: "Submitted for Review",
            status: "Pending",
            remarks: "",
            submittedAt: new Date().toISOString(),
            termsAccepted: true
        };

        const data = R.getData();
        data.bookings.unshift(booking);
        R.saveData(data);
        R.logActivity(`New multi-item booking request ${reference} submitted`);
        R.clearCart();

        form.classList.add("hidden");
        const confirmation = document.getElementById("bookingConfirmation");
        confirmation.classList.remove("hidden");
        confirmation.innerHTML = `
            <div class="confirmation-icon">✓</div>
            <div class="section-kicker">REQUEST RECEIVED</div>
            <h2>Your adventure is in the works.</h2>
            <p>Your cart has been saved as one request. It is <strong>not yet approved</strong>;
            an administrator must review availability and your ID.</p>
            <div class="reference-box">
                <span>YOUR BOOKING REFERENCE</span>
                <strong>${R.esc(reference)}</strong>
                <button type="button" id="copyReference" class="button button-light">Copy reference</button>
            </div>
            <div class="confirmation-summary">
                <div><span>Equipment</span><strong>${R.esc(booking.equipmentName)}</strong></div>
                <div><span>Rental period</span><strong>${R.esc(start.value)} to ${R.esc(end.value)}</strong></div>
                <div><span>Rental subtotal</span><strong>${R.money(booking.subtotal)}</strong></div>
                <div><span>Security deposit</span><strong>${R.money(booking.deposit)}</strong></div>
                <div><span>Estimated total</span><strong>${R.money(booking.total)}</strong></div>
                <div><span>Booking status</span><strong>Pending</strong></div>
            </div>
            <p class="field-note">Keep your reference and use the same email address when tracking your booking.</p>
            <a class="button button-primary" href="track-booking.html">TRACK MY BOOKING ⟶</a>
        `;

        document.getElementById("copyReference")?.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(reference);
                R.toast("Booking reference copied.");
            } catch (error) {
                R.toast("Your reference is " + reference);
            }
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    renderSelectedItems();
    estimate();
})();
