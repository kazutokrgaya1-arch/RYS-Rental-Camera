(function () {
    "use strict";

    const R = window.RYS;
    const content = document.getElementById("cartContent");
    if (!R || !content) return;
    const datesKey = "rysCameraRentalCartDates";
    const today = new Date().toISOString().slice(0, 10);

    function getDates() {
        try {
            return JSON.parse(localStorage.getItem(datesKey)) || {};
        } catch (error) {
            return {};
        }
    }

    function saveDates(startDate, endDate) {
        localStorage.setItem(datesKey, JSON.stringify({ startDate, endDate }));
    }

    function render() {
        const data = R.getData();
        const cart = R.getCart();
        const resolved = cart.map((entry) => {
            const equipment = data.equipment.find((item) => item.id === entry.equipmentId);
            return {
                entry,
                equipment: equipment || {
                    id: entry.equipmentId,
                    name: entry.name || entry.equipmentName || "Equipment",
                    image: entry.image || "",
                    price: Number(entry.price) || 0,
                    deposit: Number(entry.deposit) || 0,
                    category: entry.category || "Equipment",
                    status: "Availability pending"
                }
            };
        });

        if (!resolved.length) {
            content.innerHTML = `
                <div class="cart-empty">
                    <span style="font-size:35px">🛒</span>
                    <h2>Your cart is empty</h2>
                    <p>Choose available adventure gear from the equipment catalog.</p>
                    <a class="button button-primary" href="equipment.html">Browse equipment</a>
                </div>
            `;
            R.updateCartIndicator();
            return;
        }

        const subtotal = resolved.reduce((total, row) =>
            total + (Number(row.equipment.price) || 0) * (Number(row.entry.quantity) || 1), 0);
        const deposit = resolved.reduce((total, row) =>
            total + (Number(row.equipment.deposit) || 0) * (Number(row.entry.quantity) || 1), 0);
        const dates = getDates();
        const days = R.daysBetween(dates.startDate, dates.endDate);
        const rentalSubtotal = subtotal * (days > 0 ? days : 0);
        const total = rentalSubtotal + deposit;

        content.innerHTML = `
            <div class="cart-items">
                ${resolved.map(({ equipment, entry }) => `
                    <article class="cart-item">
                        <img src="${R.esc(R.imageFallback(equipment.image))}" alt="${R.esc(equipment.name)}"
                            onerror="this.onerror=null; this.src='assets/images/GoPro-Hero.jpg';" />
                        <div>
                            <span class="cart-item-meta">${R.esc(equipment.category || "Equipment")} · ${R.esc(equipment.status || "Available")}</span>
                            <h3>${R.esc(equipment.name)}</h3>
                            <strong>${R.money(equipment.price)} / day</strong>
                            <div class="cart-quantity">
                                <label for="qty-${R.esc(entry.equipmentId)}">Quantity</label>
                                <input id="qty-${R.esc(entry.equipmentId)}" type="number" min="1"
                                    max="${Math.max(1, Number(equipment.quantity) || 1)}"
                                    value="${Number(entry.quantity) || 1}"
                                    data-quantity-id="${R.esc(entry.equipmentId)}" />
                            </div>
                            <div class="cart-item-values">
                                <span>Deposit: ${R.money((Number(equipment.deposit) || 0) * (Number(entry.quantity) || 1))}</span>
                                <strong>Subtotal: ${R.money((Number(equipment.price) || 0) * (Number(entry.quantity) || 1) * (days > 0 ? days : 0))}</strong>
                            </div>
                        </div>
                        <button type="button" class="cart-remove" data-remove-id="${R.esc(entry.equipmentId)}">Remove</button>
                    </article>
                `).join("")}
            </div>

            <aside class="cart-summary">
                <h2>Cart summary</h2>
                <div class="cart-dates">
                    <label>Start date
                        <input id="cartStartDate" type="date" min="${today}" value="${R.esc(dates.startDate || "")}" />
                    </label>
                    <label>End date
                        <input id="cartEndDate" type="date" min="${R.esc(dates.startDate || today)}" value="${R.esc(dates.endDate || "")}" />
                    </label>
                </div>
                <div class="summary-row"><span>Rental duration</span><strong>${days > 0 ? days + " day(s)" : "Not selected"}</strong></div>
                <div class="summary-row"><span>Rental subtotal</span><strong>${R.money(rentalSubtotal)}</strong></div>
                <div class="summary-row"><span>Refundable deposit</span><strong>${R.money(deposit)}</strong></div>
                <div class="summary-row total"><span>Total estimated cost</span><strong>${R.money(total)}</strong></div>
                <p class="field-note">The duration and estimate are transferred to the booking form.</p>
                <div class="cart-actions">
                    <button type="button" id="clearCart" class="button button-light">Clear cart</button>
                    <button type="button" id="proceedBooking" class="button button-primary">Proceed to booking ⟶</button>
                </div>
            </aside>
        `;

        content.querySelectorAll("[data-remove-id]").forEach((button) => {
            button.addEventListener("click", () => {
                R.removeFromCart(button.dataset.removeId);
                R.toast("Item removed from cart.");
                render();
            });
        });

        content.querySelectorAll("[data-quantity-id]").forEach((input) => {
            input.addEventListener("change", () => {
                const equipment = data.equipment.find((item) => item.id === input.dataset.quantityId);
                const max = Math.max(1, Number(equipment?.quantity) || 1);
                const quantity = Math.min(max, Math.max(1, Number(input.value) || 1));
                const dates = getDates();
                const oldEntry = R.getCart().find((item) => item.equipmentId === input.dataset.quantityId);
                if (dates.startDate && dates.endDate &&
                    !R.quantityAvailable(equipment, quantity, dates.startDate, dates.endDate)) {
                    R.toast("The requested quantity is not available for these dates.");
                    input.value = oldEntry?.quantity || 1;
                    return;
                }
                input.value = quantity;
                const cart = R.getCart();
                const entry = cart.find((item) => item.equipmentId === input.dataset.quantityId);
                if (entry) entry.quantity = quantity;
                R.saveCart(cart);
                R.toast("Cart quantity updated.");
                render();
            });
        });

        document.getElementById("clearCart")?.addEventListener("click", () => {
            R.clearCart();
            R.toast("Cart cleared.");
            render();
        });

        const cartStart = document.getElementById("cartStartDate");
        const cartEnd = document.getElementById("cartEndDate");
        cartStart?.addEventListener("change", () => {
            if (cartEnd) cartEnd.min = cartStart.value || today;
            saveDates(cartStart.value, cartEnd?.value || "");
            render();
        });
        cartEnd?.addEventListener("change", () => {
            saveDates(cartStart?.value || "", cartEnd.value);
            render();
        });
        document.getElementById("proceedBooking")?.addEventListener("click", () => {
            const startDate = cartStart?.value || "";
            const endDate = cartEnd?.value || "";
            if (!startDate || !endDate) {
                R.toast("Choose rental start and end dates.");
                return;
            }
            if (endDate < startDate) {
                R.toast("End date must be the same as or later than start date.");
                return;
            }
            saveDates(startDate, endDate);
            window.location.href =
                `booking.html?start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}`;
        });
        R.updateCartIndicator();
    }

    window.addEventListener("rys:datachange", render);
    render();

    if (R.params("added") === "1") {
        R.toast("Equipment added to cart!");
        window.history.replaceState(null, "", window.location.pathname);
    }
})();
