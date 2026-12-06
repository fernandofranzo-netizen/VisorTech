import { supabase, isSupabaseConfigured, SUPABASE_BUCKET } from '../lib/supabase';
import { CATEGORIES, INITIAL_DOCUMENTS, INITIAL_HISTORY } from '../data/catalogData';
import {
  CategoryItem,
  DocumentType,
  HistoryEntry,
  RevisionEntry,
  TechnicalDocument,
} from '../types/documents';

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

const formatDisplayDate = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
};

const sanitizePathSegment = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'arquivo';

const isUuid = (id: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

interface SupabaseDocumentRow {
  id: string;
  code: string;
  title: string;
  type: DocumentType;
  category_id: string;
  category_label: string;
  equipment: string;
  manufacturer: string;
  revision: string;
  tags: string[] | null;
  file_size: string;
  pages: number | null;
  storage_path: string;
  public_url: string | null;
  mime_type: string | null;
  thumbnail_kind: TechnicalDocument['thumbnailKind'];
  summary: string;
  featured_recent: boolean;
  updated_at: string;
  document_revisions?: {
    rev: string;
    revision_date: string;
    author: string;
    notes: string;
  }[];
}

const mapRowToDocument = (row: SupabaseDocumentRow): TechnicalDocument => {
  const isImage =
    row.type === 'Imagem' || (row.mime_type ? row.mime_type.startsWith('image/') : false);

  const revisions: RevisionEntry[] =
    row.document_revisions && row.document_revisions.length > 0
      ? row.document_revisions.map((r) => ({
          rev: r.rev,
          date: r.revision_date,
          author: r.author,
          notes: r.notes,
        }))
      : [
          {
            rev: row.revision,
            date: formatDisplayDate(row.updated_at).split(' ')[0],
            author: 'Engenharia',
            notes: 'Registro sincronizado no Supabase.',
          },
        ];

  return {
    id: row.id,
    code: row.code,
    title: row.title,
    type: row.type,
    categoryId: row.category_id,
    categoryLabel: row.category_label,
    equipment: row.equipment,
    manufacturer: row.manufacturer,
    revision: row.revision,
    updatedAt: formatDisplayDate(row.updated_at),
    updatedIso: row.updated_at,
    tags: row.tags || [],
    fileSize: row.file_size,
    pages: row.pages ?? undefined,
    drivePath: row.storage_path,
    publicUrl: row.public_url ?? undefined,
    mimeType: row.mime_type ?? undefined,
    thumbnailKind: row.thumbnail_kind,
    imageUrl: isImage && row.public_url ? row.public_url : undefined,
    summary: row.summary,
    featuredRecent: row.featured_recent,
    revisions,
  };
};

export async function fetchCategoriesFromRepo(): Promise<CategoryItem[]> {
  if (!isSupabaseConfigured || !supabase) {
    return CATEGORIES;
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, code, name, label, file_count, show_in_sidebar, description')
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return CATEGORIES;
    }

    return data.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      label: row.label,
      fileCount: row.file_count,
      showInSidebar: row.show_in_sidebar,
      description: row.description,
    }));
  } catch {
    return CATEGORIES;
  }
}

export async function fetchDocumentsFromRepo(): Promise<{
  documents: TechnicalDocument[];
  source: 'supabase' | 'local';
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { documents: INITIAL_DOCUMENTS, source: 'local' };
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*, document_revisions(rev, revision_date, author, notes)')
      .order('updated_at', { ascending: false });

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      // Seed initial catalog into Supabase on first connection
      await seedInitialCatalogToSupabase();
      const { data: seededData } = await supabase
        .from('documents')
        .select('*, document_revisions(rev, revision_date, author, notes)')
        .order('updated_at', { ascending: false });

      if (seededData && seededData.length > 0) {
        return {
          documents: (seededData as SupabaseDocumentRow[]).map(mapRowToDocument),
          source: 'supabase',
        };
      }
      return { documents: INITIAL_DOCUMENTS, source: 'supabase' };
    }

    return {
      documents: (data as SupabaseDocumentRow[]).map(mapRowToDocument),
      source: 'supabase',
    };
  } catch {
    return { documents: INITIAL_DOCUMENTS, source: 'local' };
  }
}

