// The crop codes of CultivationArea, as shown to the user.
const CROP_LABELS = {
  durian: 'Sầu riêng',
  rice: 'Lúa',
  cassava: 'Mì / Sắn',
  corn: 'Bắp',
  vegetable: 'Rau màu',
  fruit: 'Cây ăn trái khác',
  coffee: 'Cà phê',
  pepper: 'Hồ tiêu',
  other: 'Cây trồng khác',
};

/** Label of a crop code; any other text is returned unchanged. */
export const cropLabel = value => (Object.hasOwn(CROP_LABELS, value) ? CROP_LABELS[value] : value);
