import { useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, ChevronDown, MapPin } from 'lucide-react';

export const TOP_HIRING_LOCATIONS = [
  'Bengaluru',
  'Hyderabad',
  'Mumbai',
  'Delhi NCR',
  'Pune',
  'Chennai',
  'Remote',
  'Gurugram',
  'Noida',
  'Kolkata',
];

export const OTHER_LOCATIONS = [
  'Ahmedabad',
  'Kochi',
  'Coimbatore',
  'Jaipur',
  'Indore',
  'Chandigarh',
  'Thiruvananthapuram',
  'Visakhapatnam',
  'Mysuru',
  'Nagpur',
  'Bhubaneswar',
  'Surat',
  'Lucknow',
  'Vadodara',
  'Madurai',
  'Hybrid',
];

export const EXPERIENCE_OPTIONS = [
  { value: '0', label: 'Fresher', sub: '(less than 1 year)' },
  ...Array.from({ length: 50 }, (_, i) => {
    const yr = i + 1;
    return {
      value: String(yr),
      label: `${yr} ${yr === 1 ? 'Year' : 'Years'}`,
      sub: '',
    };
  }),
];

function useOutsideClose(ref, onClose) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onCloseRef.current();
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref]);
}

const MENU_STYLE = {
  position: 'absolute',
  top: 'calc(100% + 12px)',
  left: -10,
  right: -10,
  minWidth: 210,
  maxHeight: 196,
  overflowY: 'auto',
  background: '#FFFFFF',
  border: '1px solid #EAE8F0',
  borderRadius: 12,
  boxShadow: '0 12px 32px rgba(23, 21, 43, 0.14)',
  padding: '6px 0',
  zIndex: 80,
  textAlign: 'left',
  scrollbarWidth: 'thin',
};

const GROUP_HEADER_STYLE = {
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  color: '#686779',
  padding: '6px 14px 4px',
  background: '#FAF9FC',
};

export function LocationDropdown({
  value,
  onChange,
  placeholder = 'Location',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef(null);
  useOutsideClose(wrapRef, () => {
    setOpen(false);
    setActiveIdx(-1);
  });

  const q = String(value || '').trim().toLowerCase();

  const filteredTop = useMemo(
    () => TOP_HIRING_LOCATIONS.filter((loc) => !q || loc.toLowerCase().includes(q)),
    [q]
  );

  const filteredOther = useMemo(
    () => OTHER_LOCATIONS.filter((loc) => !q || loc.toLowerCase().includes(q)),
    [q]
  );

  const allVisible = useMemo(() => [...filteredTop, ...filteredOther], [filteredTop, filteredOther]);

  const handleSelect = (loc) => {
    onChange(loc);
    setOpen(false);
    setActiveIdx(-1);
  };

  const handleInputKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      setActiveIdx(0);
      return;
    }
    if (!allVisible.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % allVisible.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? allVisible.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && open && activeIdx >= 0 && allVisible[activeIdx]) {
      e.preventDefault();
      handleSelect(allVisible[activeIdx]);
    }
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flex: '1 1 130px',
        minWidth: 0,
      }}
    >
      <MapPin size={16} style={{ color: 'var(--cp-text-muted, #686779)', flexShrink: 0 }} />
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIdx(-1);
        }}
        onKeyDown={handleInputKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        style={{
          border: 'none',
          outline: 'none',
          width: '100%',
          minWidth: 0,
          fontSize: 13.5,
          background: 'transparent',
          color: 'var(--cp-text, #17152B)',
        }}
      />

      {open && (filteredTop.length > 0 || filteredOther.length > 0) && (
        <div role="listbox" aria-label="Locations" style={MENU_STYLE}>
          {filteredTop.length > 0 && (
            <>
              <div style={GROUP_HEADER_STYLE}>Top Hiring Locations</div>
              {filteredTop.map((loc) => {
                const selected = value === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(loc)}
                    style={{
                      width: '100%',
                      border: 'none',
                      background: selected ? '#F3E8FF' : 'transparent',
                      color: selected ? '#6A00C7' : '#17152B',
                      fontWeight: selected ? 700 : 500,
                      fontSize: 13.5,
                      padding: '8px 14px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{loc}</span>
                  </button>
                );
              })}
            </>
          )}

          {filteredOther.length > 0 && (
            <>
              <div style={{ ...GROUP_HEADER_STYLE, marginTop: filteredTop.length ? 4 : 0 }}>
                More Locations
              </div>
              {filteredOther.map((loc) => {
                const selected = value === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(loc)}
                    style={{
                      width: '100%',
                      border: 'none',
                      background: selected ? '#F3E8FF' : 'transparent',
                      color: selected ? '#6A00C7' : '#17152B',
                      fontWeight: selected ? 700 : 500,
                      fontSize: 13.5,
                      padding: '8px 14px',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    {loc}
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function ExperienceDropdown({
  value,
  onChange,
  placeholder = 'Experience',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  useOutsideClose(wrapRef, () => setOpen(false));

  const selectedOption = EXPERIENCE_OPTIONS.find((opt) => opt.value === String(value));
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flex: '0.95 1 125px',
        minWidth: 0,
      }}
    >
      <Briefcase size={15} style={{ color: 'var(--cp-text-muted, #686779)', flexShrink: 0 }} />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Experience"
        style={{
          border: 'none',
          outline: 'none',
          background: 'transparent',
          width: '100%',
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
          fontSize: 13.5,
          color: selectedOption ? 'var(--cp-text, #17152B)' : 'var(--cp-text-muted, #686779)',
          fontWeight: selectedOption ? 500 : 400,
          cursor: 'pointer',
          padding: 0,
          textAlign: 'left',
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayLabel}</span>
        <ChevronDown
          size={14}
          style={{
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.15s ease',
          }}
        />
      </button>

      {open && (
        <div role="listbox" aria-label="Experience years" style={MENU_STYLE}>
          {value !== '' && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              style={{
                width: '100%',
                border: 'none',
                borderBottom: '1px solid #F1F0F5',
                background: 'transparent',
                color: '#686779',
                fontSize: 12.5,
                padding: '7px 14px',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              Any Experience
            </button>
          )}
          {EXPERIENCE_OPTIONS.map((opt) => {
            const selected = String(value) === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  border: 'none',
                  background: selected ? '#F3E8FF' : 'transparent',
                  color: selected ? '#6A00C7' : '#17152B',
                  fontWeight: selected ? 700 : 500,
                  fontSize: 13.5,
                  padding: '8px 14px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{opt.label}</span>
                {opt.sub && (
                  <span style={{ color: '#686779', fontWeight: 400, fontSize: 12 }}>
                    {opt.sub}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
