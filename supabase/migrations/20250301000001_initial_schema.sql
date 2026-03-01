-- Bquest: family heirloom catalogue
-- Run this in Supabase SQL editor or via supabase db push

-- Item ID sequence (for human-readable IDs like BQ-00001)
CREATE SEQUENCE IF NOT EXISTS item_id_seq START 1;

-- Tags: category (furniture, china) or family_member (Grandma Russell)
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('category', 'family_member')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, name, type)
);

-- Items
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL UNIQUE,  -- e.g. BQ-00001
  name TEXT NOT NULL,
  short_description TEXT,
  family_history TEXT,
  after_death_preference TEXT,
  storage_location TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Item <-> Tags (many-to-many)
CREATE TABLE item_tags (
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, tag_id)
);

-- Item photos (paths in Supabase Storage)
CREATE TABLE item_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  path TEXT NOT NULL,  -- storage path
  caption TEXT,
  is_historical BOOLEAN DEFAULT false,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Trigger: next item_id (BQ-00001, BQ-00002, ...)
CREATE OR REPLACE FUNCTION next_item_id()
RETURNS TEXT AS $$
  SELECT 'BQ-' || LPAD(nextval('item_id_seq')::TEXT, 5, '0');
$$ LANGUAGE SQL;

-- RLS
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own tags" ON tags
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own items" ON items
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage item_tags for own items" ON item_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM items WHERE items.id = item_tags.item_id AND items.user_id = auth.uid())
  );

CREATE POLICY "Users manage item_photos for own items" ON item_photos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM items WHERE items.id = item_photos.item_id AND items.user_id = auth.uid())
  );

-- Storage bucket for item photos (create via Dashboard or API)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('item-photos', 'item-photos', true);
-- RLS on storage.objects: allow authenticated users to read/write their own paths (e.g. user_id/item_id/...)
