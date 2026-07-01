export const formatMoney = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return '0 đ';
  return Math.round(amount).toLocaleString('vi-VN') + ' đ';
};

export const formatQuantity = (quantity, unit = 'kg') => {
  if (quantity === null || quantity === undefined || isNaN(quantity)) return `0 ${unit}`;
  return Math.round(quantity).toLocaleString('vi-VN') + ` ${unit}`;
};

export const formatArea = (areaSize, unit = 'm2') => {
  if (areaSize === null || areaSize === undefined || isNaN(areaSize)) return 'Chưa cập nhật';
  if (unit === 'm2') {
    return Math.round(areaSize).toLocaleString('vi-VN') + ' m²';
  }
  return Math.round(areaSize).toLocaleString('vi-VN') + ` ${unit}`;
};

export const getVietnameseName = (key) => {
  const dictionary = {
    'fertilizer': 'Bón phân',
    'weeding': 'Làm cỏ',
    'watering': 'Tưới nước',
    'pesticide': 'Phun thuốc',
    'pest_check': 'Kiểm tra sâu bệnh',
    'harvest': 'Thu hoạch',
    'expense': 'Chi phí',
    'rice': 'Lúa',
    'cassava': 'Mì / Sắn',
    'corn': 'Bắp',
    'seed': 'Giống cây',
    'labor': 'Nhân công',
    'irrigation': 'Tưới tiêu',
    'other': 'Khác',
    'note': 'Ghi chú'
  };
  return dictionary[key] || key;
};
