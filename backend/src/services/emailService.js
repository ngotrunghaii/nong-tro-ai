import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;

  if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS || !EMAIL_FROM) {
    const error = new Error('Thiếu cấu hình gửi email (EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM). Vui lòng kiểm tra lại cấu hình hệ thống.');
    error.code = 'ECONFIG';
    throw error;
  }

  // Create a transporter
  const transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_PORT == 465, // true for 465, false for other ports
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
    // Nodemailer waits up to 2 minutes by default when a host blocks SMTP ports.
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  // Define the email options
  const mailOptions = {
    from: `${process.env.EMAIL_FROM_NAME || 'Nông Trợ AI'} <${EMAIL_FROM}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html, // Optional HTML version
  };

  // Send the email
  await transporter.sendMail(mailOptions);
};

export default sendEmail;
