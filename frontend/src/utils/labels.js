// The Vietnamese names of the codes stored by the API, shared by all screens and reports.
export const STAGE_LABELS = {
  planning: 'Chuẩn bị',
  seedling: 'Ươm giống',
  growing: 'Sinh trưởng',
  flowering: 'Ra hoa',
  harvesting: 'Thu hoạch',
  completed: 'Kết thúc vụ',
};

export const AREA_STATUS_LABELS = {
  active: 'Đang canh tác',
  paused: 'Tạm dừng',
  archived: 'Đã lưu trữ',
};

export const ACTIVITY_LABELS = {
  fertilizer: 'Bón phân',
  watering: 'Tưới nước',
  pesticide: 'Phun thuốc',
  pest_check: 'Kiểm tra sâu bệnh',
  weeding: 'Làm cỏ',
  harvest: 'Thu hoạch',
  note: 'Ghi chú',
  other: 'Khác',
};

export const EXPENSE_CATEGORY_LABELS = {
  fertilizer: 'Phân bón',
  pesticide: 'Thuốc BVTV',
  seed: 'Giống cây trồng',
  labor: 'Nhân công',
  irrigation: 'Tưới tiêu',
  fuel: 'Nhiên liệu',
  equipment: 'Thiết bị',
  rent: 'Thuê đất / thuê máy',
  maintenance: 'Bảo trì',
  transport: 'Vận chuyển',
  other: 'Khác',
};

export const WATER_SOURCE_LABELS = {
  rain: 'Nước mưa',
  well: 'Giếng khoan',
  canal: 'Kênh / mương',
  river: 'Sông',
  tap: 'Nước máy',
  other: 'Khác',
};

export const FARMING_METHOD_LABELS = {
  traditional: 'Truyền thống',
  organic: 'Hữu cơ',
  vietgap: 'VietGAP',
  hydroponic: 'Thủy canh',
  greenhouse: 'Nhà kính',
  other: 'Khác',
};

/** Options for a select or filter, in the order of the labels. */
export const labelOptions = labels => Object.entries(labels).map(([value, label]) => ({ value, label }));
