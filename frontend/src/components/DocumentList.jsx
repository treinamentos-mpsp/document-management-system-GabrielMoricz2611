import DownloadButton from './DownloadButton';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

export default function DocumentList({ documents, loading, error, onRetry }) {
  return (
    <section className="documents-section" aria-labelledby="documents-title">
      <div className="section-heading list-heading">
        <div>
          <p className="eyebrow">ARQUIVOS DISPONÍVEIS</p>
          <h2 id="documents-title">Sua biblioteca</h2>
        </div>
        <span className="section-number">02</span>
      </div>
      {loading && <p className="empty-state" role="status">Carregando documentos...</p>}
      {error && (
        <div className="list-error" role="alert">
          <span>{error}</span>
          <button type="button" className="text-button" onClick={onRetry}>Tentar novamente</button>
        </div>
      )}
      {!loading && !error && documents.length === 0 && (
        <div className="empty-state"><strong>Nenhum documento ainda.</strong><span>Os arquivos enviados aparecerão aqui.</span></div>
      )}
      {documents.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Responsável</th><th>Data de envio</th><th>Tamanho</th><th><span className="visually-hidden">Download</span></th></tr></thead>
            <tbody>
              {documents.map((document) => (
                <tr key={document.id}>
                  <td className="document-name">{document.originalName}</td>
                  <td>{document.owner}</td>
                  <td>{new Date(document.uploadedAt).toLocaleDateString('pt-BR')}</td>
                  <td>{formatSize(document.size)}</td>
                  <td><DownloadButton document={document} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}