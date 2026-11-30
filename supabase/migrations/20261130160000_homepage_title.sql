-- The client's new homepage title. A title already changed in Settings is left alone.
update public.seo_pages
set title = 'BargainBreaks | Halaal Accommodation South Africa'
where path = '/'
  and title = 'Halal Accommodation South Africa | Bargain Breaks';
