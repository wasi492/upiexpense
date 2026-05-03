// Keyword-based auto-categorization for UPI transactions
const CATEGORIES = {
  'Food': [
    'swiggy', 'zomato', 'dominos', 'pizza', 'kfc', 'mcdonalds', 'mcdonald',
    'burger', 'cafe', 'restaurant', 'food', 'dining', 'eat', 'biryani',
    'hotel', 'dhabha', 'dhaba', 'subway', 'starbucks', 'dunkin', 'haldiram',
    'barbeque', 'barbeque nation', 'chaayos', 'faasos', 'box8', 'freshmenu',
    'eatfit', 'lunchbox', 'behrouz', 'biryani blues', 'wow momo'
  ],
  'Transport': [
    'uber', 'ola', 'rapido', 'metro', 'irctc', 'railway', 'train',
    'petrol', 'fuel', 'pump', 'shell', 'bpcl', 'hpcl', 'iocl',
    'fasttag', 'toll', 'bus', 'redbus', 'makemytrip', 'goibibo',
    'indigo', 'airindia', 'spicejet', 'vistara', 'airport', 'flight',
    'cab', 'auto', 'rickshaw', 'parking'
  ],
  'Shopping': [
    'amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'meesho',
    'shopclues', 'snapdeal', 'tatacliq', 'reliance', 'dmart', 'bigbasket',
    'grofers', 'blinkit', 'zepto', 'instamart', 'jiomart', 'walmart',
    'fashion', 'cloth', 'shoes', 'mall', 'mart', 'store', 'shop',
    'decathlon', 'h&m', 'zara', 'max fashion', 'pantaloons', 'lifestyle'
  ],
  'Bills': [
    'electricity', 'water', 'gas', 'broadband', 'internet', 'wifi',
    'airtel', 'jio', 'vodafone', 'bsnl', 'tata sky', 'dishtv', 'tataplay',
    'mobile recharge', 'recharge', 'bill payment', 'utility', 'municipal',
    'maintenance', 'society', 'rent', 'emi', 'loan', 'insurance',
    'lic', 'hdfc life', 'icici pru', 'sbi life', 'bajaj'
  ],
  'Entertainment': [
    'netflix', 'hotstar', 'amazon prime', 'prime video', 'disney',
    'spotify', 'gaana', 'wynk', 'youtube', 'zee5', 'sonyliv',
    'pvr', 'inox', 'cinepolis', 'bookmyshow', 'paytm movies',
    'game', 'gaming', 'steam', 'play store', 'app store',
    'subscription', 'theatre', 'movie', 'concert', 'event'
  ],
  'Healthcare': [
    'hospital', 'clinic', 'pharmacy', 'medicine', 'apollo', 'max hospital',
    'fortis', 'medanta', 'aiims', 'doctor', 'lab', 'pathology',
    'diagnostic', 'medplus', 'netmeds', '1mg', 'pharmeasy', 'practo',
    'tata 1mg', 'health', 'medical', 'dental', 'eye', 'optical'
  ],
  'Transfer': [
    'sent to', 'received from', 'transfer', 'upi', 'neft', 'imps',
    'paytm', 'phonepe', 'gpay', 'google pay', 'bhim', 'mobikwik',
    'wallet', 'cashback', 'refund'
  ]
};

function categorize(merchant, rawSms) {
  const text = `${merchant || ''} ${rawSms || ''}`.toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORIES)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return category;
      }
    }
  }

  return 'Other';
}

module.exports = { categorize };
