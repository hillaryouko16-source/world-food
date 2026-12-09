import type { SupportedLanguage } from '../types/recipe.ts';

export const LANGUAGE_OPTIONS: Array<{ code: SupportedLanguage; label: string; native: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'es', label: 'Spanish', native: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
  { code: 'ja', label: 'Japanese', native: '日本語', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
];

export interface UIStrings {
  navHome: string;
  navExplore: string;
  navSearch: string;
  navSaved: string;
  navProfile: string;
  heroKicker: string;
  heroHeadline: string;
  startCooking: string;
  viewRecipe: string;
  sortFamous: string;
  sortTrending: string;
  sortNewest: string;
  sortQuickest: string;
  sortRated: string;
  searchPlaceholder: string;
  pantryTitle: string;
  pantrySubtitle: string;
  exploreMapTitle: string;
  allCountries: string;
  ingredients: string;
  steps: string;
  servings: string;
  prepTime: string;
  cookTime: string;
  calories: string;
  difficulty: string;
  chefTips: string;
  substitutions: string;
  addToShoppingList: string;
  saveOffline: string;
  savedOffline: string;
  keepScreenAwake: string;
  screenAwakeOn: string;
  stepTimer: string;
  nextStep: string;
  prevStep: string;
  finishCooking: string;
  shoppingList: string;
  collections: string;
  mealPlanner: string;
  offlineCookbook: string;
  darkMode: string;
  language: string;
  units: string;
  worldplatePlus: string;
  freeTier: string;
  importRecipes: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, UIStrings> = {
  en: {
    navHome: 'Home',
    navExplore: 'Explore',
    navSearch: 'Search',
    navSaved: 'Saved',
    navProfile: 'Profile',
    heroKicker: 'Featured Culinary Atlas',
    heroHeadline: 'Iconic Dishes From Every Table on Earth',
    startCooking: 'Start Tutorial',
    viewRecipe: 'View Recipe',
    sortFamous: 'Most Famous',
    sortTrending: 'Trending',
    sortNewest: 'Newest',
    sortQuickest: 'Quickest',
    sortRated: 'Highest Rated',
    searchPlaceholder: 'Search dishes, countries, or ingredients...',
    pantryTitle: 'What is in your kitchen?',
    pantrySubtitle: 'Pick ingredients on hand to match recipes you can cook right now.',
    exploreMapTitle: 'Browse by Country & Cuisine',
    allCountries: 'All Countries',
    ingredients: 'Ingredients',
    steps: 'Instructions',
    servings: 'Servings',
    prepTime: 'Prep',
    cookTime: 'Cook',
    calories: 'Calories',
    difficulty: 'Difficulty',
    chefTips: 'Chef Notes & Tips',
    substitutions: 'Smart Substitutions',
    addToShoppingList: 'Add to Shopping List',
    saveOffline: 'Save Offline',
    savedOffline: 'Saved Offline',
    keepScreenAwake: 'Keep Screen Awake',
    screenAwakeOn: 'Screen Awake Active',
    stepTimer: 'Step Timer',
    nextStep: 'Next Step',
    prevStep: 'Previous',
    finishCooking: 'Finish Cooking',
    shoppingList: 'Shopping List',
    collections: 'Collections',
    mealPlanner: 'Meal Planner',
    offlineCookbook: 'Offline Recipes',
    darkMode: 'Appearance',
    language: 'Language',
    units: 'Measurement Units',
    worldplatePlus: 'WorldPlate Plus',
    freeTier: 'Free Tier',
    importRecipes: 'Import Global Recipes',
  },
  es: {
    navHome: 'Inicio',
    navExplore: 'Explorar',
    navSearch: 'Buscar',
    navSaved: 'Guardados',
    navProfile: 'Perfil',
    heroKicker: 'Atlas Culinario Destacado',
    heroHeadline: 'Platos Icónicos de Cada Mesa del Mundo',
    startCooking: 'Iniciar Tutorial',
    viewRecipe: 'Ver Receta',
    sortFamous: 'Más Famosos',
    sortTrending: 'Tendencias',
    sortNewest: 'Más Recientes',
    sortQuickest: 'Más Rápidos',
    sortRated: 'Mejor Valorados',
    searchPlaceholder: 'Buscar platos, países o ingredientes...',
    pantryTitle: '¿Qué tienes en tu cocina?',
    pantrySubtitle: 'Selecciona ingredientes disponibles para encontrar recetas al instante.',
    exploreMapTitle: 'Explorar por País y Cocina',
    allCountries: 'Todos los Países',
    ingredients: 'Ingredientes',
    steps: 'Preparación',
    servings: 'Porciones',
    prepTime: 'Prep',
    cookTime: 'Cocción',
    calories: 'Calorías',
    difficulty: 'Dificultad',
    chefTips: 'Consejos del Chef',
    substitutions: 'Sustituciones',
    addToShoppingList: 'Añadir a la Lista',
    saveOffline: 'Guardar sin Conexión',
    savedOffline: 'Guardado sin Conexión',
    keepScreenAwake: 'Mantener Pantalla Activa',
    screenAwakeOn: 'Pantalla Activa',
    stepTimer: 'Temporizador',
    nextStep: 'Siguiente Paso',
    prevStep: 'Anterior',
    finishCooking: 'Finalizar',
    shoppingList: 'Lista de Compras',
    collections: 'Colecciones',
    mealPlanner: 'Plan Semanal',
    offlineCookbook: 'Recetas Sin Conexión',
    darkMode: 'Apariencia',
    language: 'Idioma',
    units: 'Unidades',
    worldplatePlus: 'WorldPlate Plus',
    freeTier: 'Plan Gratuito',
    importRecipes: 'Importar Recetas',
  },
  fr: {
    navHome: 'Accueil',
    navExplore: 'Explorer',
    navSearch: 'Rechercher',
    navSaved: 'Favoris',
    navProfile: 'Profil',
    heroKicker: 'Atlas Culinaire',
    heroHeadline: 'Plats Emblématiques de Chaque Table du Monde',
    startCooking: 'Lancer le Tutoriel',
    viewRecipe: 'Voir la Recette',
    sortFamous: 'Plus Célèbres',
    sortTrending: 'Tendances',
    sortNewest: 'Nouveautés',
    sortQuickest: 'Plus Rapides',
    sortRated: 'Mieux Notés',
    searchPlaceholder: 'Rechercher un plat, pays ou ingrédient...',
    pantryTitle: 'Qu’avez-vous en cuisine ?',
    pantrySubtitle: 'Sélectionnez vos ingrédients pour trouver des recettes adaptées.',
    exploreMapTitle: 'Explorer par Pays et Cuisine',
    allCountries: 'Tous les Pays',
    ingredients: 'Ingrédients',
    steps: 'Étapes',
    servings: 'Portions',
    prepTime: 'Prép',
    cookTime: 'Cuisson',
    calories: 'Calories',
    difficulty: 'Difficulté',
    chefTips: 'Conseils du Chef',
    substitutions: 'Substitutions',
    addToShoppingList: 'Ajouter à la Liste',
    saveOffline: 'Enregistrer Hors Ligne',
    savedOffline: 'Disponible Hors Ligne',
    keepScreenAwake: 'Garder l’Écran Allumé',
    screenAwakeOn: 'Écran Maintenu Allumé',
    stepTimer: 'Minuteur',
    nextStep: 'Étape Suivante',
    prevStep: 'Précédent',
    finishCooking: 'Terminer',
    shoppingList: 'Liste de Courses',
    collections: 'Collections',
    mealPlanner: 'Menu de la Semaine',
    offlineCookbook: 'Recettes Hors Ligne',
    darkMode: 'Apparence',
    language: 'Langue',
    units: 'Unités de Mesure',
    worldplatePlus: 'WorldPlate Plus',
    freeTier: 'Offre Gratuite',
    importRecipes: 'Importer des Recettes',
  },
  ja: {
    navHome: 'ホーム',
    navExplore: '探索',
    navSearch: '検索',
    navSaved: '保存済み',
    navProfile: '設定',
    heroKicker: '世界の料理アトラス',
    heroHeadline: '世界中の食卓から愛される名物料理',
    startCooking: 'チュートリアル開始',
    viewRecipe: 'レシピを見る',
    sortFamous: '定番人気',
    sortTrending: 'トレンド',
    sortNewest: '新着',
    sortQuickest: '時短',
    sortRated: '高評価',
    searchPlaceholder: '料理名、国名、食材で検索...',
    pantryTitle: '冷蔵庫の食材から探す',
    pantrySubtitle: '手元にある食材を選ぶと作れるレシピが見つかります。',
    exploreMapTitle: '国・地域から探す',
    allCountries: 'すべての国',
    ingredients: '材料',
    steps: '作り方',
    servings: '人前',
    prepTime: '下準備',
    cookTime: '調理',
    calories: 'カロリー',
    difficulty: '難易度',
    chefTips: 'シェフのコツ',
    substitutions: '代用アイデア',
    addToShoppingList: '買い物リストに追加',
    saveOffline: 'オフライン保存',
    savedOffline: 'オフライン保存済み',
    keepScreenAwake: '画面を常時点灯',
    screenAwakeOn: '画面点灯中',
    stepTimer: 'タイマー',
    nextStep: '次の工程',
    prevStep: '戻る',
    finishCooking: '調理完了',
    shoppingList: '買い物リスト',
    collections: 'コレクション',
    mealPlanner: '献立プラン',
    offlineCookbook: 'オフライン保存',
    darkMode: '外観モード',
    language: '言語',
    units: '計量単位',
    worldplatePlus: 'WorldPlate Plus',
    freeTier: '無料プラン',
    importRecipes: 'レシピを取り込む',
  },
  ar: {
    navHome: 'الرئيسية',
    navExplore: 'استكشاف',
    navSearch: 'بحث',
    navSaved: 'المحفوظات',
    navProfile: 'الملف',
    heroKicker: 'أطلس المطبخ العالمي',
    heroHeadline: 'أشهر الأطباق من كل مائدة حول العالم',
    startCooking: 'بدء الشرح',
    viewRecipe: 'عرض الوصفة',
    sortFamous: 'الأكثر شهرة',
    sortTrending: 'الرائجة',
    sortNewest: 'الأحدث',
    sortQuickest: 'الأسرع',
    sortRated: 'الأعلى تقييماً',
    searchPlaceholder: 'ابحث عن طبق أو دولة أو مكوّن...',
    pantryTitle: 'ماذا يوجد في مطبخك؟',
    pantrySubtitle: 'اختر المكونات المتوفرة لديك للعثور على وصفات مناسبة فوراً.',
    exploreMapTitle: 'تصفح حسب الدولة والمطبخ',
    allCountries: 'جميع الدول',
    ingredients: 'المكونات',
    steps: 'خطوات التحضير',
    servings: 'الحصص',
    prepTime: 'التحضير',
    cookTime: 'الطهي',
    calories: 'السعرات',
    difficulty: 'الصعوبة',
    chefTips: 'نصائح الشيف',
    substitutions: 'بدائل ذكية',
    addToShoppingList: 'إضافة لقائمة التسوق',
    saveOffline: 'حفظ بدون إنترنت',
    savedOffline: 'محفوظ بدون إنترنت',
    keepScreenAwake: 'إبقاء الشاشة مضاءة',
    screenAwakeOn: 'الشاشة مضاءة',
    stepTimer: 'مؤقت الخطوة',
    nextStep: 'الخطوة التالية',
    prevStep: 'السابق',
    finishCooking: 'إنهاء الطهي',
    shoppingList: 'قائمة التسوق',
    collections: 'المجموعات',
    mealPlanner: 'مخطط الوجبات',
    offlineCookbook: 'وصفات بدون إنترنت',
    darkMode: 'المظهر',
    language: 'اللغة',
    units: 'وحدات القياس',
    worldplatePlus: 'WorldPlate Plus',
    freeTier: 'الباقة المجانية',
    importRecipes: 'استيراد وصفات عالمية',
  },
};
