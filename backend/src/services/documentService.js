const { randomUUID } = require('node:crypto');
const repository = require('../repositories/documentRepository');

function publicDocument(document) {
  const { id, originalName, size, uploadedAt, owner } = document;
  return { id, originalName, size, uploadedAt, owner };
}

function create(file, owner) {
  const originalName = file.originalname.replace(/.*[\\/]/, '').replace(/[\x00-\x1f\x7f]/g, '') || 'documento';
  const document = {
    id: randomUUID(),
    originalName,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    owner: typeof owner === 'string' && owner.trim() ? owner.trim() : 'usuario-local',
    filePath: file.path,
  };
  repository.save(document);
  return publicDocument(document);
}

function list() {
  return repository.findAll().map(publicDocument);
}

function findById(id) {
  return repository.findById(id);
}

module.exports = { create, list, findById };