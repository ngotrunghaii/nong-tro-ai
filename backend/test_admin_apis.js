import axios from 'axios';
const API_URL = 'http://localhost:5000/api';

const test = async () => {
  try {
    const res = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@nongtroai.vn',
      password: 'password123'
    });
    const token = res.data.data.token;
    
    console.log("Logged in successfully. Fetching users...");
    const usersRes = await axios.get(`${API_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Users:", usersRes.data.data.users.length);

    if (usersRes.data.data.users.length > 0) {
      const firstUser = usersRes.data.data.users[0];
      console.log(`Fetching details for user: ${firstUser.email}`);
      const detailRes = await axios.get(`${API_URL}/admin/users/${firstUser._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log("Details:", detailRes.data.data.stats);
    }
  } catch (err) {
    console.error(err.response ? err.response.data : err.message);
  }
};
test();
