export const CROP_DEFINITIONS = [
  {
    code: 'durian',
    label: 'Sầu riêng',
    aliases: ['sầu riêng', 'sau rieng', 'durian'],
  },
  {
    code: 'rice',
    label: 'Lúa',
    aliases: ['lúa', 'lua', 'gạo', 'gao', 'rice'],
  },
  {
    code: 'cassava',
    label: 'Mì / Sắn',
    aliases: ['mì / sắn', 'mì / sắn', 'mì/sắn', 'mi / san', 'sắn', 'san', 'mì', 'mi', 'khoai mì', 'khoai mi', 'cassava'],
  },
  {
    code: 'corn',
    label: 'Bắp',
    aliases: ['bắp', 'bap', 'ngô', 'ngo', 'corn'],
  },
  {
    code: 'vegetable',
    label: 'Rau màu',
    aliases: ['rau màu', 'rau mau', 'rau', 'vegetable'],
  },
  {
    code: 'fruit',
    label: 'Cây ăn trái khác',
    aliases: ['cây ăn trái khác', 'cây ăn trái', 'cay an trai khac', 'cay an trai', 'fruit'],
  },
  {
    code: 'coffee',
    label: 'Cà phê',
    aliases: ['cà phê', 'ca phe', 'coffee'],
  },
  {
    code: 'pepper',
    label: 'Hồ tiêu',
    aliases: ['hồ tiêu', 'ho tieu', 'tiêu', 'tieu', 'pepper'],
  },
  {
    code: 'other',
    label: 'Cây trồng khác',
    aliases: ['cây trồng khác', 'cay trong khac', 'khác', 'khac', 'other'],
  },
];

export const CROP_SUGGESTIONS = CROP_DEFINITIONS.map((c) => c.label);

export const CROP_OPTIONS = CROP_DEFINITIONS.map((c) => ({
  value: c.code,
  label: c.label,
}));

export const CROP_LABELS = Object.fromEntries(
  CROP_DEFINITIONS.map((c) => [c.code, c.label])
);

/**
 * Chuyển đổi mã enum backend sang nhãn tiếng Việt hiển thị
 */
export function cropCodeToLabel(code) {
  if (!code) return '';
  const def = CROP_DEFINITIONS.find(
    (c) => c.code === code || c.aliases.includes(String(code).trim().toLowerCase())
  );
  return def ? def.label : code;
}

/**
 * Chuyển đổi nhãn tiếng Việt / chuỗi nhập người dùng sang mã enum hợp lệ của model
 */
export function cropLabelToCode(label) {
  if (!label) return null;
  const clean = String(label).trim().toLowerCase();
  const def = CROP_DEFINITIONS.find(
    (c) => c.code === clean || c.label.toLowerCase() === clean || c.aliases.includes(clean)
  );
  return def ? def.code : null;
}
