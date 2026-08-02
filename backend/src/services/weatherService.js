import axios from 'axios';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';

export const getWeatherData = async (lat, lon) => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  try {
    // Lấy thời tiết hiện tại
    const currentRes = await axios.get(`${BASE_URL}/weather`, {
      params: {
        lat,
        lon,
        appid: apiKey,
        units: 'metric',
        lang: 'vi'
      },
      timeout: 8000
    });

    let forecastData = null;
    try {
      // Lấy dự báo 5 ngày (mỗi 3 giờ)
      const forecastRes = await axios.get(`${BASE_URL}/forecast`, {
        params: {
          lat,
          lon,
          appid: apiKey,
          units: 'metric',
          lang: 'vi'
        },
        timeout: 8000
      });
      forecastData = forecastRes.data;
    } catch (forecastError) {
      console.error("[WeatherService] OpenWeather error (forecast):", {
        status: forecastError.response?.status,
        data: forecastError.response?.data,
        message: forecastError.message
      });
      // Vẫn tiếp tục để trả về current weather nếu forecast bị lỗi
    }

    return {
      current: currentRes.data,
      forecast: forecastData
    };
  } catch (error) {
    console.error("[WeatherService] OpenWeather error:", {
      status: error.response?.status,
      message: error.message
    });
    
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
       throw new Error('Dịch vụ thời tiết đang phản hồi chậm. Vui lòng thử lại sau.');
    }
    throw new Error('Không thể kết nối đến dịch vụ thời tiết. Vui lòng thử lại sau.');
  }
};

export const geocodeLocation = async (locationString) => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  try {
    const res = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
      params: {
        q: locationString,
        limit: 1,
        appid: apiKey
      },
      timeout: 8000
    });

    if (res.data && res.data.length > 0) {
      return {
        lat: res.data[0].lat,
        lon: res.data[0].lon
      };
    }
    return null;
  } catch (error) {
    console.error("[WeatherService] Geocoding error:", error.message);
    return null; // Return null instead of throwing to fallback gracefully
  }
};
