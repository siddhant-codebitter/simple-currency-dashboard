import axios from 'axios';

// Ensure this matches your backend port (default was 5000 in server.js)
const API_BASE_URL = 'http://localhost:5000/api';

export const fetchCurrencies = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/currencies`);
        return response.data;
    } catch (error) {
        console.error("Error fetching currencies:", error);
        return [];
    }
};

export const fetchRates = async (pair) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/rates/${pair}`);
        return response.data;
    } catch (error) {
        console.error(`Error fetching rates for ${pair}:`, error);
        return [];
    }
};