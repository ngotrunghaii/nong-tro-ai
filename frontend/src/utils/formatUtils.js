export const formatMoney = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) return '0 đ';
  return Math.round(amount).toLocaleString('vi-VN') + ' đ';
};

const areaFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 20 });

export const formatArea = (areaSize, unit = 'm2') => {
  const size = typeof areaSize === 'string' && areaSize.trim() ? Number(areaSize) : areaSize;
  if (!Number.isFinite(size) || size < 0) return 'Chưa cập nhật';
  if (unit !== 'ha' && unit !== 'm2' && unit !== 'm²') return 'Chưa cập nhật';

  return `${areaFormatter.format(size)} ${unit === 'ha' ? 'ha' : 'm²'}`;
};

// Records without a time are stored at 00:00 UTC, which would otherwise be shown as 07:00 in Vietnam.
export const formatRecordTime = value => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() % 86400000 === 0) return '';
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

/** Font size that keeps a long number on one line of a narrow card. */
export const longNumberClass = (text, normal) => {
  const longest = Math.max(0, ...String(text).split(/\s+/).map(word => word.length));
  if (longest >= 14) return 'text-xs min-[360px]:text-sm xl:text-base';
  return longest >= 11 ? 'text-sm min-[360px]:text-base' : normal;
};

// The size in m² must stay an exact number: beyond this the stored value is rounded.
export const isAreaSizeTooLarge = (areaSize, unit) =>
  Number(areaSize) * (unit === 'm2' ? 1 : 10000) > Number.MAX_SAFE_INTEGER;
export const AREA_SIZE_TOO_LARGE = 'Diện tích quá lớn, hệ thống không thể tính chính xác. Vui lòng kiểm tra lại số và đơn vị.';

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
