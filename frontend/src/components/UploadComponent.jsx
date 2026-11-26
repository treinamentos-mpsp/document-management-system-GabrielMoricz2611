import { useRef, useState } from 'react';

export default function UploadComponent({ onUpload }) {
  const [file, setFile] = useState(null);
  const [owner, setOwner] = useState('');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file || uploading) return;

    setUploading(true);
    setMessage('');
    setError('');
    try {
      await onUpload(file, owner);
      setFile(null);
      setOwner('');
      fileInput.current.value = '';
      setMessage('Documento enviado com sucesso.');
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="upload-section" aria-labelledby="upload-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">ADICIONAR ARQUIVO</p>
          <h2 id="upload-title">Enviar documento</h2>
        </div>
        <span className="section-number">01</span>
      </div>
      <form className="upload-form" onSubmit={handleSubmit}>
        <div className="field file-field">
          <label htmlFor="document-file">Arquivo</label>
          <input id="document-file" ref={fileInput} type="file" required disabled={uploading} onChange={(event) => { setFile(event.target.files[0] || null); setMessage(''); setError(''); }} />
        </div>
        <div className="field owner-field">
          <label htmlFor="document-owner">Responsável <span>(opcional)</span></label>
          <input id="document-owner" type="text" placeholder="Seu nome" value={owner} disabled={uploading} onChange={(event) => setOwner(event.target.value)} />
        </div>
        <button className="primary-button" type="submit" disabled={!file || uploading}>
          {uploading ? 'Enviando...' : 'Enviar documento'}
        </button>
      </form>
      {message && <p className="feedback success" role="status">{message}</p>}
      {error && <p className="feedback error" role="alert">{error}</p>}
    </section>
  );
}