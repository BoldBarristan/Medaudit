/**
 * Decimal-safe money arithmetic utilities.
 * All monetary amounts are handled and stored as integer paise (1 INR = 100 paise).
 * IEEE 754 floating point arithmetic is NEVER used for monetary values.
 */

// Convert INR rupees (can be string or number e.g. "150.50" or 150.5) to integer paise
function toPaise(rupees) {
  if (rupees === null || rupees === undefined || rupees === '') {
    return 0;
  }
  if (typeof rupees === 'number') {
    return Math.round(rupees * 100);
  }
  const cleanStr = String(rupees).trim().replace(/,/g, '');
  const num = Number(cleanStr);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

// Convert integer paise to decimal rupees string (e.g. 15050 -> "150.50")
function paiseToRupees(paise) {
  if (paise === null || paise === undefined || isNaN(paise)) return '0.00';
  const integerPaise = Math.round(Number(paise));
  const sign = integerPaise < 0 ? '-' : '';
  const abs = Math.abs(integerPaise);
  const whole = Math.floor(abs / 100);
  const fraction = abs % 100;
  return `${sign}${whole}.${fraction < 10 ? '0' : ''}${fraction}`;
}

// Convert paise to INR currency display format with ₹ and Indian numbering (e.g. 12500000 paise -> "₹1,25,000.00")
function formatINR(paise) {
  const rupees = Number(paiseToRupees(paise));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

// Decimal-safe addition of multiple paise amounts
function addPaise(...amounts) {
  return amounts.reduce((acc, curr) => acc + (Math.round(Number(curr)) || 0), 0);
}

// Decimal-safe subtraction of paise amounts
function subtractPaise(a, b) {
  return (Math.round(Number(a)) || 0) - (Math.round(Number(b)) || 0);
}

// Calculate line item total: (quantity * unit_price) + tax_amount - discount_amount
function calculateLineTotal(quantity, unitPricePaise, taxPaise = 0, discountPaise = 0) {
  const qty = Number(quantity) || 0;
  const price = Math.round(Number(unitPricePaise)) || 0;
  const tax = Math.round(Number(taxPaise)) || 0;
  const discount = Math.round(Number(discountPaise)) || 0;

  const base = Math.round(qty * price);
  return base + tax - discount;
}

module.exports = {
  toPaise,
  paiseToRupees,
  formatINR,
  addPaise,
  subtractPaise,
  calculateLineTotal,
};
