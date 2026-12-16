begin;

update public.products p
set category_id = (
  select c.id
  from public.categories c
  where c.name in ('Home', 'Home & Kitchen')
  order by case c.name when 'Home & Kitchen' then 0 else 1 end
  limit 1
)
where p.category_id is null
  and p.slug in (
    'organic-cotton-kitchen-towels',
    'coconut-shell-bowl-set',
    'stainless-steel-lunch-box',
    'refillable-glass-soap-dispenser'
  )
  and exists (
    select 1
    from public.categories c
    where c.name in ('Home', 'Home & Kitchen')
  );

commit;
