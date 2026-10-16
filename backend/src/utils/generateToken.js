import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const generateToken = (id, role, authVersion = 0) => {
  return jwt.sign({ id, role, authVersion }, env.jwtSecret, {
    expiresIn: '30d',
  });
};

export default generateToken;
