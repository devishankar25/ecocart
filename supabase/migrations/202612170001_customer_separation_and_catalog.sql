begin;

create or replace function public.is_customer()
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
      and role = 'customer'
  );
$$;

revoke all on function public.is_customer() from public;
grant execute on function public.is_customer() to authenticated;

do $$
declare
  v_policy record;
begin
  for v_policy in
    select schemaname, tablename, policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in ('cart_items', 'wishlist_items', 'reviews')
  loop
    execute format(
      'drop policy %I on %I.%I',
      v_policy.policyname,
      v_policy.schemaname,
      v_policy.tablename
    );
  end loop;
end;
$$;

create policy "Customers manage own cart" on public.cart_items
  for all to authenticated
  using (
    (select public.is_customer())
    and user_id = (select auth.uid())
  )
  with check (
    (select public.is_customer())
    and user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.is_active
        and p.stock >= quantity
    )
  );

create policy "Customers manage own wishlist" on public.wishlist_items
  for all to authenticated
  using (
    (select public.is_customer())
    and user_id = (select auth.uid())
  )
  with check (
    (select public.is_customer())
    and user_id = (select auth.uid())
    and exists (
      select 1
      from public.products p
      where p.id = product_id
        and p.is_active
    )
  );

create policy "Reviews are public" on public.reviews
  for select to anon, authenticated
  using (true);

create policy "Customers create verified purchase reviews" on public.reviews
  for insert to authenticated
  with check (
    (select public.is_customer())
    and user_id = (select auth.uid())
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = (select auth.uid())
        and o.status = 'delivered'
    )
  );

create policy "Customers edit verified purchase reviews" on public.reviews
  for update to authenticated
  using (
    (select public.is_customer())
    and user_id = (select auth.uid())
  )
  with check (
    (select public.is_customer())
    and user_id = (select auth.uid())
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = (select auth.uid())
        and o.status = 'delivered'
    )
  );

create policy "Customers or admins delete reviews" on public.reviews
  for delete to authenticated
  using (
    ((select public.is_customer()) and user_id = (select auth.uid()))
    or (select public.is_admin())
  );

