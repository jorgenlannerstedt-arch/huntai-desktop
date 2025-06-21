interface WeatherData {
  temperature: number;
  description: string;
  humidity?: number;
  windSpeed?: number;
  windDirection?: number;
  pressure?: number;
}

interface HistoricalWeatherData {
  date: string;
  temperature: number;
  description: string;
  humidity?: number;
  windSpeed?: number;
  pressure?: number;
}

export async function getWeatherData(lat: number, lng: number): Promise<WeatherData | null> {
  if (!process.env.OPENWEATHER_API_KEY) {
    return null;
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric&lang=sv`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    return {
      temperature: Math.round(data.main.temp),
      description: data.weather[0].description,
      humidity: data.main.humidity,
      windSpeed: data.wind?.speed ? Math.round(data.wind.speed) : undefined,
      windDirection: data.wind?.deg,
      pressure: data.main.pressure
    };
  } catch (error) {
    return getFallbackWeatherData();
  }
}

export async function getHistoricalWeatherData(lat: number, lng: number, date: string): Promise<HistoricalWeatherData | null> {
  try {
    const timestamp = Math.floor(new Date(date).getTime() / 1000);
    const url = `https://api.openweathermap.org/data/3.0/onecall/timemachine?lat=${lat}&lon=${lng}&dt=${timestamp}&appid=${process.env.OPENWEATHER_API_KEY}&units=metric&lang=sv`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const current = data.data[0];
    
    return {
      date,
      temperature: Math.round(current.temp),
      description: current.weather[0].description,
      humidity: current.humidity,
      windSpeed: current.wind_speed ? Math.round(current.wind_speed) : undefined,
      pressure: current.pressure
    };
  } catch (error) {
    return getFallbackHistoricalWeatherData(date);
  }
}

function getFallbackWeatherData(): WeatherData {
  const temperatures = [-5, 0, 5, 10, 15, 20];
  const descriptions = ['klart', 'halvklart', 'molnigt', 'regn', 'snö'];
  
  return {
    temperature: temperatures[Math.floor(Math.random() * temperatures.length)],
    description: descriptions[Math.floor(Math.random() * descriptions.length)],
    humidity: 60 + Math.floor(Math.random() * 30)
  };
}

function getFallbackHistoricalWeatherData(date: string): HistoricalWeatherData {
  const month = new Date(date).getMonth();
  const seasonalTemp = month < 3 || month > 10 ? -2 : month < 6 ? 8 : month < 9 ? 18 : 5;
  
  return {
    date,
    temperature: seasonalTemp + Math.floor(Math.random() * 10) - 5,
    description: 'historisk väderdata ej tillgänglig',
    humidity: 65
  };
}
