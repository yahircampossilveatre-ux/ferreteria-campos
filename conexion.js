const SUPABASE_URL = "https://eoqsoihydfrvxjqyxbny.supabase.co";

const SUPABASE_KEY = "sb_publishable_2-FR7ZTmaRJqdsJpo1ttDg_LnbTWTKd";

export const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);