create or replace function public.add_cart_item(
  p_product_id bigint,
  p_quantity integer default 1
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_stock integer;
  v_is_active boolean;
  v_existing_quantity integer;
  v_new_quantity integer;
begin
  if v_user_id is null or not public.is_customer() then
    raise exception 'A customer account is required to update your cart.';
  end if;

  if p_quantity is null or p_quantity < 1 then
    raise exception 'Cart quantity must be a positive whole number.';
  end if;

  perform 1
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    raise exception 'Your EcoCart profile is unavailable.';
  end if;

  select stock, is_active
    into v_stock, v_is_active
  from public.products
  where id = p_product_id
  for update;

  if not found or not v_is_active then
    raise exception 'This product is unavailable.';
  end if;

  select quantity
    into v_existing_quantity
  from public.cart_items
  where user_id = v_user_id
    and product_id = p_product_id
  for update;

  v_new_quantity := coalesce(v_existing_quantity, 0) + p_quantity;

  if v_new_quantity > v_stock then
    raise exception 'Not enough stock available.';
  end if;

  insert into public.cart_items (user_id, product_id, quantity)
  values (v_user_id, p_product_id, v_new_quantity)
  on conflict (user_id, product_id)
  do update set quantity = excluded.quantity;

  return v_new_quantity;
end;
$$;

create or replace function public.set_cart_item_quantity(
  p_product_id bigint,
  p_quantity integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_stock integer;
  v_is_active boolean;
begin
  if v_user_id is null or not public.is_customer() then
    raise exception 'A customer account is required to update your cart.';
  end if;

  if p_quantity is null or p_quantity < 1 then
    raise exception 'Cart quantity must be a positive whole number.';
  end if;

  perform 1
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    raise exception 'Your EcoCart profile is unavailable.';
  end if;

  select stock, is_active
    into v_stock, v_is_active
  from public.products
  where id = p_product_id
  for update;

  if not found or not v_is_active then
    raise exception 'This product is unavailable.';
  end if;

  if p_quantity > v_stock then
    raise exception 'Not enough stock available.';
  end if;

  update public.cart_items
  set quantity = p_quantity
  where product_id = p_product_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Cart item not found.';
  end if;

  return p_quantity;
end;
$$;

create or replace function public.remove_cart_item(p_product_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or not public.is_customer() then
    raise exception 'A customer account is required to update your cart.';
  end if;

  perform 1
  from public.profiles
  where id = v_user_id
  for update;

  if not found then
    raise exception 'Your EcoCart profile is unavailable.';
  end if;

  delete from public.cart_items
  where product_id = p_product_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Cart item not found.';
  end if;

  return true;
end;
$$;

create or replace function public.get_reward_balance()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_points integer;
begin
  if v_user_id is null or not public.is_customer() then
    raise exception 'A customer account is required to view reward points.';
  end if;

  if pg_catalog.to_regclass('public.green_rewards') is not null then
    execute
      'select points from public.green_rewards where user_id = $1'
      into v_points
      using v_user_id;
    return greatest(0, coalesce(v_points, 0));
  end if;

  select greatest(
    0,
    coalesce((
      select sum(r.points)::bigint
      from public.rewards r
      where r.user_id = v_user_id
    ), 0)
    - coalesce((
      select sum(rd.points_redeemed)::bigint
      from public.reward_redemptions rd
      where rd.user_id = v_user_id
        and rd.refunded_at is null
    ), 0)
  )::integer
    into v_points;

  return v_points;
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
  if v_user_id is null or not public.is_customer() then
    raise exception 'A customer account is required to join a challenge.';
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

create or replace function public.enforce_customer_order_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and (
      not public.is_customer()
      or new.user_id <> auth.uid()
    ) then
    raise exception 'Only customer accounts can place orders for themselves.';
  end if;

  return new;
end;
$$;

drop trigger if exists orders_require_customer on public.orders;
create trigger orders_require_customer
  before insert on public.orders
  for each row execute function public.enforce_customer_order_owner();

alter table public.order_items
  alter column product_id drop not null;

do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select conname
    from pg_catalog.pg_constraint
    where conrelid = 'public.order_items'::regclass
      and confrelid = 'public.products'::regclass
      and contype = 'f'
  loop
    execute format(
      'alter table public.order_items drop constraint %I',
      v_constraint.conname
    );
  end loop;

  alter table public.order_items
    add constraint order_items_product_id_fkey
      foreign key (product_id)
      references public.products (id)
      on delete set null;
end;
$$;

revoke all on function public.add_cart_item(bigint, integer) from public;
revoke all on function public.set_cart_item_quantity(bigint, integer) from public;
revoke all on function public.remove_cart_item(bigint) from public;
revoke all on function public.get_reward_balance() from public;
revoke all on function public.join_challenge(uuid) from public;

grant execute on function public.add_cart_item(bigint, integer) to authenticated;
grant execute on function public.set_cart_item_quantity(bigint, integer) to authenticated;
grant execute on function public.remove_cart_item(bigint) to authenticated;
grant execute on function public.get_reward_balance() to authenticated;
grant execute on function public.join_challenge(uuid) to authenticated;

insert into public.products (
  category_id, slug, name, description, price, stock, image_url,
  material_score, packaging_score, durability_score, is_active
)
values
  (
    (select id from public.categories where name = 'Lifestyle'),
    'bamboo-cutlery-set', 'Bamboo Cutlery Set',
    'Reusable bamboo fork, spoon, and knife in a washable travel sleeve.',
    349.00, 32,
    'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=900&q=85',
    94, 88, 82, true
  ),
  (
    (select id from public.categories where name = 'Home & Kitchen'),
    'organic-cotton-kitchen-towels', 'Organic Cotton Kitchen Towels',
    'A durable two-towel set made for everyday kitchen use and repeated washing.',
    449.00, 28,
    'https://images.unsplash.com/photo-1600369671236-e07442c5f3d9?auto=format&fit=crop&w=900&q=85',
    90, 86, 88, true
  ),
  (
    (select id from public.categories where name = 'Home & Kitchen'),
    'coconut-shell-bowl-set', 'Coconut Shell Bowl Set',
    'Hand-finished reusable bowls made from reclaimed coconut shells.',
    599.00, 18,
    'https://images.unsplash.com/photo-1515003197210-e0cd7184f8b5?auto=format&fit=crop&w=900&q=85',
    93, 90, 76, true
  ),
  (
    (select id from public.categories where name = 'Home & Kitchen'),
    'stainless-steel-lunch-box', 'Stainless Steel Lunch Box',
    'A sturdy, reusable lunch box designed to replace disposable containers.',
    899.00, 22,
    'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85',
    89, 84, 96, true
  ),
  (
    (select id from public.categories where name = 'Personal Care'),
    'plant-based-dish-soap-bar', 'Plant-Based Liquid Soap',
    'Plant-based liquid soap in a reusable amber pump bottle for everyday handwashing.',
    199.00, 45,
    'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85',
    88, 92, 72, true
  ),
  (
    (select id from public.categories where name = 'Fashion'),
    'recycled-cotton-market-tote', 'Recycled Cotton Market Tote',
    'A roomy everyday tote made with recycled cotton fibers.',
    499.00, 30,
    'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
    91, 83, 85, true
  ),
  (
    (select id from public.categories where name = 'Lifestyle'),
    'reusable-seed-starter-kit', 'Reusable Seed Starter Kit',
    'A reusable set of growing pots and plant markers for starting herbs at home.',
    549.00, 16,
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=85',
    87, 91, 80, true
  ),
  (
    (select id from public.categories where name = 'Home & Kitchen'),
    'refillable-glass-soap-dispenser', 'Refillable Glass Soap Dispenser',
    'A reusable mason-jar glass soap dispenser designed for soap refills.',
    399.00, 24,
    'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85',
    85, 88, 91, true
  )
on conflict (slug) do nothing;

commit;
