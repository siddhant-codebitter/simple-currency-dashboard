import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { calculateSMA, calculateBollinger } from '../utils/technicalAnalysis';

const CandleChart = ({ 
    data, 
    width = 800, 
    height = 500, 
    indicators, 
    enableSelection, 
    onSelectionChange 
}) => {
    const svgRef = useRef();
    const [tooltipData, setTooltipData] = useState(null);
    
    // Keep track of the current zoom transform to maintain view during updates
    const currentTransform = useRef(d3.zoomIdentity);

    useEffect(() => {
        if (!data || data.length === 0) return;

        // --- 1. SETUP ---
        const margin = { top: 20, right: 50, bottom: 40, left: 50 }; 
        const innerWidth = width - margin.left - margin.right;
        const innerHeight = height - margin.top - margin.bottom;

        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove(); // Clear previous render

        // Create clipping path
        svg.append("defs").append("clipPath")
            .attr("id", "chart-clip")
            .append("rect")
            .attr("width", innerWidth)
            .attr("height", innerHeight);

        // --- CRITICAL FIX: Convert all price strings to Numbers here ---
        const formattedData = data.map(d => ({ 
            ...d, 
            date: new Date(d.date),
            open: Number(d.open),
            high: Number(d.high),
            low: Number(d.low),
            close: Number(d.close)
        }));

        // --- 2. SCALES ---
        const xExtent = d3.extent(formattedData, d => d.date);
        const xScale = d3.scaleTime()
            .domain(xExtent)
            .range([0, innerWidth]);

        const yScale = d3.scaleLinear()
            .domain([
                d3.min(formattedData, d => d.low) * 0.99,
                d3.max(formattedData, d => d.high) * 1.01
            ])
            .range([innerHeight, 0]);

        // Main Group
        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        // Axes
        const xAxisG = g.append("g")
            .attr("transform", `translate(0,${innerHeight})`)
            .attr("class", "x-axis");

        const yAxisG = g.append("g")
            .attr("transform", `translate(${innerWidth}, 0)`)
            .attr("class", "y-axis");

        // Chart Content (Clipped)
        const chartBody = g.append("g")
            .attr("clip-path", "url(#chart-clip)");

        // --- 3. CROSSHAIR SETUP (Hidden by default) ---
        const crosshair = g.append("g").style("display", "none");
        
        const crosshairX = crosshair.append("line")
            .attr("stroke", "#ffffff")
            .attr("stroke-dasharray", "3 3")
            .attr("stroke-opacity", 0.5)
            .attr("y1", 0)
            .attr("y2", innerHeight);

        const crosshairY = crosshair.append("line")
            .attr("stroke", "#ffffff")
            .attr("stroke-dasharray", "3 3")
            .attr("stroke-opacity", 0.5)
            .attr("x1", 0)
            .attr("x2", innerWidth);

        // --- 4. RENDERING HELPER ---
        const updateChart = (newXScale) => {
            xAxisG.call(d3.axisBottom(newXScale).ticks(6));
            yAxisG.call(d3.axisRight(yScale));

            chartBody.selectAll(".indicator").remove();

            // Indicators
            if (indicators.bollinger) {
                const bbands = calculateBollinger(formattedData, 20, 2);
                const area = d3.area()
                    .x(d => newXScale(d.date))
                    .y0(d => yScale(d.lower))
                    .y1(d => yScale(d.upper))
                    .curve(d3.curveBasis);
                chartBody.append("path").datum(bbands).attr("class", "indicator").attr("fill", "rgba(41, 98, 255, 0.1)").attr("d", area);
            }
            if (indicators.sma) {
                const smaData = calculateSMA(formattedData, 20);
                const line = d3.line().x(d => newXScale(d.date)).y(d => yScale(d.value)).curve(d3.curveBasis);
                chartBody.append("path").datum(smaData).attr("class", "indicator").attr("fill", "none").attr("stroke", "#ff9800").attr("stroke-width", 1.5).attr("d", line);
            }

            // Candles
            const domain = newXScale.domain();
            const daysInView = (domain[1] - domain[0]) / (1000 * 60 * 60 * 24);
            const dynamicCandleWidth = Math.max(1, (innerWidth / daysInView) * 0.6);

            const candles = chartBody.selectAll(".candle-group")
                .data(formattedData.filter(d => d.date >= domain[0] && d.date <= domain[1]), d => d.date);

            candles.exit().remove();
            const enter = candles.enter().append("g").attr("class", "candle-group");

            enter.append("line").attr("class", "wick").merge(candles.select(".wick"))
                .attr("x1", d => newXScale(d.date)).attr("x2", d => newXScale(d.date))
                .attr("y1", d => yScale(d.high)).attr("y2", d => yScale(d.low))
                .attr("stroke", d => d.close > d.open ? "#00c853" : "#d50000").attr("stroke-width", 1);

            enter.append("rect").attr("class", "body").merge(candles.select(".body"))
                .attr("x", d => newXScale(d.date) - dynamicCandleWidth / 2)
                .attr("y", d => yScale(Math.max(d.open, d.close)))
                .attr("width", dynamicCandleWidth)
                .attr("height", d => Math.abs(yScale(d.open) - yScale(d.close)))
                .attr("fill", d => d.close > d.open ? "#00c853" : "#d50000");
        };

        // --- 5. ZOOM ---
        const zoom = d3.zoom()
            .scaleExtent([1, 20])
            .translateExtent([[0, 0], [innerWidth, innerHeight]])
            .extent([[0, 0], [innerWidth, innerHeight]])
            .on("zoom", (event) => {
                currentTransform.current = event.transform;
                updateChart(event.transform.rescaleX(xScale));
            });

        if (!enableSelection) {
            svg.call(zoom).call(zoom.transform, currentTransform.current);
        } else {
            svg.on(".zoom", null);
            updateChart(xScale);
        }

        // --- 6. BRUSH ---
        if (enableSelection) {
            const brush = d3.brushX().extent([[0, 0], [innerWidth, innerHeight]])
                .on("end", (event) => {
                    if (!event.selection) { onSelectionChange(null); return; }
                    const [x0, x1] = event.selection;
                    onSelectionChange({ start: xScale.invert(x0), end: xScale.invert(x1) });
                });
            g.append("g").attr("class", "brush").call(brush);
        }

        // --- 7. MOUSE OVERLAY (Crosshair Logic) ---
        if (!enableSelection) {
            // Initial Draw
            if (currentTransform.current === d3.zoomIdentity) updateChart(xScale);
            else updateChart(currentTransform.current.rescaleX(xScale));

            const overlay = g.append("rect")
                .attr("width", innerWidth)
                .attr("height", innerHeight)
                .attr("fill", "transparent")
                .style("pointer-events", "all")
                .on("mousemove", (event) => {
                    const t = currentTransform.current;
                    const newXScale = t.rescaleX(xScale);
                    const [x, y] = d3.pointer(event);
                    
                    // 1. Move Crosshair Lines
                    crosshair.style("display", null);
                    crosshairX.attr("transform", `translate(${x}, 0)`);
                    crosshairY.attr("transform", `translate(0, ${y})`);

                    // 2. Tooltip Logic
                    const hoveredDate = newXScale.invert(x);
                    const bisect = d3.bisector(d => d.date).left;
                    const i = bisect(formattedData, hoveredDate, 1);
                    const d0 = formattedData[i - 1];
                    const d1 = formattedData[i];
                    const d = (d1 && hoveredDate - d0.date > d1.date - hoveredDate) ? d1 : d0;

                    if (d) {
                        setTooltipData({
                            date: d.date.toLocaleDateString(),
                            open: d.open, high: d.high, low: d.low, close: d.close,
                        });
                    }
                })
                .on("mouseleave", () => {
                    setTooltipData(null);
                    crosshair.style("display", "none"); 
                });
            
            overlay.call(zoom);
        }

    }, [data, width, height, indicators, enableSelection]);

    return (
        <div style={{ position: 'relative' }}>
            <svg 
                ref={svgRef} 
                width={width} 
                height={height} 
                style={{ background: "#242424", borderRadius: "8px", cursor: enableSelection ? 'crosshair' : 'move' }}
            />
            {tooltipData && !enableSelection && (
                <div style={{
                    position: 'absolute', top: 10, left: 60,
                    background: 'rgba(0,0,0, 0.7)', padding: '8px',
                    borderRadius: '4px', color: '#fff', fontSize: '12px',
                    pointerEvents: 'none',
                    zIndex: 10
                }}>
                    <strong>{tooltipData.date}</strong> | 
                    {/* Because we coerced data to Number above, .toFixed() will now work safely */}
                    O: {tooltipData.open.toFixed(4)} | 
                    H: <span style={{color:'#00c853'}}>{tooltipData.high.toFixed(4)}</span> | 
                    L: <span style={{color:'#d50000'}}>{tooltipData.low.toFixed(4)}</span> | 
                    C: {tooltipData.close.toFixed(4)}
                </div>
            )}
             {!enableSelection && (
                 <div style={{textAlign:'center', fontSize:'10px', color:'#666', marginTop:'-25px', position:'relative', pointerEvents:'none'}}>
                    Scroll to Zoom • Drag to Pan
                 </div>
            )}
        </div>
    );
};

export default CandleChart;