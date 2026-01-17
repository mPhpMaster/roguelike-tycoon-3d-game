import React, { useState, useEffect, useRef } from 'react';
import { Store, TrendingUp, AlertCircle, Skull, Trophy, RotateCcw, Coins, Heart } from 'lucide-react';

const MerchantsQuest = () => {
  const [gameState, setGameState] = useState('menu');
  const [day, setDay] = useState(1);
  const [money, setMoney] = useState(1000);
  const [health, setHealth] = useState(100);
  const [reputation, setReputation] = useState(50);
  const [inventory, setInventory] = useState({});
  const [businesses, setBusinesses] = useState([]);
  const [currentEvent, setCurrentEvent] = useState(null);
  const [eventHistory, setEventHistory] = useState([]);
  const [highScore, setHighScore] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [message, setMessage] = useState(null);

  const BUSINESS_TYPES = {
    bakery: { 
      name: '🍞 Bakery', 
      cost: 500, 
      dailyIncome: 80, 
      upkeep: 20,
      description: 'Steady income, low risk'
    },
    smithy: { 
      name: '⚒️ Smithy', 
      cost: 800, 
      dailyIncome: 150, 
      upkeep: 40,
      description: 'High income, medium risk'
    },
    tavern: { 
      name: '🍺 Tavern', 
      cost: 1200, 
      dailyIncome: 200, 
      upkeep: 60,
      description: 'Very high income, high risk'
    },
    farm: { 
      name: '🌾 Farm', 
      cost: 600, 
      dailyIncome: 100, 
      upkeep: 25,
      description: 'Seasonal income, weather dependent'
    },
    market: { 
      name: '🏪 Market Stall', 
      cost: 400, 
      dailyIncome: 60, 
      upkeep: 15,
      description: 'Low income, very low risk'
    }
  };

  const GOODS = {
    wheat: { name: '🌾 Wheat', buyPrice: 50, sellPrice: 80, demand: 0.7 },
    iron: { name: '⚙️ Iron', buyPrice: 100, sellPrice: 160, demand: 0.5 },
    cloth: { name: '🧵 Cloth', buyPrice: 70, sellPrice: 120, demand: 0.6 },
    spices: { name: '🌶️ Spices', buyPrice: 150, sellPrice: 300, demand: 0.3 },
    wine: { name: '🍷 Wine', buyPrice: 120, sellPrice: 200, demand: 0.4 }
  };

  const startGame = () => {
    setGameState('playing');
    setDay(1);
    setMoney(1000);
    setHealth(100);
    setReputation(50);
    setInventory({});
    setBusinesses([]);
    setCurrentEvent(null);
    setEventHistory([]);
    setTotalProfit(0);
    generateEvent();
  };

  const generateEvent = () => {
    const events = [
      // Trading opportunities
      {
        type: 'trade',
        title: '🚚 Merchant Caravan Arrives',
        description: 'A traveling merchant offers to sell goods at a discount!',
        choices: [
          { 
            text: 'Buy Wheat (40g)', 
            cost: 40, 
            effect: () => addInventory('wheat', 1)
          },
          { 
            text: 'Buy Iron (80g)', 
            cost: 80, 
            effect: () => addInventory('iron', 1)
          },
          { 
            text: 'Pass', 
            cost: 0, 
            effect: () => {}
          }
        ]
      },
      {
        type: 'trade',
        title: '🎪 Festival Demand',
        description: 'The town festival creates high demand for goods!',
        choices: [
          { 
            text: 'Sell all Wheat (+50% price)', 
            cost: 0, 
            effect: () => sellAll('wheat', 1.5)
          },
          { 
            text: 'Sell all Wine (+80% price)', 
            cost: 0, 
            effect: () => sellAll('wine', 1.8)
          },
          { 
            text: 'Keep inventory', 
            cost: 0, 
            effect: () => {}
          }
        ]
      },
      // Random events
      {
        type: 'event',
        title: '⚡ Storm Warning',
        description: 'A storm approaches. Your businesses might be damaged!',
        choices: [
          { 
            text: 'Protect businesses (100g)', 
            cost: 100, 
            effect: () => showMessage('✅ Businesses protected!')
          },
          { 
            text: 'Take the risk', 
            cost: 0, 
            effect: () => {
              if (Math.random() < 0.4) {
                damageBusiness();
              } else {
                showMessage('🍀 Storm passed safely!');
              }
            }
          }
        ]
      },
      {
        type: 'event',
        title: '👑 Royal Tax Collector',
        description: 'The kingdom demands taxes based on your wealth!',
        choices: [
          { 
            text: 'Pay tax (20% of money)', 
            cost: Math.floor(money * 0.2), 
            effect: () => {
              setReputation(r => Math.min(100, r + 10));
              showMessage('👑 Reputation increased!');
            }
          },
          { 
            text: 'Bribe official (150g)', 
            cost: 150, 
            effect: () => {
              if (Math.random() < 0.6) {
                showMessage('🤝 Bribe accepted!');
              } else {
                setReputation(r => Math.max(0, r - 20));
                showMessage('😠 Caught! Reputation damaged!');
              }
            }
          },
          { 
            text: 'Refuse to pay', 
            cost: 0, 
            effect: () => {
              setReputation(r => Math.max(0, r - 15));
              showMessage('📉 Reputation decreased!');
            }
          }
        ]
      },
      {
        type: 'event',
        title: '🤕 Health Crisis',
        description: 'You feel unwell. Medical treatment is needed.',
        choices: [
          { 
            text: 'Visit doctor (200g)', 
            cost: 200, 
            effect: () => {
              setHealth(h => Math.min(100, h + 30));
              showMessage('💚 Health restored!');
            }
          },
          { 
            text: 'Rest at home', 
            cost: 0, 
            effect: () => {
              setHealth(h => Math.min(100, h + 10));
              showMessage('😴 Rested, feeling slightly better');
            }
          },
          { 
            text: 'Ignore it', 
            cost: 0, 
            effect: () => {
              setHealth(h => Math.max(0, h - 10));
              showMessage('😷 Health worsened!');
            }
          }
        ]
      },
      {
        type: 'opportunity',
        title: '💡 Investment Opportunity',
        description: 'A stranger offers a risky investment deal!',
        choices: [
          { 
            text: 'Invest 300g (High Risk)', 
            cost: 300, 
            effect: () => {
              if (Math.random() < 0.4) {
                setMoney(m => m + 700);
                showMessage('💰 Investment paid off! +700g');
              } else {
                showMessage('💸 Investment failed! Lost money');
              }
            }
          },
          { 
            text: 'Decline', 
            cost: 0, 
            effect: () => showMessage('🤔 Played it safe')
          }
        ]
      },
      {
        type: 'opportunity',
        title: '🏆 Competition',
        description: 'A business competition offers prizes for the best merchant!',
        choices: [
          { 
            text: 'Enter (100g entry)', 
            cost: 100, 
            effect: () => {
              const chance = reputation / 100;
              if (Math.random() < chance) {
                setMoney(m => m + 400);
                setReputation(r => Math.min(100, r + 15));
                showMessage('🏆 Won! +400g & reputation!');
              } else {
                showMessage('😔 Lost the competition');
              }
            }
          },
          { 
            text: 'Skip', 
            cost: 0, 
            effect: () => {}
          }
        ]
      },
      {
        type: 'disaster',
        title: '🔥 Fire Outbreak!',
        description: 'A fire threatens your businesses!',
        choices: [
          { 
            text: 'Hire firefighters (250g)', 
            cost: 250, 
            effect: () => showMessage('🚒 Fire contained!')
          },
          { 
            text: 'Fight it yourself', 
            cost: 0, 
            effect: () => {
              setHealth(h => Math.max(0, h - 20));
              if (Math.random() < 0.5) {
                damageBusiness();
                showMessage('🔥 Business damaged & hurt!');
              } else {
                showMessage('😰 Exhausted but saved it!');
              }
            }
          }
        ]
      }
    ];

    const event = events[Math.floor(Math.random() * events.length)];
    setCurrentEvent(event);
  };

  const addInventory = (item, amount) => {
    setInventory(inv => ({
      ...inv,
      [item]: (inv[item] || 0) + amount
    }));
    showMessage(`📦 Acquired ${amount} ${GOODS[item].name}`);
  };

  const sellAll = (item, multiplier) => {
    const amount = inventory[item] || 0;
    if (amount > 0) {
      const profit = Math.floor(GOODS[item].sellPrice * amount * multiplier);
      setMoney(m => m + profit);
      setInventory(inv => ({ ...inv, [item]: 0 }));
      showMessage(`💰 Sold ${amount} ${GOODS[item].name} for ${profit}g!`);
      setTotalProfit(p => p + profit);
    } else {
      showMessage(`❌ No ${GOODS[item].name} in inventory`);
    }
  };

  const damageBusiness = () => {
    if (businesses.length > 0) {
      const randomIndex = Math.floor(Math.random() * businesses.length);
      setBusinesses(prev => prev.filter((_, i) => i !== randomIndex));
      showMessage('💥 A business was destroyed!');
    }
  };

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleChoice = (choice) => {
    if (choice.cost > money) {
      showMessage('❌ Not enough money!');
      return;
    }

    setMoney(m => m - choice.cost);
    choice.effect();
    setCurrentEvent(null);
    
    // Add to history
    setEventHistory(prev => [...prev, {
      day: day,
      event: currentEvent.title,
      choice: choice.text
    }]);
  };

  const buyBusiness = (type) => {
    const business = BUSINESS_TYPES[type];
    if (money >= business.cost) {
      setMoney(m => m - business.cost);
      setBusinesses(prev => [...prev, {
        id: Date.now(),
        type: type,
        name: business.name,
        income: business.dailyIncome,
        upkeep: business.upkeep,
        level: 1
      }]);
      showMessage(`🏗️ Built ${business.name}!`);
    } else {
      showMessage('❌ Not enough money!');
    }
  };

  const endDay = () => {
    // Calculate daily income
    let income = 0;
    let upkeep = 0;
    
    businesses.forEach(business => {
      const variance = 0.8 + Math.random() * 0.4; // ±20% variance
      income += Math.floor(business.income * variance);
      upkeep += business.upkeep;
    });

    const netIncome = income - upkeep;
    setMoney(m => m + netIncome);
    setTotalProfit(p => p + netIncome);

    // Health decay
    setHealth(h => {
      const newHealth = Math.max(0, h - 5);
      if (newHealth <= 0) {
        endGame('health');
        return 0;
      }
      return newHealth;
    });

    // Random reputation change
    const repChange = Math.floor(Math.random() * 10) - 5;
    setReputation(r => Math.max(0, Math.min(100, r + repChange)));

    setDay(d => d + 1);
    generateEvent();

    showMessage(`💰 Day ${day} complete! Net: ${netIncome > 0 ? '+' : ''}${netIncome}g`);
  };

  const endGame = (reason) => {
    const finalScore = money + (businesses.length * 500) + totalProfit;
    if (finalScore > highScore) {
      setHighScore(finalScore);
    }
    setGameState(reason === 'health' ? 'death' : 'broke');
  };

  useEffect(() => {
    if (gameState === 'playing' && money <= 0 && businesses.length === 0) {
      endGame('broke');
    }
  }, [money, businesses, gameState]);

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-amber-900 via-yellow-800 to-orange-900 p-4 overflow-auto">
      <div className="max-w-6xl mx-auto">
        {gameState === 'menu' && (
          <div className="flex flex-col items-center justify-center min-h-screen text-white">
            <h1 className="text-6xl md:text-8xl font-bold mb-4 text-yellow-300">⚔️ MERCHANT'S QUEST</h1>
            <p className="text-2xl md:text-3xl mb-8 text-center">Roguelike Business Tycoon</p>
            
            <div className="bg-black bg-opacity-60 rounded-lg p-8 mb-8 max-w-2xl border-4 border-yellow-500">
              <h2 className="text-3xl font-bold mb-4 text-yellow-300">📜 The Challenge</h2>
              <p className="mb-4 text-lg">Build your merchant empire in a dangerous medieval world!</p>
              <ul className="space-y-2 text-left">
                <li>🏪 <strong>Build Businesses</strong> - Bakeries, smithies, taverns & more</li>
                <li>📊 <strong>Manage Resources</strong> - Buy low, sell high</li>
                <li>⚡ <strong>Survive Events</strong> - Storms, taxes, opportunities & disasters</li>
                <li>💀 <strong>Permadeath</strong> - Lose all health or go broke = Game Over!</li>
                <li>🎲 <strong>Every run is different</strong> - Procedural events & outcomes</li>
              </ul>
              {highScore > 0 && (
                <div className="mt-6 p-4 bg-yellow-600 bg-opacity-30 rounded">
                  <p className="text-2xl">🏆 High Score: {highScore.toLocaleString()}</p>
                </div>
              )}
            </div>
            
            <button
              onClick={startGame}
              className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-3xl py-6 px-16 rounded-lg transition-transform hover:scale-110 active:scale-95 shadow-2xl"
            >
              BEGIN QUEST
            </button>
          </div>
        )}

        {gameState === 'playing' && (
          <div className="text-white">
            {/* Header Stats */}
            <div className="bg-black bg-opacity-70 rounded-lg p-4 mb-4">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div className="flex gap-6">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">📅</span>
                    <div>
                      <div className="text-sm text-gray-300">Day</div>
                      <div className="text-2xl font-bold">{day}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Coins className="text-yellow-400" size={32} />
                    <div>
                      <div className="text-sm text-gray-300">Gold</div>
                      <div className="text-2xl font-bold text-yellow-400">{money}g</div>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-6">
                  <div>
                    <div className="text-sm text-gray-300">Health</div>
                    <div className="flex items-center gap-2">
                      <div className="w-40 h-4 bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${
                            health > 60 ? 'bg-green-500' : health > 30 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${health}%` }}
                        />
                      </div>
                      <span className="font-bold">{health}%</span>
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-300">Reputation</div>
                    <div className="flex items-center gap-2">
                      <div className="w-40 h-4 bg-gray-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-blue-500 transition-all"
                          style={{ width: `${reputation}%` }}
                        />
                      </div>
                      <span className="font-bold">{reputation}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Message Banner */}
            {message && (
              <div className="bg-yellow-500 text-black font-bold text-center py-3 rounded-lg mb-4 animate-pulse text-xl">
                {message}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Left Column - Businesses & Shop */}
              <div className="lg:col-span-2 space-y-4">
                {/* Current Event */}
                {currentEvent && (
                  <div className="bg-purple-900 bg-opacity-80 rounded-lg p-6 border-4 border-purple-400">
                    <h2 className="text-3xl font-bold mb-3">{currentEvent.title}</h2>
                    <p className="text-lg mb-4">{currentEvent.description}</p>
                    <div className="space-y-3">
                      {currentEvent.choices.map((choice, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleChoice(choice)}
                          disabled={choice.cost > money}
                          className={`w-full p-4 rounded-lg font-bold text-lg transition-all ${
                            choice.cost > money
                              ? 'bg-gray-600 cursor-not-allowed opacity-50'
                              : 'bg-yellow-600 hover:bg-yellow-700 hover:scale-105 active:scale-95'
                          }`}
                        >
                          {choice.text}
                          {choice.cost > 0 && ` (${choice.cost}g)`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Shop */}
                {!currentEvent && (
                  <div className="bg-green-900 bg-opacity-80 rounded-lg p-6 border-4 border-green-400">
                    <h2 className="text-3xl font-bold mb-4">🏗️ Build Business</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {Object.entries(BUSINESS_TYPES).map(([key, biz]) => (
                        <button
                          key={key}
                          onClick={() => buyBusiness(key)}
                          disabled={money < biz.cost}
                          className={`p-4 rounded-lg text-left transition-all ${
                            money < biz.cost
                              ? 'bg-gray-700 cursor-not-allowed opacity-50'
                              : 'bg-blue-700 hover:bg-blue-600 hover:scale-105'
                          }`}
                        >
                          <div className="text-xl font-bold mb-1">{biz.name}</div>
                          <div className="text-sm text-gray-300">{biz.description}</div>
                          <div className="mt-2 flex justify-between">
                            <span className="text-yellow-400">Cost: {biz.cost}g</span>
                            <span className="text-green-400">+{biz.dailyIncome}g/day</span>
                          </div>
                        </button>
                      ))}
                    </div>
                    
                    <button
                      onClick={endDay}
                      className="w-full mt-6 bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-lg text-2xl transition-transform hover:scale-105 active:scale-95"
                    >
                      ⏭️ END DAY {day}
                    </button>
                  </div>
                )}

                {/* Your Businesses */}
                <div className="bg-blue-900 bg-opacity-80 rounded-lg p-6 border-4 border-blue-400">
                  <h2 className="text-3xl font-bold mb-4">🏪 Your Businesses ({businesses.length})</h2>
                  {businesses.length === 0 ? (
                    <p className="text-gray-300 text-center py-8">No businesses yet. Build one to start earning!</p>
                  ) : (
                    <div className="space-y-2">
                      {businesses.map((biz, idx) => (
                        <div key={biz.id} className="bg-black bg-opacity-40 p-3 rounded flex justify-between items-center">
                          <span className="font-bold text-lg">{biz.name}</span>
                          <div className="text-right">
                            <div className="text-green-400">+{biz.income}g/day</div>
                            <div className="text-red-400 text-sm">-{biz.upkeep}g upkeep</div>
                          </div>
                        </div>
                      ))}
                      <div className="bg-yellow-600 bg-opacity-30 p-3 rounded mt-4">
                        <div className="flex justify-between font-bold text-xl">
                          <span>Daily Net Income:</span>
                          <span className="text-green-400">
                            +{businesses.reduce((sum, b) => sum + b.income - b.upkeep, 0)}g
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column - Inventory & History */}
              <div className="space-y-4">
                {/* Inventory */}
                <div className="bg-amber-900 bg-opacity-80 rounded-lg p-6 border-4 border-amber-400">
                  <h2 className="text-2xl font-bold mb-4">📦 Inventory</h2>
                  {Object.keys(inventory).length === 0 ? (
                    <p className="text-gray-300 text-center">Empty</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(inventory).map(([item, amount]) => (
                        amount > 0 && (
                          <div key={item} className="bg-black bg-opacity-40 p-2 rounded flex justify-between">
                            <span>{GOODS[item].name}</span>
                            <span className="font-bold">x{amount}</span>
                          </div>
                        )
                      ))}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="bg-gray-900 bg-opacity-80 rounded-lg p-6 border-4 border-gray-400">
                  <h2 className="text-2xl font-bold mb-4">📊 Stats</h2>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Profit:</span>
                      <span className="font-bold text-green-400">{totalProfit}g</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Current Score:</span>
                      <span className="font-bold text-yellow-400">
                        {(money + businesses.length * 500 + totalProfit).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent Events */}
                <div className="bg-gray-800 bg-opacity-80 rounded-lg p-4 border-4 border-gray-500">
                  <h2 className="text-xl font-bold mb-3">📜 Recent Events</h2>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {eventHistory.slice(-5).reverse().map((event, idx) => (
                      <div key={idx} className="text-sm bg-black bg-opacity-40 p-2 rounded">
                        <div className="text-gray-400">Day {event.day}</div>
                        <div>{event.event}</div>
                        <div className="text-yellow-400">→ {event.choice}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {(gameState === 'death' || gameState === 'broke') && (
          <div className="flex flex-col items-center justify-center min-h-screen text-white">
            <h1 className="text-6xl md:text-8xl font-bold mb-4 text-red-500">
              {gameState === 'death' ? '💀 YOU DIED' : '💸 BANKRUPT'}
            </h1>
            <p className="text-2xl mb-8">
              {gameState === 'death' 
                ? 'Your health ran out on day ' + day
                : 'You ran out of money on day ' + day}
            </p>
            
            <div className="bg-black bg-opacity-70 rounded-lg p-8 mb-8 max-w-md border-4 border-red-500">
              <h2 className="text-3xl font-bold mb-4 text-yellow-300">📊 Final Stats</h2>
              <div className="space-y-3 text-xl">
                <div className="flex justify-between">
                  <span>Days Survived:</span>
                  <span className="font-bold">{day}</span>
                </div>
                <div className="flex justify-between">
                  <span>Businesses Built:</span>
                  <span className="font-bold">{businesses.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Profit:</span>
                  <span className="font-bold text-green-400">{totalProfit}g</span>
                </div>
                <div className="flex justify-between border-t-2 border-yellow-500 pt-2">
                  <span>Final Score:</span>
                  <span className="font-bold text-yellow-400">
                    {(money + businesses.length * 500 + totalProfit).toLocaleString()}
                  </span>
                </div>
              </div>
              
              {(money + businesses.length * 500 + totalProfit) > highScore && (
                <div className="mt-6 p-4 bg-yellow-600 bg-opacity-40 rounded animate-pulse">
                  <p className="text-2xl text-center">🏆 NEW HIGH SCORE! 🏆</p>
                </div>
              )}
            </div>
            
            <button
              onClick={startGame}
              className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-2xl py-4 px-12 rounded-lg transition-transform hover:scale-110 active:scale-95"
            >
              <RotateCcw className="inline mr-2" />
              TRY AGAIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MerchantsQuest;