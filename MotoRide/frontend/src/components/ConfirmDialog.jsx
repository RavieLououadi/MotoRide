export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Retour",
  danger = false,
  processing = false,
  onConfirm,
  onCancel
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="confirm-dialog" role="presentation">
      <section
        className="confirm-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
      >
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-description">{description}</p>
        <div className="confirm-dialog__actions">
          <button type="button" onClick={onCancel} disabled={processing}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "button-danger" : ""}
            onClick={onConfirm}
            disabled={processing}
          >
            {processing ? "Traitement..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
