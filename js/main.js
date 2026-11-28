// Defines shared application data and utilities in a private scope.
(function () {
    const KEY = "rysCameraRentalData";
    const CART_KEY = "rysCameraRentalCart";

    const SUPABASE_URL = "https://jwchfbnchduamnlyveog.supabase.co";
    const SUPABASE_KEY = "sb_publishable_nSN-8QO4Xyc52CXJhoE41Q_xXVIl8Qy";
    const sb =
        window.sb ||
        (window.supabase
            ? (window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY))
            : null);

    const sampleEquipment = [
        {
            id: "RYS-CAM-001",
            name: "GoPro HERO Action Camera",
            brand: "GoPro",
            model: "HERO 11 Black",
            category: "Action Cameras",
            price: 1000,
            deposit: 2500,
            description:
                "A rugged, compact action camera made for crisp outdoor memories, water days, and fast-moving adventures.",
            specs: "5.3K video · Waterproof body · HyperSmooth stabilization",
            accessories: ["Protective frame", "2 batteries", "USB-C cable", "Curved mount"],
            condition: "Good",
            status: "Available",
            image: "assets/images/GoPro-Hero.jpg",
            featured: true
        },
        {
            id: "RYS-CAM-002",
            name: "DJI Osmo Pocket 2",
            brand: "DJI",
            model: "Osmo Pocket 2",
            category: "Action Cameras",
            price: 1200,
            deposit: 3000,
            description:
                "A compact action camera with impressive video capabilities and built-in stabilization.",
            specs: "20MP · 5-axis stabilization · 1080p video",
            accessories: ["Extra battery", "Memory card", "Camera bag"],
            condition: "Good",
            status: "Available",
            image: "assets/images/dji-Pocket-Osmo.jpg",
            featured: true
        },
        {
            id: "RYS-CAM-003",
            name: "HERO 13 Black",
            brand: "GoPro",
            model: "HERO 13 Black",
            category: "Action Cameras",
            price: 1300,
            deposit: 2200,
            description:
                "The latest in GoPro's lineup, offering improved performance and enhanced video quality.",
            specs: "5.3K video · Waterproof body · HyperSmooth stabilization",
            accessories: ["Protective frame", "2 batteries", "USB-C cable", "Curved mount"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Hero-13-black.jpg",
            featured: true
        },
        {
            id: "RYS-CAM-004",
            name: "Mission 1 Action Camera",
            brand: "Mission",
            model: "Mission 1",
            category: "Action Cameras",
            price: 1000,
            deposit: 1800,
            description:
                "A compact action camera with impressive video capabilities and built-in stabilization.",
            specs: "20MP · 5-axis stabilization · 1080p video",
            accessories: ["Extra battery", "Memory card", "Camera bag"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Mission-1.jpg",
            featured: true
        },
        {
            id: "RYS-CAM-005",
            name: "Insta360 GO Ultra",
            brand: "Insta360",
            model: "GO Ultra",
            category: "Action Cameras",
            price: 1100,
            deposit: 2000,
            description:
                "A compact action camera with impressive video capabilities and built-in stabilization.",
            specs: "20MP · 5-axis stabilization · 1080p video",
            accessories: ["Extra battery", "Memory card", "Camera bag"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Insta360-GO-Ultra.jpg",
            featured: true
        },
        {
            id: "RYS-CAM-006",
            name: "Insta360 X5 Action Camera",
            brand: "Insta360",
            model: "X5",
            category: "Action Cameras",
            price: 1500,
            deposit: 2500,
            description:
                "A compact action camera with impressive video capabilities and built-in stabilization.",
            specs: "20MP · 5-axis stabilization · 1080p video",
            accessories: ["Extra battery", "Memory card", "Camera bag"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Insta360-X5.jpg",
            featured: true
        },
        {
            id: "RYS-EQUEP-001",
            name: "Floating handle for GoPro",
            brand: "GoPro",
            model: "Floating Handle",
            category: "Camera Accessories",
            price: 500,
            deposit: 1000,
            description: "A floating handle for GoPro cameras, perfect for water activities.",
            specs: "Buoyant design · Easy grip · Compatible with all GoPro models",
            accessories: ["Wrist strap"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Floating-handle.jpg",
            featured: true
        },
        {
            id: "RYS-EQUEP-002",
            name: "Insta360 X4",
            brand: "Insta360",
            model: "X4",
            category: "Camera Accessories",
            price: 1200,
            deposit: 2000,
            description:
                "A compact action camera with impressive video capabilities and built-in stabilization.",
            specs: "20MP · 5-axis stabilization · 1080p video",
            accessories: ["Extra battery", "Memory card", "Camera bag"],
            condition: "Good",
            status: "Available",
            image: "assets/images/Insta360-X4.jpg",
            featured: true
        }
    ];

    function mapEquipmentFromDb(row) {
        return {
            id: row.id,
            serial: row.serial || "",
            name: row.name || "",
            brand: row.brand || "",
            model: row.model || "",
            category: row.category || "Action Cameras",
            price: Number(row.price) || 0,
            deposit: Number(row.deposit) || 0,
            description: row.description || "",
            specs: row.specs || "",
            accessories: Array.isArray(row.accessories) ? row.accessories : [],
            condition: row.condition || "Good",
            preExistingDamage: row.pre_existing_damage || "",
            status: row.status || "Available",
            image: row.image || "assets/images/GoPro-Hero.jpg",
            videoUrl: row.video_url || "",
            featured: row.featured !== false,
            active: row.active !== false,
            quantity: Math.max(1, Number(row.quantity) || 1)
        };
    }

    function mapEquipmentToDb(item) {
        return {
            id: item.id,
            serial: item.serial || "",
            name: item.name,
            brand: item.brand,
            model: item.model,
            category: item.category,
            price: Number(item.price) || 0,
            deposit: Number(item.deposit) || 0,
            description: item.description || "",
            specs: item.specs || "",
            accessories: Array.isArray(item.accessories) ? item.accessories : [],
            condition: item.condition || "Good",
            pre_existing_damage: item.preExistingDamage || "",
            status: item.status || "Available",
            image: item.image || "assets/images/GoPro-Hero.jpg",
            video_url: item.videoUrl || "",
            featured: item.featured !== false,
            active: item.active !== false,
            quantity: Math.max(1, Number(item.quantity) || 1)
        };
    }

    function mapBookingFromDb(row) {
        return {
            reference: row.reference,
            equipmentId: row.equipment_id,
            equipmentName: row.equipment_name,
            startDate: row.start_date,
            endDate: row.end_date,
            days: Number(row.days) || 0,
            dailyPrice: Number(row.daily_price) || 0,
            subtotal: Number(row.subtotal) || 0,
            deposit: Number(row.deposit) || 0,
            total: Number(row.total) || 0,
            customer: {
                id: row.customer_id || "CUS-" + String(row.reference || "").slice(-8),
                name: row.customer_name || "",
                phone: row.customer_phone || "",
                email: row.customer_email || "",
                address: row.customer_address || "",
                emergencyContact: row.emergency_contact || ""
            },
            purpose: row.purpose || "",
            specialRequests: row.special_requests || "",
            idType: row.id_type || "",
            idFileName: row.id_file_name || "",
            idFileType: row.id_file_type || "",
            idFileId: row.reference,
            idFileUrl: row.id_file_url || "",
            idStatus: row.id_status || "Submitted for Review",
            status: row.status || "Pending",
            remarks: row.remarks || "",
            termsAccepted: row.terms_accepted !== false,
            items: Array.isArray(row.items_json) ? row.items_json : [],
            submittedAt: row.submitted_at || row.created_at || new Date().toISOString()
        };
    }

    function mapBookingToDb(b) {
        return {
            reference: b.reference,
            equipment_id: b.equipmentId,
            equipment_name: b.equipmentName,
            start_date: b.startDate,
            end_date: b.endDate,
            days: Number(b.days) || 1,
            daily_price: Number(b.dailyPrice) || 0,
            subtotal: Number(b.subtotal) || 0,
            deposit: Number(b.deposit) || 0,
            total: Number(b.total) || 0,
            customer_id: b.customer?.id || "CUS-" + String(b.reference || "").slice(-8),
            customer_name: b.customer?.name || "",
            customer_phone: b.customer?.phone || "",
            customer_email: b.customer?.email || "",
            customer_address: b.customer?.address || "",
            emergency_contact: b.customer?.emergencyContact || "",
            purpose: b.purpose || "",
            special_requests: b.specialRequests || "",
            id_type: b.idType || "",
            id_file_name: b.idFileName || "",
            id_file_type: b.idFileType || "",
            id_file_url: b.idFileUrl || "",
            id_status: b.idStatus || "Submitted for Review",
            status: b.status || "Pending",
            remarks: b.remarks || "",
            terms_accepted: b.termsAccepted !== false,
            items_json: Array.isArray(b.items) ? b.items : (
                b.equipmentId ? [{
                    equipmentId: b.equipmentId,
                    name: b.equipmentName,
                    quantity: 1,
                    dailyPrice: Number(b.dailyPrice) || 0,
                    deposit: Number(b.deposit) || 0
                }] : []
            ),
            submitted_at: b.submittedAt || new Date().toISOString()
        };
    }

    function mapRentalFromDb(row) {
        return {
            id: row.id,
            reference: row.booking_reference,
            equipmentId: row.equipment_id,
            equipmentName: row.equipment_name,
            customerName: row.customer_name,
            releaseCondition: row.release_condition || "Good",
            returnCondition: row.return_condition || "",
            releaseAt: row.release_at,
            expectedReturn: row.expected_return,
            returnAt: row.return_at,
            additionalCharge: Number(row.additional_charge) || 0,
            damageRecord: row.damage_record || "",
            status: row.return_status || "Ongoing"
        };
    }

    function mapRentalToDb(r) {
        return {
            id: r.id,
            booking_reference: r.reference,
            equipment_id: r.equipmentId || "",
            equipment_name: r.equipmentName || "",
            customer_name: r.customerName || "",
            release_condition: r.releaseCondition || "Good",
            return_condition: r.returnCondition || null,
            release_at: r.releaseAt || new Date().toISOString(),
            expected_return: r.expectedReturn || null,
            return_at: r.returnAt || null,
            additional_charge: Number(r.additionalCharge) || 0,
            damage_record: r.damageRecord || "",
            return_status: r.status || "Ongoing"
        };
    }

    function mapConditionFromDb(row) {
        return {
            id: row.id,
            equipmentId: row.equipment_id,
            equipmentName: row.equipment_name,
            reference: row.booking_reference,
            customerName: row.customer_name,
            type: row.inspection_type,
            condition: row.condition,
            description: row.description || "",
            at: row.inspected_at
        };
    }

    function mapConditionToDb(c) {
        return {
            id: c.id,
            equipment_id: c.equipmentId || "",
            equipment_name: c.equipmentName || "",
            booking_reference: c.reference || "",
            customer_name: c.customerName || "",
            inspection_type: c.type || "Before rental",
            condition: c.condition || "Good",
            description: c.description || "",
            inspected_at: c.at || new Date().toISOString()
        };
    }

    // Pulls all SRS tables from Supabase into local cache.
    async function syncFromSupabase() {
        if (!sb) return getData();

        try {
            const [eqRes, bkRes, rntRes, conRes, actRes, setRes] = await Promise.all([
                sb.from("equipment").select("*").order("name", { ascending: true }),
                sb.from("bookings").select("*").order("created_at", { ascending: false }),
                sb.from("rentals").select("*").order("release_at", { ascending: false }),
                sb.from("equipment_conditions").select("*").order("inspected_at", { ascending: false }),
                sb.from("activities").select("*").order("created_at", { ascending: false }).limit(40),
                sb.from("settings").select("*").limit(1).maybeSingle()
            ]);

            const current = getData();

            if (!eqRes.error && Array.isArray(eqRes.data)) {
                if (eqRes.data.length === 0) {
                    const rows = sampleEquipment.map(mapEquipmentToDb);
                    const { data: inserted } = await sb.from("equipment").insert(rows).select();
                    current.equipment = (inserted || sampleEquipment).map(mapEquipmentFromDb);
                } else {
                    current.equipment = eqRes.data.map(mapEquipmentFromDb);
                }
            }

            if (!bkRes.error && Array.isArray(bkRes.data)) {
                current.bookings = bkRes.data.map(mapBookingFromDb);
            }

            if (!rntRes.error && Array.isArray(rntRes.data)) {
                current.rentals = rntRes.data.map(mapRentalFromDb);
            }

            if (!conRes.error && Array.isArray(conRes.data)) {
                current.conditions = conRes.data.map(mapConditionFromDb);
            }

            if (!actRes.error && Array.isArray(actRes.data)) {
                current.activities = actRes.data.map((a) => ({
                    id: a.id || "ACT-" + Date.now(),
                    message: a.message || "",
                    at: a.at || a.created_at || new Date().toISOString()
                }));
            }

            if (!setRes.error && setRes.data) {
                current.settings = {
                    businessName: setRes.data.business_name || "RYS Camera Rental",
                    lateFeePerDay: Number(setRes.data.late_fee_per_day ?? 150),
                    damageFee: Number(setRes.data.damage_fee ?? 500)
                };
            }

            localStorage.setItem(KEY, JSON.stringify(current));
            window.dispatchEvent(new CustomEvent("rys:datachange"));
            return current;
        } catch (err) {
            console.warn("Supabase sync skipped:", err);
            return getData();
        }
    }

    // Pushes equipment, bookings, customers, rentals, and conditions to Supabase.
    async function pushToSupabase(d) {
        if (!sb || !d) return;

        try {
            if (Array.isArray(d.equipment) && d.equipment.length > 0) {
                await sb
                    .from("equipment")
                    .upsert(d.equipment.map(mapEquipmentToDb), { onConflict: "id" });
            }

            if (Array.isArray(d.bookings) && d.bookings.length > 0) {
                const latest = d.bookings[0];

                // Sync customer record (SRS 6.1.1)
                if (latest.customer?.email) {
                    await sb.from("customers").upsert([{
                        customer_id: latest.customer.id || "CUS-" + latest.reference.slice(-8),
                        name: latest.customer.name || "",
                        contact_number: latest.customer.phone || "",
                        email: latest.customer.email,
                        address: latest.customer.address || "",
                        emergency_contact: latest.customer.emergencyContact || "",
                        purpose_of_travel: latest.purpose || "",
                        id_type: latest.idType || "",
                        id_document_ref: latest.idFileUrl || "",
                        id_status: latest.idStatus || "Submitted for Review"
                    }], { onConflict: "email" });
                }

                // Insert or update booking record (SRS 6.1.3)
                const { error: insErr } = await sb
                    .from("bookings")
                    .insert([mapBookingToDb(latest)]);

                if (insErr && insErr.code === "23505") {
                    await sb
                        .from("bookings")
                        .update(mapBookingToDb(latest))
                        .eq("reference", latest.reference);
                } else if (insErr) {
                    console.error("Booking insert error:", insErr.message);
                }
            }

            // Sync rental & return records (SRS 6.1.6)
            if (Array.isArray(d.rentals) && d.rentals.length > 0) {
                await sb
                    .from("rentals")
                    .upsert(d.rentals.map(mapRentalToDb), { onConflict: "id" });
            }

            // Sync equipment condition inspections (SRS 6.1.7)
            if (Array.isArray(d.conditions) && d.conditions.length > 0) {
                await sb
                    .from("equipment_conditions")
                    .upsert(d.conditions.map(mapConditionToDb), { onConflict: "id" });
            }
        } catch (err) {
            console.error("Supabase save error:", err);
        }
    }

    function seed() {
        let data;
        try {
            data = JSON.parse(localStorage.getItem(KEY));
        } catch (error) {
            data = null;
        }

        if (!data || !Array.isArray(data.equipment)) {
            data = {
                equipment: sampleEquipment,
                bookings: [],
                rentals: [],
                returns: [],
                conditions: [],
                activities: [],
                settings: {
                    businessName: "RYS Camera Rental",
                    lateFeePerDay: 150,
                    damageFee: 500
                },
                adminSession: null
            };
            localStorage.setItem(KEY, JSON.stringify(data));
            window.dispatchEvent(new CustomEvent("rys:datachange"));
        }
        return data;
    }

    function getData() {
        let data;
        try {
            data = JSON.parse(localStorage.getItem(KEY));
        } catch (error) {
            data = null;
        }

        if (!data || !Array.isArray(data.equipment)) return seed();
        if (!Array.isArray(data.bookings)) data.bookings = [];
        if (!Array.isArray(data.rentals)) data.rentals = [];
        if (!Array.isArray(data.returns)) data.returns = [];
        if (!Array.isArray(data.conditions)) data.conditions = [];
        if (!Array.isArray(data.activities)) data.activities = [];
        if (!data.settings) {
            data.settings = {
                businessName: "RYS Camera Rental",
                lateFeePerDay: 150,
                damageFee: 500
            };
        }
        return data;
    }

    function saveData(d) {
        localStorage.setItem(KEY, JSON.stringify(d));
        window.dispatchEvent(new CustomEvent("rys:datachange"));
        pushToSupabase(d);
    }

    function money(n) {
        return new Intl.NumberFormat("en-PH", {
            style: "currency",
            currency: "PHP"
        }).format(Number(n) || 0);
    }

    function esc(s) {
        return String(s ?? "").replace(/[&<>"']/g, (c) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
    }

    function params(k) {
        return new URLSearchParams(location.search).get(k);
    }

    function daysBetween(a, b) {
        if (!a || !b) return 0;
        const x = new Date(a + "T12:00:00");
        const y = new Date(b + "T12:00:00");
        return Math.round((y - x) / 86400000) + 1;
    }

    function overlaps(a, b, c, d) {
        return (
            new Date(a + "T00:00:00") <= new Date(d + "T23:59:59") &&
            new Date(c + "T00:00:00") <= new Date(b + "T23:59:59")
        );
    }

    function conflicts(equipmentId, start, end, excludeRef) {
        const d = getData();
        return d.bookings.some(
            (b) =>
                b.reference !== excludeRef &&
                ["Approved", "Ongoing"].includes(b.status) &&
                overlaps(start, end, b.startDate, b.endDate) &&
                bookingItems(b).some((item) => item.equipmentId === equipmentId)
        );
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

    function quantityAvailable(equipment, quantity, start, end, excludeRef) {
        if (!equipment || !start || !end) return false;
        if (!["Available"].includes(equipment.status) ||
            ["Rented", "Reserved", "Unavailable", "Under Maintenance"].includes(equipment.status)) return false;

        const requested = Math.max(1, Number(quantity) || 1);
        const inventory = Math.max(1, Number(equipment.quantity) || 1);
        const d = getData();
        const reserved = d.bookings
            .filter((b) =>
                b.reference !== excludeRef &&
                ["Approved", "Ongoing"].includes(b.status) &&
                overlaps(start, end, b.startDate, b.endDate)
            )
            .reduce((total, b) => {
                const item = bookingItems(b).find((entry) => entry.equipmentId === equipment.id);
                return total + (item ? Math.max(1, Number(item.quantity) || 1) : 0);
            }, 0);

        return reserved + requested <= inventory;
    }

    function available(e, start, end, excludeRef) {
        if (!e) return false;
        const blockedStatuses = ["Under Maintenance", "Unavailable", "Rented"];
        if (e.status && !["Available", "Reserved"].includes(e.status)) return false;
        if (blockedStatuses.includes(e.status)) return false;
        return !conflicts(e.id, start, end, excludeRef);
    }

    function getCart() {
        try {
            const cart = JSON.parse(localStorage.getItem(CART_KEY));
            return Array.isArray(cart) ? cart : [];
        } catch (error) {
            return [];
        }
    }

    function saveCart(cart) {
        const clean = Array.isArray(cart) ? cart : [];
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(clean));
        } catch (error) {
            console.error("Cart storage error:", error);
            toast("Unable to save your cart in this browser.");
            return false;
        }
        updateCartIndicator();
        window.dispatchEvent(new CustomEvent("rys:cartchange", { detail: { cart: clean } }));
        return true;
    }

    function addToCart(equipmentId, quantity = 1) {
        const d = getData();
        const equipment = d.equipment.find((item) => item.id === equipmentId);
        if (!equipment) return false;
        if (equipment.active === false ||
            ["Rented", "Reserved", "Unavailable", "Under Maintenance"].includes(equipment.status)) {
            toast("This equipment is not currently available.");
            return false;
        }

        const cart = getCart();
        const matchingItems = cart.filter((item) => item.equipmentId === equipmentId);
        const inventory = Math.max(1, Number(equipment.quantity) || 1);
        const nextQuantity =
            matchingItems.reduce((total, item) =>
                total + Math.max(0, Number(item.quantity) || 0), 0) +
            Math.max(1, Number(quantity) || 1);

        if (nextQuantity > inventory) {
            toast(`Only ${inventory} unit(s) of this equipment are available.`);
            return false;
        }

        const nextItem = {
            ...(matchingItems[0] || {}),
            equipmentId,
            name: equipment.name || "",
            image: equipment.image || "",
            price: Number(equipment.price) || 0,
            deposit: Number(equipment.deposit) || 0,
            category: equipment.category || "Equipment",
            quantity: nextQuantity
        };
        const updatedCart = cart.filter((item) => item.equipmentId !== equipmentId);
        updatedCart.push(nextItem);

        if (!saveCart(updatedCart)) return false;
        toast("Equipment added to cart!");
        return true;
    }

    function removeFromCart(equipmentId) {
        saveCart(getCart().filter((item) => item.equipmentId !== equipmentId));
    }

    function clearCart() {
        saveCart([]);
    }

    function updateCartIndicator() {
        const count = getCart().reduce((total, item) => total + (Number(item.quantity) || 0), 0);
        document.querySelectorAll("[data-cart-count]").forEach((badge) => {
            badge.textContent = count;
            badge.classList.toggle("hidden", count === 0);
        });
    }

    function toast(msg) {
        const el = document.getElementById("toast");
        if (!el) return;
        el.textContent = msg;
        el.classList.add("show");
        clearTimeout(window._rysToastTimer);
        window._rysToastTimer = setTimeout(() => {
            el.classList.remove("show");
        }, 3200);
    }

    function ref() {
        const a = new Uint8Array(6);
        if (window.crypto && crypto.getRandomValues) {
            crypto.getRandomValues(a);
        } else {
            for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
        }
        return (
            "RYS-" +
            Array.from(a, (x) => x.toString(16).padStart(2, "0"))
                .join("")
                .toUpperCase()
        );
    }

    function statusClass(s) {
        return String(s || "Pending")
            .toLowerCase()
            .replace(/[^a-z]+/g, "-");
    }

    function logActivity(message) {
        const d = getData();
        d.activities.unshift({
            id: "ACT-" + Date.now(),
            message,
            at: new Date().toISOString()
        });
        d.activities = d.activities.slice(0, 40);
        localStorage.setItem(KEY, JSON.stringify(d));
        window.dispatchEvent(new CustomEvent("rys:datachange"));

        if (sb) {
            sb.from("activities")
                .insert([{ message }])
                .then(({ error }) => {
                    if (error) console.warn("Activity log warning:", error.message);
                });
        }
    }

    function imageFallback(url) {
        return url || "assets/images/GoPro-Hero.jpg";
    }

    seed();
    syncFromSupabase();

    document.addEventListener("DOMContentLoaded", () => {
        const year = document.getElementById("year");
        if (year) year.textContent = new Date().getFullYear();

        const nav = document.querySelector(".main-nav");
        const isEquipmentCatalog = window.location.pathname
            .toLowerCase()
            .endsWith("/equipment.html");
        if (isEquipmentCatalog && nav && !nav.querySelector("[data-cart-link]")) {
            const cartLink = document.createElement("a");
            cartLink.href = "cart.html";
            cartLink.dataset.cartLink = "true";
            cartLink.className = "cart-nav-link";
            cartLink.innerHTML = 'Cart <span class="cart-badge" data-cart-count>0</span>';
            nav.appendChild(cartLink);
        }

        updateCartIndicator();

        const toggle = document.querySelector(".menu-toggle");
        if (toggle) {
            toggle.addEventListener("click", () => {
                const nav = document.querySelector(".main-nav");
                if (!nav) return;
                nav.classList.toggle("open");
                toggle.setAttribute(
                    "aria-expanded",
                    nav.classList.contains("open") ? "true" : "false"
                );
            });
        }
    });

    window.RYS = {
        KEY,
        sb,
        getData,
        saveData,
        syncFromSupabase,
        money,
        esc,
        params,
        daysBetween,
        overlaps,
        conflicts,
        available,
        quantityAvailable,
        bookingItems,
        getCart,
        saveCart,
        addToCart,
        removeFromCart,
        clearCart,
        updateCartIndicator,
        toast,
        ref,
        statusClass,
        logActivity,
        imageFallback,
        seed
    };
})();