const select = (key, label, options, required = false) => ({ key, label, type: 'select', options, required });
const text = (key, label, required = false) => ({ key, label, type: 'text', options: [], required });
const number = (key, label, required = false) => ({ key, label, type: 'number', options: [], required });

export const categorySeedData = [
  {
    name: 'Cars',
    icon: 'car',
    supportsHourly: false,
    subcategories: ['Hatchback', 'Sedan', 'SUV', 'Luxury'],
    specFields: [
      select('fuelType', 'Fuel type', ['Petrol', 'Diesel', 'Electric', 'CNG', 'Hybrid'], true),
      select('transmission', 'Transmission', ['Manual', 'Automatic'], true),
      number('seats', 'Seats', true),
      number('year', 'Year of manufacture')
    ]
  },
  {
    name: 'Bikes',
    icon: 'bike',
    supportsHourly: true,
    subcategories: ['Commuter', 'Sports', 'Cruiser', 'Adventure'],
    specFields: [number('engineCc', 'Engine capacity (cc)', true), select('transmission', 'Transmission', ['Manual', 'Automatic'])]
  },
  {
    name: 'Scooters',
    icon: 'bike',
    supportsHourly: true,
    subcategories: ['Petrol', 'Electric'],
    specFields: [select('fuelType', 'Fuel type', ['Petrol', 'Electric'], true)]
  },
  {
    name: 'Bicycles',
    icon: 'bike',
    supportsHourly: true,
    subcategories: ['Road', 'Mountain', 'Electric', 'Kids'],
    specFields: [text('frameSize', 'Frame size'), number('gears', 'Number of gears')]
  },
  {
    name: 'Cameras',
    icon: 'camera',
    supportsHourly: true,
    subcategories: ['DSLR', 'Mirrorless', 'Action camera', 'Lens', 'Lighting'],
    specFields: [text('sensor', 'Sensor'), number('megapixels', 'Megapixels'), text('includedLenses', 'Included lenses')]
  },
  {
    name: 'Smartphones',
    icon: 'smartphone',
    supportsHourly: false,
    subcategories: ['Android', 'iPhone'],
    specFields: [number('storageGb', 'Storage (GB)', true), number('ramGb', 'RAM (GB)')]
  },
  {
    name: 'Laptops',
    icon: 'laptop',
    supportsHourly: false,
    subcategories: ['Ultrabook', 'Gaming', 'Workstation'],
    specFields: [text('processor', 'Processor', true), number('ramGb', 'RAM (GB)', true), number('storageGb', 'Storage (GB)')]
  },
  {
    name: 'Tablets',
    icon: 'tablet',
    supportsHourly: false,
    subcategories: ['Android', 'iPad'],
    specFields: [number('storageGb', 'Storage (GB)'), number('screenInches', 'Screen size (inches)')]
  },
  {
    name: 'Furniture',
    icon: 'sofa',
    supportsHourly: false,
    subcategories: ['Sofa', 'Bed', 'Table', 'Chair', 'Storage'],
    specFields: [text('material', 'Material'), text('dimensions', 'Dimensions')]
  },
  {
    name: 'Home appliances',
    icon: 'refrigerator',
    supportsHourly: false,
    subcategories: ['Refrigerator', 'Washing machine', 'Air conditioner', 'Microwave', 'Other'],
    specFields: [text('powerRating', 'Power rating'), text('capacity', 'Capacity')]
  },
  {
    name: 'Power tools',
    icon: 'drill',
    supportsHourly: true,
    subcategories: ['Drill', 'Saw', 'Grinder', 'Sander'],
    specFields: [text('powerRating', 'Power rating'), select('powerSource', 'Power source', ['Corded', 'Battery'])]
  },
  {
    name: 'Construction equipment',
    icon: 'hammer',
    supportsHourly: true,
    subcategories: ['Scaffolding', 'Mixer', 'Compactor', 'Generator', 'Other'],
    specFields: [text('capacity', 'Capacity or rating')]
  },
  {
    name: 'Sports equipment',
    icon: 'dumbbell',
    supportsHourly: true,
    subcategories: ['Cricket', 'Football', 'Badminton', 'Fitness', 'Water sports', 'Other'],
    specFields: []
  },
  {
    name: 'Camping equipment',
    icon: 'tent',
    supportsHourly: false,
    subcategories: ['Tent', 'Sleeping bag', 'Backpack', 'Stove', 'Other'],
    specFields: [number('capacityPeople', 'Capacity (people)')]
  },
  {
    name: 'Musical instruments',
    icon: 'guitar',
    supportsHourly: true,
    subcategories: ['Guitar', 'Keyboard', 'Drums', 'Audio gear', 'Other'],
    specFields: []
  },
  {
    name: 'Event equipment',
    icon: 'party-popper',
    supportsHourly: true,
    subcategories: ['Sound system', 'Lighting', 'Projector', 'Tables and chairs', 'Other'],
    specFields: []
  },
  {
    name: 'Other permitted products',
    icon: 'package',
    supportsHourly: false,
    subcategories: [],
    specFields: []
  }
];
