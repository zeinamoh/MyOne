import { useMemo, useState } from 'react';
import { Search, Smartphone, Phone, Mail, Building2 } from 'lucide-react';
import type { ContactItem, MyOneDatabase } from '../types/models';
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

interface ContactsViewProps {
  db: MyOneDatabase;
  onChangeDb: (updater: (prev: MyOneDatabase) => MyOneDatabase) => void;
  onToast: (message: string) => void;
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: string[],
      options?: { multiple?: boolean }
    ) => Promise<Array<{ name?: string[]; tel?: string[]; email?: string[] }>>;
  };
}

export function ContactsView({ db, onChangeDb, onToast }: ContactsViewProps) {
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<ContactItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.contacts;
    return db.contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
    );
  }, [db.contacts, search]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setEmail('');
    setCompany('');
    setNotes('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (c: ContactItem) => {
    setDetail(null);
    setEditingId(c.id);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email);
    setCompany(c.company);
    setNotes(c.notes);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Contact name is required.');
      return;
    }
    const now = new Date().toISOString();
    onChangeDb((prev) => ({
      ...prev,
      contacts: editingId
        ? prev.contacts.map((c) =>
            c.id === editingId
              ? { ...c, name: trimmed, phone: phone.trim(), email: email.trim(), company: company.trim(), notes, updatedAt: now }
              : c
          )
        : [
            {
              id: createId('ct'),
              name: trimmed,
              phone: phone.trim(),
              email: email.trim(),
              company: company.trim(),
              notes,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.contacts,
          ],
    }));
    onToast(editingId ? 'Contact updated' : 'Contact added');
    setEditorOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onChangeDb((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== deleteTarget.id),
    }));
    onToast('Contact deleted');
    setDetail(null);
    setDeleteTarget(null);
  };

  const handleImportDeviceContacts = async () => {
    const nav = navigator as NavigatorWithContacts;
    if (!nav.contacts || typeof nav.contacts.select !== 'function') {
      onToast('Native device contact sync runs via flutter_contacts on Android builds.');
      return;
    }
    try {
      const selected = await nav.contacts.select(['name', 'tel', 'email'], { multiple: true });
      if (!selected.length) return;
      const now = new Date().toISOString();
      onChangeDb((prev) => ({
        ...prev,
        contacts: [
          ...selected.map((item) => ({
            id: createId('ct'),
            name: item.name?.[0] ?? 'Unnamed Contact',
            phone: item.tel?.[0] ?? '',
            email: item.email?.[0] ?? '',
            company: '',
            notes: 'Imported from device contacts',
            createdAt: now,
            updatedAt: now,
          })),
          ...prev.contacts,
        ],
      }));
      onToast(`Imported ${selected.length} contact(s)`);
    } catch {
      onToast('Contact picker was cancelled');
    }
  };

  const handlePdf = () => {
    exportSectionPdf({
      title: 'Contacts',
      subtitle: `${filtered.length} contact(s)`,
      columns: ['Name', 'Phone', 'Email', 'Company', 'Notes'],
      rows: filtered.map((c) => [
        c.name,
        c.phone || '—',
        c.email || '—',
        c.company || '—',
        c.notes || '—',
      ]),
      filename: 'myone-contacts.pdf',
    });
    onToast('PDF downloaded');
  };

  return (
    <div className="space-y-4">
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
            placeholder="Search contacts by name, phone, email, or company..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={handleImportDeviceContacts}
            title="Sync Device Contacts"
            aria-label="Sync Device Contacts"
            className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <Smartphone className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <PdfPrintActions onPdf={handlePdf} onPrint={() => window.print()} />
          <AddButton label="Add Contact" onClick={openAdd} />
        </div>
      </div>

      <div className="print-only mb-4">
        <h1 className="text-xl font-bold">MyOne — Contacts</h1>
        <p className="text-xs text-slate-500">
          Printed {new Date().toLocaleString()} · {filtered.length} contact(s)
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print-container">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No contacts found.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add a contact manually or link native contacts on Android via flutter_contacts.
            </p>
          </div>
        ) : (
          filtered.map((contact) => (
            <SwipeableRow
              key={contact.id}
              onClick={() => setDetail(contact)}
              onEdit={() => openEdit(contact)}
              onDelete={() => setDeleteTarget(contact)}
              className="px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{contact.name}</p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {contact.phone && <span className="font-mono tabular-nums">{contact.phone}</span>}
                  {contact.phone && contact.email && <span aria-hidden="true">·</span>}
                  {contact.email && <span className="truncate">{contact.email}</span>}
                  {(contact.phone || contact.email) && contact.company && (
                    <span aria-hidden="true">·</span>
                  )}
                  {contact.company && <span className="truncate">{contact.company}</span>}
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 no-print">
                <EditIconButton onClick={() => openEdit(contact)} />
                <DeleteIconButton onClick={() => setDeleteTarget(contact)} />
              </div>
            </SwipeableRow>
          ))
        )}
      </div>

      <Modal
        open={editorOpen}
        title={editingId ? 'Edit Contact' : 'Add Contact'}
        onClose={() => setEditorOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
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
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError(null);
              }}
              placeholder="Jane Doe"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            {formError && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{formError}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Company / Role
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Organization"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Additional notes..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 resize-y"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        title={detail?.name ?? ''}
        onClose={() => setDetail(null)}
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
          <div className="space-y-4 text-sm">
            {detail.phone && (
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <a href={`tel:${detail.phone}`} className="font-mono hover:text-blue-600 dark:hover:text-blue-400">
                  {detail.phone}
                </a>
              </div>
            )}
            {detail.email && (
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <a href={`mailto:${detail.email}`} className="hover:text-blue-600 dark:hover:text-blue-400 break-all">
                  {detail.email}
                </a>
              </div>
            )}
            {detail.company && (
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{detail.company}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Notes</p>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {detail.notes || 'No notes recorded.'}
              </p>
            </div>
            <p className="text-xs text-slate-400 tabular-nums">
              Updated {formatShortDate(detail.updatedAt)}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact?"
        message={`Remove "${deleteTarget?.name ?? ''}" from MyOne?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
