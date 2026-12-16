-- Upgrade the existing EcoCart schema that uses green_rewards and pending
-- orders. This migration preserves existing customer and order data.
begin;

alter table public.profiles
  add column if not exists email text;

update public.profiles p
set email = coalesce(u.email, '')
from auth.users u
where u.id = p.id
  and (p.email is null or p.email = '');

update public.profiles
set email = ''
where email is null;

alter table public.profiles
  alter column email set default '',
  alter column email set not null;

alter table public.products
  add column if not exists slug text,
  add column if not exists material_score integer not null default 50,
  add column if not exists packaging_score integer not null default 50,
  add column if not exists durability_score integer not null default 50;

update public.products
set slug =
  left(
    trim(both '-' from regexp_replace(lower(coalesce(name, 'product')), '[^a-z0-9]+', '-', 'g')),
    140
  ) || '-' || id::text
where slug is null or trim(slug) = '';

update public.products
set material_score = coalesce(eco_score, 50),
    packaging_score = coalesce(eco_score, 50),
    durability_score = coalesce(eco_score, 50),
    eco_score = coalesce(eco_score, 50),
    is_active = coalesce(is_active, true),
    description = coalesce(description, '');

alter table public.products
  alter column slug set not null,
  alter column is_active set default true,
  alter column is_active set not null,
  alter column eco_score set default 50,
  alter column eco_score set not null,
  alter column description set default '',
  alter column description set not null;

create unique index if not exists products_slug_key
  on public.products (slug);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_material_score_check'
  ) then
    alter table public.products
      add constraint products_material_score_check
        check (material_score between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_packaging_score_check'
  ) then
    alter table public.products
      add constraint products_packaging_score_check
        check (packaging_score between 0 and 100);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_durability_score_check'
  ) then
    alter table public.products
      add constraint products_durability_score_check
        check (durability_score between 0 and 100);
  end if;
end;
$$;

alter table public.orders
  add column if not exists subtotal_amount numeric(12, 2),
  add column if not exists discount_amount numeric(12, 2) not null default 0;

update public.orders
set subtotal_amount = total_amount
where subtotal_amount is null;

alter table public.orders
  alter column subtotal_amount set default 0,
  alter column subtotal_amount set not null;

alter table public.order_items
  add column if not exists eco_score integer not null default 0;

update public.order_items oi
set eco_score = coalesce(p.eco_score, 0)
from public.products p
where p.id = oi.product_id;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.order_items'::regclass
      and conname = 'order_items_eco_score_check'
  ) then
    alter table public.order_items
      add constraint order_items_eco_score_check
        check (eco_score between 0 and 100);
  end if;
end;
$$;

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  metric text not null check (metric in ('delivered_orders', 'eco_items')),
  target_count integer not null check (target_count > 0),
  points_reward integer not null check (points_reward > 0),
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.user_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  progress integer not null default 0 check (progress >= 0),
  completed_at timestamptz,
  joined_at timestamptz not null default now(),
  unique (user_id, challenge_id)
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id bigint references public.orders (id) on delete set null,
  challenge_id uuid references public.challenges (id) on delete set null,
  points integer not null check (points > 0),
  description text not null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(order_id, challenge_id) = 1)
);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id bigint not null unique references public.orders (id) on delete cascade,
  points_redeemed integer not null check (points_redeemed > 0),
  discount_amount numeric(12, 2) not null check (discount_amount > 0),
  refunded_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists rewards_order_once
  on public.rewards (user_id, order_id) where order_id is not null;
create unique index if not exists rewards_challenge_once
  on public.rewards (user_id, challenge_id) where challenge_id is not null;

