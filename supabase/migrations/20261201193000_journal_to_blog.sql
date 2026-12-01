-- The Journal is now called the Blog and lives at /blog, so its search settings move with it.
-- A title the owner already changed in Settings is kept; only the old default is renamed.
update public.seo_pages
set path = '/blog',
    title = case when title = 'Journal | Bargain Breaks' then 'Blog | Bargain Breaks' else title end
where path = '/journal';
