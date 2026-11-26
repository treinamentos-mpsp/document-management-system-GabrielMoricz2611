const express = require('express');
const multer = require('multer');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const controller = require('../controllers/documentController');

const router = express.Router();
const storageDirectory = path.resolve(process.env.DMS_STORAGE_DIR || path.join(__dirname, '../../storage'));
const configuredLimit = Number(process.env.DMS_UPLOAD_MAX_BYTES);
const uploadLimit = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 10 * 1024 * 1024;
const upload = multer({
  defParamCharset: 'utf8',
  storage: multer.diskStorage({
    destination(req, file, callback) {
      fs.mkdir(storageDirectory, { recursive: true }, (error) => callback(error, storageDirectory));
    },
    filename(req, file, callback) {
      callback(null, randomUUID());
    },
  }),
  limits: { fileSize: uploadLimit },
}).single('file');

router.post('/upload', (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return controller.sendError(res, 413, 'FILE_TOO_LARGE', 'O arquivo excede o limite permitido.');
      }
      return controller.sendError(res, 400, 'INVALID_UPLOAD', 'Envio de arquivo inválido.');
    }
    if (error.message === 'Unexpected end of form' || error.message === 'Multipart: Boundary not found' || error.message === 'Malformed part header') {
      return controller.sendError(res, 400, 'INVALID_UPLOAD', 'Envio de arquivo inválido.');
    }
    console.error('Falha ao gravar arquivo:', error);
    return controller.sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível armazenar o arquivo.');
  });
}, controller.upload);
router.get('/documents', controller.list);
router.get('/documents/:id/download', controller.download);

module.exports = router;