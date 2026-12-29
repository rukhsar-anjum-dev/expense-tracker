import Modal from "./Modal";

// confirm = { title, body, actions: [{ label, danger?, run }] }, or null when closed
export default function ConfirmDialog({ confirm, onClose }) {
  return (
    <Modal open={!!confirm} onClose={onClose} title={confirm?.title ?? ""}>
      <p>{confirm?.body}</p>
      <div className="dialog-actions">
        <button className="btn ghost" data-autofocus onClick={onClose}>Cancel</button>
        {confirm?.actions.map((a) => (
          <button
            key={a.label}
            className={a.danger ? "btn danger" : "btn primary"}
            onClick={() => { a.run(); onClose(); }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}