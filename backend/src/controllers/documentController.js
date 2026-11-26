const fs = require('node:fs');
const service = require('../services/documentService');

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function upload(req, res) {
  if (!req.file) {
    return sendError(res, 400, 'FILE_REQUIRED', 'Envie um arquivo no campo file.');
  }

  try {
    return res.status(201).json(service.create(req.file, req.body.owner));
  } catch (error) {
    fs.unlink(req.file.path, (cleanupError) => {
      if (cleanupError) console.error('Falha ao remover arquivo após erro:', cleanupError);
    });
    console.error('Falha ao registrar documento:', error);
    return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível registrar o documento.');
  }
}

function list(req, res) {
  try {
    return res.json({ documents: service.list() });
  } catch (error) {
    console.error('Falha ao listar documentos:', error);
    return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar os documentos.');
  }
}

function download(req, res) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) {
    return sendError(res, 400, 'INVALID_ID', 'Identificador de documento inválido.');
  }

  const document = service.findById(req.params.id);
  if (!document) {
    return sendError(res, 404, 'DOCUMENT_NOT_FOUND', 'Documento não encontrado.');
  }

  return res.download(document.filePath, document.originalName, (error) => {
    if (!error) return;
    if (res.headersSent) return res.destroy(error);
    if (error.code === 'ENOENT') {
      return sendError(res, 404, 'DOCUMENT_NOT_FOUND', 'Documento não encontrado.');
    }
    console.error('Falha ao baixar documento:', error);
    return sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível baixar o documento.');
  });
}

module.exports = { upload, list, download, sendError };