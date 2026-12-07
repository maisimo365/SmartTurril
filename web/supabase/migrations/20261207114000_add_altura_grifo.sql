alter table public.configuracion_tanque
  add column if not exists altura_grifo numeric not null default 10;

alter table public.configuracion_tanque
  drop constraint if exists configuracion_tanque_altura_grifo_valida;

alter table public.configuracion_tanque
  add constraint configuracion_tanque_altura_grifo_valida
  check (altura_grifo >= 0 and altura_grifo < distancia_vacio);
