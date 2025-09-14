const fs = require('fs');
const path = require('path');

// Create a simple SVG icon
const svgIcon = `
<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">
  <rect width="128" height="128" fill="#667eea" rx="16"/>
  <circle cx="64" cy="64" r="32" fill="white"/>
  <rect x="48" y="48" width="32" height="32" fill="#667eea" rx="8"/>
  <text x="64" y="72" text-anchor="middle" fill="white" font-family="Arial" font-size="16" font-weight="bold">PT</text>
</svg>
`;

// Write the SVG file
fs.writeFileSync(path.join(__dirname, 'icon.svg'), svgIcon);

console.log('Icon created! Convert this SVG to PNG files or use online converters.');
console.log('Sizes needed: 16x16, 32x32, 48x48, 128x128');
console.log('You can use: https://cloudconvert.com/svg-to-png');