insert into public.green_rewards (user_id, points)
select p.id, 0
from public.profiles p
on conflict (user_id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;

  insert into public.green_rewards (user_id, points)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create or replace function public.sync_product_eco_score()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.eco_score := round(
    new.material_score::numeric * 0.4
    + new.packaging_score::numeric * 0.3
    + new.durability_score::numeric * 0.3
  )::integer;
  return new;
end;
$$;

drop trigger if exists products_sync_eco_score on public.products;
create trigger products_sync_eco_score
  before insert or update
  on public.products
  for each row execute function public.sync_product_eco_score();

create or replace function public.sync_green_reward_balance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'rewards' then
    insert into public.green_rewards as balance (user_id, points)
    values (new.user_id, new.points)
    on conflict (user_id) do update
      set points = balance.points + excluded.points,
          updated_at = now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    update public.green_rewards
    set points = points - new.points_redeemed,
        updated_at = now()
    where user_id = new.user_id
      and points >= new.points_redeemed;

    if not found then
      raise exception 'Reward balance is unavailable.';
    end if;
  elsif old.refunded_at is null and new.refunded_at is not null then
    update public.green_rewards
    set points = points + new.points_redeemed,
        updated_at = now()
    where user_id = new.user_id;
  elsif old.refunded_at is not null and new.refunded_at is null then
    update public.green_rewards
    set points = points - new.points_redeemed,
        updated_at = now()
    where user_id = new.user_id
      and points >= new.points_redeemed;

    if not found then
      raise exception 'Reward balance is unavailable.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists rewards_sync_green_balance on public.rewards;
create trigger rewards_sync_green_balance
  after insert on public.rewards
  for each row execute function public.sync_green_reward_balance();

drop trigger if exists redemptions_sync_green_balance on public.reward_redemptions;
create trigger redemptions_sync_green_balance
  after insert or update on public.reward_redemptions
  for each row execute function public.sync_green_reward_balance();

drop function if exists public.place_order(jsonb);
create or replace function public.place_order(
  p_shipping_address jsonb,
  p_points_to_redeem integer default 0
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id bigint;
  v_subtotal numeric(12, 2);
  v_discount numeric(12, 2);
  v_available_points integer;
  v_item record;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to place an order.';
  end if;

  perform 1
  from public.profiles
  where id = v_user_id
  for update;

  if jsonb_typeof(p_shipping_address) is distinct from 'object'
    or coalesce(trim(p_shipping_address ->> 'full_name'), '') = ''
    or coalesce(trim(p_shipping_address ->> 'phone'), '') !~ '^[0-9+() -]{7,20}$'
    or coalesce(trim(p_shipping_address ->> 'address_line'), '') = ''
    or coalesce(trim(p_shipping_address ->> 'city'), '') = ''
    or coalesce(trim(p_shipping_address ->> 'state'), '') = ''
    or coalesce(trim(p_shipping_address ->> 'postal_code'), '') = ''
    or coalesce(trim(p_shipping_address ->> 'country'), '') = '' then
    raise exception 'A valid shipping address is required.';
  end if;

  if not exists (
    select 1 from public.cart_items where user_id = v_user_id
  ) then
    raise exception 'Your cart is empty.';
  end if;

  perform 1
  from public.products p
  join public.cart_items ci on ci.product_id = p.id
  where ci.user_id = v_user_id
  for update of p, ci;

  if exists (
    select 1
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user_id
      and (not p.is_active or p.stock < ci.quantity)
  ) then
    raise exception 'A product in your cart is unavailable or has insufficient stock.';
  end if;

  select sum(p.price * ci.quantity)::numeric(12, 2)
    into v_subtotal
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user_id;

  if p_points_to_redeem is null or p_points_to_redeem < 0 then
    raise exception 'Reward points to redeem must be zero or more.';
  end if;

  select points
    into v_available_points
  from public.green_rewards
  where user_id = v_user_id
  for update;

  v_available_points := coalesce(v_available_points, 0);

  if p_points_to_redeem > v_available_points then
    raise exception 'You do not have enough reward points.';
  end if;

  v_discount := round(p_points_to_redeem::numeric / 10, 2);
  if v_discount > v_subtotal * 0.5 then
    raise exception 'Reward points can cover up to half of the order subtotal.';
  end if;

  insert into public.orders (
    user_id, subtotal_amount, discount_amount, total_amount, status, shipping_address
  )
  values (
    v_user_id, v_subtotal, v_discount, v_subtotal - v_discount,
    'processing', p_shipping_address
  )
  returning id into v_order_id;

  if p_points_to_redeem > 0 then
    insert into public.reward_redemptions (
      user_id, order_id, points_redeemed, discount_amount
    )
    values (v_user_id, v_order_id, p_points_to_redeem, v_discount);
  end if;

  for v_item in
    select p.id as product_id, p.name, p.price, p.eco_score, ci.quantity
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user_id
    order by p.id
  loop
    insert into public.order_items (
      order_id, product_id, product_name, quantity, unit_price, eco_score
    )
    values (
      v_order_id, v_item.product_id, v_item.name, v_item.quantity,
      v_item.price, coalesce(v_item.eco_score, 0)
    );

    update public.products
    set stock = stock - v_item.quantity
    where id = v_item.product_id;
  end loop;

  delete from public.cart_items where user_id = v_user_id;
  return v_order_id;
end;
$$;

create or replace function public.award_delivery_rewards()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points integer;
  v_challenge record;
  v_increment integer;
  v_progress integer;
  v_completed_at timestamptz;
begin
  if new.status <> 'delivered' or old.status = 'delivered' then
    return new;
  end if;

  v_points := floor(new.total_amount / 100)::integer;
  if v_points > 0 then
    insert into public.rewards (user_id, order_id, points, description)
    values (new.user_id, new.id, v_points, 'Points for delivered order')
    on conflict (user_id, order_id) where order_id is not null do nothing;
  end if;

  for v_challenge in
    select uc.id, uc.user_id, uc.challenge_id, uc.progress,
           c.metric, c.target_count, c.points_reward, c.title
    from public.user_challenges uc
    join public.challenges c on c.id = uc.challenge_id
    where uc.user_id = new.user_id
      and uc.completed_at is null
      and c.is_active
      and (c.starts_at is null or c.starts_at <= now())
      and (c.ends_at is null or c.ends_at > now())
    for update of uc
  loop
    if v_challenge.metric = 'delivered_orders' then
      v_increment := 1;
    else
      select coalesce(sum(quantity), 0)::integer
        into v_increment
      from public.order_items
      where order_id = new.id
        and eco_score >= 70;
    end if;

    if v_increment > 0 then
      v_progress := least(v_challenge.target_count, v_challenge.progress + v_increment);
      v_completed_at := case
        when v_progress >= v_challenge.target_count then now()
        else null
      end;

      update public.user_challenges
      set progress = v_progress,
          completed_at = v_completed_at
      where id = v_challenge.id;

      if v_completed_at is not null then
        insert into public.rewards (
          user_id, challenge_id, points, description
        )
        values (
          new.user_id,
          v_challenge.challenge_id,
          v_challenge.points_reward,
          'Challenge completed: ' || v_challenge.title
        )
        on conflict (user_id, challenge_id)
          where challenge_id is not null do nothing;
      end if;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists orders_award_delivery_rewards on public.orders;
create trigger orders_award_delivery_rewards
  after update of status on public.orders
  for each row execute function public.award_delivery_rewards();

create or replace function public.admin_update_order_status(
  p_order_id bigint,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access is required.';
  end if;

  if p_status is null
    or p_status not in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid order status.';
  end if;

  select status into v_current_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if p_status = v_current_status then
    return;
  end if;

  if not (
    (v_current_status = 'pending' and p_status in ('confirmed', 'processing', 'cancelled'))
    or (v_current_status = 'confirmed' and p_status in ('processing', 'shipped', 'cancelled'))
    or (v_current_status = 'processing' and p_status in ('shipped', 'cancelled'))
    or (v_current_status = 'shipped' and p_status in ('delivered', 'cancelled'))
  ) then
    raise exception 'This order status transition is not allowed.';
  end if;

  update public.orders set status = p_status where id = p_order_id;

  if p_status = 'cancelled' then
    update public.products p
    set stock = p.stock + items.quantity
    from (
      select product_id, sum(quantity)::integer as quantity
      from public.order_items
      where order_id = p_order_id and product_id is not null
      group by product_id
    ) items
    where p.id = items.product_id;

    update public.reward_redemptions
    set refunded_at = now()
    where order_id = p_order_id
      and refunded_at is null;
  end if;
end;
$$;

create or replace function public.join_challenge(p_challenge_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_user_challenge_id uuid;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to join a challenge.';
  end if;

  if not exists (
    select 1
    from public.challenges
    where id = p_challenge_id
      and is_active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now())
  ) then
    raise exception 'This challenge is not currently available.';
  end if;

  insert into public.user_challenges (user_id, challenge_id)
  values (v_user_id, p_challenge_id)
  on conflict (user_id, challenge_id) do nothing
  returning id into v_user_challenge_id;

  if v_user_challenge_id is null then
    select id into v_user_challenge_id
    from public.user_challenges
    where user_id = v_user_id and challenge_id = p_challenge_id;
  end if;

  return v_user_challenge_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.green_rewards enable row level security;
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;

drop policy if exists "Admin can view all profiles" on public.profiles;
create policy "Admin can view all profiles" on public.profiles
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories" on public.categories
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Users manage own cart" on public.cart_items;
create policy "Users manage own cart" on public.cart_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.is_active
        and p.stock >= quantity
    )
  );

drop policy if exists "Users manage own wishlist" on public.wishlist_items;
create policy "Users manage own wishlist" on public.wishlist_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active
    )
  );

