import axios from 'axios';
const API_URL = 'http://localhost:5000/api';

const test = async () => {
  try {
    const res = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@nongtroai.vn',
      password: 'password123'
    });
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error(err.response ? err.response.data : err.message);
  }
};
test();
