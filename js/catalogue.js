/* Everything about the shop that is data rather than behaviour:
   the product, its options, delivery, promotions and limits. All prices are KES, VAT included. */
window.Unda = window.Unda || {};

Unda.catalogue = {
  product: { id: 'framework-13', name: 'Framework Laptop 13', basePrice: 129995 },

  brands: { amd: { name: 'AMD', upgrade: 'Ryzen AI 7 or 9' }, intel: { name: 'Intel', upgrade: 'Core Ultra 7' } },

  // `sticks` is how many memory sticks make up that size.
  // `tier` lets the two brands share the same rules.
  options: {
    cpu: {
      label: 'Processor',
      choices: [
        { id: 'u5', brand: 'amd', tier: 5, name: 'Ryzen AI 5', note: 'AMD 340, for coursework and office work', price: 0, stock: 12 },
        { id: 'u7', brand: 'amd', tier: 7, name: 'Ryzen AI 7', note: 'AMD 350, for programming and photo editing', price: 28000, stock: 7 },
        { id: 'u9', brand: 'amd', tier: 9, name: 'Ryzen AI 9', note: 'AMD HX 370, for video, 3D and virtual machines', price: 62000, stock: 3 },
        { id: 'i5', brand: 'intel', tier: 5, name: 'Core Ultra 5 125H', note: 'For coursework and office work', price: 0, stock: 8 },
        { id: 'i7', brand: 'intel', tier: 7, name: 'Core Ultra 7 155H', note: 'For programming and photo editing', price: 24000, stock: 5 },
        { id: 'i7x', brand: 'intel', tier: 9, name: 'Core Ultra 7 165H', note: 'For video, 3D and virtual machines', price: 48000, stock: 2 }
      ]
    },
    ram: {
      label: 'Memory (RAM)',
      choices: [
        { id: '8', name: '8 GB', sticks: 1, note: '1 × 8 GB stick', price: 0 },
        { id: '16', name: '16 GB', sticks: 2, note: '2 × 8 GB sticks', price: 9500 },
        { id: '32', name: '32 GB', sticks: 2, note: '2 × 16 GB sticks', price: 24000 },
        { id: '64', name: '64 GB', sticks: 2, note: '2 × 32 GB sticks', price: 58000 }
      ]
    },
    ssd: {
      label: 'Storage',
      choices: [
        { id: '256', name: '256 GB', price: 0 },
        { id: '512', name: '512 GB', price: 6500 },
        { id: '1000', name: '1 TB', price: 15000 },
        { id: '2000', name: '2 TB', price: 34000 }
      ]
    }
  },

  // Extended warranty is a share of the configured price, so dearer parts cost more to cover.
  warranties: [
    { id: '1', name: '1 year', note: 'Standard cover', rate: 0 },
    { id: '2', name: '2 years', note: 'Adds one year', rate: 0.06 },
    { id: '3', name: '3 years', note: 'Adds two years', rate: 0.10 }
  ],

  defaults: { cpu: 'u5', ram: '16', ssd: '512', warranty: '1' },

  vatRate: 0.16,
  freeDeliveryOver: 200000,
  mpesaLimit: 250000,
  cashOnDeliveryLimit: 200000,

  promos: {
    KARIBU10: { type: 'percent', value: 10, text: '10% off the laptops in your cart' },
    FUNDI5000: { type: 'fixed', value: 5000, over: 160000, text: 'KES 5,000 off orders over KES 160,000' },
    TUMABURE: { type: 'delivery', over: 160000, text: 'Free standard or express delivery on orders over KES 160,000' },
    JAMHURI: { type: 'percent', value: 12, ends: '2026-12-12', text: '12% off for Jamhuri Day' }
  },

  delivery: {
    standard: { name: 'Standard delivery', fees: { 1: 350, 2: 550, 3: 850, 4: 1400 }, days: { 1: 2, 2: 3, 3: 4, 4: 6 } },
    // No express service to zone 4.
    express: { name: 'Express delivery', fees: { 1: 800, 2: 1200, 3: 1900 }, days: { 1: 1, 2: 1, 3: 2 }, cutoffHour: 14 },
    pickup: { name: 'Pick up yourself', days: 1 }
  },

  pickupPoints: [
    { id: 'nairobi', name: 'Nairobi, Moi Avenue', hours: 'Monday to Saturday, 9:00 am to 6:00 pm' },
    { id: 'mombasa', name: 'Mombasa, Nyali Road', hours: 'Monday to Saturday, 9:00 am to 5:00 pm' },
    { id: 'kisumu', name: 'Kisumu, Oginga Odinga Street', hours: 'Monday to Friday, 9:00 am to 5:00 pm' }
  ],

  // Practice cards. The shop never asks for a real card number.
  testCards: [
    { id: 'ok', name: 'Test card ending 4242', note: 'Payment goes through', result: 'success' },
    { id: 'funds', name: 'Test card ending 9995', note: 'Fails, not enough money', result: 'Your bank declined the payment because the card does not have enough money. Nothing was charged.' },
    { id: 'expired', name: 'Test card ending 0069', note: 'Fails, card expired', result: 'This card has expired. Nothing was charged.' }
  ],

  // County: [delivery zone, towns suggested in the form]
  counties: {
    'Baringo': [3, 'Kabarnet', 'Eldama Ravine'], 'Bomet': [3, 'Bomet', 'Sotik'], 'Bungoma': [3, 'Bungoma', 'Webuye', 'Kimilili'],
    'Busia': [3, 'Busia', 'Malaba'], 'Elgeyo Marakwet': [3, 'Iten', 'Kapsowar'], 'Embu': [3, 'Embu', 'Runyenjes'],
    'Garissa': [4, 'Garissa', 'Dadaab'], 'Homa Bay': [3, 'Homa Bay', 'Oyugis', 'Mbita'], 'Isiolo': [4, 'Isiolo', 'Merti'],
    'Kajiado': [2, 'Ngong', 'Ongata Rongai', 'Kitengela', 'Kajiado'], 'Kakamega': [3, 'Kakamega', 'Mumias', 'Malava'],
    'Kericho': [3, 'Kericho', 'Litein'], 'Kiambu': [2, 'Thika', 'Ruiru', 'Kiambu', 'Kikuyu', 'Juja', 'Limuru'],
    'Kilifi': [3, 'Kilifi', 'Malindi', 'Mtwapa', 'Watamu'], 'Kirinyaga': [3, 'Kerugoya', 'Kutus', 'Mwea'],
    'Kisii': [3, 'Kisii', 'Ogembo'], 'Kisumu': [3, 'Kisumu', 'Maseno', 'Ahero'], 'Kitui': [3, 'Kitui', 'Mwingi'],
    'Kwale': [3, 'Ukunda', 'Kwale', 'Msambweni'], 'Laikipia': [3, 'Nanyuki', 'Nyahururu', 'Rumuruti'], 'Lamu': [4, 'Lamu', 'Mpeketoni'],
    'Machakos': [2, 'Machakos', 'Athi River', 'Syokimau', 'Kangundo'], 'Makueni': [3, 'Wote', 'Emali', 'Makindu'],
    'Mandera': [4, 'Mandera', 'Elwak'], 'Marsabit': [4, 'Marsabit', 'Moyale'], 'Meru': [3, 'Meru', 'Maua', 'Nkubu'],
    'Migori': [3, 'Migori', 'Rongo', 'Awendo'], 'Mombasa': [3, 'Mombasa', 'Nyali', 'Likoni', 'Changamwe'],
    "Murang'a": [2, "Murang'a", 'Kenol', 'Kangema'], 'Nairobi': [1, 'Nairobi CBD', 'Westlands', 'Karen', 'Embakasi', 'Kasarani', 'Langata'],
    'Nakuru': [3, 'Nakuru', 'Naivasha', 'Gilgil', 'Molo'], 'Nandi': [3, 'Kapsabet', 'Nandi Hills'], 'Narok': [3, 'Narok', 'Kilgoris'],
    'Nyamira': [3, 'Nyamira', 'Keroka'], 'Nyandarua': [3, 'Ol Kalou', 'Engineer'], 'Nyeri': [3, 'Nyeri', 'Karatina', 'Othaya'],
    'Samburu': [4, 'Maralal', 'Wamba'], 'Siaya': [3, 'Siaya', 'Bondo', 'Ugunja'], 'Taita Taveta': [3, 'Voi', 'Taveta', 'Wundanyi'],
    'Tana River': [4, 'Hola', 'Garsen'], 'Tharaka Nithi': [3, 'Chuka', 'Marimanti'], 'Trans Nzoia': [3, 'Kitale', 'Endebess'],
    'Turkana': [4, 'Lodwar', 'Kakuma', 'Lokichar'], 'Uasin Gishu': [3, 'Eldoret', 'Turbo', 'Burnt Forest'],
    'Vihiga': [3, 'Mbale', 'Luanda', 'Chavakali'], 'Wajir': [4, 'Wajir', 'Habaswein'], 'West Pokot': [4, 'Kapenguria', 'Makutano']
  },

  // Month-day public holidays, plus the movable Easter dates.
  holidays: ['01-01', '05-01', '06-01', '10-10', '10-20', '12-12', '12-25', '12-26', '2027-03-26', '2027-03-29']
};
