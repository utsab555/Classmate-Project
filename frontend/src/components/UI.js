import React from 'react';

const colors = {
  primary: '#1a73e8',
  primaryDark: '#1557b0',
  success: '#1e8449',
  danger: '#c0392b',
  warning: '#d68910',
  secondary: '#5d6d7e',
  bg: '#f4f6f9',
  white: '#ffffff',
  border: '#dde1e7',
  textPrimary: '#1a202c',
  textSecondary: '#4a5568',
  textMuted: '#718096',
  headerBg: '#1a202c',
  sideAccent: '#1a73e8'
};

export const Layout = ({ children, title }) => (
  <div style={{ minHeight: '100vh', backgroundColor: colors.bg, fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
    <header style={{
      backgroundColor: colors.headerBg,
      color: 'white',
      padding: '0 2rem',
      height: '60px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{
          width: '32px', height: '32px',
          backgroundColor: colors.primary,
          borderRadius: '6px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: '700', fontSize: '1rem', color: 'white'
        }}>C</div>
        <div>
          <span style={{ fontWeight: '700', fontSize: '1rem', letterSpacing: '0.3px' }}>ClassMate</span>
          <span style={{ color: '#a0aec0', fontSize: '0.8rem', marginLeft: '0.75rem' }}>{title}</span>
        </div>
      </div>
    </header>
    <main style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      {children}
    </main>
  </div>
);

export const Card = ({ children, title, style = {} }) => (
  <div style={{
    backgroundColor: colors.white,
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
    marginBottom: '1.25rem',
    border: `1px solid ${colors.border}`,
    ...style
  }}>
    {title && (
      <div style={{
        marginBottom: '1.25rem',
        paddingBottom: '0.75rem',
        borderBottom: `1px solid ${colors.border}`
      }}>
        <h3 style={{ margin: 0, color: colors.textPrimary, fontSize: '1rem', fontWeight: '600', letterSpacing: '0.2px' }}>{title}</h3>
      </div>
    )}
    {children}
  </div>
);

export const Button = ({ children, onClick, type = 'button', variant = 'primary', disabled = false, style = {} }) => {
  const variants = {
    primary:   { backgroundColor: colors.primary,   color: 'white', border: 'none' },
    success:   { backgroundColor: colors.success,   color: 'white', border: 'none' },
    danger:    { backgroundColor: colors.danger,    color: 'white', border: 'none' },
    secondary: { backgroundColor: 'transparent', color: colors.textSecondary, border: `1px solid ${colors.border}` },
    warning:   { backgroundColor: colors.warning,   color: 'white', border: 'none' },
    outline:   { backgroundColor: 'transparent', color: colors.primary, border: `1px solid ${colors.primary}` }
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '0.5rem 1.25rem',
        borderRadius: '6px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: '0.875rem',
        fontWeight: '500',
        transition: 'all 0.15s ease',
        opacity: disabled ? 0.6 : 1,
        letterSpacing: '0.2px',
        ...variants[variant],
        ...style
      }}
    >
      {children}
    </button>
  );
};

export const Input = ({ label, type = 'text', name, value, onChange, placeholder, required = false, min, max, style = {} }) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', fontSize: '0.875rem', color: colors.textSecondary }}>
        {label} {required && <span style={{ color: colors.danger }}>*</span>}
      </label>
    )}
    <input
      type={type} name={name} value={value} onChange={onChange}
      placeholder={placeholder} required={required} min={min} max={max}
      style={{
        width: '100%', padding: '0.6rem 0.75rem',
        border: `1px solid ${colors.border}`, borderRadius: '6px',
        fontSize: '0.9rem', color: colors.textPrimary,
        backgroundColor: colors.white, outline: 'none',
        transition: 'border-color 0.15s',
        boxSizing: 'border-box'
      }}
    />
  </div>
);

export const Textarea = ({ label, name, value, onChange, placeholder, rows = 4, required = false, style = {} }) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', fontSize: '0.875rem', color: colors.textSecondary }}>
        {label} {required && <span style={{ color: colors.danger }}>*</span>}
      </label>
    )}
    <textarea
      name={name} value={value} onChange={onChange}
      placeholder={placeholder} rows={rows} required={required}
      style={{
        width: '100%', padding: '0.6rem 0.75rem',
        border: `1px solid ${colors.border}`, borderRadius: '6px',
        fontSize: '0.9rem', color: colors.textPrimary,
        resize: 'vertical', outline: 'none', boxSizing: 'border-box'
      }}
    />
  </div>
);

export const FileUpload = ({ label, onChange, accept = '*', required = false, style = {} }) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', fontSize: '0.875rem', color: colors.textSecondary }}>
        {label} {required && <span style={{ color: colors.danger }}>*</span>}
      </label>
    )}
    <input
      type="file" onChange={onChange} accept={accept} required={required}
      style={{
        width: '100%', padding: '0.6rem 0.75rem',
        border: `1px solid ${colors.border}`, borderRadius: '6px',
        fontSize: '0.875rem', backgroundColor: colors.white, boxSizing: 'border-box'
      }}
    />
  </div>
);

