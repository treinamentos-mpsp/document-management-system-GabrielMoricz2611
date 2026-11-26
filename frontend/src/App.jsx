import { useEffect, useState } from 'react';
import UploadComponent from './components/UploadComponent';
import DocumentList from './components/DocumentList';
import { listDocuments, uploadDocument } from './services/documentApi';
import './App.css';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  async function refreshDocuments() {
    const existingIds = new Set(documents.map((document) => document.id));
    setLoading(true);
    setListError('');
    try {
      const receivedDocuments = await listDocuments();
      setDocuments((currentDocuments) => [
        ...receivedDocuments,
        ...currentDocuments.filter((document) => !existingIds.has(document.id) && !receivedDocuments.some((received) => received.id === document.id)),
      ]);
    } catch (error) {
      setListError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshDocuments();
  }, []);

  async function handleUpload(file, owner) {
    const document = await uploadDocument(file, owner);
    setDocuments((currentDocuments) => (
      currentDocuments.some((item) => item.id === document.id)
        ? currentDocuments
        : [...currentDocuments, document]
    ));
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <div className="brand-mark" aria-hidden="true">D</div>
          <div>
            <span className="brand-name">DMS</span>
            <span className="brand-description">Gestão de documentos</span>
          </div>
          <span className="header-label">ÁREA DE TRABALHO</span>
        </div>
      </header>

      <main className="workspace">
        <div className="page-heading">
          <div>
            <p className="eyebrow">BIBLIOTECA</p>
            <h1>Documentos</h1>
            <p className="page-description">Seus arquivos em um só lugar.</p>
          </div>
          <span className="document-count">{documents.length} {documents.length === 1 ? 'documento' : 'documentos'}</span>
        </div>

        <UploadComponent onUpload={handleUpload} />
        <DocumentList documents={documents} loading={loading} error={listError} onRetry={refreshDocuments} />
      </main>
    </div>
  );
}
