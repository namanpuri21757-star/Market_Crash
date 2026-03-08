/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, TrendingDown, AlertCircle, DollarSign, Package, Clock, Trophy, RefreshCw } from 'lucide-react';

// --- Constants & Types ---

type CommodityId = 'oil' | 'wheat' | 'tech' | 'gold' | 'coffee';

interface Commodity {
  id: CommodityId;
  name: string;
  symbol: string;
  basePrice: number;
  unit: string;
}

const COMMODITIES: Record<CommodityId, Commodity> = {
  oil: { id: 'oil', name: 'Crude Oil', symbol: '🛢', basePrice: 85, unit: 'barrel' },
  wheat: { id: 'wheat', name: 'Wheat', symbol: '🌾', basePrice: 6.40, unit: 'bushel' },
  tech: { id: 'tech', name: 'Tech Index', symbol: '💻', basePrice: 142, unit: 'unit' },
  gold: { id: 'gold', name: 'Gold', symbol: '🥇', basePrice: 1920, unit: 'oz' },
  coffee: { id: 'coffee', name: 'Coffee', symbol: '☕', basePrice: 2.10, unit: 'lb' },
};

interface EconomicEvent {
  id: string;
  title: string;
  affected: CommodityId[];
  impacts: Partial<Record<CommodityId, number>>; // Multiplier, e.g., 1.1 for +10%
  shiftType: 'Supply' | 'Demand';
  direction: 'UP' | 'DOWN';
  description: string;
}

const EVENT_BANK: EconomicEvent[] = [
  { id: 'opec', title: '🚨 OPEC cuts oil production by 2M barrels/day', affected: ['oil'], impacts: { oil: 1.10 }, shiftType: 'Supply', direction: 'DOWN', description: 'Oil supply DOWN' },
  { id: 'drought', title: '🌧 Severe drought destroys 30% of U.S. wheat crop', affected: ['wheat'], impacts: { wheat: 1.12 }, shiftType: 'Supply', direction: 'DOWN', description: 'Wheat supply DOWN' },
  { id: 'aichip', title: '📱 New AI chip announced — investor frenzy', affected: ['tech'], impacts: { tech: 1.09 }, shiftType: 'Demand', direction: 'UP', description: 'Tech demand UP' },
  { id: 'bank', title: '🏦 Banking crisis fears spread globally', affected: ['gold'], impacts: { gold: 1.07 }, shiftType: 'Demand', direction: 'UP', description: 'Gold demand UP' },
  { id: 'brazil', title: '🌿 Perfect growing season in Brazil', affected: ['coffee'], impacts: { coffee: 0.92 }, shiftType: 'Supply', direction: 'UP', description: 'Coffee supply UP' },
  { id: 'evboom', title: '⚡ Electric vehicles boom — oil demand falls', affected: ['oil'], impacts: { oil: 0.91 }, shiftType: 'Demand', direction: 'DOWN', description: 'Oil demand DOWN' },
  { id: 'wheatban', title: '🇷🇺 Major wheat-exporting nation bans exports', affected: ['wheat'], impacts: { wheat: 1.15 }, shiftType: 'Supply', direction: 'DOWN', description: 'Wheat supply DOWN' },
  { id: 'fed', title: '💸 Fed raises interest rates sharply', affected: ['tech', 'gold'], impacts: { tech: 0.92, gold: 1.05 }, shiftType: 'Demand', direction: 'DOWN', description: 'Tech demand DOWN, Gold UP' },
  { id: 'techearn', title: '🤖 Tech earnings disappoint Wall Street', affected: ['tech'], impacts: { tech: 0.89 }, shiftType: 'Demand', direction: 'DOWN', description: 'Tech demand DOWN' },
  { id: 'frost', title: '☕ Frost kills Colombian coffee harvest', affected: ['coffee'], impacts: { coffee: 1.11 }, shiftType: 'Supply', direction: 'DOWN', description: 'Coffee supply DOWN' },
  { id: 'shipping', title: '🛳 Global shipping restored — supply chains recover', affected: ['oil'], impacts: { oil: 0.94 }, shiftType: 'Demand', direction: 'DOWN', description: 'Oil demand DOWN' },
  { id: 'recession', title: '📉 Recession fears spike — investors flee to safety', affected: ['gold'], impacts: { gold: 1.10 }, shiftType: 'Demand', direction: 'UP', description: 'Gold demand UP' },
];

