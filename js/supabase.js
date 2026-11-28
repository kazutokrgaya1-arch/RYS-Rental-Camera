(function () {
    "use strict";

    const SUPABASE_URL = "https://jwchfbnchduamnlyveog.supabase.co";
    const SUPABASE_KEY = "sb_publishable_nSN-8QO4Xyc52CXJhoE41Q_xXVIl8Qy";

    if (!window.supabase) {
        console.error("Supabase JS library must load before js/supabase.js.");
        return;
    }

    window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
})();