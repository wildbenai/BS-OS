CREATE TABLE IF NOT EXISTS recipes (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  source_url TEXT,
  source_type TEXT NOT NULL DEFAULT 'manual',
  raw_text TEXT NOT NULL,
  normalized_text TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recipe_chunks (
  id BIGSERIAL PRIMARY KEY,
  recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL,
  content TEXT NOT NULL,
  content_tsv TSVECTOR,
  embedding VECTOR(1536),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(recipe_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_recipe_chunks_tsv ON recipe_chunks USING GIN(content_tsv);
CREATE INDEX IF NOT EXISTS idx_recipe_chunks_embedding ON recipe_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 50);

CREATE OR REPLACE FUNCTION recipe_chunks_tsv_trigger() RETURNS trigger AS $$
begin
  new.content_tsv := to_tsvector('english', coalesce(new.content, ''));
  new.updated_at := now();
  return new;
end
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_recipe_chunks_tsv ON recipe_chunks;
CREATE TRIGGER trg_recipe_chunks_tsv
BEFORE INSERT OR UPDATE ON recipe_chunks
FOR EACH ROW EXECUTE FUNCTION recipe_chunks_tsv_trigger();
