-- ScaleXClean - initial schema

create extension if not exists "pgcrypto";

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint students_full_name_not_blank check (length(trim(full_name)) > 0),
  constraint students_full_name_unique unique (full_name)
);

create table if not exists public.cleaning_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  display_order integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_locations_name_not_blank check (length(trim(name)) > 0),
  constraint cleaning_locations_name_unique unique (name),
  constraint cleaning_locations_display_order_unique unique (display_order),
  constraint cleaning_locations_display_order_positive check (display_order > 0)
);

create table if not exists public.cleaning_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_on date not null,
  ends_on date not null,
  status text not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_schedules_title_not_blank check (length(trim(title)) > 0),
  constraint cleaning_schedules_valid_period check (ends_on >= starts_on),
  constraint cleaning_schedules_status_valid check (
    status in ('draft', 'published', 'completed', 'cancelled')
  )
);

create table if not exists public.cleaning_assignments (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null,
  location_id uuid not null,
  student_id uuid not null,
  assigned_on date not null,
  status text not null default 'scheduled',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cleaning_assignments_status_valid check (
    status in ('scheduled', 'completed', 'missed', 'excused', 'reassigned')
  ),
  constraint cleaning_assignments_schedule_fk foreign key (schedule_id)
    references public.cleaning_schedules (id)
    on update cascade
    on delete cascade,
  constraint cleaning_assignments_location_fk foreign key (location_id)
    references public.cleaning_locations (id)
    on update cascade
    on delete restrict,
  constraint cleaning_assignments_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete restrict,
  constraint cleaning_assignments_unique_slot unique (
    schedule_id,
    location_id,
    assigned_on
  )
);

create table if not exists public.cleaning_attendance_logs (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  status text not null,
  registered_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),

  constraint cleaning_attendance_logs_status_valid check (
    status in ('completed', 'missed', 'excused')
  ),
  constraint cleaning_attendance_logs_assignment_fk foreign key (assignment_id)
    references public.cleaning_assignments (id)
    on update cascade
    on delete cascade
);

create table if not exists public.student_absences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  starts_on date not null,
  ends_on date not null,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint student_absences_valid_period check (ends_on >= starts_on),
  constraint student_absences_student_fk foreign key (student_id)
    references public.students (id)
    on update cascade
    on delete cascade
);

create index if not exists students_active_name_idx
  on public.students (is_active, full_name);

create index if not exists cleaning_locations_active_order_idx
  on public.cleaning_locations (is_active, display_order);

create index if not exists cleaning_schedules_period_idx
  on public.cleaning_schedules (starts_on, ends_on);

create index if not exists cleaning_schedules_status_idx
  on public.cleaning_schedules (status);

create index if not exists cleaning_assignments_schedule_idx
  on public.cleaning_assignments (schedule_id);

create index if not exists cleaning_assignments_student_date_idx
  on public.cleaning_assignments (student_id, assigned_on);

create index if not exists cleaning_assignments_location_date_idx
  on public.cleaning_assignments (location_id, assigned_on);

create index if not exists cleaning_assignments_status_idx
  on public.cleaning_assignments (status);

create index if not exists cleaning_attendance_logs_assignment_idx
  on public.cleaning_attendance_logs (assignment_id);

create index if not exists student_absences_student_period_idx
  on public.student_absences (student_id, starts_on, ends_on);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_students_updated_at on public.students;
create trigger set_students_updated_at
  before update on public.students
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_locations_updated_at on public.cleaning_locations;
create trigger set_cleaning_locations_updated_at
  before update on public.cleaning_locations
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_schedules_updated_at on public.cleaning_schedules;
create trigger set_cleaning_schedules_updated_at
  before update on public.cleaning_schedules
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_cleaning_assignments_updated_at on public.cleaning_assignments;
create trigger set_cleaning_assignments_updated_at
  before update on public.cleaning_assignments
  for each row
  execute function public.set_updated_at();

drop trigger if exists set_student_absences_updated_at on public.student_absences;
create trigger set_student_absences_updated_at
  before update on public.student_absences
  for each row
  execute function public.set_updated_at();

insert into public.cleaning_locations (name, display_order)
values
  ('Lavanderia / Porta de Entrada', 1),
  ('Área Externa / Águas', 2),
  ('Corredor 3', 3),
  ('Corredor 2', 4),
  ('Corredor 1', 5),
  ('Escadas', 6),
  ('Banheiros / Sala de Estudo', 7),
  ('Hall', 8),
  ('Cozinha', 9)
on conflict (name) do update
set display_order = excluded.display_order,
    is_active = true;

insert into public.students (full_name)
values
  ('Adrian Cailan Friedrich'),
  ('André Ferrera Seco'),
  ('Artur Minussi da Costa'),
  ('Augusto Borges dos Anjos'),
  ('Augusto da Rosa Hamester'),
  ('Benhur Silva de Oliveira'),
  ('Bruno Andres Silveira Pereira'),
  ('Bruno Marques Trojan'),
  ('Carlos Daniel Henckes de Souza'),
  ('Celso Mathias Fabris Espírito Santo'),
  ('Davi Richardt Berger'),
  ('Enzo Arthur Hammes Hendges'),
  ('Fernando Produratti Kemmerich'),
  ('Francisco Toscani Vielmo'),
  ('Gabriel Pedra da Silva'),
  ('Guilherme Willian Carpowiski de Lima'),
  ('Guilherme Worm da Costa'),
  ('Gustavo Carvalho Campos'),
  ('João Arthur Schneider de Oliveira'),
  ('João Gabriel Munhós de Campos'),
  ('João Pedro Porto de Almeida'),
  ('João Vitor Nardes Ssibet'),
  ('Kauã Adolfo Zago'),
  ('Kauã Ariel Siqueira de Almeida'),
  ('Kauê Machado de Munhoz'),
  ('Kaue Schoenfeldt Zimermann'),
  ('Leonidas do Amarante de Assis Brasil'),
  ('Luis Eduardo de Moraes Ferrão'),
  ('Luciano Telles Fagundes Filho'),
  ('Marcos Emanuel Medeiros Gonçalves'),
  ('Mathias Almeida de Siqueira'),
  ('Matheus Almeida de Siqueira'),
  ('Murilo Henrique Gehlen'),
  ('Pedro Machado Barbosa'),
  ('Pedro Sales Nicola'),
  ('Ruan Pablo Ceron Morin'),
  ('Samuel Bley Toniasso'),
  ('Talisson Felipe Bugs'),
  ('Thiago Atzler Pivetta'),
  ('Thiago Leonardo Quiteiro Simon'),
  ('Vinícius Gabriel Müller')
on conflict (full_name) do update
set is_active = true;
