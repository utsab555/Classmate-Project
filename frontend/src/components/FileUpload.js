import React from 'react';

// File Upload Component
export const FileUpload = ({ 
  label, 
  onChange, 
  accept = "*", 
  required = false,
  style = {} 
}) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ 
        display: 'block', 
        marginBottom: '0.5rem', 
        fontWeight: '500',
        color: '#2c3e50'
      }}>
        {label} {required && <span style={{ color: '#e74c3c' }}>*</span>}
      </label>
    )}
    <input
      type="file"
      onChange={onChange}
      accept={accept}
      required={required}
      style={{
        width: '100%',
        padding: '0.75rem',
        border: '1px solid #ddd',
        borderRadius: '4px',
        fontSize: '1rem',
        backgroundColor: 'white'
      }}
    />
  </div>
);

// Textarea Component
export const Textarea = ({ 
  label, 
  name,
  value, 
  onChange, 
  placeholder, 
  rows = 4,
  required = false,
  style = {} 
}) => (
  <div style={{ marginBottom: '1rem', ...style }}>
    {label && (
      <label style={{ 
        display: 'block', 
        marginBottom: '0.5rem', 
        fontWeight: '500',
        color: '#2c3e50'
      }}>
        {label} {required && <span style={{ color: '#e74c3c' }}>*</span>}
      </label>
    )}
    <textarea
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      required={required}
      style={{
        width: '100%',
        padding: '0.75rem',
        border: '1px solid #ddd',
        borderRadius: '4px',
        fontSize: '1rem',
        resize: 'vertical'
      }}
    />
  </div>
);