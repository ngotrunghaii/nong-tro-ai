export const mockWeatherData = {
  current: {
    temp: 31,
    condition: "Có mây, trời nóng",
    feelsLike: 35,
    humidity: 78,
    wind: 12,
    rainChance: 65,
    pressure: 1005,
    uvIndex: 6,
    uvLevel: "Cao",
    sunrise: "05:32",
    sunset: "18:12",
    updatedAt: "07:30, 23/06/2026"
  },
  forecast: [
    { date: "23/06", dayName: "Hôm nay", condition: "Có mây", minTemp: 25, maxTemp: 32, rainChance: 65, suggestion: "Theo dõi độ ẩm đất", icon: "cloud" },
    { date: "24/06", dayName: "Thứ 3", condition: "Mưa rào", minTemp: 24, maxTemp: 31, rainChance: 80, suggestion: "Tránh phun thuốc", icon: "cloud-rain" },
    { date: "25/06", dayName: "Thứ 4", condition: "Có mây", minTemp: 24, maxTemp: 30, rainChance: 40, suggestion: "Có thể bón phân", icon: "cloud" },
    { date: "26/06", dayName: "Thứ 5", condition: "Nắng", minTemp: 25, maxTemp: 33, rainChance: 20, suggestion: "Tưới nước bổ sung", icon: "sun" },
    { date: "27/06", dayName: "Thứ 6", condition: "Có mây", minTemp: 25, maxTemp: 32, rainChance: 30, suggestion: "Thích hợp làm cỏ", icon: "cloud" }
  ],
  tips: [
    {
      id: 1,
      priority: "Cao",
      title: "Tránh phun thuốc trong 6 giờ tới",
      desc: "Khả năng mưa cao, phun thuốc sau 14:00 sẽ hiệu quả hơn.",
      type: "spray"
    },
    {
      id: 2,
      priority: "Trung bình",
      title: "Không nên tưới nhiều",
      desc: "Độ ẩm cao, chỉ nên tưới nhẹ nếu đất khô.",
      type: "water"
    },
    {
      id: 3,
      priority: "Trung bình",
      title: "Theo dõi sâu bệnh",
      desc: "Thời tiết ẩm ướt dễ phát sinh nấm bệnh, sâu cuốn lá.",
      type: "pest"
    },
    {
      id: 4,
      priority: "Thấp",
      title: "Có thể bón phân",
      desc: "Nắng gián đoạn, phù hợp để bón phân hữu cơ hoặc NPK.",
      type: "fertilize"
    }
  ],
  alerts: [
    { id: 1, text: "Có mưa rào trong 6 giờ tới." },
    { id: 2, text: "Hạn chế bón phân và phun thuốc trước khi mưa." },
    { id: 3, text: "Chú ý bảo vệ cây trồng và thu hoạch nếu cần." }
  ],
  areas: [
    { id: 'b', name: 'Bến chò' },
    { id: 'v', name: 'Vườn mì' },
    { id: 'r', name: 'Ruộng lúa' }
  ]
};
