import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  FolderCog,
  Camera,
  ImagePlus,
  X,
  Cpu,
} from 'lucide-react';
import type { CircuitItem, MyOneDatabase } from '../types/models';
import { createId, formatShortDate } from '../utils/database';
import { exportSectionPdf } from '../utils/pdfExport';
import {
  AddButton,
  DeleteIconButton,
  EditIconButton,
  PdfPrintActions,
} from '../components/ActionControls';
import { SwipeableRow } from '../components/SwipeableRow';
import { ConfirmDialog, Modal } from '../components/Modal';
import { CategoryManagerModal } from '../components/CategoryManagerModal';

interface CircuitsViewProps {
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onToast: (message: string) => void;
}

async function compressImageFile(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CircuitsView({ db, onChangeDb, onToast }: CircuitsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  const [detail, setDetail] = useState<CircuitItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CircuitItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Live camera capture modal (for desktop/Windows webcams & supported browsers)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const getCategoryName = (id: string) =>
    db.categories.find((c) => c.id === id)?.name ?? 'Uncategorized';

  const getCategoryColor = (id: string) =>
    db.categories.find((c) => c.id === id)?.colorHex ?? '#64748B';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.circuits.filter((c) => {
      if (categoryFilter !== 'all' && c.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        getCategoryName(c.categoryId).toLowerCase().includes(q)
      );
    });
  }, [db.circuits, db.categories, categoryFilter, search]);

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setCategoryId(
      categoryFilter !== 'all' ? categoryFilter : db.categories[0]?.id ?? ''
    );
    setDescription('');
    setImageDataUrl('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (item: CircuitItem) => {
    setDetail(null);
    setEditingId(item.id);
    setTitle(item.title);
    setCategoryId(item.categoryId || db.categories[0]?.id || '');
    setDescription(item.description);
    setImageDataUrl(item.imageDataUrl);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setImageDataUrl(dataUrl);
      setFormError(null);
    } catch {
      onToast('Could not load selected image');
    }
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      captureInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      // Fallback to native mobile camera file picker if webcam permission fails
      captureInputRef.current?.click();
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('Camera stream is not ready yet.');
      return;
    }
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setImageDataUrl(canvas.toDataURL('image/jpeg', 0.82));
      onToast('Circuit photo captured');
    }
    stopCamera();
    setCameraOpen(false);
  };

  const handleCloseCamera = () => {
    stopCamera();
    setCameraOpen(false);
  };

  const handleSave = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Circuit title is required.');
      return;
    }
    const targetCategory = categoryId || db.categories[0]?.id || 'cat-dev';
    const now = new Date().toISOString();
    onChangeDb((prev) => ({
      ...prev,
      circuits: editingId
        ? prev.circuits.map((c) =>
            c.id === editingId
              ? {
                  ...c,
                  title: trimmed,
                  categoryId: targetCategory,
                  description: description.trim(),
                  imageDataUrl,
                  updatedAt: now,
                }
              : c
          )
        : [
            {
              id: createId('cir'),
              title: trimmed,
              categoryId: targetCategory,
              description: description.trim(),
              imageDataUrl,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.circuits,
          ],
    }));
    onToast(editingId ? 'Circuit updated' : 'Circuit saved');
    setEditorOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onChangeDb((prev) => ({
      ...prev,
      circuits: prev.circuits.filter((c) => c.id !== deleteTarget.id),
    }));
    onToast('Circuit deleted');
    setDetail(null);
    setDeleteTarget(null);
  };

  const handlePdf = () => {
    exportSectionPdf({
      title: 'Circuits',
      subtitle: `${filtered.length} circuit(s)`,
      columns: ['Title', 'Category', 'Description', 'Updated'],
      rows: filtered.map((c) => [
        c.title,
        getCategoryName(c.categoryId),
        c.description || '—',
        formatShortDate(c.updatedAt),
      ]),
      filename: 'myone-circuits.pdf',
    });
    onToast('PDF downloaded');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search circuits or descriptions..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setCategoryManagerOpen(true)}
            title="Manage Categories"
            aria-label="Manage Categories"
            className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <FolderCog className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <PdfPrintActions onPdf={handlePdf} onPrint={() => window.print()} />
          <AddButton label="Add Circuit" onClick={openAdd} />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-print">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
          }`}
        >
          All Categories
        </button>
        {db.categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: cat.colorHex }}
              aria-hidden="true"
            />
            {cat.name}
          </button>
        ))}
      </div>

      <div className="print-only mb-4">
        <h1 className="text-xl font-bold">MyOne — Circuits</h1>
        <p className="text-xs text-slate-500">
          Printed {new Date().toLocaleString()} · {filtered.length} circuit(s)
        </p>
      </div>

      {/* Circuits List */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-container">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No circuits found.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {search || categoryFilter !== 'all'
                ? 'Try clearing your search or selecting another category.'
                : 'Add a circuit schematic or capture one with the camera.'}
            </p>
          </div>
        ) : (
          filtered.map((circuit) => (
            <SwipeableRow
              key={circuit.id}
              onClick={() => setDetail(circuit)}
              onEdit={() => openEdit(circuit)}
              onDelete={() => setDeleteTarget(circuit)}
              className="p-4 flex items-start gap-4"
            >
              {/* Thumbnail */}
              <div className="w-20 h-16 sm:w-28 sm:h-20 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                {circuit.imageDataUrl ? (
                  <img
                    src={circuit.imageDataUrl}
                    alt={circuit.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Cpu className="w-6 h-6 text-slate-400" aria-hidden="true" />
                )}
              </div>

              {/* Meta */}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold truncate">{circuit.title}</p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {circuit.description || 'No description provided.'}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                  <span
                    style={{ color: getCategoryColor(circuit.categoryId) }}
                    className="font-medium"
                  >
                    {getCategoryName(circuit.categoryId)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Updated {formatShortDate(circuit.updatedAt)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEdit(circuit)} />
                <DeleteIconButton onClick={() => setDeleteTarget(circuit)} />
              </div>
            </SwipeableRow>
          ))
        )}
      </div>

      {/* Add / Edit Circuit Modal */}
      <Modal
        open={editorOpen}
        title={editingId ? 'Edit Circuit' : 'Add Circuit'}
        onClose={() => {
          handleCloseCamera();
          setEditorOpen(false);
        }}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                handleCloseCamera();
                setEditorOpen(false);
              }}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              Save
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormError(null);
                }}
                placeholder="Circuit name"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              {formError && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formError}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Category
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {db.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Manage Categories"
                  aria-label="Manage Categories"
                  onClick={() => setCategoryManagerOpen(true)}
                  className="inline-flex items-center justify-center w-9 h-9 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shrink-0 cursor-pointer"
                >
                  <FolderCog className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Image Picker / Camera Capture */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Circuit Image
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Upload Image"
                  aria-label="Upload Image"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center justify-center w-9 h-9 text-blue-600 dark:text-blue-400 bg-transparent hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer"
                >
                  <ImagePlus className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title="Take Photo with Camera"
                  aria-label="Take Photo with Camera"
                  onClick={handleOpenCamera}
                  className="inline-flex items-center justify-center w-9 h-9 text-green-600 dark:text-green-400 bg-transparent hover:bg-green-50 dark:hover:bg-green-950/40 rounded-lg cursor-pointer"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </button>
                {imageDataUrl && (
                  <button
                    type="button"
                    title="Remove Image"
                    aria-label="Remove Image"
                    onClick={() => setImageDataUrl('')}
                    className="inline-flex items-center justify-center w-9 h-9 text-red-600 dark:text-red-400 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleFilePicked}
                className="hidden"
              />
              <input
                ref={captureInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFilePicked}
                className="hidden"
              />
            </div>

            {imageDataUrl ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <img
                  src={imageDataUrl}
                  alt="Circuit preview"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-64 object-contain"
                />
              </div>
            ) : (
              <div className="h-36 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-2 text-slate-400">
                <Cpu className="w-7 h-7" aria-hidden="true" />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    title="Upload Image"
                    aria-label="Upload Image"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center justify-center w-10 h-10 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    title="Take Photo with Camera"
                    aria-label="Take Photo with Camera"
                    onClick={handleOpenCamera}
                    className="inline-flex items-center justify-center w-10 h-10 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/40 rounded-lg cursor-pointer"
                  >
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Components, voltage rails, pinout, and notes..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 leading-relaxed resize-y"
            />
          </div>
        </div>
      </Modal>

      {/* Live Camera Capture Modal */}
      <Modal
        open={cameraOpen}
        title="Capture Circuit Photo"
        onClose={handleCloseCamera}
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              onClick={handleCloseCamera}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              title="Capture Photo"
              aria-label="Capture Photo"
              onClick={handleCapturePhoto}
              className="inline-flex items-center justify-center w-11 h-11 text-white bg-green-600 hover:bg-green-700 rounded-full cursor-pointer"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded-xl bg-black aspect-[4/3] object-cover"
          />
          {cameraError && (
            <p className="text-xs text-red-600 dark:text-red-400">{cameraError}</p>
          )}
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detail)}
        title={detail?.title ?? ''}
        onClose={() => setDetail(null)}
        maxWidthClass="max-w-2xl"
        footer={
          detail && (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1">
                <EditIconButton onClick={() => openEdit(detail)} />
                <DeleteIconButton onClick={() => setDeleteTarget(detail)} />
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span
                style={{ color: getCategoryColor(detail.categoryId) }}
                className="font-medium"
              >
                {getCategoryName(detail.categoryId)}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">Updated {formatShortDate(detail.updatedAt)}</span>
            </div>

            {detail.imageDataUrl && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <img
                  src={detail.imageDataUrl}
                  alt={detail.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[55vh] object-contain"
                />
              </div>
            )}

            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {detail.description || 'No description provided.'}
            </p>
          </div>
        )}
      </Modal>

      <CategoryManagerModal
        open={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        db={db}
        onChangeDb={onChangeDb}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Circuit?"
        message={`Delete "${deleteTarget?.title ?? ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
