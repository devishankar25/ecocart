begin;

update public.products p
set image_url = images.image_url
from (
  values
    ('bamboo-toothbrush-set', '/products/bamboo-toothbrush-set.jpg'),
    ('reusable-steel-bottle', '/products/reusable-steel-bottle.jpg'),
    ('organic-cotton-tote', '/products/organic-cotton-tote.jpg'),
    ('reusable-produce-bags', '/products/reusable-produce-bags.jpg'),
    ('bamboo-cutlery-set', '/products/bamboo-cutlery-set.jpg'),
    ('organic-cotton-kitchen-towels', '/products/organic-cotton-kitchen-towels.jpg'),
    ('coconut-shell-bowl-set', '/products/coconut-shell-bowl-set.jpg'),
    ('stainless-steel-lunch-box', '/products/stainless-steel-lunch-box.jpg'),
    ('plant-based-dish-soap-bar', '/products/plant-based-dish-soap-bar.jpg'),
    ('recycled-cotton-market-tote', '/products/recycled-cotton-market-tote.jpg'),
    ('reusable-seed-starter-kit', '/products/reusable-seed-starter-kit.jpg'),
    ('refillable-glass-soap-dispenser', '/products/refillable-glass-soap-dispenser.jpg')
) as images(slug, image_url)
where p.slug = images.slug;

insert into public.products (
  category_id, slug, name, description, price, stock, image_url,
  material_score, packaging_score, durability_score, is_active
)
select
  case
    when catalog.category_name = 'Home' then (
      select c.id
      from public.categories c
      where c.name in ('Home', 'Home & Kitchen')
      order by case c.name when 'Home & Kitchen' then 0 else 1 end
      limit 1
    )
    else (
      select c.id
      from public.categories c
      where c.name = catalog.category_name
      order by c.id
      limit 1
    )
  end,
  catalog.slug,
  catalog.name,
  catalog.description,
  catalog.price,
  catalog.stock,
  '/products/' || catalog.slug || '.jpg',
  catalog.material_score,
  catalog.packaging_score,
  catalog.durability_score,
  true
from (
  values
    (
      'Home', 'soy-wax-candle', 'Soy Wax Candle',
      'A reusable glass candle jar filled with plant-based soy wax.',
      349.00, 25, 88, 85, 78
    ),
    (
      'Home', 'handmade-ceramic-coffee-mug', 'Handmade Ceramic Coffee Mug',
      'A sturdy ceramic mug made for daily coffee and tea without disposable cups.',
      429.00, 20, 86, 90, 92
    ),
    (
      'Lifestyle', 'reusable-coffee-filter-set', 'Reusable Coffee Filter Set',
      'A washable coffee-brewing set designed to replace single-use paper filters.',
      299.00, 30, 90, 88, 82
    ),
    (
      'Lifestyle', 'herb-garden-tool-set', 'Herb Garden Tool Set',
      'A compact hand tool set for growing fresh herbs at home.',
      599.00, 18, 89, 90, 85
    ),
    (
      'Lifestyle', 'recycled-paper-notebook', 'Recycled Paper Notebook',
      'A simple everyday notebook made for notes, lists, and ideas.',
      199.00, 45, 93, 92, 82
    ),
    (
      'Lifestyle', 'cork-yoga-mat', 'Cork Yoga Mat',
      'A reusable exercise mat designed for regular home practice.',
      1299.00, 12, 88, 86, 94
    ),
    (
      'Home', 'ceramic-salad-bowl-set', 'Ceramic Salad Bowl Set',
      'Reusable serving bowls for everyday meals and shared dishes.',
      749.00, 16, 86, 90, 90
    ),
    (
      'Home', 'reusable-travel-coffee-cup', 'Reusable Travel Coffee Cup',
      'A portable cup for coffee on the go, helping reduce disposable cups.',
      499.00, 24, 88, 87, 90
    ),
    (
      'Personal Care', 'botanical-face-cleanser', 'Botanical Face Cleanser',
      'A gentle daily cleanser in a compact, recyclable package.',
      399.00, 26, 86, 88, 82
    ),
    (
      'Personal Care', 'refillable-body-lotion', 'Refillable Body Lotion',
      'A daily moisturizer in a reusable bottle made for refill routines.',
      449.00, 22, 87, 90, 86
    ),
    (
      'Personal Care', 'reusable-makeup-remover-pads', 'Reusable Makeup Remover Pads',
      'Soft washable pads that replace disposable cotton rounds.',
      249.00, 35, 91, 90, 84
    ),
    (
      'Home', 'stainless-steel-straw-set', 'Stainless Steel Straw Set',
      'Reusable drinking straws with a cleaning brush for everyday use.',
      299.00, 32, 90, 88, 94
    ),
    (
      'Home', 'bamboo-serving-board', 'Bamboo Serving Board',
      'A durable serving board made from a fast-growing renewable material.',
      699.00, 17, 91, 89, 88
    ),
    (
      'Home', 'indoor-houseplant-planter', 'Indoor Houseplant Planter',
      'A lasting planter to bring greenery into a home or workspace.',
      549.00, 21, 86, 87, 88
    ),
    (
      'Personal Care', 'wooden-hairbrush', 'Wooden Hairbrush',
      'A durable daily hairbrush with a natural wood handle.',
      399.00, 24, 89, 86, 90
    ),
    (
      'Home', 'refillable-laundry-soap', 'Refillable Laundry Soap',
      'A reusable dispenser for low-waste laundry soap refills.',
      399.00, 23, 86, 89, 86
    ),
    (
      'Home', 'reusable-food-wraps', 'Reusable Food Wraps',
      'Washable wraps for covering bowls and storing fresh food.',
      349.00, 28, 90, 91, 80
    ),
    (
      'Home', 'reusable-lunch-prep-set', 'Reusable Lunch Prep Set',
      'A reusable meal-prep set for packing lunch and snacks.',
      999.00, 14, 89, 86, 93
    )
) as catalog(
  category_name, slug, name, description, price, stock,
  material_score, packaging_score, durability_score
)
on conflict (slug) do nothing;

update public.products p
set image_url = '/products/' || p.slug || '.jpg'
where p.slug in (
  'soy-wax-candle',
  'handmade-ceramic-coffee-mug',
  'reusable-coffee-filter-set',
  'herb-garden-tool-set',
  'recycled-paper-notebook',
  'cork-yoga-mat',
  'ceramic-salad-bowl-set',
  'reusable-travel-coffee-cup',
  'botanical-face-cleanser',
  'refillable-body-lotion',
  'reusable-makeup-remover-pads',
  'stainless-steel-straw-set',
  'bamboo-serving-board',
  'indoor-houseplant-planter',
  'wooden-hairbrush',
  'refillable-laundry-soap',
  'reusable-food-wraps',
  'reusable-lunch-prep-set'
);

commit;
