const { buildSync } = require('esbuild');
buildSync({
  entryPoints: ['frontend/App.jsx'],
  bundle: true,
  outfile: 'assets/js/app.js',
  define: { 'process.env.NODE_ENV': '"production"' },
});
