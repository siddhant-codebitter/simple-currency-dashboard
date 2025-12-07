import * as d3 from 'd3';

export const calculateSMA = (data, period) => {
    if (data.length < period) return [];
    
    // Calculate Moving Average
    const smaData = [];
    for (let i = period - 1; i < data.length; i++) {
        const slice = data.slice(i - period + 1, i + 1);
        const sum = d3.sum(slice, d => d.close);
        smaData.push({
            date: data[i].date,
            value: sum / period
        });
    }
    return smaData;
};

export const calculateBollinger = (data, period, stdDevMultiplier) => {
    if (data.length < period) return [];

    const bbands = [];
    for (let i = period - 1; i < data.length; i++) {
        const slice = data.slice(i - period + 1, i + 1);
        const mean = d3.mean(slice, d => d.close);
        const dev = d3.deviation(slice, d => d.close);
        
        bbands.push({
            date: data[i].date,
            upper: mean + (dev * stdDevMultiplier),
            lower: mean - (dev * stdDevMultiplier),
            middle: mean
        });
    }
    return bbands;
};