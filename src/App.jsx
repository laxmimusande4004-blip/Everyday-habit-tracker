import { useState, useEffect, useMemo } from 'react';
import './App.css';

const THEME_COLORS = ['#2ecc71', '#3498db', '#f1c40f', '#e67e22', '#e74c3c', '#9b59b6'];

const generateTimeline = (offsetDays = 0) => {
  const dates = [];
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + offsetDays);
  
  const realTodayIso = today.toISOString().split('T')[0];

  // Generate 14 days ending at 'endDate'
  for (let i = 13; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(endDate.getDate() - i);
    const isoString = d.toISOString().split('T')[0];
    dates.push({
      dateObj: d,
      isoString: isoString,
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      dateNum: d.getDate(),
      isToday: isoString === realTodayIso,
    });
  }
  return dates;
};

const calculateStats = (completions) => {
  const datesCompleted = Object.keys(completions).filter(k => completions[k]).sort();
  
  let total = datesCompleted.length;
  let longest = 0;
  let currentStreak = 0;
  
  if (datesCompleted.length > 0) {
    let tempStreak = 1;
    let maxStreak = 1;
    for (let i = 1; i < datesCompleted.length; i++) {
      const prev = new Date(datesCompleted[i-1]);
      const curr = new Date(datesCompleted[i]);
      const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (diff === 1) {
        tempStreak++;
        maxStreak = Math.max(maxStreak, tempStreak);
      } else if (diff > 1) {
        tempStreak = 1;
      }
    }
    longest = maxStreak;

    // Current streak: look back from today
    const current = new Date();
    const todayIso = current.toISOString().split('T')[0];
    const yesterday = new Date(current);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayIso = yesterday.toISOString().split('T')[0];
    
    let activeStreak = 0;
    
    if (completions[todayIso] || completions[yesterdayIso]) {
       let d = new Date(completions[todayIso] ? todayIso : yesterdayIso);
       while(true) {
         const iso = d.toISOString().split('T')[0];
         if (completions[iso]) {
           activeStreak++;
           d.setDate(d.getDate() - 1);
         } else {
           break;
         }
       }
    }
    currentStreak = activeStreak;
  }
  
  return { total, longest, currentStreak };
};

function App() {
  const [habits, setHabits] = useState([]);
  const [newHabit, setNewHabit] = useState('');
  const [dateOffset, setDateOffset] = useState(0);
  const timeline = useMemo(() => generateTimeline(dateOffset), [dateOffset]);

  useEffect(() => {
    const saved = localStorage.getItem('everyday-habits-v2');
    if (saved) {
      setHabits(JSON.parse(saved));
    } else {
      // Clear the v1 shape to avoid collision/confusion if desired
      localStorage.removeItem('simple-habits');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('everyday-habits-v2', JSON.stringify(habits));
  }, [habits]);

  const addHabit = (e) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    const color = THEME_COLORS[habits.length % THEME_COLORS.length];
    const habit = {
      id: Date.now().toString(),
      name: newHabit.trim(),
      color: color,
      completions: {}
    };
    setHabits([...habits, habit]);
    setNewHabit('');
  };

  const toggleDay = (habitId, isoString) => {
    setHabits(habits.map(h => {
      if (h.id === habitId) {
        return {
          ...h,
          completions: {
            ...h.completions,
            [isoString]: !h.completions[isoString]
          }
        };
      }
      return h;
    }));
  };

  return (
    <div className="app-container">
      <div className="header-bar">
        <div className="logo-section">
          <div className="everyday-logo">🔲</div>
          <h2>everyday</h2>
        </div>
      </div>

      <div className="grid-container">
        {/* HEADER ROW */}
        <div className="grid-header-row">
          <div className="habit-header-cell">
            <span>HABITS</span>
            <div className="nav-controls">
              <button type="button" className="nav-btn" onClick={() => setDateOffset(d => d - 7)}>‹</button>
              {dateOffset !== 0 && (
                <button type="button" className="nav-btn today-btn" onClick={() => setDateOffset(0)}>Today</button>
              )}
              <button type="button" className="nav-btn" onClick={() => setDateOffset(d => d + 7)}>›</button>
            </div>
          </div>
          
          <div className="timeline-header">
            {timeline.map((d) => (
              <div key={d.isoString} className="date-cell">
                 {d.isToday ? (
                   <div className="today-highlight">
                     <span className="month-name">{d.monthName}</span>
                     <span className="date-num">{d.dateNum}</span>
                     <span className="day-name">{d.dayName}</span>
                   </div>
                 ) : (
                   <>
                     <span className="month-name">{d.monthName}</span>
                     <span className="date-num">{d.dateNum}</span>
                     <span className="day-name">{d.dayName}</span>
                   </>
                 )}
              </div>
            ))}
          </div>
          
          <div className="stats-header">
            <div className="stat-title">current<br/>streak</div>
            <div className="stat-title">longest<br/>streak</div>
            <div className="stat-title">total<br/>count</div>
          </div>
        </div>

        {/* HABIT ROWS */}
        <div className="grid-body">
           {habits.map((habit) => {
             const stats = calculateStats(habit.completions);
             return (
               <div key={habit.id} className="habit-row">
                 <div className="habit-name-cell">{habit.name}</div>
                 
                 <div className="timeline-cells">
                    {timeline.map(d => {
                      const done = habit.completions[d.isoString];
                      return (
                        <div 
                          key={d.isoString} 
                          className="day-check-cell"
                          style={{ backgroundColor: done ? habit.color : 'transparent' }}
                          onClick={() => toggleDay(habit.id, d.isoString)}
                        >
                        </div>
                      );
                    })}
                 </div>

                 <div className="stats-cells">
                    <div className="stat"><div className="circle" style={{ borderColor: habit.color, color: habit.color }}>{stats.currentStreak}</div></div>
                    <div className="stat"><div className="circle" style={{ borderColor: habit.color, color: habit.color }}>{stats.longest}</div></div>
                    <div className="stat total-count">{stats.total}</div>
                 </div>
               </div>
             );
           })}
        </div>

        {/* NEW HABIT ROW */}
        <div className="new-habit-row">
           <form onSubmit={addHabit} className="add-form">
             <input 
               type="text"
               placeholder="+ New Habit" 
               value={newHabit} 
               onChange={e => setNewHabit(e.target.value)} 
             />
           </form>
           <div className="bottom-border-filler"></div>
        </div>
      </div>
    </div>
  );
}

export default App;