export const Select = ({ label, name, value, onChange, options = [], placeholder = 'Select an option', required = false, disabled = false, style = {} }) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', fontSize: '0.875rem', color: colors.textSecondary }}>
        {label} {required && <span style={{ color: colors.danger }}>*</span>}
      </label>
    )}
    <select
      name={name} value={value} onChange={onChange}
      required={required} disabled={disabled}
      style={{
        width: '100%', padding: '0.6rem 0.75rem',
        border: `1px solid ${colors.border}`, borderRadius: '6px',
        fontSize: '0.9rem', color: colors.textPrimary,
        backgroundColor: disabled ? '#f7f8fa' : colors.white,
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: 'none', boxSizing: 'border-box'
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  </div>
);

export const Table = ({ headers, data, renderRow }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
      <thead>
        <tr style={{ backgroundColor: '#f7f8fa' }}>
          {headers.map((header, index) => (
            <th key={index} style={{
              padding: '0.75rem 1rem', textAlign: 'left',
              borderBottom: `2px solid ${colors.border}`,
              fontWeight: '600', color: colors.textSecondary,
              fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px'
            }}>
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.length === 0 ? (
          <tr>
            <td colSpan={headers.length} style={{ padding: '2rem', textAlign: 'center', color: colors.textMuted, fontStyle: 'italic' }}>
              No records found
            </td>
          </tr>
        ) : (
          data.map((item, index) => (
            <tr key={index} style={{ borderBottom: `1px solid ${colors.border}`, transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f9fafb'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              {renderRow(item, index)}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export const Loading = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '3rem', flexDirection: 'column', gap: '1rem' }}>
    <div style={{
      width: '36px', height: '36px',
      border: `3px solid ${colors.border}`,
      borderTop: `3px solid ${colors.primary}`,
      borderRadius: '50%', animation: 'spin 0.8s linear infinite'
    }} />
    <span style={{ color: colors.textMuted, fontSize: '0.875rem' }}>Loading...</span>
    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
  </div>
);

export const Badge = ({ children, variant = 'default' }) => {
  const variants = {
    default:  { bg: '#edf2f7', color: colors.textSecondary },
    success:  { bg: '#c6f6d5', color: '#276749' },
    danger:   { bg: '#fed7d7', color: '#9b2c2c' },
    warning:  { bg: '#fefcbf', color: '#744210' },
    primary:  { bg: '#bee3f8', color: '#2a69ac' },
    info:     { bg: '#e9d8fd', color: '#553c9a' }
  };
  const v = variants[variant] || variants.default;
  return (
    <span style={{
      padding: '0.2rem 0.6rem', borderRadius: '4px',
      fontSize: '0.75rem', fontWeight: '600',
      backgroundColor: v.bg, color: v.color,
      display: 'inline-block', letterSpacing: '0.3px'
    }}>
      {children}
    </span>
  );
};

export const StatCard = ({ label, value, accent = colors.primary }) => (
  <div style={{
    backgroundColor: colors.white, borderRadius: '8px', padding: '1.25rem 1.5rem',
    border: `1px solid ${colors.border}`, borderLeft: `4px solid ${accent}`,
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
  }}>
    <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.8rem', fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
    <p style={{ margin: 0, fontSize: '1.75rem', fontWeight: '700', color: colors.textPrimary }}>{value}</p>
  </div>
);

export const Alert = ({ type = 'info', message, onClose }) => {
  const variants = {
    success: { bg: '#f0fff4', border: '#9ae6b4', color: '#276749' },
    error:   { bg: '#fff5f5', border: '#feb2b2', color: '#9b2c2c' },
    warning: { bg: '#fffaf0', border: '#fbd38d', color: '#744210' },
    info:    { bg: '#ebf8ff', border: '#90cdf4', color: '#2a69ac' }
  };
  const v = variants[type] || variants.info;
  return (
    <div style={{
      padding: '0.75rem 1rem', marginBottom: '1rem',
      backgroundColor: v.bg, border: `1px solid ${v.border}`,
      borderRadius: '6px', color: v.color, fontSize: '0.875rem',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center'
    }}>
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: v.color, fontSize: '1.1rem', padding: '0 0.25rem' }}></button>
      )}
    </div>
  );
};

export const Toast = ({ type = 'success', message, onClose, duration = 3000 }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const variants = {
    success: { bg: colors.success, icon: '' },
    error:   { bg: colors.danger,  icon: '' },
    warning: { bg: colors.warning, icon: '!' },
    info:    { bg: colors.primary, icon: 'i' }
  };
  const v = variants[type] || variants.info;

  return (
    <div style={{
      position: 'fixed', bottom: '24px', right: '24px',
      backgroundColor: v.bg, color: 'white',
      padding: '0.875rem 1.25rem', borderRadius: '8px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
      zIndex: 9999, minWidth: '280px', maxWidth: '400px',
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      animation: 'toastIn 0.25s ease-out'
    }}>
      <span style={{
        width: '20px', height: '20px', borderRadius: '50%',
        backgroundColor: 'rgba(255,255,255,0.25)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.75rem', fontWeight: '700', flexShrink: 0
      }}>{v.icon}</span>
      <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: '500' }}>{message}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', fontSize: '1.1rem', padding: 0 }}></button>
      <style>{`@keyframes toastIn { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
    </div>
  );
};
