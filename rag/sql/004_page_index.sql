CREATE TABLE IF NOT EXISTS page_documents (
  id BIGSERIAL PRIMARY KEY,
  source_path TEXT NOT NULL UNIQUE,
  doc_type TEXT NOT NULL DEFAULT 'markdown',
  title TEXT,
  checksum_sha256 TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS page_nodes (
  id BIGSERIAL PRIMARY KEY,
  document_id BIGINT NOT NULL REFERENCES page_documents(id) ON DELETE CASCADE,
  parent_id BIGINT REFERENCES page_nodes(id) ON DELETE CASCADE,
  node_kind TEXT NOT NULL, -- page|section|subsection|chunk
  node_index INT NOT NULL DEFAULT 0,
  heading TEXT,
  content TEXT NOT NULL DEFAULT '',
  content_tsv TSVECTOR,
  embedding VECTOR(1536),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, node_kind, node_index, COALESCE(heading, ''))
);

CREATE INDEX IF NOT EXISTS idx_page_nodes_doc ON page_nodes(document_id);
CREATE INDEX IF NOT EXISTS idx_page_nodes_parent ON page_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_page_nodes_tsv ON page_nodes USING GIN(content_tsv);
CREATE INDEX IF NOT EXISTS idx_page_nodes_embedding ON page_nodes USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE OR REPLACE FUNCTION page_nodes_tsv_trigger() RETURNS trigger AS $$
begin
  new.content_tsv := to_tsvector('english', coalesce(new.content, ''));
  new.updated_at := now();
  return new;
end
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_page_nodes_tsv ON page_nodes;
CREATE TRIGGER trg_page_nodes_tsv
BEFORE INSERT OR UPDATE ON page_nodes
FOR EACH ROW EXECUTE FUNCTION page_nodes_tsv_trigger();
