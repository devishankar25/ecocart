begin;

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
  if v_user_id is null then
    raise exception 'You must be signed in to update your cart.';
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

drop function if exists public.set_cart_item_quantity(uuid, integer);
drop function if exists public.remove_cart_item(uuid);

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
  if v_user_id is null then
    raise exception 'You must be signed in to update your cart.';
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
  if v_user_id is null then
    raise exception 'You must be signed in to update your cart.';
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
  if v_user_id is null then
    raise exception 'You must be signed in to view reward points.';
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

revoke all on function public.add_cart_item(bigint, integer) from public;
revoke all on function public.set_cart_item_quantity(bigint, integer) from public;
revoke all on function public.remove_cart_item(bigint) from public;
revoke all on function public.get_reward_balance() from public;

grant execute on function public.add_cart_item(bigint, integer) to authenticated;
grant execute on function public.set_cart_item_quantity(bigint, integer) to authenticated;
grant execute on function public.remove_cart_item(bigint) to authenticated;
grant execute on function public.get_reward_balance() to authenticated;

commit;
