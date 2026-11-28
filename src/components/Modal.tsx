import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Field, Params } from '../editor/blocks';

export interface ModalConfig {
  title: string;
  submitLabel?: string;
  fields: Field[];
  onSubmit: (values: Params) => void;
}

export function Modal({ config, onClose }: { config: ModalConfig; onClose: () => void }) {
  const [values, setValues] = useState<Params>(() => Object.fromEntries(config.fields.map((f) => [f.name, f.defaultValue])));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onSubmit={(e) => {
          e.preventDefault();
          onClose();
          config.onSubmit(values);
        }}
      >
        <div className="modal-head">
          <h3 id="modal-title">{config.title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        {config.fields.map((f, i) => (
          <label key={f.name} className={`field ${f.type === 'checkbox' ? 'field-check' : ''}`}>
            <span>{f.label}</span>
            <input
              autoFocus={i === 0}
              type={f.type}
              required={f.required}
              placeholder={f.placeholder}
              min={f.min}
              max={f.max}
              {...(f.type === 'checkbox'
                ? { checked: Boolean(values[f.name]) }
                : { value: String(values[f.name] ?? '') })}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  [f.name]: f.type === 'checkbox' ? e.target.checked : e.target.value,
                }))
              }
            />
          </label>
        ))}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{config.submitLabel ?? 'Insert'}</button>
        </div>
      </form>
    </div>
  );
}
