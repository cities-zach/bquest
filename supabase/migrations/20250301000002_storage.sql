-- Storage bucket: create bucket with public read for displaying images
-- Policy: authenticated users can upload/update/delete only under their own folder

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  true,
  5242880,  -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Users can upload/update/delete only in path: {user_id}/*
CREATE POLICY "Users upload own item photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'item-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own item photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'item-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own item photos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'item-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Public read for displaying images (bucket is public)
CREATE POLICY "Public read item photos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'item-photos');