async function seedInitialCatalogToSupabase(): Promise<void> {
  if (!supabase) return;

  for (const doc of INITIAL_DOCUMENTS) {
    const { data: inserted, error } = await supabase
      .from('documents')
      .insert({
        code: doc.code,
        title: doc.title,
        type: doc.type,
        category_id: doc.categoryId,
        category_label: doc.categoryLabel,
        equipment: doc.equipment,
        manufacturer: doc.manufacturer,
        revision: doc.revision,
        tags: doc.tags,
        file_size: doc.fileSize,
        pages: doc.pages ?? null,
        storage_bucket: SUPABASE_BUCKET,
        storage_path: doc.drivePath,
        public_url: doc.imageUrl ?? null,
        mime_type: doc.type === 'Imagem' ? 'image/jpeg' : null,
        thumbnail_kind: doc.thumbnailKind,
        summary: doc.summary,
        featured_recent: Boolean(doc.featuredRecent),
        updated_at: doc.updatedIso,
      })
      .select('id')
      .single();

    if (!error && inserted && doc.revisions.length > 0) {
      await supabase.from('document_revisions').insert(
        doc.revisions.map((r) => ({
          document_id: inserted.id,
          rev: r.rev,
          revision_date: r.date,
          author: r.author,
          notes: r.notes,
        }))
      );
    }
  }
}

export async function fetchHistoryFromRepo(): Promise<HistoryEntry[]> {
  if (!isSupabaseConfigured || !supabase) {
    return INITIAL_HISTORY;
  }

  try {
    const { data, error } = await supabase
      .from('view_history')
      .select('document_id, viewed_at')
      .order('viewed_at', { ascending: false })
      .limit(24);

    if (error || !data || data.length === 0) {
      return [];
    }

    return data.map((row) => ({
      documentId: row.document_id,
      viewedAt: formatDisplayDate(row.viewed_at),
    }));
  } catch {
    return INITIAL_HISTORY;
  }
}

export async function recordDocumentViewInRepo(documentId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isUuid(documentId)) return;

  try {
    await supabase.from('view_history').insert({ document_id: documentId });
  } catch {
    // Non-blocking history logging
  }
}

export interface CreateDocumentInput {
  code: string;
  title: string;
  type: DocumentType;
  category: CategoryItem;
  equipment: string;
  manufacturer: string;
  revision: string;
  tags: string[];
  summary: string;
  author: string;
  file?: File;
}

