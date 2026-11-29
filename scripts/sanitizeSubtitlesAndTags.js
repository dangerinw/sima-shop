const fs = require('fs');

function sanitizeText(str) {
  return str
    .replace(/แพ็กเกจตรงจากโรงงานจีน\s*Xiafei\s*\(#53\)/gi, 'แพ็กเกจไอดีจีนพรีเมียม')
    .replace(/Authentic\s+Xiafei\s+China\s+Supplier\s+Package/gi, 'Authentic Premium China Package')
    .replace(/"Xiafei"/g, '"Premium"')
    .replace(/Xiafei Direct/gi, 'PUBG SIAM DIRECT')
    .replace(/Xiafei\s*\(#53\)/gi, 'คลังพรีเมียม (PUBG SIAM)')
    .replace(/Xiafei/gi, 'Premium');
}

['new-react-app/src/data/smurfAccounts.js', 'new-react-app/public/data/china_stock.json'].forEach(filePath => {
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath, 'utf8');
    const cleaned = sanitizeText(raw);
    fs.writeFileSync(filePath, cleaned, 'utf8');
    console.log('Sanitized:', filePath);
  }
});
