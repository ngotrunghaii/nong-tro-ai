import jwt from 'jsonwebtoken';

const generateToken = (id, role) => {
  const secret = process.env.JWT_SECRET || 'fallback_secret_for_dev';
  return jwt.sign({ id, role }, secret, {
    expiresIn: '30d',
  });
};

export default generateToken;
