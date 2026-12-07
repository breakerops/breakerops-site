-- Slice 1: let chat-send (service role, server only) file what the owner texts.
-- Live failure Dec 4 11:33 AM CT: service_role had no INSERT on calendar_items.
-- Grants exactly what chat-send does per table, to service_role only.
-- Nothing for anon or authenticated. GRANT is idempotent; already-held rights are unchanged.
begin;
grant select, insert, update, delete on public.calendar_items    to service_role;
grant select, insert, delete         on public.info_notes        to service_role;
grant select, insert, delete         on public.cabinet_customers to service_role;
grant select, insert, delete         on public.cabinet_jobs      to service_role;
grant select, insert, update, delete on public.cabinet_quotes    to service_role;
grant select, insert                 on public.inbound_messages  to service_role;
grant insert                         on public.message_parses    to service_role;
grant select, insert                 on public.messages          to service_role;
commit;
