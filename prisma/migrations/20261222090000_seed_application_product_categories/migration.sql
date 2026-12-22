BEGIN;

INSERT INTO "Category" (
  "id",
  "name",
  "slug",
  "scope",
  "description",
  "displayOrder",
  "isVisible",
  "createdAt",
  "updatedAt"
)
VALUES
  (
    'app_seed_' || md5('education'),
    'Education',
    'education',
    'APPLICATION_PRODUCT',
    'Education and learning applications.',
    1,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('business'),
    'Business',
    'business',
    'APPLICATION_PRODUCT',
    'Business and professional applications.',
    2,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('productivity'),
    'Productivity',
    'productivity',
    'APPLICATION_PRODUCT',
    'Productivity and task management applications.',
    3,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('tools'),
    'Tools',
    'tools',
    'APPLICATION_PRODUCT',
    'General utility and tool applications.',
    4,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('photography'),
    'Photography',
    'photography',
    'APPLICATION_PRODUCT',
    'Photography applications.',
    5,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('photo-editing'),
    'Photo Editing',
    'photo-editing',
    'APPLICATION_PRODUCT',
    'Photo editing and image enhancement applications.',
    6,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('video-players-editors'),
    'Video Players & Editors',
    'video-players-editors',
    'APPLICATION_PRODUCT',
    'Video playback and editing applications.',
    7,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('music-audio'),
    'Music & Audio',
    'music-audio',
    'APPLICATION_PRODUCT',
    'Music, audio and sound applications.',
    8,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('entertainment'),
    'Entertainment',
    'entertainment',
    'APPLICATION_PRODUCT',
    'Entertainment applications.',
    9,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('communication'),
    'Communication',
    'communication',
    'APPLICATION_PRODUCT',
    'Communication and messaging applications.',
    10,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('social'),
    'Social',
    'social',
    'APPLICATION_PRODUCT',
    'Social networking applications.',
    11,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('shopping'),
    'Shopping',
    'shopping',
    'APPLICATION_PRODUCT',
    'Shopping and commerce applications.',
    12,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('food-drink'),
    'Food & Drink',
    'food-drink',
    'APPLICATION_PRODUCT',
    'Food, restaurant and beverage applications.',
    13,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('books-reference'),
    'Books & Reference',
    'books-reference',
    'APPLICATION_PRODUCT',
    'Books, reading and reference applications.',
    14,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('art-design'),
    'Art & Design',
    'art-design',
    'APPLICATION_PRODUCT',
    'Art, drawing and design applications.',
    15,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('sports'),
    'Sports',
    'sports',
    'APPLICATION_PRODUCT',
    'Sports and fitness-related applications.',
    16,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('weather'),
    'Weather',
    'weather',
    'APPLICATION_PRODUCT',
    'Weather and climate applications.',
    17,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('security-privacy'),
    'Security & Privacy',
    'security-privacy',
    'APPLICATION_PRODUCT',
    'Security and privacy applications.',
    18,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('web-browsers'),
    'Web Browsers',
    'web-browsers',
    'APPLICATION_PRODUCT',
    'Web browsing applications.',
    19,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('file-management'),
    'File Management',
    'file-management',
    'APPLICATION_PRODUCT',
    'File manager and storage utility applications.',
    20,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('pdf-document'),
    'PDF & Document',
    'pdf-document',
    'APPLICATION_PRODUCT',
    'PDF readers and document applications.',
    21,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('keyboard-fonts'),
    'Keyboard & Fonts',
    'keyboard-fonts',
    'APPLICATION_PRODUCT',
    'Keyboard, typing and font applications.',
    22,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('calculator-converter'),
    'Calculator & Converter',
    'calculator-converter',
    'APPLICATION_PRODUCT',
    'Calculator and unit conversion applications.',
    23,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('screen-recorder'),
    'Screen Recorder',
    'screen-recorder',
    'APPLICATION_PRODUCT',
    'Screen recording applications.',
    24,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('launcher-widgets'),
    'Launcher & Widgets',
    'launcher-widgets',
    'APPLICATION_PRODUCT',
    'Launcher, home screen and widget applications.',
    25,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('maps-navigation'),
    'Maps & Navigation',
    'maps-navigation',
    'APPLICATION_PRODUCT',
    'Maps, directions and navigation applications.',
    26,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('medical'),
    'Medical',
    'medical',
    'APPLICATION_PRODUCT',
    'Medical and healthcare applications.',
    27,
    true,
    NOW(),
    NOW()
  ),
  (
    'app_seed_' || md5('mobile-control'),
    'Mobile Control',
    'mobile-control',
    'APPLICATION_PRODUCT',
    'Mobile device control and management applications.',
    28,
    true,
    NOW(),
    NOW()
  )
ON CONFLICT DO NOTHING;

COMMIT;
