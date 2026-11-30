const ReferenceCategory = require('../models/ReferenceCategory');
const { toPaise } = require('../services/auditEngine/money');

async function seedCategories() {
  console.log('[Seed] Seeding reference categories...');

  // Ranges stored in integer paise:
  // CONS: ₹300 to ₹1,500
  // DIAG: ₹200 to ₹5,000
  // MED: ₹50 to ₹3,000
  // ROOM: ₹1,000 to ₹15,000
  // PROC: ₹1,500 to ₹50,000
  const categoriesData = [
    {
      category_code: 'CONS',
      name: 'Consultation',
      description: 'General physician and specialist medical consultations',
      reference_min: toPaise(300),
      reference_max: toPaise(1500),
      unit: 'INR/visit',
      active: true,
    },
    {
      category_code: 'DIAG',
      name: 'Diagnostics',
      description: 'Pathology, blood tests, biochemistry, and radiological imaging (X-Ray, Ultrasound, CT)',
      reference_min: toPaise(200),
      reference_max: toPaise(5000),
      unit: 'INR/test',
      active: true,
    },
    {
      category_code: 'MED',
      name: 'Medication',
      description: 'Prescription pharmaceuticals, oral drugs, IV fluids, and consumable surgical items',
      reference_min: toPaise(50),
      reference_max: toPaise(3000),
      unit: 'INR/unit',
      active: true,
    },
    {
      category_code: 'ROOM',
      name: 'Room Charges',
      description: 'Standard ward, twin sharing, private deluxe, and ICU room charges',
      reference_min: toPaise(1000),
      reference_max: toPaise(15000),
      unit: 'INR/day',
      active: true,
    },
    {
      category_code: 'PROC',
      name: 'Procedure',
      description: 'Minor operations, dressings, endoscopy, anesthesia, and major surgical procedures',
      reference_min: toPaise(1500),
      reference_max: toPaise(50000),
      unit: 'INR/procedure',
      active: true,
    },
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    let item = await ReferenceCategory.findOne({ category_code: cat.category_code });
    if (!item) {
      item = await ReferenceCategory.create(cat);
      console.log(`[Seed] Created reference category: ${item.category_code} (${item.name})`);
    } else {
      Object.assign(item, cat);
      await item.save();
      console.log(`[Seed] Updated reference category: ${item.category_code} (${item.name})`);
    }
    categoryMap[cat.category_code] = item;
  }

  return categoryMap;
}

module.exports = seedCategories;
