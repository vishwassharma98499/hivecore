import React, { useState, useRef } from 'react';

/**
 * Drag-and-drop file upload component with click-to-browse fallback.
 */
const FileUpload = ({ onUpload, uploading, accept }) => {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onUpload(files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleClick = () => fileInputRef.current?.click();

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onUpload(files[0]);
      e.target.value = '';
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
      style={{
        ...styles.dropZone,
        ...(dragOver ? styles.dropZoneActive : {}),
        ...(uploading ? styles.dropZoneUploading : {}),
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        accept={accept || '.pdf,.txt,.md,.csv'}
        style={{ display: 'none' }}
      />
      {uploading ? (
        <>
          <div className="spinner" style={{ margin: '0 auto 0.5rem' }} />
          <div style={styles.dropText}>Uploading...</div>
        </>
      ) : (
        <>
          <div style={styles.dropIcon}>📄</div>
          <div style={styles.dropText}>
            Drop a file here or <span style={styles.link}>browse</span>
          </div>
          <div style={styles.dropHint}>PDF, TXT, MD, CSV — max 20 MB</div>
        </>
      )}
    </div>
  );
};

const styles = {
  dropZone: {
    border: '2px dashed #d0d0d0',
    borderRadius: '10px',
    padding: '2rem',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'border-color 0.15s, background 0.15s',
    backgroundColor: '#fafafa',
  },
  dropZoneActive: {
    borderColor: '#0078d4',
    backgroundColor: '#f0f7ff',
  },
  dropZoneUploading: {
    opacity: 0.7,
    pointerEvents: 'none',
  },
  dropIcon: {
    fontSize: '2rem',
    marginBottom: '0.5rem',
  },
  dropText: {
    fontSize: '0.9rem',
    color: '#444',
    fontWeight: '500',
  },
  dropHint: {
    fontSize: '0.78rem',
    color: '#999',
    marginTop: '0.3rem',
  },
  link: {
    color: '#0078d4',
    textDecoration: 'underline',
  },
};

export default FileUpload;
