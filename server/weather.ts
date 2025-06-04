interface WeatherData {
  temp: number;
  description: string;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  pressure: number;
}

export async function getWeatherData(
  latitude: number,
  longitude: number,
  date: string
): Promise<WeatherData | null> {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  
  if (!apiKey) {
    console.error("OpenWeather API key not found");
    return null;
  }

  try {
    // Use current weather API for all dates (free tier limitation)
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric&lang=sv`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`Weather API error: ${response.status} ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    
    return {
      temp: Math.round(data.main.temp * 10) / 10,
      description: data.weather[0].description,
      windSpeed: Math.round(data.wind.speed * 10) / 10,
      windDirection: data.wind.deg || 0,
      humidity: data.main.humidity,
      pressure: Math.round(data.main.pressure * 10) / 10,
    };
  } catch (error) {
    console.error("Error fetching weather data:", error);
    return null;
  }
}

async function getCurrentWeatherFallback(
  latitude: number,
  longitude: number,
  apiKey: string
): Promise<WeatherData | null> {
  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=metric&lang=sv`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    return {
      temp: Math.round(data.main.temp * 10) / 10,
      description: data.weather[0].description,
      windSpeed: Math.round(data.wind.speed * 10) / 10,
      windDirection: data.wind.deg || 0,
      humidity: data.main.humidity,
      pressure: Math.round(data.main.pressure * 10) / 10,
    };
  } catch (error) {
    console.error("Error fetching fallback weather data:", error);
    return null;
  }
}

export function getWindDirectionText(degrees: number): string {
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
  ];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
}