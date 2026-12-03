const SUPABASE_URL = "TU_URL_DE_SUPABASE";
const SUPABASE_KEY = "TU_CLAVE_PUBLICA_DE_SUPABASE";

export const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);