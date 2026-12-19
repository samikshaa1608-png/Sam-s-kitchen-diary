
import { createClient } from
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

const SUPABASE_URL = "https://dzomnpsgmibwhtvwqjfw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Pn2sj_L4JDx09YoZAbS_4Q_L5ZN0jCc";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
