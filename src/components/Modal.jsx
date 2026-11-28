export default function Modal({ onClose, children }) {
  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">{children}</div>
    </div>
  );
}

export function ConfirmModal({ message, onCancel, onConfirm }) {
  return (
    <Modal onClose={onCancel}>
      <h3>Confirm</h3>
      <p className="muted" style={{ marginBottom: 0 }}>{message}</p>
      <div className="modal-actions">
        <button className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn btn-danger" onClick={onConfirm}>Yes, continue</button>
      </div>
    </Modal>
  );
}
