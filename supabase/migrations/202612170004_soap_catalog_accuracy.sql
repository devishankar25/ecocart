begin;

update public.products
set
  name = 'Plant-Based Liquid Soap',
  description = 'Plant-based liquid soap in a reusable amber pump bottle for everyday handwashing.'
where slug = 'plant-based-dish-soap-bar';

update public.products
set
  name = 'Refillable Glass Soap Dispenser',
  description = 'A reusable mason-jar glass soap dispenser designed for soap refills.',
  image_url = '/products/refillable-glass-soap-dispenser.jpg'
where slug = 'refillable-glass-soap-dispenser';

commit;
