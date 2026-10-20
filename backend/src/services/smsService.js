import twilio from 'twilio';

export const normalizeVietnamPhone = (phone) => {
  if (!phone || typeof phone !== 'string') {
    throw new Error('So dien thoai khong hop le');
  }

  let normalized = phone.trim().replace(/[\s().-]/g, '');

  if (normalized.startsWith('+84')) {
    // keep
  } else if (normalized.startsWith('84')) {
    normalized = `+${normalized}`;
  } else if (normalized.startsWith('0')) {
    normalized = `+84${normalized.slice(1)}`;
  } else {
    throw new Error('So dien thoai khong hop le');
  }

  const vnMobileRegex = /^\+84(3|5|7|8|9)\d{8}$/;
  if (!vnMobileRegex.test(normalized)) {
    throw new Error('So dien thoai khong hop le');
  }

  return normalized;
};

const maskPhone = (phone) => {
  if (!phone || phone.length < 7) return '***';
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
};

export const sendSms = async ({ to, message }) => {
  const {
    SMS_PROVIDER,
    TWILIO_ACCOUNT_SID,
    TWILIO_AUTH_TOKEN,
    TWILIO_PHONE_NUMBER,
  } = process.env;

  const missingVars = [];
  if (!SMS_PROVIDER) missingVars.push('SMS_PROVIDER');
  if (!TWILIO_ACCOUNT_SID) missingVars.push('TWILIO_ACCOUNT_SID');
  if (!TWILIO_AUTH_TOKEN) missingVars.push('TWILIO_AUTH_TOKEN');
  if (!TWILIO_PHONE_NUMBER) missingVars.push('TWILIO_PHONE_NUMBER');

  if (missingVars.length > 0) {
    throw new Error(`Thieu cau hinh gui SMS: ${missingVars.join(', ')}`);
  }

  if (SMS_PROVIDER.toLowerCase() !== 'twilio') {
    throw new Error('SMS_PROVIDER chua duoc cau hinh dung');
  }

  const normalizedPhone = normalizeVietnamPhone(to);
  const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

  try {
    const response = await client.messages.create({
      body: message,
      from: TWILIO_PHONE_NUMBER,
      to: normalizedPhone,
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`SMS sent successfully to ${maskPhone(normalizedPhone)}`);
    }

    return {
      messageId: response.sid,
      status: response.status,
    };
  } catch (error) {
    const allowedCodes = new Set(['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 20003, 20429, 21211, 21408, 21610, 21614]);
    const details = { code: allowedCodes.has(error?.code) ? error.code : 'UNKNOWN' };
    if (Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599) details.status = error.status;
    console.error('SMS send failed:', details);
    throw new Error('Khong the gui tin nhan SMS. Vui long thu lai sau.');
  }
};
