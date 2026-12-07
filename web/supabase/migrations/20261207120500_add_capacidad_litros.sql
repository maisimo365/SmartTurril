alter table public.configuracion_tanque
  add column if not exists capacidad_litros numeric not null default 1000;

alter table public.configuracion_tanque
  drop constraint if exists configuracion_tanque_capacidad_valida;

alter table public.configuracion_tanque
  add constraint configuracion_tanque_capacidad_valida
  check (capacidad_litros > 0);
