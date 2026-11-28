(function () {
    "use strict";

    const R = window.RYS;
    const sb = R?.sb || window.sb;
    const form = document.getElementById("adminLoginForm");

    if (!form) return;

    const show = document.getElementById("showPassword");
    const pw = document.getElementById("adminPassword");
    const error = document.getElementById("loginError");

    // Redirect immediately if already authenticated with Supabase.
    if (sb) {
        sb.auth.getSession().then(({ data }) => {
            if (data?.session) {
                location.replace("admin.html");
            }
        });
    }

    // Show or hide the admin password.
    show?.addEventListener("click", () => {
        pw.type = pw.type === "password" ? "text" : "password";
        show.textContent = pw.type === "password" ? "Show" : "Hide";
    });

    // Handle admin login with Supabase Auth.
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        error.textContent = "";

        if (!sb) {
            error.textContent = "Supabase connection is not initialized.";
            return;
        }

        const f = new FormData(form);
        const email = String(f.get("username") || "").trim().toLowerCase();
        const password = String(f.get("password") || "");

        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "SIGNING IN...";
        }

        const { data, error: authError } = await sb.auth.signInWithPassword({
            email,
            password
        });

        if (authError || !data?.session) {
            error.textContent = authError?.message || "The username or password is incorrect.";
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = "SIGN IN ⟶";
            }
            return;
        }

        // Keep session marker for compatibility and log activity to Supabase.
        sessionStorage.setItem(
            "rysAdminSession",
            JSON.stringify({
                user: email,
                createdAt: Date.now()
            })
        );

        R?.logActivity(`Administrator (${email}) signed in`);
        location.href = "admin.html";
    });
})();