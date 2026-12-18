/* KIMZ Agrimarket - Supabase browser client.
   The publishable key is designed for browser use. Never place a service_role/secret key here. */
(function () {
    "use strict";
    const SUPABASE_URL = "https://kbtrzverdkooubjcmehr.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_NfS2L-KAZPpp5_4JlWb88A_OfrrIFrc";

    if (!window.supabase || !window.supabase.createClient) {
        console.error("KIMZ: Supabase library did not load.");
        return;
    }

    window.kimzSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        }
    );
})();