export async function createDocumentWithUpload(
  input: CreateDocumentInput
): Promise<TechnicalDocument> {
  const { file, category, type, author } = input;

  if (file && file.size > MAX_UPLOAD_BYTES) {
    throw new Error('O arquivo excede o limite máximo de 50 MB.');
  }

  const now = new Date();
  const formattedDate = formatDisplayDate(now.toISOString());
  const finalCode =
    input.code.trim().toUpperCase() ||
    `${category.name.slice(0, 3)}-${Math.floor(100 + Math.random() * 900)}`;

  const revValue = type === 'Imagem' ? '-' : input.revision.trim() || 'REV. 01';
  const categoryLabel = `${category.code} - ${
    category.name.charAt(0) + category.name.slice(1).toLowerCase()
  }`;

  const thumbnailKind: TechnicalDocument['thumbnailKind'] =
    type === 'Desenho técnico'
      ? 'cad-electrical'
      : type === 'Manual'
      ? 'manual-kampf'
      : type === 'Imagem'
      ? 'photo-valve'
      : 'pdf-schematic';

  const summary =
    input.summary.trim() ||
    `Documento técnico cadastrado no setor ${category.label}.`;

  let storagePath = `${category.id}-${sanitizePathSegment(category.name)}/${finalCode}`;
  let publicUrl: string | undefined;
  let mimeType: string | undefined = file?.type || undefined;
  const fileSize = file ? formatFileSize(file.size) : '2,4 MB';

  // Upload real file to Supabase Storage if configured
  if (isSupabaseConfigured && supabase) {
    if (file) {
      const safeFileName = sanitizePathSegment(file.name);
      storagePath = `${category.id}-${sanitizePathSegment(
        category.name
      )}/${Date.now()}_${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Falha ao enviar arquivo para o Supabase Storage: ${uploadError.message}`);
      }

      const { data: urlData } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(storagePath);
      publicUrl = urlData.publicUrl;
    }

    const { data: insertedDoc, error: insertError } = await supabase
      .from('documents')
      .insert({
        code: finalCode,
        title: input.title.trim(),
        type,
        category_id: category.id,
        category_label: categoryLabel,
        equipment: input.equipment.trim() || 'Geral',
        manufacturer: input.manufacturer.trim() || 'Padrão',
        revision: revValue,
        tags: input.tags,
        file_size: fileSize,
        pages: type === 'Imagem' ? null : 1,
        storage_bucket: SUPABASE_BUCKET,
        storage_path: storagePath,
        public_url: publicUrl ?? null,
        mime_type: mimeType ?? null,
        thumbnail_kind: thumbnailKind,
        summary,
        featured_recent: true,
        updated_at: now.toISOString(),
      })
      .select('*')
      .single();

    if (insertError || !insertedDoc) {
      throw new Error(
        `Falha ao salvar metadados no Supabase: ${insertError?.message || 'Erro desconhecido'}`
      );
    }

    await supabase.from('document_revisions').insert({
      document_id: insertedDoc.id,
      rev: revValue,
      revision_date: formattedDate.split(' ')[0],
      author,
      notes: file
        ? `Arquivo ${file.name} enviado ao Supabase Storage.`
        : 'Documento cadastrado no catálogo.',
    });

    return mapRowToDocument({
      ...(insertedDoc as SupabaseDocumentRow),
      document_revisions: [
        {
          rev: revValue,
          revision_date: formattedDate.split(' ')[0],
          author,
          notes: file
            ? `Arquivo ${file.name} enviado ao Supabase Storage.`
            : 'Documento cadastrado no catálogo.',
        },
      ],
    });
  }

  // Local fallback when Supabase env vars are not yet configured
  if (file) {
    if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      publicUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === 'string' ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });
    }
    storagePath = `${category.label} / ${file.name}`;
  }

  return {
    id: `doc-${Date.now()}`,
    code: finalCode,
    title: input.title.trim(),
    type,
    categoryId: category.id,
    categoryLabel,
    equipment: input.equipment.trim() || 'Geral',
    manufacturer: input.manufacturer.trim() || 'Padrão',
    revision: revValue,
    updatedAt: formattedDate,
    updatedIso: now.toISOString(),
    tags: input.tags,
    fileSize,
    pages: type === 'Imagem' ? undefined : 1,
    drivePath: storagePath,
    publicUrl,
    mimeType,
    thumbnailKind,
    imageUrl: type === 'Imagem' || mimeType?.startsWith('image/') ? publicUrl : undefined,
    summary,
    featuredRecent: true,
    revisions: [
      {
        rev: revValue,
        date: formattedDate.split(' ')[0],
        author,
        notes: file ? `Arquivo local anexado (${file.name}).` : 'Documento cadastrado no catálogo.',
      },
    ],
  };
}

export async function deleteDocumentFromRepo(doc: TechnicalDocument): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !isUuid(doc.id)) return;

  if (doc.publicUrl && doc.drivePath) {
    await supabase.storage.from(SUPABASE_BUCKET).remove([doc.drivePath]);
  }

  const { error } = await supabase.from('documents').delete().eq('id', doc.id);
  if (error) {
    throw new Error(`Erro ao excluir documento no Supabase: ${error.message}`);
  }
}
