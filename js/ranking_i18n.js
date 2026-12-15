/** Fixed ranking card controls use UI translations, independent of remote content. */
const RankingUI = (() => {
  const keys = ['book', 'map', 'delivery', 'deliveryHome', 'itinerary', 'hotel', 'room', 'drugstore', 'dining', 'official', 'freeWalk', 'freeEntry', 'priceOnSite', 'mustDrink', 'rank', 'teaInquiry'];
  const translations = {
    'zh-TW': ['預定去', '地圖', '找外送', '外送送到府', '看行程', '預定飯店', '訂房去', '藥妝直購', '訂位優惠', '官方門市', '免費散策', '免費入場', '消費依現場為準', '必喝推薦 (Top 3)', '排名', '品茗洽詢'],
    en: ['Book now', 'Map', 'Find delivery', 'Home delivery', 'View tours', 'Book a hotel', 'Book a room', 'Shop beauty', 'Dining deals', 'Official stores', 'Free to explore', 'Free admission', 'See on-site prices', 'Top 3 drinks', 'Rank', 'Tea inquiries'],
    ja: ['予約する', '地図', 'デリバリー', '自宅へ配達', 'ツアーを見る', 'ホテル予約', '宿泊予約', 'コスメ購入', 'レストラン予約', '公式店舗', '無料で散策', '入場無料', '料金は現地で確認', 'おすすめドリンク3選', '順位', 'お茶のお問い合わせ'],
    ko: ['예약하기', '지도', '배달 찾기', '집으로 배달', '투어 보기', '호텔 예약', '객실 예약', '뷰티 쇼핑', '식사 예약 혜택', '공식 매장', '무료 산책', '무료 입장', '현장 가격 확인', '추천 음료 3선', '순위', '차 문의'],
    vi: ['Đặt ngay', 'Bản đồ', 'Tìm giao đồ ăn', 'Giao tận nhà', 'Xem tour', 'Đặt khách sạn', 'Đặt phòng', 'Mua mỹ phẩm', 'Ưu đãi đặt bàn', 'Cửa hàng chính thức', 'Dạo chơi miễn phí', 'Vào cửa miễn phí', 'Xem giá tại chỗ', '3 món uống nên thử', 'Hạng', 'Liên hệ thưởng trà'],
    th: ['จองเลย', 'แผนที่', 'สั่งเดลิเวอรี', 'จัดส่งถึงบ้าน', 'ดูทัวร์', 'จองโรงแรม', 'จองห้องพัก', 'ช้อปเครื่องสำอาง', 'ดีลจองโต๊ะ', 'ร้านทางการ', 'เดินเที่ยวฟรี', 'เข้าชมฟรี', 'ตรวจสอบราคาที่สถานที่', 'เครื่องดื่มแนะนำ 3 อันดับ', 'อันดับ', 'สอบถามเรื่องชา'],
    id: ['Pesan sekarang', 'Peta', 'Cari pesan antar', 'Antar ke rumah', 'Lihat tur', 'Pesan hotel', 'Pesan kamar', 'Belanja kosmetik', 'Promo reservasi', 'Toko resmi', 'Jalan-jalan gratis', 'Masuk gratis', 'Cek harga di lokasi', '3 minuman pilihan', 'Peringkat', 'Informasi teh'],
    ms: ['Tempah sekarang', 'Peta', 'Cari penghantaran', 'Hantar ke rumah', 'Lihat lawatan', 'Tempah hotel', 'Tempah bilik', 'Beli kosmetik', 'Tawaran tempahan meja', 'Kedai rasmi', 'Bersiar-siar percuma', 'Masuk percuma', 'Semak harga di lokasi', '3 minuman pilihan', 'Kedudukan', 'Pertanyaan teh'],
    fil: ['Mag-book na', 'Mapa', 'Magpa-deliver', 'Hatid sa bahay', 'Tingnan ang mga tour', 'Mag-book ng hotel', 'Mag-book ng kuwarto', 'Bumili ng kosmetiko', 'Mga alok sa kainan', 'Opisyal na tindahan', 'Libreng pamamasyal', 'Libreng pagpasok', 'Tingnan ang presyo sa lugar', '3 inirerekomendang inumin', 'Ranggo', 'Mga tanong tungkol sa tsaa'],
    hi: ['अभी बुक करें', 'नक्शा', 'डिलीवरी खोजें', 'घर पर डिलीवरी', 'टूर देखें', 'होटल बुक करें', 'कमरा बुक करें', 'सौंदर्य उत्पाद खरीदें', 'भोजन बुकिंग ऑफ़र', 'आधिकारिक स्टोर', 'मुफ़्त सैर', 'निःशुल्क प्रवेश', 'मौके पर कीमत देखें', 'शीर्ष 3 पेय', 'रैंक', 'चाय संबंधी पूछताछ'],
    es: ['Reservar', 'Mapa', 'Pedir a domicilio', 'Entrega a domicilio', 'Ver excursiones', 'Reservar hotel', 'Reservar habitación', 'Comprar cosmética', 'Ofertas para comer', 'Tiendas oficiales', 'Paseo gratuito', 'Entrada gratuita', 'Consultar precio en el lugar', '3 bebidas recomendadas', 'Puesto', 'Consultas sobre té'],
    de: ['Jetzt buchen', 'Karte', 'Lieferdienst suchen', 'Lieferung nach Hause', 'Touren ansehen', 'Hotel buchen', 'Zimmer buchen', 'Kosmetik kaufen', 'Tischangebote', 'Offizielle Geschäfte', 'Kostenlos erkunden', 'Eintritt frei', 'Preise vor Ort prüfen', 'Top 3 Getränke', 'Platz', 'Tee-Anfragen']
  };
  function language() {
    const value = typeof getWebLang === 'function' ? getWebLang() : 'zh-TW';
    return value === 'zh' ? 'zh-TW' : value;
  }
  function t(key) {
    return (translations[language()] || translations.en)[keys.indexOf(key)] || '';
  }
  function officialLabel(label) {
    if (language() === 'zh-TW') return label || t('official');
    if (label === '品茗洽詢') return t('teaInquiry');
    return !label || ['官方門市', '官方網站'].includes(label) ? t('official') : label;
  }
  function price(value) {
    if (!value) return t('priceOnSite');
    if (language() === 'zh-TW') return value;
    if (/^免費(?:散策|漫遊)$/.test(value)) return t('freeWalk');
    if (/^(?:免費(?:入園|入灘|入場|園區|參觀|入館)|園區免門票|園區免費)$/.test(value)) return t('freeEntry');
    if (value === '消費依現場為準') return t('priceOnSite');
    if (value === '品茗與茶品價格請洽門市') return t('teaInquiry');
    return value;
  }
  return { t, officialLabel, price, languages: Object.keys(translations) };
})();