drop policy if exists "Admin can view all orders" on public.orders;
create policy "Admin can view all orders" on public.orders
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admin can view all order items" on public.order_items;
create policy "Admin can view all order items" on public.order_items
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Users can read reviews" on public.reviews;
create policy "Reviews are public" on public.reviews
  for select to anon, authenticated
  using (true);

drop policy if exists "Users manage own reviews" on public.reviews;
create policy "Users create verified purchase reviews" on public.reviews
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = (select auth.uid())
        and o.status = 'delivered'
    )
  );

drop policy if exists "Challenges public active read" on public.challenges;
create policy "Challenges public active read" on public.challenges
  for select to anon, authenticated
  using (
    is_active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

drop policy if exists "Challenges admin manage" on public.challenges;
create policy "Challenges admin manage" on public.challenges
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "User challenges own or admin read" on public.user_challenges;
create policy "User challenges own or admin read" on public.user_challenges
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Rewards own or admin read" on public.rewards;
create policy "Rewards own or admin read" on public.rewards
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Redemptions own or admin read" on public.reward_redemptions;
create policy "Redemptions own or admin read" on public.reward_redemptions
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.reviews, public.challenges to anon;
grant select on public.profiles, public.categories, public.products, public.cart_items,
  public.wishlist_items, public.orders, public.order_items, public.reviews,
  public.green_rewards, public.challenges, public.user_challenges, public.rewards,
  public.reward_redemptions to authenticated;
revoke update on public.profiles from authenticated;
revoke update on public.profiles from anon, public;
grant update (full_name, phone) on public.profiles to authenticated;
grant insert, update, delete on public.products, public.categories to authenticated;
grant insert, update, delete on public.cart_items, public.wishlist_items,
  public.reviews to authenticated;
revoke insert, update, delete on public.orders, public.order_items,
  public.green_rewards, public.user_challenges, public.rewards,
  public.reward_redemptions from anon, authenticated, public;
grant usage, select on all sequences in schema public to authenticated;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.place_order(jsonb, integer) from public;
grant execute on function public.place_order(jsonb, integer) to authenticated;
revoke all on function public.admin_update_order_status(bigint, text) from public;
grant execute on function public.admin_update_order_status(bigint, text) to authenticated;
revoke all on function public.join_challenge(uuid) from public;
grant execute on function public.join_challenge(uuid) to authenticated;
revoke all on function public.handle_new_user() from public;
revoke all on function public.sync_product_eco_score() from public;
revoke all on function public.sync_green_reward_balance() from public;
revoke all on function public.award_delivery_rewards() from public;

insert into public.categories (name, description)
select seed.name, seed.description
from (values
  ('Personal Care', 'Low-waste essentials for everyday care.'),
  ('Home', 'Reusable and durable choices for your home.'),
  ('Fashion', 'Thoughtful accessories made for repeated use.'),
  ('Lifestyle', 'Simple swaps that support a greener routine.')
) as seed(name, description)
where not exists (
  select 1 from public.categories c where c.name = seed.name
);

insert into public.products (
  category_id, slug, name, description, price, stock, image_url,
  material_score, packaging_score, durability_score, is_active
)
values
  (
    (select id from public.categories where name = 'Personal Care' limit 1),
    'bamboo-toothbrush-set', 'Bamboo Toothbrush Set',
    'A set of durable bamboo toothbrushes with recyclable packaging.',
    249.00, 40,
    'https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=900&q=85',
    92, 82, 78, true
  ),
  (
    (select id from public.categories where name in ('Home', 'Home & Kitchen') order by name limit 1),
    'reusable-steel-bottle', 'Reusable Steel Bottle',
    'A long-lasting stainless steel bottle for everyday hydration.',
    799.00, 25,
    'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85',
    88, 85, 95, true
  ),
  (
    (select id from public.categories where name = 'Fashion' limit 1),
    'organic-cotton-tote', 'Organic Cotton Tote',
    'A sturdy reusable tote for shopping, commuting, and daily errands.',
    399.00, 35,
    'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
    85, 80, 82, true
  ),
  (
    (select id from public.categories where name = 'Lifestyle' limit 1),
    'reusable-produce-bags', 'Reusable Produce Bags',
    'Washable mesh bags to replace disposable produce bags.',
    299.00, 50,
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85',
    90, 90, 84, true
  )
on conflict (slug) do nothing;

insert into public.challenges (
  slug, title, description, metric, target_count, points_reward, is_active
)
values
  (
    'first-delivery', 'Your First Green Delivery',
    'Receive one EcoCart order to complete this challenge.',
    'delivered_orders', 1, 25, true
  ),
  (
    'five-eco-essentials', 'Choose Five Eco Essentials',
    'Purchase five delivered products with an Eco Score of 70 or higher.',
    'eco_items', 5, 50, true
  )
on conflict (slug) do nothing;

commit;
