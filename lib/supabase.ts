import { createClient } from '@supabase/supabase-js';

// Delete the process.env calls and paste your actual keys as strings here:
const supabaseUrl = "https://xggikdxyubvtcsrjdfyn.supabase.co";
const supabaseKey = "sb_publishable_OOH9Jp1FKwsVeYAAEWqoVA_aruxUqac";

export const supabase = createClient(supabaseUrl, supabaseKey);