/** Shared travel toolbox. Merchant-facing cards always remain Traditional Chinese. */
(() => {
  const assetBase = new URL('../', document.currentScript.src);
  const cards = [
    ['🥩', '我不吃牛肉', '請不要加入牛肉、牛油、牛骨湯或含牛肉成分的醬料。', 'No beef'],
    ['🐷', '我不吃豬肉', '請不要加入豬肉、豬油、豬骨湯、肉燥或含豬肉成分的醬料。', 'No pork'],
    ['🥚', '我吃蛋奶素', '可以吃蛋和奶製品。請不要加入肉類、魚、海鮮、動物油脂、肉湯、魚露、蝦醬或蠔油。', 'Vegetarian · eggs & dairy OK'],
    ['🌱', '我吃全素', '請不要加入肉類、魚、海鮮、蛋、奶、蜂蜜、動物油脂、肉湯、魚露、蝦醬或蠔油。', 'Vegan'],
    ['🪷', '我吃五辛素（純素、不吃五辛）', '請不要加入肉類、魚、海鮮、蛋、奶、蜂蜜、動物油脂或肉湯，也不要加入蔥、蒜、韭菜、蕎頭、興渠及其製品。魚露、蝦醬和蠔油也請不要使用。', 'Buddhist vegetarian · no alliums'],
    ['🍶', '請不要加入酒類', '料理、湯底和醬料都請不要加入米酒、紹興酒、料理酒或其他酒類，即使加熱過也不使用。', 'No alcohol in cooking']
  ];
  // Each localized list follows the same order as cards above.
  const translations = {
    en: ['Travel tools', 'Food request cards', 'Choose a card, then show the Chinese message to staff.', 'Show to staff', 'Back', 'Close', ['No beef', 'No pork', 'Vegetarian (eggs & dairy OK)', 'Vegan', 'Buddhist vegetarian (no alliums)', 'No alcohol in cooking']],
    vi: ['Tiện ích du lịch', 'Thẻ yêu cầu ăn uống', 'Chọn thẻ và cho nhân viên xem nội dung tiếng Hoa.', 'Cho nhân viên xem', 'Quay lại', 'Đóng', ['Không ăn thịt bò', 'Không ăn thịt heo', 'Ăn chay (có trứng và sữa)', 'Thuần chay', 'Ăn chay, không ngũ vị tân', 'Không dùng rượu khi nấu']],
    th: ['เครื่องมือท่องเที่ยว', 'บัตรแจ้งข้อจำกัดอาหาร', 'เลือกบัตรแล้วแสดงข้อความภาษาจีนให้พนักงานดู', 'แสดงให้พนักงานดู', 'กลับ', 'ปิด', ['ไม่กินเนื้อวัว', 'ไม่กินหมู', 'มังสวิรัติ (กินไข่และนมได้)', 'วีแกน', 'อาหารเจ (ไม่ใส่ผักฉุน)', 'ไม่ใส่แอลกอฮอล์ในการปรุง']],
    id: ['Alat perjalanan', 'Kartu kebutuhan makanan', 'Pilih kartu dan tunjukkan pesan bahasa Mandarin kepada staf.', 'Tunjukkan kepada staf', 'Kembali', 'Tutup', ['Tidak makan sapi', 'Tidak makan babi', 'Vegetarian (telur & susu boleh)', 'Vegan', 'Vegetarian Buddha (tanpa bawang)', 'Tanpa alkohol dalam masakan']],
    ms: ['Alat perjalanan', 'Kad keperluan makanan', 'Pilih kad dan tunjukkan mesej bahasa Cina kepada kakitangan.', 'Tunjukkan kepada kakitangan', 'Kembali', 'Tutup', ['Tidak makan daging lembu', 'Tidak makan daging babi', 'Vegetarian (telur & susu dibenarkan)', 'Vegan', 'Vegetarian Buddha (tanpa bawang)', 'Tanpa alkohol dalam masakan']],
    fil: ['Mga gamit sa biyahe', 'Mga card sa pagkain', 'Pumili ng card at ipakita ang mensaheng Chinese sa staff.', 'Ipakita sa staff', 'Bumalik', 'Isara', ['Walang baka', 'Walang baboy', 'Vegetarian (puwede ang itlog at gatas)', 'Vegan', 'Buddhist vegetarian (walang allium)', 'Walang alkohol sa pagluluto']],
    'zh-TW': ['旅行工具', '飲食需求字卡', '選一張字卡，直接出示給店家看。', '出示給店家', '返回選擇', '關閉', ['不吃牛', '不吃豬', '蛋奶素', '全素', '五辛素', '不加酒']]
  };
  const cardLanguages = {
    en: ['English', 'Can you prepare this dish with these requirements? If you cannot confirm, please tell me. Thank you!', [
      'Please do not add beef, beef fat, beef bone broth or sauces containing beef.',
      'Please do not add pork, lard, pork bone broth, minced pork sauce or sauces containing pork.',
      'Eggs and dairy are OK. Please do not add meat, fish, seafood, animal fats, meat broth, fish sauce, shrimp paste or oyster sauce.',
      'Please do not add meat, fish, seafood, eggs, dairy, honey, animal fats, meat broth, fish sauce, shrimp paste or oyster sauce.',
      'Please do not add meat, fish, seafood, eggs, dairy, honey, animal fats or meat broth. Also exclude scallions, garlic, chives, Chinese shallots, asafoetida and products made from them. No fish sauce, shrimp paste or oyster sauce.',
      'Please do not add rice wine, Shaoxing wine, cooking wine or any other alcohol to the dish, broth or sauces, even if cooked.'
    ]],
    vi: ['Tiếng Việt', 'Món này có thể đáp ứng những yêu cầu trên không? Nếu không thể xác nhận, xin hãy cho tôi biết. Cảm ơn!', [
      'Xin không cho thịt bò, mỡ bò, nước hầm xương bò hoặc nước xốt có thành phần từ bò.',
      'Xin không cho thịt heo, mỡ heo, nước hầm xương heo, xốt thịt heo băm hoặc nước xốt có thành phần từ heo.',
      'Có thể dùng trứng và sữa. Xin không cho thịt, cá, hải sản, mỡ động vật, nước dùng từ thịt, nước mắm, mắm tôm hoặc dầu hào.',
      'Xin không cho thịt, cá, hải sản, trứng, sữa, mật ong, mỡ động vật, nước dùng từ thịt, nước mắm, mắm tôm hoặc dầu hào.',
      'Xin không cho thịt, cá, hải sản, trứng, sữa, mật ong, mỡ động vật hoặc nước dùng từ thịt. Cũng không dùng hành, tỏi, hẹ, củ kiệu, a ngùy và các sản phẩm từ chúng; không dùng nước mắm, mắm tôm hoặc dầu hào.',
      'Xin không cho rượu gạo, rượu Thiệu Hưng, rượu nấu ăn hoặc bất kỳ loại rượu nào vào món ăn, nước dùng hay nước xốt, kể cả khi đã đun nấu.'
    ]],
    th: ['ภาษาไทย', 'อาหารจานนี้ทำตามข้อกำหนดนี้ได้ไหม? หากยืนยันไม่ได้ กรุณาบอกฉันด้วย ขอบคุณ!', [
      'กรุณาไม่ใส่เนื้อวัว ไขมันวัว น้ำซุปกระดูกวัว หรือซอสที่มีส่วนผสมจากเนื้อวัว',
      'กรุณาไม่ใส่เนื้อหมู น้ำมันหมู น้ำซุปกระดูกหมู ซอสหมูสับ หรือซอสที่มีส่วนผสมจากหมู',
      'กินไข่และผลิตภัณฑ์นมได้ กรุณาไม่ใส่เนื้อสัตว์ ปลา อาหารทะเล ไขมันสัตว์ น้ำซุปเนื้อสัตว์ น้ำปลา กะปิ หรือซอสหอยนางรม',
      'กรุณาไม่ใส่เนื้อสัตว์ ปลา อาหารทะเล ไข่ นม น้ำผึ้ง ไขมันสัตว์ น้ำซุปเนื้อสัตว์ น้ำปลา กะปิ หรือซอสหอยนางรม',
      'กรุณาไม่ใส่เนื้อสัตว์ ปลา อาหารทะเล ไข่ นม น้ำผึ้ง ไขมันสัตว์ หรือน้ำซุปเนื้อสัตว์ และไม่ใส่ต้นหอม กระเทียม กุยช่าย กระเทียมโทนจีน มหาหิงคุ์ หรือผลิตภัณฑ์จากสิ่งเหล่านี้ รวมถึงน้ำปลา กะปิ และซอสหอยนางรม',
      'กรุณาไม่ใส่เหล้าข้าว เหล้าเส้าซิง เหล้าปรุงอาหาร หรือแอลกอฮอล์ชนิดอื่นในอาหาร น้ำซุป และซอส แม้จะผ่านความร้อนแล้วก็ตาม'
    ]],
    id: ['Bahasa Indonesia', 'Apakah hidangan ini bisa dibuat sesuai kebutuhan ini? Jika tidak dapat memastikan, mohon beri tahu saya. Terima kasih!', [
      'Mohon jangan tambahkan daging sapi, lemak sapi, kaldu tulang sapi atau saus yang mengandung sapi.',
      'Mohon jangan tambahkan daging babi, lemak babi, kaldu tulang babi, saus daging babi cincang atau saus yang mengandung babi.',
      'Telur dan produk susu boleh. Mohon jangan tambahkan daging, ikan, makanan laut, lemak hewani, kaldu daging, kecap ikan, terasi atau saus tiram.',
      'Mohon jangan tambahkan daging, ikan, makanan laut, telur, susu, madu, lemak hewani, kaldu daging, kecap ikan, terasi atau saus tiram.',
      'Mohon jangan tambahkan daging, ikan, makanan laut, telur, susu, madu, lemak hewani atau kaldu daging. Juga tanpa daun bawang, bawang putih, kucai, bawang lokio, asafoetida dan produk olahannya. Tanpa kecap ikan, terasi atau saus tiram.',
      'Mohon jangan tambahkan arak beras, arak Shaoxing, arak masak atau alkohol lainnya ke hidangan, kaldu atau saus, meskipun sudah dimasak.'
    ]],
    ms: ['Bahasa Melayu', 'Bolehkah hidangan ini disediakan mengikut keperluan ini? Jika tidak dapat dipastikan, sila beritahu saya. Terima kasih!', [
      'Sila jangan tambah daging lembu, lemak lembu, sup tulang lembu atau sos yang mengandungi daging lembu.',
      'Sila jangan tambah daging babi, lemak babi, sup tulang babi, sos daging babi cincang atau sos yang mengandungi babi.',
      'Telur dan produk tenusu dibenarkan. Sila jangan tambah daging, ikan, makanan laut, lemak haiwan, stok daging, sos ikan, belacan atau sos tiram.',
      'Sila jangan tambah daging, ikan, makanan laut, telur, susu, madu, lemak haiwan, stok daging, sos ikan, belacan atau sos tiram.',
      'Sila jangan tambah daging, ikan, makanan laut, telur, susu, madu, lemak haiwan atau stok daging. Juga tanpa daun bawang, bawang putih, kucai, bawang lokio, asafoetida dan produk daripadanya. Tanpa sos ikan, belacan atau sos tiram.',
      'Sila jangan tambah wain beras, wain Shaoxing, wain masakan atau alkohol lain ke dalam hidangan, sup atau sos, walaupun telah dimasak.'
    ]],
    fil: ['Filipino', 'Maaari bang ihanda ang pagkaing ito ayon sa mga pangangailangang ito? Kung hindi matiyak, pakisabi sa akin. Salamat!', [
      'Huwag pong lagyan ng karne ng baka, taba ng baka, sabaw ng buto ng baka o sarsa na may sangkap mula sa baka.',
      'Huwag pong lagyan ng baboy, mantika ng baboy, sabaw ng buto ng baboy, sarsa ng giniling na baboy o sarsa na may sangkap mula sa baboy.',
      'Puwede ang itlog at mga produktong gatas. Huwag pong lagyan ng karne, isda, pagkaing-dagat, taba ng hayop, sabaw ng karne, patis, bagoong alamang o oyster sauce.',
      'Huwag pong lagyan ng karne, isda, pagkaing-dagat, itlog, gatas, pulot, taba ng hayop, sabaw ng karne, patis, bagoong alamang o oyster sauce.',
      'Huwag pong lagyan ng karne, isda, pagkaing-dagat, itlog, gatas, pulot, taba ng hayop o sabaw ng karne. Wala ring dahon ng sibuyas, bawang, kutsay, Chinese shallots, asafoetida o mga produktong gawa sa mga ito. Wala ring patis, bagoong alamang o oyster sauce.',
      'Huwag pong lagyan ng rice wine, Shaoxing wine, cooking wine o anumang alkohol ang pagkain, sabaw o sarsa, kahit naluto na ang alkohol.'
    ]]
  };
  function mount() {
    if (document.getElementById('travel-tools-launcher')) return;
    const lang = window.SiteLanguageBar?.getLanguage() || document.documentElement.lang;
    const t = translations[lang] || translations.en;
    let cardLang = cardLanguages[lang] ? lang : 'en';
    let selectedIndex = null;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('css/travel-tools.css', assetBase).href;
    document.head.append(stylesheet);
    const launcher = document.createElement('button');
    launcher.id = 'travel-tools-launcher';
    launcher.type = 'button';
    launcher.className = 'tt-launcher';
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-controls', 'travel-tools-drawer');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.textContent = `✦ ${t[0]}`;
    const drawer = document.createElement('dialog');
    drawer.id = 'travel-tools-drawer';
    drawer.className = 'tt-drawer';
    drawer.setAttribute('aria-labelledby', 'tt-heading');
    drawer.innerHTML = `<div class="tt-header"><span class="tt-eyebrow">TAIWAN ROAM · ${t[0]}</span><button type="button" class="tt-close" aria-label="${t[5]}">✕</button></div>
      <label class="tt-language-label">字卡語言 / Card language<select class="tt-language">${Object.entries(cardLanguages).map(([code, value]) => `<option value="${code}">${value[0]}</option>`).join('')}</select></label>
      <section class="tt-picker"><h2 id="tt-heading">${t[1]}</h2><p class="tt-intro">${t[2]}</p><div class="tt-options"></div><p class="tt-note">不吃豬 ≠ 清真認證。清真飲食請另向店家確認食材來源與烹調方式。<br><span lang="en">No pork does not mean halal. Please check ingredients and preparation with staff.</span></p></section>
      <section class="tt-presentation" hidden><button type="button" class="tt-back">← ${t[4]}</button><div class="tt-card" lang="zh-TW"><span class="tt-card-kicker">飲食需求・請協助確認</span><div class="tt-card-icon" aria-hidden="true"></div><h2 class="tt-card-title"></h2><p class="tt-card-detail"></p><p class="tt-card-question">請問這道餐點可以配合嗎？<br>如果無法確認，請告訴我，謝謝！</p></div><div class="tt-translation"><h3 class="tt-translated-title"></h3><p class="tt-translated-detail"></p><p class="tt-translated-question"></p></div></section>`;
    const picker = drawer.querySelector('.tt-picker');
    const presentation = drawer.querySelector('.tt-presentation');
    const back = drawer.querySelector('.tt-back');
    let selectedButton;
    const languageSelect = drawer.querySelector('.tt-language');
    languageSelect.value = cardLang;
    function updateTranslation() {
      if (selectedIndex === null) return;
      const translation = cardLanguages[cardLang];
      drawer.querySelector('.tt-translation').lang = cardLang;
      drawer.querySelector('.tt-translated-title').textContent = translations[cardLang][6][selectedIndex];
      drawer.querySelector('.tt-translated-detail').textContent = translation[2][selectedIndex];
      drawer.querySelector('.tt-translated-question').textContent = translation[1];
    }
    languageSelect.addEventListener('change', () => {
      cardLang = languageSelect.value;
      options.querySelectorAll('.tt-option strong').forEach((label, index) => {
        label.textContent = translations[cardLang][6][index];
      });
      updateTranslation();
    });
    const options = drawer.querySelector('.tt-options');
    cards.forEach((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tt-option';
      button.innerHTML = `<span class="tt-option-icon" aria-hidden="true">${card[0]}</span><span><strong>${t[6][index]}</strong><small lang="en">${card[3]}</small></span><span aria-hidden="true">↗</span>`;
      button.addEventListener('click', () => {
        selectedButton = button;
        drawer.querySelector('.tt-card-icon').textContent = card[0];
        drawer.querySelector('.tt-card-title').textContent = card[1];
        drawer.querySelector('.tt-card-detail').textContent = card[2];
        selectedIndex = index;
        updateTranslation();
        picker.hidden = true;
        presentation.hidden = false;
        drawer.setAttribute('aria-label', `${t[3]}: ${t[6][index]}`);
        drawer.removeAttribute('aria-labelledby');
        drawer.scrollTop = 0;
        back.focus();
      });
      options.append(button);
    });
    back.addEventListener('click', () => {
      presentation.hidden = true;
      picker.hidden = false;
      drawer.removeAttribute('aria-label');
      drawer.setAttribute('aria-labelledby', 'tt-heading');
      selectedButton?.focus();
    });
    launcher.addEventListener('click', () => {
      drawer.showModal();
      launcher.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('tt-open');
    });
    drawer.querySelector('.tt-close').addEventListener('click', () => drawer.close());
    drawer.addEventListener('click', event => {
      const bounds = drawer.getBoundingClientRect();
      if (event.target === drawer && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) drawer.close();
    });
    drawer.addEventListener('close', () => {
      launcher.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('tt-open');
      launcher.focus();
    });
    document.body.append(launcher, drawer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
