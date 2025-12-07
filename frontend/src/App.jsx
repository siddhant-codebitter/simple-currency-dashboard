import { useState, useEffect, useMemo } from 'react';
import { fetchCurrencies, fetchRates } from './api';
import CandleChart from './components/CandleChart';
import './index.css';

function App() {
  const [currencies, setCurrencies] = useState([]);
  const [selectedPair, setSelectedPair] = useState('');
  
  // Data States
  const [fullData, setFullData] = useState([]); 
  const [filteredData, setFilteredData] = useState([]); 
  const [loading, setLoading] = useState(false);

  // UI Controls State
  const [timeframe, setTimeframe] = useState('ALL');
  const [indicators, setIndicators] = useState({ sma: false, bollinger: false });
  
  // New Features State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedRange, setSelectedRange] = useState(null);
  const [isFlipped, setIsFlipped] = useState(false); // <--- FLIP STATE

  // 1. Load currencies
  useEffect(() => {
    const loadCurrencies = async () => {
      const data = await fetchCurrencies();
      setCurrencies(data);
      if (data.length > 0) setSelectedPair(data[0]); 
    };
    loadCurrencies();
  }, []);

  // 2. Fetch full data
  useEffect(() => {
    if (!selectedPair) return;
    const loadRates = async () => {
      setLoading(true);
      const data = await fetchRates(selectedPair);
      setFullData(data);
      setFilteredData(data);
      setTimeframe('ALL');
      setLoading(false);
      setIsFlipped(false); // Reset flip when changing pair
    };
    loadRates();
  }, [selectedPair]);

  // 3. Handle Timeframe Filtering
  useEffect(() => {
    if (!fullData.length || isSelectionMode) return; 

    let slices = fullData;
    const daysMap = { '1M': 30, '3M': 90, '1Y': 365 };
    const days = daysMap[timeframe];

    if (days) {
       const startIndex = Math.max(0, fullData.length - days);
       slices = fullData.slice(startIndex);
    }
    setFilteredData(slices);
  }, [timeframe, fullData, isSelectionMode]);

  // --- DATA TRANSFORMATION FOR DISPLAY ---
  const displayedData = useMemo(() => {
    // Determine which dataset to use (Filtered or Full based on mode)
    const sourceData = (timeframe === 'ALL' || isSelectionMode) ? fullData : filteredData;
    
    if (!isFlipped) return sourceData;

    // Invert the data if flipped
    return sourceData.map(d => ({
        ...d,
        open: 1 / d.open,
        // CRITICAL: When flipping (A/B -> B/A), the High becomes 1/Low and Low becomes 1/High
        high: 1 / d.low, 
        low: 1 / d.high,
        close: 1 / d.close
    }));
  }, [fullData, filteredData, timeframe, isSelectionMode, isFlipped]);

  // --- HELPERS ---
  const toggleIndicator = (key) => {
    setIndicators(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getPairLabel = () => {
    if (!selectedPair) return '';
    const [base, quote] = selectedPair.split('_');
    return isFlipped ? `${quote}/${base}` : `${base}/${quote}`;
  };

  const handleDownload = () => {
    if (!selectedRange || !selectedRange.start || !selectedRange.end) return;

    const { start, end } = selectedRange;
    const exportData = displayedData.filter(d => {
        const date = new Date(d.date);
        return date >= start && date <= end;
    });

    if (exportData.length === 0) {
        alert("No data in selected range");
        return;
    }

    const headers = ["Date", "Open", "High", "Low", "Close"];
    const csvContent = [
        headers.join(","),
        ...exportData.map(d => 
            `${d.date},${d.open},${d.high},${d.low},${d.close}`
        )
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${getPairLabel().replace('/','_')}_${start.toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>Historical Currency Exchange Rate Visualization: 1-Jan-2022 to 5-Dec-2025</h2>
        
        <div className="control-group">
          <label>Select Pair</label>
          <select value={selectedPair} onChange={(e) => setSelectedPair(e.target.value)}>
            {currencies.map(pair => (
              <option key={pair} value={pair}>{pair.replace('_', '/')}</option>
            ))}
          </select>
          
          {/* FLIP BUTTON */}
          <button 
            onClick={() => setIsFlipped(!isFlipped)}
            style={{
                marginTop: '8px',
                padding: '8px',
                background: '#444',
                color: 'white',
                border: '1px solid #555',
                borderRadius: '4px',
                cursor: 'pointer'
            }}
          >
             Flip Pair ⇄
          </button>
        </div>

        <div className="control-group">
          <label>Timeframe</label>
          <div className="button-group">
             {['1M', '3M', '1Y', 'ALL'].map(tf => (
               <button 
                 key={tf}
                 className={timeframe === tf ? 'active' : ''}
                 onClick={() => { setTimeframe(tf); setIsSelectionMode(false); }}
                 disabled={isSelectionMode}
                 style={{
                   padding: '5px 8px', marginRight: '5px',
                   background: timeframe === tf && !isSelectionMode ? '#2962ff' : '#333',
                   border: 'none', color: isSelectionMode ? '#555' : 'white', borderRadius: '4px', cursor: 'pointer'
                 }}
               >
                 {tf}
               </button>
             ))}
          </div>
        </div>

        <div className="control-group">
          <label>Indicators</label>
          <div className="checkbox-group" style={{display:'flex', flexDirection:'column', gap:'5px'}}>
            <label><input type="checkbox" checked={indicators.sma} onChange={() => toggleIndicator('sma')} /> SMA (20)</label>
            <label><input type="checkbox" checked={indicators.bollinger} onChange={() => toggleIndicator('bollinger')} /> Bollinger</label>
          </div>
        </div>

        {/* CUSTOM SELECTION */}
        <div className="control-group" style={{marginTop: '20px', borderTop:'1px solid #444', paddingTop:'20px'}}>
            <label style={{color: '#00c853'}}>Data Tools</label>
            <button 
                onClick={() => {
                    setIsSelectionMode(!isSelectionMode);
                    setSelectedRange(null); 
                }}
                style={{
                    width: '100%', padding: '10px',
                    background: isSelectionMode ? '#d50000' : '#444',
                    color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginBottom: '10px'
                }}
            >
                {isSelectionMode ? "Stop Selection" : "Select Range"}
            </button>

            {isSelectionMode && (
                <button 
                    onClick={handleDownload}
                    disabled={!selectedRange}
                    style={{
                        width: '100%', padding: '10px',
                        background: selectedRange ? '#00c853' : '#222',
                        color: selectedRange ? 'white' : '#555',
                        border: 'none', borderRadius: '4px', 
                        cursor: selectedRange ? 'pointer' : 'not-allowed'
                    }}
                >
                    Download CSV
                </button>
            )}
            {selectedRange && <div style={{fontSize:'11px', color:'#aaa', marginTop:'5px'}}>Range Selected</div>}
        </div>

      </aside>

      <main className="dashboard">
        <header>
          <h1>{getPairLabel()} Overview</h1>
          <p>
             {isSelectionMode 
                ? "Drag markers to select a range to download." 
                : "Scroll to Zoom • Drag to Pan"}
          </p>
        </header>

        <div className="chart-container">
          {loading ? (
            <p>Loading Chart...</p>
          ) : (
            <CandleChart 
              // We pass the processed (potentially flipped) data here
              data={displayedData} 
              width={800} 
              height={500} 
              indicators={indicators}
              enableSelection={isSelectionMode}
              onSelectionChange={setSelectedRange}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;