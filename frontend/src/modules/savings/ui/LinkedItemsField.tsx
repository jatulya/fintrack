import React from 'react';
import { X } from 'lucide-react';
import { SelectField } from '../../../common/components/InputField';

export interface LinkOption {
  id: string;
  label: string;
  /** Secondary line shown under a selected item. */
  detail: string;
  /** Text shown in the "add" dropdown. */
  optionLabel: string;
}

interface LinkedItemsFieldProps {
  label: string;
  selected: LinkOption[];
  available: LinkOption[];
  selectPlaceholder: string;
  emptyText: string;
  /** Tailwind background for selected rows. */
  rowClassName?: string;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  children?: React.ReactNode;
}

/** A labelled list of linked items with a dropdown to add more and a button to remove each. */
export const LinkedItemsField: React.FC<LinkedItemsFieldProps> = ({
  label,
  selected,
  available,
  selectPlaceholder,
  emptyText,
  rowClassName = 'bg-white/10',
  onAdd,
  onRemove,
  children,
}) => (
  <div className="col-stack">
    <label className="text-label">{label}</label>

    {selected.length > 0 && (
      <ul className="m-0 p-0 list-none space-y-2">
        {selected.map((item) => (
          <li key={item.id} className={`flex items-center gap-2 p-3 rounded-2xl ${rowClassName}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-white truncate">{item.label}</span>
              <span className="block text-xs text-white/70">{item.detail}</span>
            </span>
            <button
              type="button"
              className="p-1 rounded-lg border-none bg-transparent text-white/70 hover:text-white cursor-pointer"
              aria-label={`Remove ${item.label}`}
              onClick={() => onRemove(item.id)}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
    )}

    {available.length > 0 ? (
      <SelectField
        value=""
        onChange={(e) => e.target.value && onAdd(e.target.value)}
        options={[
          { value: '', label: selectPlaceholder },
          ...available.map((item) => ({ value: item.id, label: item.optionLabel })),
        ]}
      />
    ) : (
      <p className="text-sm text-white/80 m-0">{emptyText}</p>
    )}

    {children}
  </div>
);
