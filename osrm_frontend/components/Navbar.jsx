import React, { useState, useEffect } from 'react';

const Navbar = ({ currentPage, onPageChange }) => {
  const [isBlurred, setIsBlurred] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsBlurred(window.scrollY > 0);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'rescue', label: 'Rescue', icon: '🚨' },
    { id: 'saved', label: 'Saved Maps', icon: '🗺️' },
    { id: 'profile', label: 'Profile', icon: '👤' }
  ];

  return (
    <div
      className={`bg-gradient-to-r from-black to-blue-500 text-white p-4 rounded-lg shadow-lg sticky top-0 z-50 flex items-center justify-between transition duration-200 ${isBlurred ? 'backdrop-blur-md' : ''}`}
    >
      <div className='text-white'>
        <h1 className='text-2xl font-bold hover:text-blue-300 transition duration-200 cursor-pointer' onClick={() => onPageChange('home')}>
          India Sea Route Navigator
        </h1>
      </div>
      <div className='flex space-x-4'>
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onPageChange(item.id)}
            className={`px-4 py-2 rounded-lg transition duration-200 ${
              currentPage === item.id
                ? 'bg-blue-600 border-b-2 border-blue-300'
                : 'hover:border-b-2 hover:border-white'
            }`}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Navbar;
