-- ============================================================================
-- VisorTech — Estrutura completa para Supabase (PostgreSQL + Storage)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. Extensão para geração de UUIDs
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tabela de Categorias / Setores Industriais (18 setores)
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  label TEXT NOT NULL,
  file_count INTEGER NOT NULL DEFAULT 0,
  show_in_sidebar BOOLEAN NOT NULL DEFAULT true,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 3. Tabela Principal de Documentos Técnicos
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Desenho técnico', 'PDF', 'Imagem', 'Manual')),
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON UPDATE CASCADE,
  category_label TEXT NOT NULL,
  equipment TEXT NOT NULL DEFAULT 'Geral',
  manufacturer TEXT NOT NULL DEFAULT 'Padrão',
  revision TEXT NOT NULL DEFAULT 'REV. 01',
  tags TEXT[] NOT NULL DEFAULT '{}',
  file_size TEXT NOT NULL DEFAULT '0 KB',
  pages INTEGER,
  storage_bucket TEXT NOT NULL DEFAULT 'visortech-arquivos',
  storage_path TEXT NOT NULL,
  public_url TEXT,
  mime_type TEXT,
  thumbnail_kind TEXT NOT NULL DEFAULT 'pdf-schematic',
  summary TEXT NOT NULL DEFAULT '',
  featured_recent BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(category_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON public.documents(type);
CREATE INDEX IF NOT EXISTS idx_documents_updated ON public.documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_tags ON public.documents USING GIN(tags);

-- 4. Tabela de Histórico de Revisões por Documento
CREATE TABLE IF NOT EXISTS public.document_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  rev TEXT NOT NULL,
  revision_date TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT 'Engenharia',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_revisions_document ON public.document_revisions(document_id);

-- 5. Tabela de Histórico de Visualizações
CREATE TABLE IF NOT EXISTS public.view_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_view_history_recent ON public.view_history(viewed_at DESC);

-- 6. Bucket de Storage para Fotos, PDFs, Manuais e Desenhos Técnicos
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('visortech-arquivos', 'visortech-arquivos', true, 52428800)
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 52428800;

-- 7. Políticas de Acesso Aberto (sem restrição de login, conforme solicitado)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.view_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Acesso aberto leitura categorias" ON public.categories;
CREATE POLICY "Acesso aberto leitura categorias" ON public.categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Acesso aberto leitura documentos" ON public.documents;
CREATE POLICY "Acesso aberto leitura documentos" ON public.documents
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Acesso aberto insercao documentos" ON public.documents;
CREATE POLICY "Acesso aberto insercao documentos" ON public.documents
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso aberto atualizacao documentos" ON public.documents;
CREATE POLICY "Acesso aberto atualizacao documentos" ON public.documents
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Acesso aberto exclusao documentos" ON public.documents;
CREATE POLICY "Acesso aberto exclusao documentos" ON public.documents
  FOR DELETE USING (true);

DROP POLICY IF EXISTS "Acesso aberto revisoes" ON public.document_revisions;
CREATE POLICY "Acesso aberto revisoes" ON public.document_revisions
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Acesso aberto historico" ON public.view_history;
CREATE POLICY "Acesso aberto historico" ON public.view_history
  FOR ALL USING (true) WITH CHECK (true);

-- Políticas para Storage (bucket visortech-arquivos)
DROP POLICY IF EXISTS "VisorTech Storage Leitura Publica" ON storage.objects;
CREATE POLICY "VisorTech Storage Leitura Publica" ON storage.objects
  FOR SELECT USING (bucket_id = 'visortech-arquivos');

DROP POLICY IF EXISTS "VisorTech Storage Upload Aberto" ON storage.objects;
CREATE POLICY "VisorTech Storage Upload Aberto" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'visortech-arquivos');

DROP POLICY IF EXISTS "VisorTech Storage Exclusao Aberta" ON storage.objects;
CREATE POLICY "VisorTech Storage Exclusao Aberta" ON storage.objects
  FOR DELETE USING (bucket_id = 'visortech-arquivos');

-- 8. Carga Inicial das 18 Categorias / Setores Industriais
INSERT INTO public.categories (id, code, name, label, file_count, show_in_sidebar, description, sort_order) VALUES
  ('01', '01', 'ADMINISTRATIVO', '01 - ADMINISTRATIVO', 44, true, 'Plantas prediais, layouts de escritório e infraestrutura administrativa.', 1),
  ('02', '02', 'CONTROLE DE QUALIDADE', '02 - CONTROLE DE QUALIDADE', 78, true, 'Manuais de instrumentos de medição, ensaios e calibração laboratorial.', 2),
  ('03', '03', 'ALMOXARIFADO', '03 - ALMOXARIFADO', 52, true, 'Catálogos de peças sobressalentes, rolamentos, correias e sensores.', 3),
  ('04', '04', 'SEGURANÇA', '04 - SEGURANÇA', 64, true, 'Diagramas NR-12, cortinas de luz, rotas de fuga e combate a incêndio.', 4),
  ('05', '05', 'OFICINA DE MANUTENÇÃO', '05 - OFICINA DE MANUTENÇÃO', 128, true, 'Bancadas de teste, tornos, fresas e esquemas de manutenção corretiva.', 5),
  ('06', '06', 'CALDEIRARIA', '06 - CALDEIRARIA', 39, false, 'Estruturas metálicas, suportes, tubulações e soldagem industrial.', 6),
  ('07', '07', 'LAMINAÇÃO', '07 - LAMINAÇÃO', 248, true, 'Laminadoras Kampf, rolos aquecidos, cilindros de pressão e painéis CLP.', 7),
  ('08', '08', 'EXTRUSÃO', '08 - EXTRUSÃO', 186, true, 'Extrusoras balão e plana, matrizes, anéis de ar e controle de espessura.', 8),
  ('09', '09', 'IMPRESSÃO', '09 - IMPRESSÃO', 68, false, 'Impressoras flexográficas, bombas de tinta, cilindros anilox e secadores.', 9),
  ('10', '10', 'CORTE', '10 - CORTE', 142, true, 'Cortadeiras rebobinadeiras, sistemas de facas rotativas e alinhadores.', 10),
  ('11', '11', 'ESTOQUE', '11 - ESTOQUE', 37, true, 'Layouts de porta-paletes, empilhadeiras elétricas e carregadores.', 11),
  ('12', '12', 'DOCAS', '12 - DOCAS', 29, true, 'Niveladoras eletro-hidráulicas, portões seccionais e travas de doca.', 12),
  ('13', '13', 'UTILIDADES', '13 - UTILIDADES', 96, true, 'Compressores, chillers, subestação elétrica, válvulas e rede de vapor.', 13),
  ('14', '14', 'FERRAMENTARIA', '14 - FERRAMENTARIA', 74, true, 'Usinagem CNC, dispositivos de precisão, eixos expansivos e gabaritos.', 14),
  ('15', '15', 'RECICLAGEM', '15 - RECICLAGEM', 41, true, 'Moinhos granuladores, aglutinadores e exaustores de aparas.', 15),
  ('16', '16', 'GALPÃO TERCEIROS', '16 - GALPÃO TERCEIROS', 24, true, 'Plantas hidráulicas e elétricas do galpão anexo.', 16),
  ('19', '19', 'ÁREA EXTERNA', '19 - ÁREA EXTERNA', 31, true, 'Torres de resfriamento, reservatórios, portaria e ETE.', 17),
  ('20', '20', 'LOGÍSTICA', '20 - LOGÍSTICA', 53, true, 'Esteiras transportadoras, paletizadores e enfardadeiras automáticas.', 18)
ON CONFLICT (id) DO NOTHING;
