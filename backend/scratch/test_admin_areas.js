import axios from 'axios';
const API_URL = 'http://localhost:5000/api';

const test = async () => {
  try {
    const res = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@nongtroai.vn',
      password: '27052005'
    });
    const token = res.data.data.token;
    
    console.log("Logged in successfully. Fetching cultivation areas...");
    const areasRes = await axios.get(`${API_URL}/admin/cultivation-areas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Cultivation Areas count:", areasRes.data.data.cultivationAreas.length);

    if (areasRes.data.data.cultivationAreas.length > 0) {
      const firstArea = areasRes.data.data.cultivationAreas[0];
      console.log(`Fetching details for area: ${firstArea.name} (ID: ${firstArea._id})`);
      const detailRes = await axios.get(`${API_URL}/admin/cultivation-areas/${firstArea._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log("Area Details Stats:", detailRes.data.data.stats);
      console.log("Area Owner:", detailRes.data.data.owner);
    }
  } catch (err) {
    console.error(err.response ? err.response.data : err.message);
  }
};
test();
