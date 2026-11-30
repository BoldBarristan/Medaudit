/**
 * OCR / Bill Data Extraction Service
 * Per SRS Assumption A3: OCR/extraction is a replaceable module; manual entry/correction remains available.
 * Currently returns null to gracefully trigger manual entry in the UI.
 * Can be augmented with Tesseract.js behind this interface.
 */

/**
 * Extracts structured bill header and line items from an uploaded image or PDF document.
 * @param {Object} file - Multer file object or file buffer
 * @returns {Promise<Object|null>} Extracted normalized data or null if manual entry required
 */
async function extractBillData(file) {
  // In initial MVP, return null so that the client UI prompts the user to review/enter fields manually
  return null;
}

module.exports = {
  extractBillData,
};
