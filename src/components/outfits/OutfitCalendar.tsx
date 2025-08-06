import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Outfit } from '../../types';
import { outfitService } from '../../services/api/outfitService';

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  outfits: Outfit[];
}

interface OutfitCalendarProps {
  onDateSelect?: (date: Date, outfits: Outfit[]) => void;
  onOutfitClick?: (outfit: Outfit) => void;
}

export const OutfitCalendar: React.FC<OutfitCalendarProps> = ({
  onDateSelect,
  onOutfitClick,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<{ [key: string]: Outfit[] }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const today = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  // Get first day of the month and calculate calendar grid
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const firstDayOfWeek = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();

  // Helper functions
  const formatDate = (date: Date): string => {
    return date.toISOString().split('T')[0];
  };

  const isSameDay = (date1: Date, date2: Date): boolean => {
    return formatDate(date1) === formatDate(date2);
  };

  // Generate calendar days
  const calendarDays: CalendarDay[] = [];

  // Add previous month's trailing days
  const prevMonth = new Date(currentYear, currentMonth - 1, 0);
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const date = new Date(currentYear, currentMonth - 1, prevMonth.getDate() - i);
    calendarDays.push({
      date,
      isCurrentMonth: false,
      isToday: isSameDay(date, today),
      outfits: calendarData[formatDate(date)] || [],
    });
  }

  // Add current month's days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(currentYear, currentMonth, day);
    calendarDays.push({
      date,
      isCurrentMonth: true,
      isToday: isSameDay(date, today),
      outfits: calendarData[formatDate(date)] || [],
    });
  }

  // Add next month's leading days to complete the grid
  const remainingDays = 42 - calendarDays.length; // 6 weeks * 7 days
  for (let day = 1; day <= remainingDays; day++) {
    const date = new Date(currentYear, currentMonth + 1, day);
    calendarDays.push({
      date,
      isCurrentMonth: false,
      isToday: isSameDay(date, today),
      outfits: calendarData[formatDate(date)] || [],
    });
  }

  // Fetch calendar data when month changes
  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

  const fetchCalendarData = async () => {
    try {
      setIsLoading(true);
      
      // Calculate start and end dates for the calendar view
      const prevMonth = new Date(currentYear, currentMonth - 1, 0);
      const startDate = new Date(currentYear, currentMonth - 1, prevMonth.getDate() - firstDayOfWeek + 1);
      const endDate = new Date(currentYear, currentMonth + 1, 42 - daysInMonth - firstDayOfWeek);
      
      const response = await outfitService.getCalendarView(
        formatDate(startDate),
        formatDate(endDate)
      );
      
      // Convert array to object for easier lookup
      const dataMap: { [key: string]: Outfit[] } = {};
      response.forEach(({ date, outfits }) => {
        dataMap[date] = outfits;
      });
      
      setCalendarData(dataMap);
    } catch (error) {
      console.error('Failed to fetch calendar data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const handleDateClick = (day: CalendarDay) => {
    setSelectedDate(day.date);
    onDateSelect?.(day.date, day.outfits);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="bg-white rounded-md shadow-subtle overflow-hidden">
      {/* Calendar Header */}
      <div className="bg-background border-b border-border px-lg py-md">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-xl text-primary">
            {monthNames[currentMonth]} {currentYear}
          </h2>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateMonth('prev')}
              className="p-2 text-secondary hover:text-primary hover:bg-white rounded-sm transition-colors duration-200"
              disabled={isLoading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1 text-sm text-secondary hover:text-primary hover:bg-white rounded-sm transition-colors duration-200"
              disabled={isLoading}
            >
              Today
            </button>
            
            <button
              onClick={() => navigateMonth('next')}
              className="p-2 text-secondary hover:text-primary hover:bg-white rounded-sm transition-colors duration-200"
              disabled={isLoading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-md">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(day => (
            <div
              key={day}
              className="text-center text-sm font-medium text-secondary py-2"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1">
          <AnimatePresence mode="wait">
            {calendarDays.map((day, index) => (
              <motion.button
                key={`${formatDate(day.date)}-${currentMonth}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2, delay: index * 0.01 }}
                onClick={() => handleDateClick(day)}
                className={`
                  relative aspect-square p-1 rounded-sm text-sm transition-all duration-200
                  ${day.isCurrentMonth 
                    ? 'text-primary hover:bg-background' 
                    : 'text-secondary/50 hover:text-secondary'
                  }
                  ${day.isToday 
                    ? 'bg-accent text-primary font-medium' 
                    : ''
                  }
                  ${selectedDate && isSameDay(day.date, selectedDate)
                    ? 'ring-2 ring-primary bg-primary/5'
                    : ''
                  }
                  ${day.outfits.length > 0 
                    ? 'font-medium' 
                    : ''
                  }
                `}
                disabled={isLoading}
              >
                <div className="flex flex-col items-center justify-center h-full">
                  <span>{day.date.getDate()}</span>
                  
                  {/* Outfit Indicators */}
                  {day.outfits.length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {day.outfits.slice(0, 3).map((outfit, _) => (
                        <div
                          key={outfit._id}
                          className={`w-1.5 h-1.5 rounded-full ${
                            outfit.aiGenerated 
                              ? 'bg-accent' 
                              : 'bg-primary'
                          }`}
                          title={outfit.name}
                        />
                      ))}
                      {day.outfits.length > 3 && (
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-secondary"
                          title={`+${day.outfits.length - 3} more`}
                        />
                      )}
                    </div>
                  )}
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        )}
      </div>

      {/* Selected Date Details */}
      {selectedDate && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="border-t border-border bg-background px-lg py-md"
        >
          <h3 className="font-medium text-primary mb-md">
            {selectedDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </h3>
          
          {calendarData[formatDate(selectedDate)]?.length > 0 ? (
            <div className="space-y-2">
              {calendarData[formatDate(selectedDate)].map(outfit => (
                <button
                  key={outfit._id}
                  onClick={() => onOutfitClick?.(outfit)}
                  className="flex items-center gap-3 w-full p-2 text-left hover:bg-white rounded-sm transition-colors duration-200"
                >
                  <div className="w-8 h-8 bg-border rounded-sm flex items-center justify-center">
                    {outfit.aiGenerated ? (
                      <span className="text-xs text-accent font-medium">AI</span>
                    ) : (
                      <svg className="w-4 h-4 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M9 1v6m6-6v6"
                        />
                      </svg>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-primary truncate">
                      {outfit.name}
                    </p>
                    <p className="text-xs text-secondary">
                      {outfit.items.length} items
                      {outfit.metadata.occasion && ` • ${outfit.metadata.occasion}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-secondary">
              No outfits planned for this date
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
};