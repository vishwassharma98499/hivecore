import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isDemoMode, demoService } from '../services/demoService';
import api from '../services/api';
import FileUpload from '../components/FileUpload';

const Documents = () => {
  const { isAuthenticated, loading, activeWorkspace } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDocuments = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const data = isDemoMode
        ? await demoService.listDocuments()
        : await api.listDocuments(activeWorkspace.id);
      setDocuments(data.documents || []);
    } catch (err) {
      setError('Failed to load documents');
    }
  }, [activeWorkspace]);

  useEffect(() => {
    if (isAuthenticated && activeWorkspace) loadDocuments();
  }, [isAuthenticated, activeWorkspace, loadDocuments]);

  const handleUpload = async (file) => {
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      if (isDemoMode) {
        await demoService.uploadDocument(file);
      } else {
        await api.uploadDocument(activeWorkspace.id, file);
      }
      setSuccess(`"${file.name}" uploaded and processed successfully.`);
      await loadDocuments();
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId, filename) => {
    if (!window.confirm(`Delete "${filename}"? This will also remove its embeddings.`)) return;
    try {
      if (isDemoMode) {
        await demoService.deleteDocument(docId);
      } else {
        await api.deleteDocument(docId);
      }
      await loadDocuments();
    } catch (err) {
      setError(err.message || 'Delete failed');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (iso) => {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  if (loading) return <div style={styles.loading}><div className="spinner" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div>
      <div className="page-header">
        <h1>Documents</h1>
        <span style={styles.count}>{documents.length} document{documents.length !== 1 ? 's' : ''}</span>
      </div>

      {error && <div style={styles.alert}>{error}</div>}
      {success && <div style={styles.alertSuccess}>{success}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <FileUpload onUpload={handleUpload} uploading={uploading} />
      </div>

      {documents.length === 0 ? (
        <div style={styles.empty} className="card">
          <div style={styles.emptyIcon}>📂</div>
          <p style={styles.emptyText}>No documents yet</p>
          <p style={styles.emptyHint}>Upload PDFs, text files, or markdown to build your knowledge base.</p>
        </div>
      ) : (
        <div style={styles.docList}>
          {documents.map(doc => (
            <div key={doc.id} className="card" style={styles.docItem}>
              <div style={styles.docInfo}>
                <div style={styles.docIcon}>
                  {doc.content_type === 'application/pdf' ? '📕' : '📄'}
                </div>
                <div style={styles.docMeta}>
                  <div style={styles.docName}>{doc.filename}</div>
                  <div style={styles.docDetails}>
                    {formatSize(doc.size_bytes)} · {doc.chunk_count} chunk{doc.chunk_count !== 1 ? 's' : ''} · {formatDate(doc.uploaded_at)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleDelete(doc.id, doc.filename)}
                className="btn btn-danger btn-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const styles = {
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '60vh',
  },
  count: {
    fontSize: '0.88rem',
    color: '#666',
    fontWeight: '500',
  },
  alert: {
    padding: '0.6rem 1rem',
    backgroundColor: '#fde8e8',
    color: '#d13438',
    borderRadius: '6px',
    marginBottom: '1rem',
    fontSize: '0.88rem',
  },
  alertSuccess: {
    padding: '0.6rem 1rem',
    backgroundColor: '#e6f9ed',
    color: '#107c41',
    borderRadius: '6px',
    marginBottom: '1rem',
    fontSize: '0.88rem',
  },
  empty: {
    textAlign: 'center',
    padding: '3rem 1.5rem',
  },
  emptyIcon: {
    fontSize: '2.5rem',
    marginBottom: '0.5rem',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: '1.05rem',
    fontWeight: '600',
    color: '#444',
    margin: '0 0 0.3rem',
  },
  emptyHint: {
    fontSize: '0.85rem',
    color: '#999',
  },
  docList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  docItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.8rem 1.2rem',
  },
  docInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.8rem',
    minWidth: 0,
  },
  docIcon: {
    fontSize: '1.5rem',
    flexShrink: 0,
  },
  docMeta: {
    minWidth: 0,
  },
  docName: {
    fontSize: '0.92rem',
    fontWeight: '600',
    color: '#1a1a2e',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  docDetails: {
    fontSize: '0.78rem',
    color: '#888',
    marginTop: '0.15rem',
  },
};

export default Documents;
