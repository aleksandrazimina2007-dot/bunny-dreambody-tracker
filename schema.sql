-- ============================================================
-- Bunny Dreambody Tracker — схема базы данных (Supabase / PostgreSQL)
-- Выполнить целиком в SQL Editor проекта Supabase.
-- ============================================================

-- 1. Профиль единственного пользователя
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null default 'Хозяинка Bunny',
  kcal_goal int not null default 1800,
  protein_goal int not null default 125,
  fat_goal int not null default 35,
  carb_goal int not null default 170,
  step_goal int not null default 15000,
  sex text,
  height_cm numeric,
  age int,
  created_at timestamptz not null default now()
);

-- 2. Каталог продуктов (глобальный справочник + личные добавления)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  kcal100 numeric not null,
  protein100 numeric not null default 0,
  fat100 numeric not null default 0,
  carbs100 numeric not null default 0,
  source text,
  is_estimate boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists products_name_idx on public.products (lower(name));

-- 3. Частые продукты пользователя
create table if not exists public.frequent_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  default_grams numeric not null default 100,
  kcal100 numeric not null,
  protein100 numeric not null default 0,
  fat100 numeric not null default 0,
  carbs100 numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 4. Дневник питания
create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  meal text not null check (meal in ('завтрак', 'обед', 'перекус', 'ужин')),
  name text not null,
  brand text,
  grams numeric not null,
  kcal numeric not null default 0,
  protein numeric not null default 0,
  fat numeric not null default 0,
  carbs numeric not null default 0,
  source text,
  is_estimate boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists food_user_date_idx on public.food_entries (user_id, entry_date);

-- 5. Тренировки
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null,
  category text not null,
  duration_min int,
  notes text,
  feeling text,
  kcal int,
  kcal_is_estimate boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_date_idx on public.workouts (user_id, entry_date);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  name text not null,
  position int not null default 1
);

create table if not exists public.exercise_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  set_number int not null,
  weight numeric,
  reps int
);

-- 6. Активность по дням
create table if not exists public.daily_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  steps int not null default 0,
  walk_min int not null default 0,
  active_min int not null default 0,
  cardio_min int not null default 0,
  note text,
  kcal_known numeric,
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

-- 7. Замеры тела
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  weight numeric,
  waist numeric,
  belly numeric,
  hips numeric,
  left_thigh numeric,
  right_thigh numeric,
  extra jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

-- 8. Сводки дня (view)
create or replace view public.daily_summaries as
select
  f.user_id,
  f.entry_date,
  coalesce(sum(f.kcal), 0) as kcal,
  coalesce(sum(f.protein), 0) as protein,
  coalesce(sum(f.fat), 0) as fat,
  coalesce(sum(f.carbs), 0) as carbs
from public.food_entries f
group by f.user_id, f.entry_date;

-- ============================================================
-- Row Level Security: каждая строка принадлежит только владельцу
-- ============================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.frequent_products enable row level security;
alter table public.food_entries enable row level security;
alter table public.workouts enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_sets enable row level security;
alter table public.daily_activity enable row level security;
alter table public.body_measurements enable row level security;

-- profiles
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- products: читать может любой авторизованный; менять — только владелец
create policy "read products" on public.products
  for select to authenticated using (true);
create policy "own products write" on public.products
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- остальные таблицы: полный доступ только владельцу
create policy "own frequent" on public.frequent_products
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own food" on public.food_entries
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own workouts" on public.workouts
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own exercises" on public.exercises
  for all to authenticated using (
    exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())
  );
create policy "own sets" on public.exercise_sets
  for all to authenticated using (
    exists (
      select 1 from public.exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = exercise_id and w.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.exercises e
      join public.workouts w on w.id = e.workout_id
      where e.id = exercise_id and w.user_id = auth.uid()
    )
  );
create policy "own activity" on public.daily_activity
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own measurements" on public.body_measurements
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- daily_summaries — view защищён security_invoker (наследует RLS базовой таблицы)
alter view public.daily_summaries set (security_invoker = true);

-- ============================================================
-- Автосоздание профиля при регистрации
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Стартовый справочник продуктов (усреднённые данные, помечены как оценка).
-- Точные значения бери с упаковки — тогда создавай запись с is_estimate = false.
-- ============================================================
insert into public.products (user_id, name, kcal100, protein100, fat100, carbs100, source, is_estimate) values
  (null, 'куриная грудка отварная', 137, 29.6, 1.8, 0.4, 'усреднённый справочник', true),
  (null, 'куриное бедро запечённое', 195, 24, 10, 0, 'усреднённый справочник', true),
  (null, 'рис готовый', 130, 2.7, 0.3, 28, 'усреднённый справочник', true),
  (null, 'гречка готовая', 110, 4.2, 1.1, 21, 'усреднённый справочник', true),
  (null, 'овсянка на воде', 88, 3, 1.7, 15, 'усреднённый справочник', true),
  (null, 'творог 5%', 121, 17, 5, 1.8, 'усреднённый справочник', true),
  (null, 'творог обезжиренный', 71, 16.5, 0.6, 1.3, 'усреднённый справочник', true),
  (null, 'йогурт натуральный 2%', 60, 4.3, 2, 6, 'усреднённый справочник', true),
  (null, 'сырники', 220, 14, 10, 20, 'усреднённый справочник', true),
  (null, 'яйцо куриное варёное', 155, 13, 11, 1.1, 'усреднённый справочник', true),
  (null, 'хлеб цельнозерновой', 244, 9, 3.5, 45, 'усреднённый справочник', true),
  (null, 'греческий йогурт 2%', 73, 10, 2, 3.6, 'усреднённый справочник', true),
  (null, 'банан', 89, 1.1, 0.3, 23, 'усреднённый справочник', true),
  (null, 'яблоко', 52, 0.3, 0.2, 14, 'усреднённый справочник', true),
  (null, 'лосось запечённый', 208, 22, 13, 0, 'усреднённый справочник', true),
  (null, 'тунец в собственном соку', 116, 26, 1, 0, 'усреднённый справочник', true),
  (null, 'говядина отварная', 220, 27, 12, 0, 'усреднённый справочник', true),
  (null, 'индейка филе отварное', 135, 29, 1.7, 0, 'усреднённый справочник', true),
  (null, 'картофель отварной', 87, 2, 0.1, 20, 'усреднённый справочник', true),
  (null, 'паста варёная', 158, 5.8, 0.9, 31, 'усреднённый справочник', true),
  (null, 'сыр твёрдый', 356, 25, 28, 2, 'усреднённый справочник', true),
  (null, 'творожный сыр сливочный', 253, 6, 24, 4, 'усреднённый справочник', true),
  (null, 'молоко 2.5%', 52, 2.8, 2.5, 4.7, 'усреднённый справочник', true),
  (null, 'миндаль', 579, 21, 50, 22, 'усреднённый справочник', true),
  (null, 'авокадо', 160, 2, 15, 9, 'усреднённый справочник', true),
  (null, 'огурец', 15, 0.7, 0.1, 2.8, 'усреднённый справочник', true),
  (null, 'помидор', 20, 0.9, 0.2, 4, 'усреднённый справочник', true),
  (null, 'брокколи варёная', 35, 2.4, 0.4, 7, 'усреднённый справочник', true),
  (null, 'оливковое масло', 884, 0, 100, 0, 'усреднённый справочник', true),
  (null, 'протеин сывороточный (порошок)', 380, 78, 5, 8, 'усреднённый справочник', true)
on conflict do nothing;
