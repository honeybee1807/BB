-- Local development data: the client's homes, published and featured, plus placeholder journal posts.
-- Production homes are created as drafts by scripts/import-homes.ts. Safe to run more than once.

-- Runs only on the local stack (signed with the CLI's published development JWT secret, compared by
-- hash) or on the test project, which alone has the bb_test_marker schema. Live stops before any write.
do $$
begin
  if md5(coalesce(current_setting('app.settings.jwt_secret', true), '')) <> '2a60121f68a3f2b1fb7de7040cb89646'
    and to_regnamespace('bb_test_marker') is null then
    raise exception 'seed.sql only runs on the local stack or the test project';
  end if;
end
$$;

insert into public.regions (slug, name, description, sort_order) values
  ('umhlanga', 'Umhlanga', 'Warm sea, long walks on the promenade and easy access to Durban. Ideal for families who want the beach on their doorstep.', 1),
  ('drakensberg', 'Drakensberg', 'Mountain air, clear rivers and quiet nights under big skies. A restful break a few hours from Durban.', 2)
on conflict (slug) do nothing;

insert into public.estates (region_id, slug, name, description, sort_order)
select r.id, e.slug, e.name, e.description, e.sort_order
from (values
  ('umhlanga', 'breakers-resort', 'Breakers Resort', 'Self-catering apartments on the beachfront, with pools and direct access to the sand.', 1),
  ('umhlanga', 'umhlanga', 'Umhlanga', null, 2),
  ('drakensberg', 'cathkin-estates', 'Cathkin Estates', null, 1),
  ('drakensberg', 'drakensberg', 'Drakensberg', null, 2)
) as e(region_slug, slug, name, description, sort_order)
join public.regions r on r.slug = e.region_slug
on conflict (slug) do nothing;

-- is_halal is true only where the client's own listing says the home is halal.
insert into public.properties (
  estate_id, slug, name, property_type, town, max_guests, bedrooms, is_halal, is_featured, featured_sort_order,
  is_published
)
select e.id, p.slug, p.name, p.property_type::public.property_type, p.town, p.max_guests, p.bedrooms, p.is_halal,
  true, p.featured_sort_order, true
from (values
  ('breakers-resort', 'beach-retreat', 'Beach Retreat', 'resort', 'Umhlanga', 6, 2, false, 1),
  ('cathkin-estates', 'berg-retreat', 'Berg Retreat', 'holiday_home', null, null, 3, true, 2),
  ('cathkin-estates', 'berg-sanctuary', 'Berg Sanctuary', 'holiday_home', null, 10, 4, true, 3),
  ('drakensberg', 'the-berg-tranquility', 'The Berg Tranquility', 'holiday_home', null, null, null, false, 4),
  ('drakensberg', 'the-berghouse', 'The Berghouse', 'holiday_home', null, null, 4, true, 5),
  ('breakers-resort', 'the-haven', 'The Haven', 'resort', 'Umhlanga', null, null, false, 6),
  ('breakers-resort', 'the-sanctuary', 'The Sanctuary', 'resort', 'Umhlanga', null, null, false, 7),
  ('umhlanga', 'the-villa-miyah', 'The Villa Miyah', 'holiday_home', 'Umhlanga', null, null, true, 8),
  ('umhlanga', 'villa-sea-breeze', 'Villa Sea Breeze', 'holiday_home', 'Umhlanga', 8, null, true, 9)
) as p(estate_slug, slug, name, property_type, town, max_guests, bedrooms, is_halal, featured_sort_order)
join public.estates e on e.slug = p.estate_slug
on conflict (slug) do nothing;

insert into public.blog_posts (slug, title, excerpt, body_md, is_published, published_at) values
  ('placeholder-planning-a-halal-friendly-beach-holiday', 'Placeholder: planning a halal-friendly beach holiday',
    'Placeholder post. Replace or delete it from the admin before launch.',
    E'This is a placeholder post so the Journal has something to show while the site is being built.\n\nReplace it with a real post from the admin, or delete it, before launch.',
    true, now() - interval '2 days'),
  ('placeholder-a-family-weekend-in-the-berg', 'Placeholder: a family weekend in the Berg',
    'Placeholder post. Replace or delete it from the admin before launch.',
    E'This is a placeholder post so the Journal has something to show while the site is being built.\n\nReplace it with a real post from the admin, or delete it, before launch.',
    true, now() - interval '1 day')
on conflict (slug) do nothing;
