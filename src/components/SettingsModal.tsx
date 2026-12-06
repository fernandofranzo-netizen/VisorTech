import React, { useState } from 'react';
import {
  X,
  Database,
  Plus,
  Check,
  Copy,
  Download,
  Upload,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { CategoryItem, DocumentType, TechnicalDocument } from '../types/documents';
import { createDocumentWithUpload } from '../services/documentRepository';
import { isSupabaseConfigured, SUPABASE_BUCKET } from '../lib/supabase';
import schemaSql from '../../supabase/schema.sql?raw';

interface SettingsModalProps {
  isOpen: boolean;
  initialTab: 'prefs' | 'add';
  onClose: () => void;
  userName: string;
  onUpdateWorkspace: (patch: { userName: string }) => void;
  categories: CategoryItem[];
  onAddDocument: (doc: TechnicalDocument) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  initialTab,
  onClose,
  userName,
  onUpdateWorkspace,
  categories,
  onAddDocument,
}) => {
  const [tab, setTab] = useState<'prefs' | 'add'>(initialTab);
  const [userInput, setUserInput] = useState(userName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Add document form state
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<DocumentType>('PDF');
  const [categoryId, setCategoryId] = useState('07');
  const [equipment, setEquipment] = useState('Laminadora 01');
  const [manufacturer, setManufacturer] = useState('Kampf');
  const [revision, setRevision] = useState('REV. 01');
  const [tagsText, setTagsText] = useState('ELÉTRICA, MANUTENÇÃO');
  const [summary, setSummary] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  React.useEffect(() => {
    setTab(initialTab);
    setUploadError(null);
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorkspace({
      userName: userInput.trim() || 'Fernando Franco',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2000);
    } catch {
      setSqlCopied(false);
    }
  };

  const handleDownloadSql = () => {
    const blob = new Blob([schemaSql], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'visortech_supabase_schema.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadError(null);

    const lower = file.name.toLowerCase();
    if (file.type.startsWith('image/')) {
      setType('Imagem');
    } else if (lower.endsWith('.dwg') || lower.endsWith('.dxf')) {
      setType('Desenho técnico');
    } else if (lower.includes('manual')) {
      setType('Manual');
    } else if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
      setType('PDF');
    }

    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const selectedCat = categories.find((c) => c.id === categoryId) || categories[0];
      const newDoc = await createDocumentWithUpload({
        code,
        title,
        type,
        category: selectedCat,
        equipment,
        manufacturer,
        revision,
        tags: tagsText
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
        summary,
        author: userName,
        file: selectedFile,
      });

      onAddDocument(newDoc);
      setCode('');
      setTitle('');
      setSummary('');
      setSelectedFile(undefined);
      onClose();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Erro ao enviar arquivo para o acervo.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b1627] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 bg-[#081221] px-4 py-3 sm:items-center sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('prefs')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                tab === 'prefs'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Database className="h-3.5 w-3.5 shrink-0" />
              <span>Banco de Dados & Preferências</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('add')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                tab === 'add'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Enviar Arquivo / Documento</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain">
        {tab === 'prefs' ? (
          <form onSubmit={handleSaveSettings} className="space-y-4 p-4 text-sm sm:p-5">
            {/* Supabase Structure Card */}
            <div className="rounded-xl border border-slate-800 bg-[#081221] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Estrutura Supabase (PostgreSQL + Storage)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isSupabaseConfigured
                      ? 'Integrado via variáveis de ambiente (leitura e upload direto no Supabase).'
                      : 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente da Vercel ou .env.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0c192c] px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {sqlCopied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{sqlCopied ? 'SQL Copiado' : 'Copiar SQL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSql}
                    className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Baixar schema.sql</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-slate-800/80 bg-[#0b1627] p-2.5">
                  <div className="font-mono font-semibold text-blue-300">
                    public.categories (18 setores)
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Setores industriais de 01 - ADMINISTRATIVO a 20 - LOGÍSTICA.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#0b1627] p-2.5">
                  <div className="font-mono font-semibold text-blue-300">public.documents</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Metadados, código, equipamento, fabricante, revisão e URL do arquivo.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#0b1627] p-2.5">
                  <div className="font-mono font-semibold text-blue-300">
                    public.document_revisions & view_history
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Controle de revisões técnicas e histórico recente de consultas.
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800/80 bg-[#0b1627] p-2.5">
                  <div className="font-mono font-semibold text-emerald-300">
                    Storage: {SUPABASE_BUCKET}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Bucket público (até 50 MB/arquivo) para fotos, PDFs, manuais e CAD.
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nome exibido no topo
              </label>
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
              {savedNotice && (
                <span className="mr-auto flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <Check className="h-3.5 w-3.5" /> Preferências salvas
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Fechar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Salvar alterações
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreateDocument} className="space-y-3.5 p-4 text-sm sm:p-5">
            {uploadError && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* File Drop/Select */}
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#081221] px-4 py-4 text-center transition-colors hover:border-blue-500/70">
              <Upload className="h-5 w-5 text-blue-400" />
              <span className="mt-1.5 text-xs font-semibold text-slate-200">
                {selectedFile
                  ? `${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`
                  : 'Selecionar foto, PDF, manual ou desenho técnico (até 50 MB)'}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">
                {isSupabaseConfigured
                  ? `Será enviado ao bucket "${SUPABASE_BUCKET}" no Supabase`
                  : 'PDF, PNG, JPG, WEBP, SVG, DWG ou DXF'}
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.svg,.dwg,.dxf,image/*,application/pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Código</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Ex: LAM-042"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Título do documento *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Esquema pneumático do desbobinador"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Tipo</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as DocumentType)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Desenho técnico">Desenho técnico</option>
                  <option value="PDF">PDF</option>
                  <option value="Imagem">Imagem</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Categoria</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Equipamento</label>
                <input
                  type="text"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Fabricante</label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Revisão</label>
                <input
                  type="text"
                  value={revision}
                  onChange={(e) => setRevision(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                TAGs (separadas por vírgula)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-700 bg-[#081221] px-3 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Resumo técnico</label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Breve descrição do desenho, manual ou inspeção..."
                className="w-full rounded-lg border border-slate-700 bg-[#081221] p-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
              <button
                type="button"
                disabled={isUploading}
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isUploading}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
              >
                {isUploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isUploading ? 'Enviando...' : 'Cadastrar no acervo'}</span>
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};
