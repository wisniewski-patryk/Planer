import { useState, useRef, useEffect } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  id?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchableSelect({ id, options, value, onChange, placeholder }: Props) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedLabel = options.find((o) => o.value === value)?.label ?? '';

  const filtered = query.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query]);

  useEffect(() => {
    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  function open() {
    setIsOpen(true);
    setQuery('');
    setHighlightedIdx(0);
  }

  function close() {
    setIsOpen(false);
    setQuery('');
  }

  function handleSelect(option: SelectOption) {
    onChange(option.value);
    close();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) { open(); return; }
        setHighlightedIdx((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIdx((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (isOpen && filtered[highlightedIdx]) handleSelect(filtered[highlightedIdx]);
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        if (isOpen && filtered[highlightedIdx]) handleSelect(filtered[highlightedIdx]);
        close();
        break;
    }
  }

  const displayValue = isOpen ? query : selectedLabel;

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        className="form-control"
        placeholder={isOpen ? 'Type to filter…' : (placeholder ?? '')}
        value={displayValue}
        autoComplete="off"
        onFocus={open}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      {isOpen && (
        <ul
          role="listbox"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1070,
            maxHeight: 200,
            overflowY: 'auto',
            margin: 0,
            padding: 0,
            listStyle: 'none',
            border: '1px solid #dee2e6',
            borderTop: 'none',
            borderRadius: '0 0 4px 4px',
            backgroundColor: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
          }}
        >
          {filtered.length === 0 ? (
            <li
              style={{
                padding: '8px 12px',
                fontSize: 13,
                color: '#6c757d',
              }}
            >
              No matches
            </li>
          ) : (
            filtered.map((option, idx) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                // mousedown fires before blur; preventDefault keeps the input focused
                // so the selection commits before the dropdown closes.
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(option);
                }}
                onMouseEnter={() => setHighlightedIdx(idx)}
                style={{
                  padding: '7px 12px',
                  fontSize: 14,
                  cursor: 'pointer',
                  backgroundColor:
                    idx === highlightedIdx ? '#e9ecef' : 'transparent',
                  fontWeight: option.value === value ? 600 : 400,
                }}
              >
                {option.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
