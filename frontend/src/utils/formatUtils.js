export const formatMoney = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return '0 đ';
  return Math.round(amount).toLocaleString('vi-VN') + ' đ';
};

export const formatQuantity = (quantity, unit = 'kg') => {
  if (quantity === null || quantity === undefined || isNaN(quantity)) return `0 ${unit}`;
  return Math.round(quantity).toLocaleString('vi-VN') + ` ${unit}`;
};

const areaFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 20 });

export const formatArea = (areaSize, unit = 'm2') => {
  const size = typeof areaSize === 'string' && areaSize.trim() ? Number(areaSize) : areaSize;
  if (!Number.isFinite(size) || size < 0) return 'Chưa cập nhật';
  if (unit !== 'ha' && unit !== 'm2' && unit !== 'm²') return 'Chưa cập nhật';

  return `${areaFormatter.format(size)} ${unit === 'ha' ? 'ha' : 'm²'}`;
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

export const parseVNMoneyInput = (value) => {
  if (!value) return '';
  const s = value.toString().toLowerCase().trim();
  if (s.endsWith('k') || s.endsWith('tr') || s.endsWith('m') || s.endsWith('t')) {
    let numStr = s.replace(/[a-z]/g, '').replace(/\./g, '').replace(/,/g, '.');
    let val = parseFloat(numStr);
    if (isNaN(val)) return '';
    if (s.endsWith('k')) return Math.round(val * 1000).toString();
    if (s.endsWith('tr') || s.endsWith('m')) return Math.round(val * 1000000).toString();
    if (s.endsWith('t')) return Math.round(val * 1000000000).toString();
  }
  // Remove all non-digits
  return s.replace(/[^\d]/g, '');
};

export const numberToVietnameseWords = (number) => {
  const num = Number(number);
  if (!num || isNaN(num) || num < 0) return '';
  if (num === 0) return 'Không đồng';
  
  const digitWords = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const blockWords = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  
  const readBlock = (n, hasLeadingZero) => {
    let str = n.toString().padStart(3, '0');
    let h = parseInt(str[0], 10);
    let t = parseInt(str[1], 10);
    let u = parseInt(str[2], 10);
    let res = [];
    
    if (h !== 0 || hasLeadingZero) {
      res.push(digitWords[h] + ' trăm');
    }
    
    if (t !== 0 && t !== 1) {
      res.push(digitWords[t] + ' mươi');
      if (u === 1) res.push('mốt');
      else if (u === 5) res.push('lăm');
      else if (u !== 0) res.push(digitWords[u]);
    } else if (t === 1) {
      res.push('mười');
      if (u === 5) res.push('lăm');
      else if (u !== 0) res.push(digitWords[u]);
    } else if (t === 0 && u !== 0) {
      if (h !== 0 || hasLeadingZero) res.push('lẻ');
      res.push(digitWords[u]);
    }
    
    return res.join(' ');
  };

  let strNum = Math.round(num).toString();
  let blocks = [];
  while (strNum.length > 0) {
    blocks.push(strNum.slice(-3));
    strNum = strNum.slice(0, -3);
  }
  
  let result = [];
  for (let i = 0; i < blocks.length; i++) {
    let n = parseInt(blocks[i], 10);
    if (n === 0) continue;
    let hasLeadingZero = (i !== blocks.length - 1);
    let blockText = readBlock(n, hasLeadingZero);
    if (blockText) {
      result.unshift(blockText + ' ' + blockWords[i]);
    }
  }
  
  let text = result.join(' ').trim().replace(/\s+/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1) + ' đồng';
};
