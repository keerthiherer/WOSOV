(function () {
  const STORAGE_KEY = 'wosov_state_v1';
  const UNDO_WINDOW_MS = 10000;

  const defaultState = {
    stock: [
      { id: 's1', name: 'Aashirvaad Atta', synonyms: ['atta', 'aashirvaad atta', 'aata'], unitType: 'kg', qty: 18, price: 260, reorderLevel: 10, expiry: addDays(10) },
      { id: 's2', name: 'Tata Salt', synonyms: ['tata salt', 'salt', 'uppu'], unitType: 'packet', qty: 24, price: 28, reorderLevel: 12, expiry: addDays(120) },
      { id: 's3', name: 'Amul Milk', synonyms: ['amul milk', 'amul'], unitType: 'packet', qty: 8, price: 30, reorderLevel: 10, expiry: addDays(2) },
      { id: 's4', name: 'Aavin Milk', synonyms: ['aavin milk', 'aavin'], unitType: 'packet', qty: 11, price: 29, reorderLevel: 10, expiry: addDays(4) },
      { id: 's5', name: 'Parle-G', synonyms: ['parle g', 'parleg', 'parle-g', 'biscuit'], unitType: 'packet', qty: 40, price: 10, reorderLevel: 15, expiry: addDays(45) },
      { id: 's6', name: 'Sunflower Oil', synonyms: ['sunflower oil', 'oil', 'cooking oil'], unitType: 'l', qty: 6, price: 165, reorderLevel: 6, expiry: addDays(90) },
      { id: 's7', name: 'Ponni Rice', synonyms: ['ponni rice', 'rice', 'chawal', 'arisi', 'ponni'], unitType: 'kg', qty: 35, price: 72, reorderLevel: 20, expiry: addDays(180) },
      { id: 's8', name: 'Toor Dal', synonyms: ['toor dal', 'dal', 'tuvar dal', 'thuvaram paruppu', 'paruppu'], unitType: 'kg', qty: 12, price: 170, reorderLevel: 8, expiry: addDays(150) },
      { id: 's9', name: 'Sugar', synonyms: ['sugar', 'cheeni', 'sakkarai'], unitType: 'kg', qty: 14, price: 46, reorderLevel: 10, expiry: addDays(200) },
      { id: 's10', name: 'Onions', synonyms: ['onion', 'onions', 'pyaaz', 'vengayam'], unitType: 'kg', qty: 9, price: 38, reorderLevel: 12, expiry: addDays(5) }
    ],
    suppliers: [
      { name: 'Sri Lakshmi Traders', phone: '+91 98765 11001', items: ['Ponni Rice', 'Sugar', 'Toor Dal'] },
      { name: 'Kaveri Distributors', phone: '+91 98765 11002', items: ['Aashirvaad Atta', 'Sunflower Oil', 'Tata Salt'] },
      { name: 'Fresh Dairy Link', phone: '+91 98765 11003', items: ['Amul Milk', 'Aavin Milk'] }
    ],
    salesToday: [],
    shrinkage: [],
    customerOrders: [],
    supplierOrders: [],
    actions: [],
    cashToday: 0,
    upiToday: 0,
    creditToday: 0,
    pendingSync: false
  };

  let state = loadState();
  if (!state || !state.stock || state.stock.length === 0) {
    state = cloneDefault();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e){}
  }
  let undoStack = null;
  let undoTimer = null;

  const els = {
    tabs: document.querySelectorAll('.tab-btn'),
    panels: document.querySelectorAll('.tab-panel'),
    ownerLang: document.getElementById('ownerLang'),
    customerLang: document.getElementById('customerLang'),
    offlinePill: document.getElementById('offlinePill'),
    metricSales: document.getElementById('metricSales'),
    metricTxn: document.getElementById('metricTxn'),
    metricCash: document.getElementById('metricCash'),
    metricUpi: document.getElementById('metricUpi'),
    metricCredit: document.getElementById('metricCredit'),
    metricStockValue: document.getElementById('metricStockValue'),
    metricLowStock: document.getElementById('metricLowStock'),
    metricShrinkage: document.getElementById('metricShrinkage'),
    metricOrders: document.getElementById('metricOrders'),
    alertsRow: document.getElementById('alertsRow'),
    recentActions: document.getElementById('recentActions'),
    voiceStateText: document.getElementById('voiceStateText'),
    voiceCardTitle: document.getElementById('voiceCardTitle'),
    voiceCardBody: document.getElementById('voiceCardBody'),
    voiceCardActions: document.getElementById('voiceCardActions'),
    heardText: document.getElementById('heardText'),
    stockGrid: document.getElementById('stockGrid'),
    supplierList: document.getElementById('supplierList'),
    poList: document.getElementById('poList'),
    salesList: document.getElementById('salesList'),
    shrinkList: document.getElementById('shrinkList'),
    micBtn: document.getElementById('micBtn'),
    micLabel: document.getElementById('micLabel'),
    micHint: document.getElementById('micHint'),
    undoToast: document.getElementById('undoToast'),
    undoBtn: document.getElementById('undoBtn'),
    custHindi: document.getElementById('custHindi'),
    custToTamil: document.getElementById('custToTamil'),
    ownerTamilReply: document.getElementById('ownerTamilReply'),
    ownerToHindi: document.getElementById('ownerToHindi'),
    btnTranslateDemo: document.getElementById('btnTranslateDemo'),
    btnSaveCustOrder: document.getElementById('btnSaveCustOrder'),
    connectivityHint: document.getElementById('connectivityHint'),
    lastSync: document.getElementById('lastSync')
  };

  function addDays(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function cloneDefault() {
    try { return JSON.parse(JSON.stringify(defaultState)); } catch(e) { return defaultState; }
  }
  function loadState() {
    try {
      if (!localStorage.getItem('wosov_reset_v2')) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem('wosov_reset_v2', '1');
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      const base = cloneDefault();
      if (parsed && Array.isArray(parsed.stock) && parsed.stock.length >= 5) base.stock = parsed.stock;
      if (!base.stock || base.stock.length === 0) base.stock = cloneDefault().stock;
      if (parsed && Array.isArray(parsed.suppliers) && parsed.suppliers.length > 0) base.suppliers = parsed.suppliers;
      if (!base.suppliers || base.suppliers.length === 0) base.suppliers = cloneDefault().suppliers;
      base.salesToday = Array.isArray(parsed && parsed.salesToday) ? parsed.salesToday : base.salesToday;
      base.shrinkage = Array.isArray(parsed && parsed.shrinkage) ? parsed.shrinkage : base.shrinkage;
      base.customerOrders = Array.isArray(parsed && parsed.customerOrders) ? parsed.customerOrders : base.customerOrders;
      base.supplierOrders = Array.isArray(parsed && parsed.supplierOrders) ? parsed.supplierOrders : base.supplierOrders;
      base.actions = Array.isArray(parsed && parsed.actions) ? parsed.actions : base.actions;
      if (parsed && typeof parsed.cashToday === 'number') base.cashToday = parsed.cashToday;
      if (parsed && typeof parsed.upiToday === 'number') base.upiToday = parsed.upiToday;
      if (parsed && typeof parsed.creditToday === 'number') base.creditToday = parsed.creditToday;
      return base;
    } catch (e) {
      try { localStorage.removeItem(STORAGE_KEY); } catch(e2){}
      return cloneDefault();
    }
  }

  function saveState(pushUndoLabel) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (pushUndoLabel) showUndo(pushUndoLabel);
    renderAll();
  }

  function showUndo(label) {
    undoStack = JSON.stringify(state);
    els.undoToast.classList.add('show');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      els.undoToast.classList.remove('show');
      undoStack = null;
    }, UNDO_WINDOW_MS);
  }

  function doUndo() {
    if (!undoStack) return;
    try {
      state = JSON.parse(undoStack);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      undoStack = null;
      els.undoToast.classList.remove('show');
      renderAll();
      speakText('Last action undone.', els.ownerLang.value);
      addAction('Undo applied');
    } catch (e) {}
  }
  els.undoBtn.addEventListener('click', doUndo);
  els.undoBtn.addEventListener('touchend', (e) => { e.preventDefault(); doUndo(); }, { passive: false });

  function addAction(text) {
    state.actions.unshift({ text, at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) });
    state.actions = state.actions.slice(0, 8);
  }

  // Tabs
  function activateTab(btn) {
    els.tabs.forEach(b => b.classList.remove('active'));
    els.panels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const panel = document.getElementById('tab-' + btn.dataset.tab);
    if (panel) panel.classList.add('active');
  }
  els.tabs.forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn));
    btn.addEventListener('touchend', (e) => { e.preventDefault(); activateTab(btn); }, { passive: false });
  });

  // Network simulation
  function updateNetwork() {
    const online = navigator.onLine;
    els.offlinePill.textContent = online ? 'Online' : 'Offline';
    els.offlinePill.classList.toggle('off', !online);
    els.connectivityHint.textContent = online ? 'All changes saved locally' : 'Offline, awaiting synchronisation';
    if (!online) {
      state.pendingSync = true;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }
  window.addEventListener('online', updateNetwork);
  window.addEventListener('offline', updateNetwork);

  function formatINR(n) {
    return '₹' + Number(n).toLocaleString('en-IN');
  }

  function normalizeSpeech(s) {
    return (s || '').toLowerCase().replace(/[^\w\s\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function findItemBySpeech(text) {
    const t = normalizeSpeech(text);
    const candidates = state.stock.filter(it => {
      const nm = it.name.toLowerCase();
      if (t.includes(nm) || nm.split(' ').some(w => w.length > 2 && t.includes(w))) return true;
      if ((it.synonyms || []).some(s => t.includes(String(s).toLowerCase()))) return true;
      return false;
    });
    if (/\bmilk\b/.test(t) && !/\bamul\b/.test(t) && !/\baavin\b/.test(t) && candidates.some(c => /milk/i.test(c.name))) {
      return { needsClarification: 'milk' };
    }
    if (candidates.length === 1) return candidates[0];
    if (candidates.length > 1) {
      // prefer explicit brand words
      const amul = candidates.find(c => /amul/i.test(c.name));
      const aavin = candidates.find(c => /aavin/i.test(c.name));
      if (/\bamul\b/.test(t) && amul) return amul;
      if (/\baavin\b/.test(t) && aavin) return aavin;
      return candidates[0];
    }
    return null;
  }

  function parseQty(text, item) {
    const t = normalizeSpeech(text);
    const raw = (text || '') + '';
    let qty = 1;
    const numWords = { one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,do:2,teen:3,char:4,paanch:5,panch:5,ek:1,dui:2,tin:3,dus:10,दो:2,तीन:3,चार:4,पांच:5,पाँच:5,एक:1,दस:10,இரண்டு:2,மூன்று:3,நான்கு:4,ஐந்து:5,ஒன்று:1,பத்து:10,இரண்டு:2 };
    for (const [w,n] of Object.entries(numWords)) {
      try { if (t.includes(w) || raw.includes(w)) { qty = n; break; } } catch(e){}
    }
    const digitMatch = (t + ' ' + raw).match(/(\d+(?:\.\d+)?)/);
    if (digitMatch) qty = parseFloat(digitMatch[1]);
    if (/\b(half|aadha|adha|ara|adai|அரை|அரைக்கிலோ|ardha|अर्धा|आधा)\b/.test(t) || /आधा|अर्ध/.test(raw) || /அரை/.test(raw)) {
      if (/\b(paav|quarter|கால்)\b/.test(t) || /क्वार्टर/.test(raw)) qty = 0.25;
      else qty = 0.5;
    }
    if (item && item.unitType === 'packet') {
      const packMatch = (t + ' ' + raw).match(/(\d+)\s*(packet|packets|pkt|pack|பாக்கெட்|पैकेट)/i);
      if (packMatch) qty = parseInt(packMatch[1], 10);
    }
    if (!isFinite(qty) || qty <= 0) qty = 1;
    return qty;
  }

  function speakText(text, lang) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.speak === 'function') {
        setMicState('speaking');
        window.AndroidBridge.speak(text, lang || 'en-IN');
        setTimeout(() => setMicState('idle'), Math.min(12000, (text || '').length * 80 + 800));
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'en-IN';
      u.rate = 0.95;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      setMicState('speaking');
      u.onend = () => setMicState('idle');
    } catch (e) {
      console.warn('TTS not available', e);
      setMicState('idle');
    }
  }

  function setMicState(stateName) {
    els.micBtn.classList.remove('idle','listening','card','speaking');
    if (stateName === 'listening') {
      els.micBtn.classList.add('listening');
      els.micLabel.textContent = 'Listening...';
      els.micHint.textContent = handsfreeMode ? 'Hands-free on: speak anytime' : 'Speak clearly';
      els.voiceStateText.textContent = handsfreeMode ? 'Hands-free listening' : 'Listening';
    } else if (stateName === 'card') {
      els.micBtn.classList.add('card');
      els.micLabel.textContent = 'Confirm on card';
      els.micHint.textContent = 'Tap Confirm/Cancel in the voice card';
      els.voiceStateText.textContent = 'Awaiting confirmation';
    } else if (stateName === 'speaking') {
      els.micBtn.classList.add('speaking');
      els.micLabel.textContent = 'Speaking';
      els.micHint.textContent = 'WOSOV replying (phone speaker)';
      els.voiceStateText.textContent = 'Speaking';
    } else {
      els.micBtn.classList.add('idle');
      els.micLabel.textContent = handsfreeMode ? 'Hands-free on' : 'Push to talk';
      els.micHint.textContent = handsfreeMode ? 'Say “Hey WOSOV…” or commands' : 'Tap mic or use Hands-free';
      els.voiceStateText.textContent = 'Mic idle';
    }
  }

  // Voice recognition (Web Speech API)
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognizer = null;
  if (SpeechRecognition) {
    recognizer = new SpeechRecognition();
    recognizer.continuous = false;
    recognizer.interimResults = false;
    recognizer.maxAlternatives = 1;
  }

  function showVoiceCard(title, body, actionsHtml) {
    // switch to Voice tab so user sees the card
    const voiceTab = document.querySelector('[data-tab="voice"]');
    const voicePanel = document.getElementById('tab-voice');
    if (voiceTab && voicePanel) {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      voiceTab.classList.add('active');
      voicePanel.classList.add('active');
    }
    els.voiceCardTitle.textContent = title;
    els.voiceCardBody.innerHTML = body;
    els.voiceCardActions.innerHTML = actionsHtml || '<div class="muted" style="font-weight:700">No actions here. Speak again or use tabs.</div>';
    // force scroll to card on mobile
    setTimeout(() => {
      const vc = document.getElementById('voiceCard');
      if (vc && vc.scrollIntoView) vc.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    setMicState('card');
  }

  function clearVoiceCard(msg) {
    els.voiceCardTitle.textContent = 'Ready';
    els.voiceCardBody.textContent = msg || 'Press the mic and speak. WOSOV will draft actions for your confirmation.';
    els.voiceCardActions.innerHTML = '';
    setMicState('idle');
  }

  function assistantSay(key, vars) {
    const lang = (els.ownerLang && els.ownerLang.value) || 'en-IN';
    const map = {
      stock_opened: { 'en-IN': 'Showing stock.', 'hi-IN': 'स्टॉक दिखा रहा हूँ।', 'ta-IN': 'பொருள் பட்டியல் காட்டப்படுகிறது.', 'te-IN': 'స్టాక్ చూపిస్తున్నాను.', 'kn-IN': 'ಸ್ಟಾಕ್ ತೋರಿಸುತ್ತಿದ್ದೇನೆ.', 'ml-IN': 'സ്റ്റോക്ക് കാണിക്കുന്നു.', 'mr-IN': 'स्टॉक दाखवत आहे.', 'bn-IN': 'স্টক দেখাচ্ছি।', 'gu-IN': 'સ્ટોક બતાવી રહ્યો છું.', 'pa-IN': 'ਸਟਾਕ ਦਿਖਾ ਰਿਹਾ ਹਾਂ।', 'ur-IN': 'اسٹاک دکھا رہا ہوں۔', 'or-IN': 'ଷ୍ଟକ ଦେଖାଉଛି।', 'as-IN': 'ষ্টক দেখুওৱা হৈছে।' },
      not_found: { 'en-IN': 'I could not find those items. Please say clearly.', 'hi-IN': 'मुझे ये सामान नहीं मिला। कृपया साफ़ बोलें।', 'ta-IN': 'பொருட்கள் கிடைக்கவில்லை. தெளிவாக சொல்லுங்கள்.', 'te-IN': 'వస్తువులు దొరకలేదు. స్పష్టంగా చెప్పండి.', 'kn-IN': 'ಸರಕು ಸಿಕ್ಕಿಲ್ಲ. ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ.', 'ml-IN': 'ഇനങ്ങൾ കണ്ടെത്താനായില്ല. വ്യക്തമായി പറയുക.', 'mr-IN': 'सामान सापडले नाही. स्पष्ट बोला.', 'bn-IN': 'পণ্য পাওয়া যায়নি। স্পষ্টভাবে বলুন।', 'gu-IN': 'વસ્તુઓ મળી નથી. સ્પષ્ટ બોલો.', 'pa-IN': 'ਸਾਮਾਨ ਨਹੀਂ ਮਿਲਿਆ। ਸਪਸ਼ਟ ਬੋਲੋ।', 'ur-IN': 'آئٹمز نہیں ملے۔ واضح بولیں۔', 'or-IN': 'ଜିନିଷ ମିଳିଲା ନାହିଁ। ସ୍ପଷ୍ଟ କୁହନ୍ତୁ।', 'as-IN': 'সামগ্রী পোৱা নগ’ল। স্পষ্টকৈ কওক।' },
      need_items: { 'en-IN': 'Please tell me item name and quantity.', 'hi-IN': 'कृपया सामान और मात्रा बताएं।', 'ta-IN': 'பெயரும் அளவும் சொல்லுங்கள்.', 'te-IN': 'పేరు మరియు పరిమాణం చెప్పండి.', 'kn-IN': 'ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಹೇಳಿ.', 'ml-IN': 'പേരും അളവും പറയുക.', 'mr-IN': 'नाव आणि प्रमाण सांगा.', 'bn-IN': 'নাম ও পরিমাণ বলুন।', 'gu-IN': 'નામ અને જથ્થો કહો.', 'pa-IN': 'ਨਾਮ ਤੇ ਮਾਤਰਾ ਦੱਸੋ।', 'ur-IN': 'نام اور مقدار بتائیں۔', 'or-IN': 'ନାମ ଓ ପରିମାଣ କୁହନ୍ତୁ।', 'as-IN': 'নাম আৰু পৰিমাণ কওক।' },
      payment_q: { 'en-IN': 'UPI or cash?', 'hi-IN': 'यूपीआई या नकद?', 'ta-IN': 'யூபிஐயா அல்லது பணமா?', 'te-IN': 'యూపీఐ లేదా నగదు?', 'kn-IN': 'ಯುಪಿಐ ಅಥವಾ ನಗದು?', 'ml-IN': 'യുപിഐയോ ക്യാഷോ?', 'mr-IN': 'युपीआय की रोख?', 'bn-IN': 'ইউপিআই নাকি নগদ?', 'gu-IN': 'યુપીઆઈ કે રોકડ?', 'pa-IN': 'ਯੂਪੀਆਈ ਜਾਂ ਨਕਦ?', 'ur-IN': 'یوپی آئی یا کیش؟', 'or-IN': 'ୟୁପିଆଇ କିମ୍ବା ନଗଦ?', 'as-IN': 'ইউপিআই নে নগদ?' },
      confirm_hint: { 'en-IN': 'Please confirm on screen.', 'hi-IN': 'कृपया स्क्रीन पर पुष्टि करें।', 'ta-IN': 'திரையில் உறுதிப்படுத்துங்கள்.', 'te-IN': 'స్క్రీన్‌పై నిర్ధారించండి.', 'kn-IN': 'ಸ್ಕ್ರೀನ್‌ನಲ್ಲಿ ಖಚಿತಪಡಿಸಿ.', 'ml-IN': 'സ്ക്രീനിൽ സ്ഥിരീകരിക്കുക.', 'mr-IN': 'स्क्रीनवर निश्चित करा.', 'bn-IN': 'স্ক্রিনে নিশ্চিত করুন।', 'gu-IN': 'સ્ક્રીન પર પુષ્ટિ કરો.', 'pa-IN': 'ਸਕ੍ਰੀਨ ਤੇ ਪੁਸ਼ਟੀ ਕਰੋ।', 'ur-IN': 'اسکرین پر تصدیق کریں۔', 'or-IN': 'ସ୍କ୍ରିନରେ ନିଶ୍ଚିତ କରନ୍ତୁ।', 'as-IN': 'স্ক্ৰীনত নিশ্চিত কৰক।' },
      sale_done: { 'en-IN': 'Sale completed.', 'hi-IN': 'बिक्री पूरी हुई।', 'ta-IN': 'விற்பனை முடிந்தது.', 'te-IN': 'అమ్మకం పూర్తయింది.', 'kn-IN': 'ಮಾರಾಟ ಪೂರ್ಣವಾಯಿತು.', 'ml-IN': 'വിൽപ്പന പൂർത്തിയായി.', 'mr-IN': 'विक्री पूर्ण झाली.', 'bn-IN': 'বিক্রয় সম্পন্ন।', 'gu-IN': 'વેચાણ પૂર્ણ.', 'pa-IN': 'ਵਿਕਰੀ ਪੂਰੀ।', 'ur-IN': 'فروخت مکمل۔', 'or-IN': 'ବିକ୍ରୟ ସମ୍ପୂର୍ଣ୍ଣ।', 'as-IN': 'বিক্ৰী সম্পূৰ্ণ।' },
      not_sure: { 'en-IN': 'I did not understand. Say help for options.', 'hi-IN': 'समझ नहीं आया। मदद के लिए मदद बोलें।', 'ta-IN': 'புரியவில்லை. உதவி என்று சொல்லுங்கள்.', 'te-IN': 'అర్థం కాలేదు. సహాయం అనండి.', 'kn-IN': 'ಅರ್ಥವಾಗಲಿಲ್ಲ. ಸಹಾಯ ಎಂದು ಹೇಳಿ.', 'ml-IN': 'മനസ്സിലായില്ല. സഹായം എന്ന് പറയുക.', 'mr-IN': 'समजले नाही. मदत म्हणा.', 'bn-IN': 'বুঝিনি। সাহায্য বলুন।', 'gu-IN': 'સમજાયું નથી. મદદ કહો.', 'pa-IN': 'ਸਮਝ ਨਹੀਂ ਆਇਆ। ਮਦਦ ਬੋਲੋ।', 'ur-IN': 'سمجھ نہیں آیا۔ مدد کہیں۔', 'or-IN': 'ବୁଝିଲି ନାହିଁ। ସାହାଯ୍ୟ କୁହନ୍ତୁ।', 'as-IN': 'বুজি পালো নে। সহায় কওক।' }
    };
    const langMap = map[key] || map.not_sure;
    const msg = (langMap && (langMap[lang] || langMap['en-IN'])) || (typeof vars === 'string' ? vars : 'OK');
    try { speakText(msg, lang); } catch(e){}
    return msg;
  }

  function handleVoiceCommand(text) {
    const lower = normalizeSpeech(text);
    const raw = (text || '') + '';
    if (els.heardText) els.heardText.textContent = text;

    if (/\b(help|what can you do|what all|features|capabilities|madad|sahay|udavi|உதவி|உதவுங்கள்)\b/.test(lower) || /मदद|सहाय|உதவி/.test(raw)) { showHelpCard(); return; }
    if (/\b(stock|inventory|maal|bhandar|सामान|பொருள்|கையிருப்பு|கிரயபொருள்)\b/.test(lower) || /स्टॉक|सामान/.test(raw)) { switchTab('stock'); assistantSay('stock_opened'); showVoiceCard('Stock', 'Switched to Stock tab.', '<button class="btn secondary" id="vcClose">Done</button>'); document.getElementById('vcClose')?.addEventListener('click',()=>clearVoiceCard()); return; }
    if (/\b(sales|shrink)\b/.test(lower) && !/\b(damage|damaged|kharab)\b/.test(lower)) { switchTab('sales'); clearVoiceCard('Opened Sales & Shrinkage.'); return; }
    if (/\b(orders|suppliers|ऑर्डर|ஆர்டர்|vendor)\b/.test(lower)) { switchTab('orders'); clearVoiceCard('Opened Orders & Suppliers.'); return; }
    if (/\b(alert|warning|alerts|चेतावनी|எச்சரிக்கை|अलर्ट)\b/.test(lower) || /எச்சரிக்கை/.test(raw)) { speakWarningsVoice(); return; }
    if (/\b(bill|invoice|bech|bikri|vendu|bill pann|bill pannu|பில்|ரசீது|बिल|कितना|देना)\b/.test(lower) || /बिल|कितना हुआ|देना है/.test(raw) || /பில்|கணக்கு|எத்தனை/.test(raw)) { handleBillingIntent(text); return; }
    if (/\b(damaged|damage|kharab|tuta|toota|kharaab|சேதம்|சிதைந்த|அழுக)\b/.test(lower) || /खराब|टूटा|सड़/.test(raw) || /சேதம்/.test(raw)) { handleDamageIntent(text); return; }
    if (/\b(reorder|low stock|expire|expiry|समाप्त|காலாவதி|குறைவு)\b/.test(lower)) { speakWarningsVoice(); return; }
    const hasQtyWord = /\d|दो|तीन|चार|पांच|आधा|अर्ध|पाव|एक|dedh|ढाई|ஓன்று|இரண்டு|மூன்று|நான்கு|ஐந்து|அரை|கால்/.test(lower) || /\d/.test(raw);
    const hasProdHint = /\b(salt|namak|uppu|नमक|உப்பு|dal|daal|toor|arhar|thuvar|दाल|பருப்பு|rice|chawal|arisi|ponni|चावल|அரிசி|milk|doodh|paal|பால்|parle|biscuit|onion|pyaaz|vengayam|विंगय|வெங்காயம்|atta|aata|maavu|आटा|மாவு|oil|tel|ennai|तेल|எண்ணெய்|sugar|cheeni|sakkarai|चीनी|சர்க்கரை|amul|aavin)\b/.test(lower) || /नमक|दाल|चावल|दूध|प्याज|आटा|तेल|चीनी|परले|बिस्कुट/.test(raw) || /உப்பு|பருப்பு|அரிசி|பால்|வெங்காயம்|மாவு|எண்ணெய்|சர்க்கரை|பிஸ்கட்/.test(raw);
    if ((hasQtyWord || /\bdo\b|\btwo\b|\bthree\b/i.test(lower)) && hasProdHint) { handleBillingIntent(text); return; }
    if (hasProdHint) { handleBillingIntent(text); return; }
    assistantSay('not_sure');
    showVoiceCard('Not sure yet', 'I heard: "' + escapeHtml(text) + '". Try “Bill two Tata Salt and half kilo Toor Dal, UPI” or say “help”.', '<button class="btn secondary" id="vcHelp">Help</button> <button class="btn ghost" id="vcClose">Close</button>');
    document.getElementById('vcHelp')?.addEventListener('click', () => showHelpCard());
    document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
  }

  function handleBillingIntent(text) {
    const lower = normalizeSpeech(text);
    const raw = (text || '') + '';
    let payMode = /\bupi\b|\bgpay\b|\bphonepe\b|\bpaytm\b|\bgoogle pay\b/.test(lower) ? 'UPI' : null;
    if (/\bcash\b|\bnagad\b|\brokda\b|\bnote\b|\bpaisa\b/.test(lower) || /नकद|कैश|रोकड़ा/.test(raw) || /கேஷ்|பணம்/.test(raw)) payMode = 'Cash';

    const items = [];
    state.stock.forEach(it => {
      const nm = it.name.toLowerCase();
      const hit = lower.includes(nm) || (it.synonyms || []).some(s => lower.includes(String(s).toLowerCase())) || raw.includes(it.name);
      if (hit) {
        const qty = parseQty(text, it);
        items.push({ item: it, qty, lineTotal: +(qty * it.price).toFixed(2) });
      }
    });
    if (items.length === 0) {
      if (/\bsalt\b|नमक|உப்பு/.test(lower) || /नमक/.test(raw)) { const it = state.stock.find(s=>s.id==='s2'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/\bdal\b|toor|arhar|दाल|பருப்பு|thuvar/.test(lower) || /दाल/.test(raw)) { const it = state.stock.find(s=>s.id==='s8'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/parle|biscuit|பிஸ்கட்|parle g/.test(lower) || /परले/.test(raw)) { const it = state.stock.find(s=>s.id==='s5'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/onion|pyaaz|vengayam|प्याज|வெங்காயம்/.test(lower) || /प्याज|வெங்காயம்/.test(raw)) { const it = state.stock.find(s=>s.id==='s10'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/milk|doodh|paal|दूध|பால்/.test(lower) || /दूध|பால்/.test(raw)) {
        const amul = state.stock.find(s=>s.id==='s3'), aavin = state.stock.find(s=>s.id==='s4');
        if (/amul/.test(lower) && amul) { const q=parseQty(text,amul); items.push({item:amul,qty:q,lineTotal:q*amul.price}); }
        else if (/aavin/.test(lower) && aavin) { const q=parseQty(text,aavin); items.push({item:aavin,qty:q,lineTotal:q*aavin.price}); }
        else if (amul) { const q=parseQty(text,amul); items.push({item:amul,qty:q,lineTotal:q*amul.price}); }
      }
      if (/atta|aata|maavu|आटा|மாவு/.test(lower) || /आटा/.test(raw)) { const it=state.stock.find(s=>s.id==='s1'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/sugar|cheeni|sakkarai|चीनी|சர்க்கரை/.test(lower) || /चीनी|சர்க்கரை/.test(raw)) { const it=state.stock.find(s=>s.id==='s9'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/rice|chawal|arisi|ponni|चावल|அரிசி/.test(lower) || /चावल|அரிசி/.test(raw)) { const it=state.stock.find(s=>s.id==='s7'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
      if (/oil|tel|ennai|तेल|எண்ணெய்/.test(lower) || /तेल|எண்ணெய்/.test(raw)) { const it=state.stock.find(s=>s.id==='s6'); if(it){const q=parseQty(text,it); items.push({item:it,qty:q,lineTotal:q*it.price});} }
    }

    if (items.length === 0) {
      showVoiceCard('Could not find items', 'Try saying: “Bill 2 Tata Salt and half kilo Toor Dal, UPI”.', '<button class="btn secondary small" id="vcClose">Close</button>');
      document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
      assistantSay('not_found');
      return;
    }
    if (!payMode) {
      showVoiceCard('Payment mode?', assistantSay('payment_q'), '<button class="btn primary small" id="vcUpi">UPI</button> <button class="btn secondary small" id="vcCash">Cash</button>');
      document.getElementById('vcUpi')?.addEventListener('click', () => { handleBillingIntent(text + ' UPI'); });
      document.getElementById('vcCash')?.addEventListener('click', () => { handleBillingIntent(text + ' cash'); });
      return;
    }

    const total = items.reduce((a, b) => a + b.lineTotal, 0);
    const linesHtml = items.map(i => `<div>${escapeHtml(i.item.name)} × ${i.qty} = ${formatINR(i.lineTotal.toFixed(0))}</div>`).join('');
    showVoiceCard(
      'Invoice draft (' + payMode + ') — CONFIRM',
      `<div style="font-size:1.2rem"><strong>Total: ${formatINR(total.toFixed(0))}</strong></div><div style="margin-top:8px">${linesHtml}</div><div style="margin-top:12px;padding:10px;border-radius:12px;background:#fff3cd;border:1px solid #f0cf6a;font-weight:800;color:#5a4500">Tap Confirm. Nothing saved until confirmed.</div>`,
      `<button class="btn primary" id="vcConfirmBill" style="font-size:1rem;padding:14px 16px">Confirm & ${payMode === 'UPI' ? 'Pay (Demo)' : 'Cash done'}</button> <button class="btn ghost" id="vcCancelBill" style="font-size:1rem;padding:14px 16px">Cancel</button>`
    );
    document.getElementById('vcConfirmBill')?.addEventListener('click', () => {
      if (payMode === 'UPI') simulateUpiPayment(total, items);
      else completeSale(total, items, 'Cash', true);
    });
    document.getElementById('vcCancelBill')?.addEventListener('click', () => clearVoiceCard('Cancelled.'));
  }

  function simulateUpiPayment(amount, items) {
    showVoiceCard('Waiting for UPI (Soundbox)...', 'Simulating authorised in-store payment event...', '');
    setTimeout(() => {
      const event = { amount: amount, at: new Date().toISOString(), ref: 'UPI' + Math.floor(100000 + Math.random() * 900000) };
      // Compare: must match
      if (Math.abs(event.amount - amount) > 0.01) {
        showVoiceCard('Payment mismatch', `<span style="color:var(--warn);font-weight:700">Mismatch!</span> Invoice ${formatINR(amount)} vs received ${formatINR(event.amount)}. Sale not completed.`, '<button class="btn secondary small" id="vcClose">Close</button>');
        document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
        return;
      }
      completeSale(amount, items, 'UPI', true, event);
    }, 1400);
  }

  function completeSale(total, items, mode, confirmed, payEvent) {
    if (!confirmed) return;
    // update stock
    items.forEach(line => {
      const idx = state.stock.findIndex(s => s.id === line.item.id);
      if (idx >= 0) {
        state.stock[idx].qty = Math.max(0, +(state.stock[idx].qty - line.qty).toFixed(2));
      }
    });
    const sale = {
      id: 'sale_' + Date.now(),
      total,
      mode,
      items: items.map(i => ({ name: i.item.name, qty: i.qty })),
      at: new Date().toLocaleString('en-IN')
    };
    state.salesToday.unshift(sale);
    if (mode === 'UPI') state.upiToday += total;
    else state.cashToday += total;

    addAction(`Sale ${formatINR(total)} via ${mode}`);
    saveState('Sale saved');
    const msgTa = `Payment was made by ${mode}. Stock has been updated.`;
    showVoiceCard('Sale completed', `✅ ${msgTa}<div class="muted" style="margin-top:8px">${payEvent ? 'Soundbox ref: ' + payEvent.ref : 'Cash confirmed by you.'}</div>`, '<button class="btn secondary small" id="vcClose">Done</button>');
    document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
    speakText(msgTa, 'ta-IN');
  }

  function handleDamageIntent(text) {
    const t = normalizeSpeech(text);
    const item = findItemBySpeech(text);
    if (!item || item.needsClarification) {
      showVoiceCard('Which item?', 'Say clearly, e.g. “Mark three Amul Milk packets damaged today”.', '<button class="btn secondary small" id="vcClose">Close</button>');
      document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
      return;
    }
    const qty = parseQty(text, item) || 1;
    const loss = +(qty * item.price).toFixed(2);
    showVoiceCard(
      'Stock shrinkage — NEEDS CONFIRMATION',
      `Mark <strong>${qty} × ${escapeHtml(item.name)}</strong> damaged today.<br>Value: <strong>${formatINR(loss)}</strong><div style="margin-top:12px;padding:10px;border-radius:12px;background:#fff3cd;border:1px solid #f0cf6a;font-weight:800;color:#5a4500">Tap Confirm below. Not saved until you confirm.</div>`,
      `<label style="display:flex;align-items:center;gap:8px;width:100%;margin-bottom:8px"><input type="checkbox" id="flagSupplier"> Flag for Supplier Claim</label>
       <button class="btn primary" id="vcConfirmDamage" style="font-size:1rem;padding:14px 16px">Confirm Damage</button>
       <button class="btn ghost" id="vcCancelDamage" style="font-size:1rem;padding:14px 16px">Cancel</button>`
    );
    document.getElementById('vcConfirmDamage')?.addEventListener('click', () => {
      const flagged = document.getElementById('flagSupplier')?.checked || false;
      const rec = { id: 'sh_' + Date.now(), item: item.name, qty, loss, flagged, at: new Date().toLocaleString('en-IN') };
      state.shrinkage.unshift(rec);
      const idx = state.stock.findIndex(s => s.id === item.id);
      if (idx >= 0) state.stock[idx].qty = Math.max(0, +(state.stock[idx].qty - qty).toFixed(2));
      addAction(`Damaged ${qty} ${item.name}`);
      saveState('Shrinkage saved');
      showVoiceCard('Saved', `Shrinkage recorded: ${formatINR(loss)}${flagged ? ' (flagged for supplier claim)' : ''}.`, '<button class="btn secondary" id="vcClose">Done</button>');
      document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
      speakText(`Marked ${qty} ${item.name} damaged.`, els.ownerLang && els.ownerLang.value);
    });
    document.getElementById('vcCancelDamage')?.addEventListener('click', () => clearVoiceCard('Cancelled.'));
  }

  function switchTab(tabId) {
    const btn = document.querySelector('[data-tab="' + tabId + '"]');
    if (!btn) return;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const panel = document.getElementById('tab-' + tabId);
    if (panel) panel.classList.add('active');
  }

  function showHelpCard() {
    const msg = 'You can say: Bill items with UPI or cash. Mark items damaged. Say read alerts. Say show stock, show sales, show orders. Say open voice.';
    const hasWispr = window.AndroidBridge && typeof window.AndroidBridge.isWisprFlowInstalled === 'function' && window.AndroidBridge.isWisprFlowInstalled();
    const wisprNote = hasWispr
      ? '<div style="margin-top:10px;padding:10px;border-radius:10px;background:#edf7ef;border:1px solid #c9e3cf"><b>Wispr Flow detected.</b> For best Indian accents, use Wispr Flow Bubble/keyboard to dictate into apps; this WOSOV screen currently uses phone STT when you tap mic here.</div>'
      : '<div style="margin-top:10px;padding:10px;border-radius:10px;background:#fff2e8;border:1px solid #efc7aa"><b>Better accuracy:</b> Install <b>Wispr Flow</b> (com.wispr.flowapp) from Play Store for natural accent dictation, then use it system-wide. Tap below to open its Play page.</div>';
    showVoiceCard('What I can do (voice) + Whisper Flow', `
      <ul style="margin:0;padding-left:18px;line-height:1.7">
        <li><b>Billing:</b> “Bill two Tata Salt and half kilo Toor Dal, UPI” (or cash). Confirm on card.</li>
        <li><b>Damage:</b> “Mark three Amul Milk packets damaged today”. Confirm on card.</li>
        <li><b>Alerts:</b> “Read alerts”. <b>Navigate:</b> “Show stock/sales/orders/voice”.</li>
        <li><b>Languages:</b> Set <b>Store Owner / Voice</b> (Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Urdu, Odia, Assamese, English). For best accent, use <b>Wispr Flow</b> (open button), dictate, then return and confirm here.</li>
      </ul>
      ${wisprNote}
      <div class="muted" style="margin-top:8px">Say <b>“Hey WOSOV”</b> then command (hands-free) or tap mic. Always confirm actions on the card.</div>
    `, (hasWispr ? '' : '<button class="btn primary" id="vcOpenWispr">Open Wispr Flow (Play Store)</button> ') + '<button class="btn secondary" id="vcClose">Done</button>');
    document.getElementById('vcOpenWispr')?.addEventListener('click', () => {
      if (window.AndroidBridge && window.AndroidBridge.openWisprFlow) window.AndroidBridge.openWisprFlow();
    });
    document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
    speakText(msg, els.ownerLang.value);
  }

  function speakWarningsVoice() {
    const warns = getWarnings();
    const lang = els.ownerLang && els.ownerLang.value;
    if (warns.length === 0) {
      const msg = (lang && lang.startsWith('hi')) ? 'अभी कोई जरूरी चेतावनी नहीं।' : (lang && lang.startsWith('ta')) ? 'இப்போது முக்கிய எச்சரிக்கை இல்லை.' : 'No urgent warnings.';
      speakText(msg, lang);
      showVoiceCard('Voice summary', escapeHtml(msg), '<button class="btn secondary" id="vcClose">Close</button>');
      document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
      return;
    }
    const msg = warns.slice(0, 3).map(w => w.text).join('. ');
    speakText(msg, lang);
    showVoiceCard('Voice summary', escapeHtml(msg), '<button class="btn secondary" id="vcClose">Close</button>');
    document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
  }

  function getWarnings() {
    const warns = [];
    const today = new Date();
    const lang = (els.ownerLang && els.ownerLang.value) || 'en-IN';
    state.stock.forEach(it => {
      const exp = new Date(it.expiry);
      const days = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
      if (days <= 3) {
        let t = `${it.name} expires in ${days} day(s).`;
        if (lang.startsWith('hi')) t = `${it.name} ${days} दिन में expire होगा।`;
        else if (lang.startsWith('ta')) t = `${it.name} ${days} நாளில் காலாவதியாகும்.`;
        warns.push({ type: 'bad', text: t });
      } else if (it.qty <= it.reorderLevel) {
        let t = `${it.name} low stock (${it.qty} left). Reorder soon.`;
        if (lang.startsWith('hi')) t = `${it.name} कम स्टॉक (${it.qty} बचा)। जल्दी ऑर्डर करें।`;
        else if (lang.startsWith('ta')) t = `${it.name} குறைந்த இருப்பு (${it.qty} மீதி). விரைவில் ஆர்டர் செய்யவும்.`;
        warns.push({ type: 'warn', text: t });
      }
    });
    return warns;
  }

  let handsfreeMode = false;

  async function processHeardText(text) {
    if (!text || !text.trim()) return;
    const raw = text.trim();
    const lower = raw.toLowerCase();
    if (/\bhey wosov\b/.test(lower) || /^\bwosov\b/.test(lower)) {
      const stripped = lower.replace(/^hey wosov[,\s]*/i, '').replace(/^wosov[,\s]*/i, '').trim();
      if (stripped.length > 2) { handleVoiceCommand(stripped); return; }
      try { speakText('Yes, I am listening.', els && els.ownerLang && els.ownerLang.value); } catch(e){}
      showVoiceCard('Listening...', 'Say your command now (e.g. “Bill two Tata Salt, UPI”).', '');
      return;
    }
    // Optional backend translate endpoint (set window.WOSOV_TRANSLATE_URL)
    try {
      const isNonAscii = /[^\x00-\x7F]/.test(raw);
      if (isNonAscii && window.WOSOV_TRANSLATE_URL) {
        try {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const to = setTimeout(()=>{ if(ctrl) try{ctrl.abort();}catch(e){} }, 8000);
          const r = await fetch(window.WOSOV_TRANSLATE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: raw, target: 'en', lang: (els && els.ownerLang && els.ownerLang.value) || 'en-IN' }), signal: ctrl ? ctrl.signal : undefined });
          clearTimeout(to);
          if (r && r.ok) {
            const j = await r.json().catch(()=>null);
            const tr = j && (j.translatedText || j.text || j.translation || j.translated_text);
            if (tr && typeof tr === 'string' && tr.trim()) {
              if (els.heardText) els.heardText.textContent = raw + '\n→ ' + tr.trim();
              handleVoiceCommand(tr.trim());
              return;
            }
          }
        } catch(e) { /* ignore, fallback */ }
      }
    } catch(e) {}
    handleVoiceCommand(raw);
  }
  window.processHeardText = processHeardText;

  // Android native STT bridge callbacks
  window.onAndroidSpeechResult = function (text) {
    setMicState('idle');
    if (!text) {
      if (handsfreeMode) {
        setTimeout(() => startNativeListening(), 600);
        return;
      }
      showVoiceCard('No speech', 'Did not catch that. Try again.', '<button class="btn secondary small" id="vcClose">Close</button>');
      document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
      return;
    }
    els.heardText.textContent = text;
    processHeardText(text);
    if (handsfreeMode) {
      setTimeout(() => startNativeListening(), 900);
    }
  };
  window.onAndroidSpeechError = function (err) {
    setMicState('idle');
    if (handsfreeMode) {
      setTimeout(() => startNativeListening(), 1200);
      return;
    }
    showVoiceCard('Mic error', 'Could not capture audio. Check microphone permission.', '<button class="btn secondary small" id="vcClose">Close</button>');
    document.getElementById('vcClose')?.addEventListener('click', () => clearVoiceCard());
  };

  function startNativeListening() {
    const lang = (els && els.ownerLang && els.ownerLang.value) || 'en-IN';
    if (window.AndroidBridge && typeof window.AndroidBridge.startListening === 'function') {
      setMicState('listening');
      try {
        window.AndroidBridge.startListening(lang);
      } catch (e) {
        setMicState('idle');
      }
    } else if (typeof recognizer !== 'undefined' && recognizer) {
      try {
        recognizer.lang = lang;
        recognizer.start();
        setMicState('listening');
      } catch (e) {
        setMicState('idle');
      }
    } else {
      try { alert('Speech recognition not supported.'); } catch(e){}
    }
  }
  window.wosovStartMic = function(){ try{ handsfreeMode=false; startNativeListening(); }catch(e){ alert('mic err '+e); } };
  window.wosovToggleHandsfree = function(){ try{ if (typeof toggleHandsfree === 'function') toggleHandsfree(); else alert('Not ready yet'); }catch(e){ alert('hf err '+e); } };
  window.wosovOpenWispr = function(){ try{ if (typeof openWisprTap === 'function') openWisprTap(); else alert('Not ready yet'); }catch(e){ alert('wispr err '+e); } };

  // Mic click
  function onMicTap() { handsfreeMode = false; startNativeListening(); }
  els.micBtn.addEventListener('click', onMicTap);
  els.micBtn.addEventListener('touchend', (e) => { e.preventDefault(); onMicTap(); }, { passive: false });

  if (recognizer) {
    recognizer.onresult = (ev) => {
      const text = ev.results[0][0].transcript;
      const conf = ev.results[0][0].confidence || 1;
      if (conf < 0.25) {
        speakText('Speak up and move nearer.', els.ownerLang.value);
        setMicState('idle');
        if (handsfreeMode) setTimeout(() => startNativeListening(), 1200);
        return;
      }
      processHeardText(text);
      if (handsfreeMode) setTimeout(() => startNativeListening(), 1000);
    };
    recognizer.onerror = (ev) => {
      setMicState('idle');
      if (handsfreeMode) setTimeout(() => startNativeListening(), 1500);
    };
    recognizer.onend = () => {
      if (!handsfreeMode && els.micBtn.classList.contains('listening')) setMicState('idle');
    };
  }

  // Translation demo (fixed mappings)
  const hinToTam = {
    'mujhe do packet parle-g aur aadha kilo cheeni chahiye': 'எனக்கு இரண்டு பார்லே-ஜி பாக்கெட் மற்றும் அரை கிலோ சர்க்கரை வேண்டும். (இருப்பு விலை: Parle-G ₹10, Sugar ₹46/kg)'
  };
  const tamToHin = {
    'irukku, kaalai ku vanthu eduthukkonga': 'हां है, सुबह आकर ले जाइए।'
  };

  function doTranslateDemo() {
    const h = (els.custHindi.value || '').trim().toLowerCase();
    const t = (els.ownerTamilReply.value || '').trim().toLowerCase();
    els.custToTamil.textContent = hinToTam[h] || 'எனக்கு 2 Parle-G மற்றும் 0.5kg சர்க்கரை வேண்டும். (விலை: Parle-G ₹10, Sugar ₹46/kg)';
    els.ownerToHindi.textContent = tamToHin[t] || 'हां उपलब्ध है, सुबह आकर ले लीजिए।';
  }
  els.btnTranslateDemo.addEventListener('click', doTranslateDemo);
  els.btnTranslateDemo.addEventListener('touchend', (e) => { e.preventDefault(); doTranslateDemo(); }, { passive: false });
  function doSaveCustOrder() {
    try {
      const rec = {
        id: 'co_' + Date.now(),
        from: (els.custHindi && els.custHindi.value || '').trim(),
        shownTamil: (els.custToTamil && els.custToTamil.textContent) || '',
        replyTamil: (els.ownerTamilReply && els.ownerTamilReply.value || '').trim(),
        replyHindi: (els.ownerToHindi && els.ownerToHindi.textContent) || '',
        at: new Date().toLocaleString('en-IN')
      };
      state.customerOrders.unshift(rec);
      addAction('Customer order saved');
      saveState('Customer order saved');
      if (typeof speakText === 'function') speakText('Customer order saved.', (els.ownerLang && els.ownerLang.value) || 'en-IN');
    } catch (e) { alert('Save err: ' + e); }
  }
  window.wosovSaveCustOrder = doSaveCustOrder;
  if (els.btnSaveCustOrder) {
    els.btnSaveCustOrder.addEventListener('click', doSaveCustOrder);
    els.btnSaveCustOrder.addEventListener('touchend', (e) => { e.preventDefault(); doSaveCustOrder(); }, { passive: false });
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function renderAll() {
    // metrics
    const salesTodayTotal = state.salesToday.reduce((a,s) => a + s.total, 0);
    els.metricSales.textContent = formatINR(salesTodayTotal.toFixed(0));
    els.metricTxn.textContent = state.salesToday.length + ' transactions';
    els.metricCash.textContent = formatINR(state.cashToday.toFixed(0));
    els.metricUpi.textContent = formatINR(state.upiToday.toFixed(0));
    els.metricCredit.textContent = formatINR(state.creditToday.toFixed(0));
    const stockValue = state.stock.reduce((a,it) => a + (it.qty * it.price), 0);
    els.metricStockValue.textContent = formatINR(stockValue.toFixed(0));
    const lowCount = state.stock.filter(it => it.qty <= it.reorderLevel).length;
    els.metricLowStock.textContent = lowCount + ' low stock';
    const shrinkTotal = state.shrinkage.reduce((a,s) => a + (s.loss || 0), 0);
    els.metricShrinkage.textContent = formatINR(shrinkTotal.toFixed(0));
    els.metricOrders.textContent = (state.customerOrders.length + state.supplierOrders.length);

    // alerts
    const warns = getWarnings();
    els.alertsRow.innerHTML = '';
    if (warns.length === 0) {
      els.alertsRow.innerHTML = '<div class="alert ok"><strong>All good</strong><div class="muted">No urgent reorder or expiry warnings.</div></div>';
    } else {
      warns.slice(0, 4).forEach(w => {
        const div = document.createElement('div');
        div.className = 'alert ' + (w.type === 'bad' ? 'bad' : 'warn');
        div.innerHTML = `<strong>${w.type === 'bad' ? 'Expiry alert' : 'Low stock'}</strong><div>${escapeHtml(w.text)}</div>`;
        els.alertsRow.appendChild(div);
      });
    }

    // recent actions
    els.recentActions.innerHTML = '';
    (state.actions.length ? state.actions : [{ text: 'No recent actions yet.', at: '' }]).forEach(a => {
      const li = document.createElement('li');
      li.innerHTML = `<div>${escapeHtml(a.text)}</div>${a.at ? `<div class="time">${a.at}</div>` : ''}`;
      els.recentActions.appendChild(li);
    });

    // stock grid
    els.stockGrid.innerHTML = '';
    state.stock.forEach(it => {
      const exp = new Date(it.expiry);
      const days = Math.ceil((exp - new Date()) / (1000 * 60 * 60 * 24));
      const low = it.qty <= it.reorderLevel;
      const card = document.createElement('div');
      card.className = 'card stock-card';
      card.innerHTML = `
        <h4>${escapeHtml(it.name)}</h4>
        <div class="pill-row">${it.synonyms.slice(0,3).map(s => `<span class="pill">${escapeHtml(s)}</span>`).join('')}</div>
        <div class="stock-meta">
          <div>Qty: <strong class="${low ? 'low' : ''}">${it.qty} ${it.unitType}</strong></div>
          <div>Price: <strong>${formatINR(it.price)}</strong></div>
          <div>Reorder at: ${it.reorderLevel} ${it.unitType}</div>
          <div>Expiry: ${it.expiry} ${days <= 3 ? '<span class="low">(soon)</span>' : ''}</div>
        </div>
      `;
      els.stockGrid.appendChild(card);
    });

    // suppliers
    els.supplierList.innerHTML = '';
    state.suppliers.forEach(su => {
      const div = document.createElement('div');
      div.className = 'list-item';
      div.innerHTML = `<strong>${escapeHtml(su.name)}</strong><div class="muted">${escapeHtml(su.phone)}</div><div style="margin-top:6px">Sells: ${su.items.map(escapeHtml).join(', ')}</div>`;
      els.supplierList.appendChild(div);
    });

    // purchase orders suggestion
    els.poList.innerHTML = '';
    const rice = state.stock.find(s => s.id === 's7');
    if (rice && rice.qty <= rice.reorderLevel + 20) {
      const div = document.createElement('div');
      div.className = 'list-item';
      div.innerHTML = `<strong>Suggested: 25kg Ponni Rice</strong><div class="muted">From Sri Lakshmi Traders</div>
        <div class="row-actions"><button class="btn primary small" id="sendPO">Send</button></div>`;
      els.poList.appendChild(div);
      const sendBtn = document.getElementById('sendPO');
      if (sendBtn) {
        sendBtn.addEventListener('click', () => {
          state.supplierOrders.unshift({ text: 'PO: 25kg Ponni Rice to Sri Lakshmi Traders', at: new Date().toLocaleString('en-IN') });
          addAction('Supplier PO sent (25kg Ponni Rice)');
          saveState('PO sent');
          speakText('Purchase order sent to Sri Lakshmi Traders.', els.ownerLang.value);
        });
      }
    } else {
      els.poList.innerHTML = '<div class="muted">No urgent purchase orders.</div>';
    }

    // sales list
    els.salesList.innerHTML = '';
    (state.salesToday.length ? state.salesToday : [{ at: '', items: [], total: 0, mode: '—' }]).slice(0, 10).forEach(s => {
      if (!s.at && s.total === 0) {
        els.salesList.innerHTML = '<li class="muted">No sales yet today.</li>';
        return;
      }
      const li = document.createElement('li');
      li.innerHTML = `<div><strong>${formatINR(s.total)}</strong> via ${escapeHtml(s.mode)}</div><div class="muted">${(s.items||[]).map(i => `${escapeHtml(i.name)} x${i.qty}`).join(', ')}</div><div class="time">${escapeHtml(s.at)}</div>`;
      els.salesList.appendChild(li);
    });

    // shrink list
    els.shrinkList.innerHTML = '';
    if (state.shrinkage.length === 0) {
      els.shrinkList.innerHTML = '<li class="muted">No shrinkage recorded.</li>';
    } else {
      state.shrinkage.slice(0, 10).forEach(s => {
        const li = document.createElement('li');
        li.innerHTML = `<div><strong>${escapeHtml(s.item)}</strong> — ${s.qty} pcs (${formatINR(s.loss)})</div><div class="muted">${s.flagged ? 'Flagged for supplier claim' : 'No claim flag'}</div><div class="time">${escapeHtml(s.at)}</div>`;
        els.shrinkList.appendChild(li);
      });
    }

    els.lastSync.textContent = 'Last sync: ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    updateNetwork();
  }

  // init
  try { state = loadState(); if(!state||!state.stock||!state.stock.length) state = cloneDefault(); } catch(e){ state = cloneDefault(); }
  renderAll();
  setMicState('idle');
  try { if(els.btnTranslateDemo) els.btnTranslateDemo.click(); } catch(e){}
  const hfBtn = document.getElementById('handsfreeBtn');
  function toggleHandsfree() {
    try {
      handsfreeMode = !handsfreeMode;
      const btn = document.getElementById('handsfreeBtn');
      if (btn) {
        btn.textContent = handsfreeMode ? 'Hands-free: On' : 'Hands-free: Off';
        btn.classList.toggle('primary', handsfreeMode);
        btn.classList.toggle('secondary', !handsfreeMode);
      }
      if (handsfreeMode) {
        if (typeof speakText === 'function') speakText('Hands free mode on. Say Hey WOSOV or your command.', (els && els.ownerLang && els.ownerLang.value) || 'en-IN');
        setTimeout(() => { try { startNativeListening(); } catch(e){} }, 800);
      } else {
        if (typeof speakText === 'function') speakText('Hands free mode off.', (els && els.ownerLang && els.ownerLang.value) || 'en-IN');
      }
      if (typeof setMicState === 'function') setMicState('idle');
    } catch(e) { alert('Handsfree: '+e); }
  }
  window.wosovToggleHandsfree = toggleHandsfree;
  if (hfBtn) {
    hfBtn.addEventListener('click', toggleHandsfree);
    hfBtn.addEventListener('touchend', (e) => { e.preventDefault(); toggleHandsfree(); }, { passive: false });
  }
  const openWispr = document.getElementById('btnOpenWispr');
  function openWisprTap() {
    try {
      if (window.AndroidBridge && window.AndroidBridge.openWisprFlow) window.AndroidBridge.openWisprFlow();
      else window.open('https://play.google.com/store/apps/details?id=com.wispr.flowapp', '_blank');
    } catch(e){ alert('Wispr: '+e); }
  }
  if (openWispr) {
    openWispr.addEventListener('click', openWisprTap);
    openWispr.addEventListener('touchend', (e) => { e.preventDefault(); openWisprTap(); }, { passive: false });
  }
  // Auto-speak risk summary (Whisper-flow demo: proactive voice)
  setTimeout(() => {
    try {
      const warns = getWarnings();
      if (warns.length > 0) {
        const msg = 'Alerts. ' + warns.slice(0, 3).map(w => w.text).join('. ');
        speakText(msg, els.ownerLang.value);
      } else {
        speakText('WOSOV ready. Say help to hear what I can do.', els.ownerLang.value);
      }
    } catch (e) {}
  }, 1400);
})();