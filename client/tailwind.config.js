export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14171F',
        stone: '#5B6270',
        line: '#E4E6EA',
        mist: '#F4F5F7',
        cobalt: { DEFAULT: '#1F4FD8', dark: '#173DA8', soft: '#E8EEFD' },
        danger: '#B42318'
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"Instrument Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