interface Trade {
  commodityId: CommodityId;
  units: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
}

// --- Helper Components ---

const Sparkline = ({ data }: { data: number[] }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (data.length < 2) return;

    const min = Math.min(...data) * 0.99;
    const max = Math.max(...data) * 1.01;
    const range = max - min;

    ctx.beginPath();
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    data.forEach((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [data]);

  return <canvas ref={canvasRef} width={200} height={40} className="w-full h-10 opacity-80" />;
};

const SupplyDemandDiagram = ({ shiftType, direction }: { shiftType: 'Supply' | 'Demand', direction: 'UP' | 'DOWN' }) => {
  return (
    <svg width="80" height="80" viewBox="0 0 100 100" className="bg-black/20 rounded p-1">
      {/* Axes */}
      <line x1="10" y1="10" x2="10" y2="90" stroke="#ffaa00" strokeWidth="2" />
      <line x1="10" y1="90" x2="90" y2="90" stroke="#ffaa00" strokeWidth="2" />
      <text x="5" y="15" fill="#ffaa00" fontSize="10" fontFamily="VT323">P</text>
      <text x="85" y="98" fill="#ffaa00" fontSize="10" fontFamily="VT323">Q</text>

      {/* Curves */}
      {/* Demand - Downward sloping */}
      <line x1="20" y1="20" x2="80" y2="80" stroke="#ffaa00" strokeWidth="1" strokeDasharray="2" opacity="0.5" />
      <text x="82" y="82" fill="#ffaa00" fontSize="8" opacity="0.5">D</text>
      
      {/* Supply - Upward sloping */}
      <line x1="20" y1="80" x2="80" y2="20" stroke="#ffaa00" strokeWidth="1" strokeDasharray="2" opacity="0.5" />
      <text x="82" y="22" fill="#ffaa00" fontSize="8" opacity="0.5">S</text>

      {/* Shifted Curves */}
      {shiftType === 'Demand' ? (
        <>
          <line 
            x1={direction === 'UP' ? "35" : "5"} 
            y1={direction === 'UP' ? "20" : "20"} 
            x2={direction === 'UP' ? "95" : "65"} 
            y2={direction === 'UP' ? "80" : "80"} 
            stroke="#39ff14" strokeWidth="2" 
          />
          <path d={direction === 'UP' ? "M 40 45 L 60 45 L 55 40 M 60 45 L 55 50" : "M 40 45 L 20 45 L 25 40 M 20 45 L 25 50"} fill="none" stroke="#39ff14" strokeWidth="2" />
        </>
      ) : (
        <>
          <line 
            x1={direction === 'UP' ? "35" : "5"} 
            y1={direction === 'UP' ? "80" : "80"} 
            x2={direction === 'UP' ? "95" : "65"} 
            y2={direction === 'UP' ? "20" : "20"} 
            stroke="#ff2244" strokeWidth="2" 
          />
          <path d={direction === 'UP' ? "M 40 55 L 60 55 L 55 50 M 60 55 L 55 60" : "M 40 55 L 20 55 L 25 50 M 20 55 L 25 60"} fill="none" stroke="#ff2244" strokeWidth="2" />
        </>
      )}
    </svg>
  );
};

// --- Main App ---

export default function App() {
  // Game State
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [timeLeft, setTimeLeft] = useState(180); // 3 minutes
  const [cash, setCash] = useState(10000);
  const [holdings, setHoldings] = useState<Record<CommodityId, number>>({
    oil: 0, wheat: 0, tech: 0, gold: 0, coffee: 0
  });
  const [prices, setPrices] = useState<Record<CommodityId, number>>({
    oil: 85, wheat: 6.40, tech: 142, gold: 1920, coffee: 2.10
  });
  const [priceHistory, setPriceHistory] = useState<Record<CommodityId, number[]>>({
    oil: [85], wheat: [6.40], tech: [142], gold: [1920], coffee: [2.10]
  });
  const [trades, setTrades] = useState<Trade[]>([]);
  
  // Event State
  const [currentEvent, setCurrentEvent] = useState<EconomicEvent | null>(null);
  const [eventQueue, setEventQueue] = useState<EconomicEvent[]>([]);
  const [activeImpacts, setActiveImpacts] = useState<Record<CommodityId, { multiplier: number, ticksLeft: number }[]>>({
    oil: [], wheat: [], tech: [], gold: [], coffee: []
  });

  // UI State
  const [buyModal, setBuyModal] = useState<CommodityId | null>(null);
  const [sellModal, setSellModal] = useState<CommodityId | null>(null);
  const [buyAmount, setBuyAmount] = useState<string>('');
  const [sellAmount, setSellAmount] = useState<string>('');

  // --- Game Loop Logic ---

  // 1. Timer & Event Trigger
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleGameOver();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, gameOver]);

  // 2. Event Dispatcher (every 15s)
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const triggerEvent = () => {
      let availableEvents = eventQueue.length > 0 ? eventQueue : [...EVENT_BANK].sort(() => Math.random() - 0.5);
      const event = availableEvents.pop()!;
      setEventQueue(availableEvents);
      setCurrentEvent(event);

      // Apply impact over 6 ticks (12 seconds total)
      setActiveImpacts(prev => {
        const next = { ...prev };
        Object.entries(event.impacts).forEach(([id, multiplier]) => {
          const cid = id as CommodityId;
          // We want the total multiplier to be reached in 6 ticks. 
          // Each tick multiplier = Math.pow(totalMultiplier, 1/6)
          const tickMultiplier = Math.pow(multiplier as number, 1/6);
          next[cid] = [...(next[cid] || []), { multiplier: tickMultiplier, ticksLeft: 6 }];
        });
        return next;
      });

      // Hide banner after 8s
      setTimeout(() => setCurrentEvent(null), 8000);
    };

    // Initial event after 5s, then every 15s
    const firstEvent = setTimeout(triggerEvent, 5000);
    const eventInterval = setInterval(triggerEvent, 15000);

    return () => {
      clearTimeout(firstEvent);
      clearInterval(eventInterval);
    };
  }, [gameStarted, gameOver]);

  // 3. Price Update Loop (every 2s)
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const priceInterval = setInterval(() => {
      setPrices((prevPrices) => {
        const newPrices = { ...prevPrices };
        const newHistory = { ...priceHistory };

        Object.keys(newPrices).forEach((id) => {
          const cid = id as CommodityId;
          let currentPrice = newPrices[cid];

          // Random Drift: ±0.5% to ±2%
          const drift = 1 + (Math.random() * 0.03 - 0.015); // -1.5% to +1.5%
          currentPrice *= drift;

          // Apply Event Impacts
          const impacts = activeImpacts[cid];
          if (impacts && impacts.length > 0) {
            impacts.forEach(imp => {
              currentPrice *= imp.multiplier;
            });
            
            // Decrement ticks left for impacts
            setActiveImpacts(prev => ({
              ...prev,
              [cid]: prev[cid].map(i => ({ ...i, ticksLeft: i.ticksLeft - 1 })).filter(i => i.ticksLeft > 0)
            }));
          }

          newPrices[cid] = parseFloat(currentPrice.toFixed(2));
          
          // Update History (keep last 20)
          const history = [...(newHistory[cid] || []), newPrices[cid]];
          if (history.length > 20) history.shift();
          newHistory[cid] = history;
        });

        setPriceHistory(newHistory);
        return newPrices;
      });
    }, 2000);

    return () => clearInterval(priceInterval);
  }, [gameStarted, gameOver, activeImpacts, priceHistory]);

  // --- Actions ---

  const handleStart = () => {
    setGameStarted(true);
    setGameOver(false);
    setTimeLeft(180);
    setCash(10000);
    setHoldings({ oil: 0, wheat: 0, tech: 0, gold: 0, coffee: 0 });
    setPrices({ oil: 85, wheat: 6.40, tech: 142, gold: 1920, coffee: 2.10 });
    setPriceHistory({ oil: [85], wheat: [6.40], tech: [142], gold: [1920], coffee: [2.10] });
    setTrades([]);
    setEventQueue([]);
    setCurrentEvent(null);
    setActiveImpacts({ oil: [], wheat: [], tech: [], gold: [], coffee: [] });
  };

  const handleGameOver = () => {
    setGameOver(true);
    // Auto-sell all holdings
    setPrices(currentPrices => {
      setHoldings(currentHoldings => {
        const finalTrades: Trade[] = [];
        let finalCash = cash;
        
        Object.entries(currentHoldings).forEach(([id, units]) => {
          if (units > 0) {
            const cid = id as CommodityId;
            const price = currentPrices[cid];
            const value = units * price;
            finalCash += value;
            
            // For simplicity in results, we'll just log the final liquidation as a trade
            // if there were no previous trades for this commodity, or just to show the exit.
            // Realistically we'd track average entry price.
          }
        });
        
        setCash(finalCash);
        return currentHoldings;
      });
      return currentPrices;
    });
  };

  const handleBuy = (id: CommodityId) => {
    const amount = parseInt(buyAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    const maxAffordable = Math.floor(cash / prices[id]);
    const canHold = 100 - holdings[id];
    const actualBuy = Math.min(amount, maxAffordable, canHold);

    if (actualBuy > 0) {
      const cost = actualBuy * prices[id];
      setCash(prev => prev - cost);
      setHoldings(prev => ({ ...prev, [id]: prev[id] + actualBuy }));
      
      // Track trade entry
      setTrades(prev => [...prev, {
        commodityId: id,
        units: actualBuy,
        entryPrice: prices[id],
        exitPrice: 0,
        pnl: 0
      }]);
    }
    setBuyModal(null);
    setBuyAmount('');
  };

  const handleSell = (id: CommodityId) => {
    const amount = parseInt(sellAmount);
    if (isNaN(amount) || amount <= 0) return;

    const actualSell = Math.min(amount, holdings[id]);

    if (actualSell > 0) {
      const revenue = actualSell * prices[id];
      setCash(prev => prev + revenue);
      setHoldings(prev => ({ ...prev, [id]: prev[id] - actualSell }));

      // Update trade history (find the oldest open trade for this commodity and "close" it)
      // This is a simplified FIFO model for the results screen
      setTrades(prev => {
        const newTrades = [...prev];
        let remainingToSell = actualSell;
        for (let i = 0; i < newTrades.length; i++) {
          if (newTrades[i].commodityId === id && newTrades[i].exitPrice === 0) {
            const sellFromThis = Math.min(remainingToSell, newTrades[i].units);
            // If selling partial, we should technically split the trade record
            // But for a simple game, we'll just mark the exit price
            newTrades[i].exitPrice = prices[id];
            newTrades[i].pnl = (prices[id] - newTrades[i].entryPrice) * sellFromThis;
            remainingToSell -= sellFromThis;
            if (remainingToSell <= 0) break;
          }
        }
        return newTrades;
      });
    }
    setSellModal(null);
    setSellAmount('');
  };

  const portfolioValue = useMemo(() => {
    return Object.entries(holdings).reduce((total, [id, units]) => {
      return total + (units * prices[id as CommodityId]);
    }, 0);
  }, [holdings, prices]);

  const totalNetWorth = cash + portfolioValue;
  const totalPnL = totalNetWorth - 10000;
  const pnlPercent = (totalPnL / 10000) * 100;

  const getGrade = (p: number) => {
    if (p >= 20) return { grade: 'A', title: 'Market Wizard' };
    if (p >= 10) return { grade: 'B', title: 'Solid Trader' };
    if (p >= 0) return { grade: 'C', title: 'Broke Even' };
    if (p >= -15) return { grade: 'D', title: 'Called the Wrong Direction' };
    return { grade: 'F', title: 'Liquidated' };
  };

  // --- Render Helpers ---

  if (!gameStarted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
        <div className="crt-overlay" />
        <div className="noise" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl w-full trading-card p-8 text-center bg-black/40 backdrop-blur-sm"
        >
          <h1 className="text-6xl font-display mb-4 text-white tracking-widest">MARKET CRASH</h1>
          <p className="text-xl mb-8 text-amber-400 leading-relaxed">
            WELCOME TO THE 1985 COMMODITIES FLOOR. <br />
            YOU HAVE 3 MINUTES TO TURN $10,000 INTO A FORTUNE. <br />
            WATCH THE NEWS. PREDICT THE SHIFTS. DON'T GET WIPED OUT.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left text-sm opacity-80">
            <div className="border border-amber-900/50 p-3 rounded">
              <h3 className="font-display text-lg mb-1">CONTROLS</h3>
              <p>• BUY/SELL commodities (Max 100 units)</p>
              <p>• Prices update every 2 seconds</p>
              <p>• Events fire every 15 seconds</p>
            </div>
            <div className="border border-amber-900/50 p-3 rounded">
              <h3 className="font-display text-lg mb-1">ECON 101</h3>
              <p>• Supply DOWN ➔ Price UP</p>
              <p>• Demand UP ➔ Price UP</p>
              <p>• Opportunity Cost is real!</p>
            </div>
          </div>

          <button 
            onClick={handleStart}
            className="bg-amber-500 hover:bg-amber-400 text-black px-12 py-4 text-3xl rounded-none transition-all active:scale-95"
          >
            INITIALIZE TERMINAL
          </button>
        </motion.div>
      </div>
    );
  }

  if (gameOver) {
    const { grade, title } = getGrade(pnlPercent);
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
        <div className="crt-overlay" />
        <div className="noise" />
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-3xl w-full trading-card p-8 bg-black/60"
        >
          <h2 className="text-5xl font-display mb-2 text-white">TRADING SESSION CLOSED</h2>
          <div className="h-1 bg-amber-500 mb-6" />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center">
              <p className="text-xs uppercase opacity-60">Final Net Worth</p>
              <p className="text-4xl font-display">${totalNetWorth.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="text-center">
              <p className="text-xs uppercase opacity-60">Total Profit/Loss</p>
              <p className={`text-4xl font-display ${totalPnL >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                {totalPnL >= 0 ? '+' : ''}${totalPnL.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="text-center">
              <p className="text-xs uppercase opacity-60">Performance Grade</p>
              <p className="text-6xl font-display text-white">{grade}</p>
            </div>
          </div>

          <div className="text-center mb-8">
            <p className="text-2xl italic text-amber-400">"{title}"</p>
          </div>

          <div className="max-h-48 overflow-y-auto mb-8 border border-amber-900/30 p-2 bg-black/20">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-black/80">
                <tr className="border-b border-amber-900/50">
                  <th className="p-1">ASSET</th>
                  <th className="p-1">UNITS</th>
                  <th className="p-1">ENTRY</th>
                  <th className="p-1">EXIT</th>
                  <th className="p-1 text-right">P&L</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t, i) => (
                  <tr key={i} className="border-b border-amber-900/10">
                    <td className="p-1 uppercase">{COMMODITIES[t.commodityId].name}</td>
                    <td className="p-1">{t.units}</td>
                    <td className="p-1">${t.entryPrice.toFixed(2)}</td>
                    <td className="p-1">${t.exitPrice > 0 ? t.exitPrice.toFixed(2) : 'LIQ'}</td>
                    <td className={`p-1 text-right ${t.pnl >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                      {t.pnl >= 0 ? '+' : ''}{t.pnl.toFixed(2)}
                    </td>
                  </tr>
                ))}
                {trades.length === 0 && <tr><td colSpan={5} className="text-center p-4 opacity-40">NO TRADES EXECUTED</td></tr>}
              </tbody>
            </table>
          </div>

          <button 
            onClick={handleStart}
            className="w-full bg-amber-500 hover:bg-amber-400 text-black py-4 text-2xl flex items-center justify-center gap-2"
          >
            <RefreshCw size={24} /> RESTART SIMULATION
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative pb-12">
      <div className="crt-overlay" />
      <div className="noise" />

      {/* Top Banner / Ticker */}
      <div className="ticker-tape h-12 flex items-center px-4 justify-between sticky top-0 z-40">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <DollarSign size={18} className="text-neon-green" />
            <span className="text-xl">CASH: <span className="text-white">${cash.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
          </div>
          <div className="flex items-center gap-2">
            <Package size={18} className="text-amber-500" />
            <span className="text-xl">PORTFOLIO: <span className="text-white">${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
          </div>
          <div className="flex items-center gap-2 border-l border-amber-900/50 pl-6">
            <Trophy size={18} className={totalPnL >= 0 ? 'text-neon-green' : 'text-neon-red'} />
            <span className={`text-xl ${totalPnL >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {totalPnL >= 0 ? '+' : ''}${totalPnL.toLocaleString(undefined, { minimumFractionDigits: 2 })} ({pnlPercent.toFixed(1)}%)
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-amber-900/20 px-4 py-1 border border-amber-500/30">
          <Clock size={18} />
          <span className="text-2xl font-display text-white">
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Breaking News Banner */}
      <AnimatePresence>
        {currentEvent && (
          <motion.div 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="fixed top-12 left-0 w-full bg-[#cc0000] text-white z-50 py-3 shadow-2xl border-b-4 border-black"
          >
            <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white text-[#cc0000] font-display px-3 py-1 text-2xl animate-pulse">BREAKING NEWS</div>
                <div className="text-2xl font-display tracking-wide">{currentEvent.title}</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs uppercase opacity-80 font-bold">{currentEvent.description}</div>
                  <div className="text-sm italic">Impact: {currentEvent.direction === 'UP' ? 'Bullish' : 'Bearish'}</div>
                </div>
                <SupplyDemandDiagram shiftType={currentEvent.shiftType} direction={currentEvent.direction} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Trading Floor */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8 mt-4">
        {Object.values(COMMODITIES).map((commodity) => {
          const price = prices[commodity.id];
          const history = priceHistory[commodity.id];
          const units = holdings[commodity.id];
          const isAffected = currentEvent?.affected.includes(commodity.id);
          
          // Calculate P&L for current holdings (simplified)
          const lastTrade = [...trades].reverse().find(t => t.commodityId === commodity.id && t.exitPrice === 0);
          const unrealizedPnL = lastTrade ? (price - lastTrade.entryPrice) * units : 0;
          const unrealizedPercent = lastTrade ? ((price - lastTrade.entryPrice) / lastTrade.entryPrice) * 100 : 0;

          return (
            <motion.div 
              key={commodity.id}
              layout
              className={`trading-card p-5 flex flex-col gap-4 relative overflow-hidden ${isAffected ? 'flash-active' : ''}`}
            >
              {/* Background Symbol */}
              <div className="absolute -right-4 -bottom-4 text-8xl opacity-5 pointer-events-none">{commodity.symbol}</div>

              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm uppercase opacity-60 tracking-widest">{commodity.name}</h3>
                  <div className="text-5xl font-display text-white">${price.toFixed(2)}</div>
                  <div className="text-xs opacity-40">per {commodity.unit}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase opacity-60">Your Holdings</div>
                  <div className="text-3xl font-display">{units} <span className="text-sm opacity-40 uppercase">{commodity.unit}s</span></div>
                  {units > 0 && (
                    <div className={`text-sm font-bold ${unrealizedPnL >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                      {unrealizedPnL >= 0 ? '📈' : '📉'} {unrealizedPnL >= 0 ? '+' : ''}${unrealizedPnL.toFixed(2)} ({unrealizedPercent.toFixed(1)}%)
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-black/40 p-2 border border-amber-900/30">
                <Sparkline data={history} />
              </div>

              <div className="grid grid-cols-2 gap-4 mt-auto">
                {buyModal === commodity.id ? (
                  <div className="col-span-2 flex gap-2 animate-in fade-in slide-in-from-bottom-2">
                    <input 
                      autoFocus
                      type="number"
                      placeholder={`MAX ${Math.min(100 - units, Math.floor(cash / price))}`}
                      className="flex-1 bg-black border-2 border-amber-500 text-amber-500 px-3 py-2 font-mono outline-none"
                      value={buyAmount}
                      onChange={(e) => setBuyAmount(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleBuy(commodity.id)}
                    />
                    <button 
                      onClick={() => handleBuy(commodity.id)}
                      className="bg-neon-green text-black px-4 py-2 font-display"
                    >
                      CONFIRM
                    </button>
                    <button 
                      onClick={() => setBuyModal(null)}
                      className="bg-neon-red text-white px-4 py-2 font-display"
                    >
                      X
                    </button>
                  </div>
                ) : sellModal === commodity.id ? (
                  <div className="col-span-2 flex gap-2 animate-in fade-in slide-in-from-bottom-2">
                    <input 
                      autoFocus
                      type="number"
                      placeholder={`MAX ${units}`}
                      className="flex-1 bg-black border-2 border-amber-500 text-amber-500 px-3 py-2 font-mono outline-none"
                      value={sellAmount}
                      onChange={(e) => setSellAmount(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSell(commodity.id)}
                    />
                    <button 
                      onClick={() => handleSell(commodity.id)}
                      className="bg-neon-red text-white px-4 py-2 font-display"
                    >
                      CONFIRM
                    </button>
                    <button 
                      onClick={() => setSellModal(null)}
                      className="bg-amber-500 text-black px-4 py-2 font-display"
                    >
                      X
                    </button>
                  </div>
                ) : (
                  <>
                    <button 
                      disabled={units >= 100 || cash < price}
                      onClick={() => { setBuyModal(commodity.id); setSellModal(null); }}
                      className="bg-neon-green hover:bg-green-400 text-black py-3 text-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      BUY
                    </button>
                    <button 
                      disabled={units <= 0}
                      onClick={() => { setSellModal(commodity.id); setBuyModal(null); }}
                      className="bg-neon-red hover:bg-red-400 text-white py-3 text-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      SELL
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          );
        })}
      </main>

      {/* Footer Ticker */}
      <div className="fixed bottom-0 left-0 w-full ticker-tape h-8 flex items-center z-40">
        <div className="ticker-content text-xs uppercase tracking-widest text-amber-500/60">
          {Object.values(COMMODITIES).map(c => (
            <span key={c.id} className="mx-8">
              {c.name}: ${prices[c.id].toFixed(2)} 
              <span className={prices[c.id] > (priceHistory[c.id][priceHistory[c.id].length-2] || prices[c.id]) ? 'text-neon-green' : 'text-neon-red'}>
                {prices[c.id] > (priceHistory[c.id][priceHistory[c.id].length-2] || prices[c.id]) ? ' ▲' : ' ▼'}
              </span>
            </span>
          ))}
          {/* Duplicate for seamless loop */}
          {Object.values(COMMODITIES).map(c => (
            <span key={`${c.id}-dup`} className="mx-8">
              {c.name}: ${prices[c.id].toFixed(2)} 
              <span className={prices[c.id] > (priceHistory[c.id][priceHistory[c.id].length-2] || prices[c.id]) ? 'text-neon-green' : 'text-neon-red'}>
                {prices[c.id] > (priceHistory[c.id][priceHistory[c.id].length-2] || prices[c.id]) ? ' ▲' : ' ▼'}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
