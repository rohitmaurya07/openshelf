export function DeleteConfirmModal({ target, deleting, onCancel, onConfirm }) {
  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="admin-card max-w-sm w-full p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">Delete {target.name}?</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            This permanently deletes the application from the database and removes it from public
            listings and random featured discovery.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="admin-btn admin-btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="admin-btn bg-[var(--danger-text)] text-white"
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}
