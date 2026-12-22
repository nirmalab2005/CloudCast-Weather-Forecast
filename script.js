
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const statusMessage = document.getElementById("status");

const weatherTypes = {
    0:  { label: "Clear Sky", icon: "☀️" },
    1:  { label: "Mainly Clear", icon: "🌤️" },
    2:  { label: "Partly Cloudy", icon: "⛅" },
    3:  { label: "Overcast", icon: "☁️" },
    45: { label: "Fog", icon: "🌫️" },
    48: { label: "Rime Fog", icon: "🌫️" },
    51: { label: "Light Drizzle", icon: "🌦️" },
    53: { label: "Moderate Drizzle", icon: "🌦️" },
    55: { label: "Heavy Drizzle", icon: "🌧️" },
    61: { label: "Light Rain", icon: "🌦️" },
    63: { label: "Moderate Rain", icon: "🌧️" },
    65: { label: "Heavy Rain", icon: "🌧️" },
    71: { label: "Light Snow", icon: "🌨️" },
    73: { label: "Moderate Snow", icon: "❄️" },
    75: { label: "Heavy Snow", icon: "❄️" },
    80: { label: "Rain Showers", icon: "🌦️" },
    81: { label: "Heavy Showers", icon: "🌧️" },
    82: { label: "Violent Showers", icon: "⛈️" },
    95: { label: "Thunderstorm", icon: "⛈️" },
    96: { label: "Thunderstorm with Hail", icon: "⛈️" },
    99: { label: "Heavy Thunderstorm", icon: "⛈️" }
};

function getWeatherInfo(code) {
    return weatherTypes[code] || {
        label: "Unknown Weather",
        icon: "🌡️"
    };
}

// Find city using Open-Meteo Geocoding API

async function findCity(city) {
    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please try another city.");
    }

    return data.results[0];
}

// Get weather using Open-Meteo Forecast API

async function getWeather(latitude, longitude) {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=5&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to get weather information.");
    }

    return await response.json();
}

// Display current weather

function renderCurrent(city, data) {
    const current = data.current;
    const today = data.daily;
    const weather = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent = city.name;
    document.getElementById("countryName").textContent =
        [city.admin1, city.country].filter(Boolean).join(", ");

    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("weatherIcon").textContent = weather.icon;
    document.getElementById("weatherDescription").textContent = weather.label;

    document.getElementById("maxTemp").textContent =
        `${Math.round(today.temperature_2m_max[0])}°C`;

    document.getElementById("minTemp").textContent =
        `${Math.round(today.temperature_2m_min[0])}°C`;
}

// Display 5-day forecast

function renderForecast(data) {
    const grid = document.getElementById("forecastGrid");
    grid.replaceChildren();

    data.daily.time.forEach((date, index) => {
        const weather = getWeatherInfo(data.daily.weather_code[index]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const dateElement = document.createElement("p");
        dateElement.className = "forecast-date";
        dateElement.textContent = new Date(
            date + "T00:00:00"
        ).toLocaleDateString("en-US", {
            weekday: "short",
            day: "numeric"
        });

        const iconElement = document.createElement("div");
        iconElement.className = "forecast-icon";
        iconElement.textContent = weather.icon;

        const conditionElement = document.createElement("p");
        conditionElement.className = "forecast-condition";
        conditionElement.textContent = weather.label;

        const temperatureElement = document.createElement("p");
        temperatureElement.className = "forecast-temperature";
        temperatureElement.textContent =
            `${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°`;

        card.append(
            dateElement,
            iconElement,
            conditionElement,
            temperatureElement
        );

        grid.appendChild(card);
    });
}

// Search and display weather

async function searchWeather(cityName) {
    if (!cityName.trim()) {
        statusMessage.textContent = "Please enter a city name.";
        return;
    }

    searchButton.disabled = true;
    searchButton.textContent = "Loading...";
    statusMessage.textContent = "Fetching weather information...";

    try {
        const city = await findCity(cityName);
        const weatherData = await getWeather(
            city.latitude,
            city.longitude
        );

        renderCurrent(city, weatherData);
        renderForecast(weatherData);

        localStorage.setItem("lastCity", city.name);

        statusMessage.textContent = "Weather updated successfully.";

    } catch (error) {
        statusMessage.textContent = error.message;
    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "Search";
    }
}

// Form submission

searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    searchWeather(cityInput.value);
});

// Load previously searched city

const savedCity = localStorage.getItem("lastCity");

if (savedCity) {
    cityInput.value = savedCity;
    searchWeather(savedCity);
}
