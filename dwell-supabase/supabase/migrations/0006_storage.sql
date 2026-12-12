insert into storage.buckets(id,name,public) values('property-images','property-images',true),('verification-docs','verification-docs',false) on conflict do nothing;
-- Files live under a folder named after the user id: <uid>/<file>
create policy "images public read" on storage.objects for select using (bucket_id='property-images');
create policy "images owner write" on storage.objects for insert to authenticated with check (bucket_id='property-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "docs owner insert" on storage.objects for insert to authenticated with check (bucket_id='verification-docs' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "docs owner or admin read" on storage.objects for select to authenticated using (bucket_id='verification-docs' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
