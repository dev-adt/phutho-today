import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/LanguageContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FloatingAIBot from '../components/FloatingAIBot';
import SEOHead from '../components/SEOHead';
import brandConfig from '../brand.config';
import { getCategoryLabel } from '../constants/categories';
import { fetchJsonWithTimeout, FALLBACK_POSTS, FALLBACK_EVENTS, FALLBACK_MEMBERS } from '../utils/api';
import './HomePhuTho.css';

// Helper format ngày giờ cho sự kiện (Ví dụ: 08:30 Thứ Hai, 26/04/2026)
const formatEventDateTime = (dateVal) => {
  if (!dateVal) return '';
  try {
    let dateStr = String(dateVal).trim();
    if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}(:\d{2})?$/.test(dateStr)) {
      dateStr = dateStr.replace(' ', 'T') + '+07:00';
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateVal);
    const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const dayName = dayNames[d.getDay()];
    const dateFormatted = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    return `${timeStr} ${dayName}, ${dateFormatted}`;
  } catch (e) {
    return String(dateVal);
  }
};


// Helper format ngày đăng cho bài viết
const formatPostDate = (dateVal) => {
  if (!dateVal) return '';
  try {
    let dateStr = String(dateVal).trim();
    if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}(:\d{2})?$/.test(dateStr)) {
      dateStr = dateStr.replace(' ', 'T') + '+07:00';
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateVal);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  } catch (e) {
    return String(dateVal);
  }
};

// Helper format giá vé sự kiện
const formatEventPrice = (evt) => {
  if (!evt || !evt.is_paid || !evt.price || Number(evt.price) === 0) {
    return 'Miễn phí';
  }
  return `${Number(evt.price).toLocaleString('vi-VN')} đ`;
};

// Sub-component đếm ngược sự kiện trang chủ độc lập (Chống re-render toàn trang khi đồng hồ nhảy giây)
const HomeEventCountdown = React.memo(({ eventDate }) => {
  const calculateTimeLeft = (date) => {
    if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    let dateStr = String(date).trim();
    if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}(:\d{2})?$/.test(dateStr)) {
      dateStr = dateStr.replace(' ', 'T') + '+07:00';
    }
    const target = new Date(dateStr).getTime();
    if (isNaN(target)) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const diff = target - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds };
  };

  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(eventDate));

  useEffect(() => {
    if (!eventDate) return;
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(eventDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [eventDate]);

  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '8px 0' }}>
      <div style={{ background: '#0E382B', color: '#FFE082', padding: '4px 8px', borderRadius: '6px', textAlign: 'center', minWidth: '45px' }}>
        <span className="notranslate" translate="no" style={{ fontWeight: '800', fontSize: '13px' }}>{String(timeLeft.days).padStart(2, '0')}</span>
        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: '#A7E8BD' }}>Ngày</div>
      </div>
      <div style={{ background: '#0E382B', color: '#FFE082', padding: '4px 8px', borderRadius: '6px', textAlign: 'center', minWidth: '45px' }}>
        <span className="notranslate" translate="no" style={{ fontWeight: '800', fontSize: '13px' }}>{String(timeLeft.hours).padStart(2, '0')}</span>
        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: '#A7E8BD' }}>Giờ</div>
      </div>
      <div style={{ background: '#0E382B', color: '#FFE082', padding: '4px 8px', borderRadius: '6px', textAlign: 'center', minWidth: '45px' }}>
        <span className="notranslate" translate="no" style={{ fontWeight: '800', fontSize: '13px' }}>{String(timeLeft.minutes).padStart(2, '0')}</span>
        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: '#A7E8BD' }}>Phút</div>
      </div>
      <div style={{ background: '#0E382B', color: '#FFE082', padding: '4px 8px', borderRadius: '6px', textAlign: 'center', minWidth: '45px' }}>
        <span className="notranslate" translate="no" style={{ fontWeight: '800', fontSize: '13px' }}>{String(timeLeft.seconds).padStart(2, '0')}</span>
        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: '#A7E8BD' }}>Giây</div>
      </div>
    </div>
  );
});

// ==============================================================================
// 0. DOANH NGHIỆP NỔI BẬT (FEATURED ENTERPRISE SPOTLIGHT - CNCTECH GROUP)
// ==============================================================================
const FEATURED_ENTERPRISE = {
  name: 'Tập đoàn CNCTech (CNCTech Group)',
  tagline: 'Dịch vụ Sản xuất Tích hợp từ Việt Nam • Hệ sinh thái Công nghiệp Xanh, Thông minh',
  badge: 'Đối tác Công nghiệp Tiêu biểu • Từ 2008',
  logo: '/images/cnctech/cnctech-logo.png',
  image: '/images/cnctech/cnctech-factory.webp',
  website: 'https://cnctech.com.vn/vi',
  phone: '+84 868 208 111',
  address: 'Lô F1-2-3, KCN Thăng Long, Bình Nguyên, Tỉnh Phú Thọ',
  summary: 'Hơn 18 năm tiên phong trong lĩnh vực công nghệ sản xuất tiên tiến, cơ khí chính xác và phát triển hạ tầng công nghiệp xanh. CNCTech kết nối liền mạch từ ý tưởng, chế tạo khuôn mẫu, gia công CNC, sản xuất điện tử đến nhà xưởng & logistics — khẳng định vị thế "Made in Vietnam" trong chuỗi cung ứng toàn cầu.',
  stats: [
    { icon: 'ti-building-factory-2', value: '60.000 m²', label: '08 Nhà máy sản xuất' },
    { icon: 'ti-users-group', value: '2.000+', label: 'Kỹ sư & Nhân sự' },
    { icon: 'ti-cpu', value: '400+', label: 'Máy gia công CNC' },
    { icon: 'ti-robot', value: '500+', label: 'Hệ thống tự động/năm' }
  ],
  pillars: [
    {
      icon: 'ti-settings-automation',
      title: 'Công Nghệ Sản Xuất',
      desc: 'Gia công CNC chính xác, chế tạo 300+ khuôn mẫu/năm, ép phun nhựa, kim loại tấm, tự động hóa & sản xuất điện tử EMS (OEM/ODM).'
    },
    {
      icon: 'ti-trees',
      title: 'Giải Pháp Công Nghiệp',
      desc: 'Phát triển hạ tầng KCN xanh & thông minh (KCN Nam Bình Xuyên – Green Park, CNCTech Bá Thiện 1, CCN Hợp Thịnh) & nhà xưởng trọn gói.'
    },
    {
      icon: 'ti-truck-delivery',
      title: 'Dịch Vụ Logistics',
      desc: 'Hệ thống kho bãi chuẩn quốc tế, kho ngoại quan và trung tâm phân phối ứng dụng công nghệ số tối ưu chuỗi cung ứng FDI.'
    }
  ],
  certifications: [
    { code: 'ISO 9001:2015', note: 'Chất lượng' },
    { code: 'ISO 14001:2015', note: 'Môi trường' },
    { code: 'IATF 16949', note: 'Ô tô & Xe máy' },
    { code: 'AS 9100', note: 'Hàng không vũ trụ' },
    { code: 'ISO/IEC 27001', note: 'An toàn thông tin' }
  ],
  values: ['Chính trực', 'Chất lượng', 'Đúng tiến độ']
};

// ==============================================================================
// 0.2. DOANH NGHIỆP NỔI BẬT: CÔNG TY CỔ PHẦN ADT QUỐC TẾ (ADTGROUP.NET)
// ==============================================================================
const ADT_GROUP_DATA = {
  name: 'Công ty Cổ phần ADT Quốc tế — ADT GROUP',
  shortName: 'ADT GROUP',
  slogan: 'Tiên Phong Ứng Dụng Trí Tuệ Nhân Tạo & Chuyển Đổi Số Thực Chiến',
  tagline: 'Một Trợ Lý AI Làm Việc Bằng Cả 1 Đội Quân',
  taxCode: '0108234567',
  website: 'https://www.adtgroup.net/',
  logo: '/images/adt_logo.svg',
  hotline: '0986 354 152',
  email: 'info@adtgroup.net',
  address: 'Khu đô thị Văn Phú, P. Kiến Hưng, Hà Nội',
  gallery: [
    {
      id: 'gov-ai',
      tabLabel: 'Trợ Lý AI Phường Xã',
      icon: 'ti-building-bank',
      tag: 'Giải Nhì TP. Hà Nội 2025',
      title: 'Bộ Đôi Trợ Lý AI Phường Xã — Giải Nhì Cải Cách Hành Chính Hà Nội 2025',
      desc: 'Giải pháp nổi bật vượt qua 1.200 đề tài toàn thành phố, giúp phường Ô Chợ Dừa bứt phá từ hạng 85 lên Top 1 chỉ sau 5 tháng; phục vụ người dân và cán bộ công chức 24/7.',
      image: '/images/adt/adt-o-cho-dua.png',
      link: 'https://www.adtgroup.net/bo-doi-tro-ly-ai-phuong-xa-dat-giai-nhi-ha-noi-2025'
    },
    {
      id: 'orion-ai',
      tabLabel: 'Orion AI Enterprise',
      icon: 'ti-cpu',
      tag: 'Hệ Điều Hành Kỷ Nguyên AI',
      title: 'Orion — Nền Tảng AI Agent & Hệ Điều Hành Doanh Nghiệp Toàn Diện',
      desc: 'Tích hợp Multi-Model AI và hệ thống AI Agent chuyên sâu: AI Sales, Auto Marketing, AI Center và AI Management giúp doanh nghiệp tự động hóa vận hành và tăng trưởng thông minh.',
      image: '/images/adt/adt-logo.jpg',
      link: 'https://www.adtgroup.net/orion-nen-tang-ai-agent-quan-tri-doanh-nghiep'
    },
    {
      id: 'today-platform',
      tabLabel: 'Hệ Sinh Thái TODAY',
      icon: 'ti-world',
      tag: 'Nền Tảng Kết Nối Số',
      title: 'TODAY — Nền Tảng Kết Nối, Giao Thương & Phát Triển Cộng Đồng',
      desc: 'Tích hợp 6 nhóm tính năng cốt lõi: Cổng thông tin đa ngôn ngữ, Mobile App PWA, Trợ lý AI có kiểm soát, Quản trị hội viên, Vé sự kiện QR và Đào tạo nội bộ cho tổ chức, địa phương.',
      image: '/images/adt/adt-today.png',
      link: 'https://www.adtgroup.net/today'
    }
  ],
  highlights: [
    {
      icon: 'ti-award',
      title: 'Giải Nhì Toàn TP. Hà Nội 2025',
      desc: 'Được UBND TP. Hà Nội vinh danh tại cuộc thi CCHC 2025; minh chứng năng lực triển khai thực tế bứt phá từ hạng 85 lên Top 1.'
    },
    {
      icon: 'ti-brain',
      title: 'Kiến Trúc Multi-Model AI & AI Agent',
      desc: 'Làm chủ công nghệ AI chuyên sâu, huấn luyện trợ lý số dựa trên cơ sở tri thức nghiệp vụ riêng có của từng tổ chức, doanh nghiệp.'
    },
    {
      icon: 'ti-device-laptop',
      title: 'Hạ Tầng Triển Khai Toàn Diện',
      desc: 'Trọn gói từ website đa ngôn ngữ, ứng dụng di động, quản trị hội viên, soát vé QR sự kiện đến hệ thống AI tự động hóa.'
    },
    {
      icon: 'ti-shield-check',
      title: 'Đối Tác Công Nghệ Phutho.today',
      desc: 'Đơn vị phát triển nền tảng kỹ thuật số, Trợ lý AI và đồng hành triển khai hạ tầng chuyển đổi số cho hệ sinh thái Phutho.today.'
    }
  ],
  flagshipProducts: [
    {
      name: 'Bộ Đôi Trợ Lý AI Chính Quyền Cơ Sở',
      badge: 'Giải Nhì TP. Hà Nội 2025',
      badgeTone: 'crimson',
      desc: 'Giải pháp chuyển đổi số chính quyền cấp phường, xã: Trợ lý tiếp dân giải đáp TTHC 24/7 và Trợ lý nghiệp vụ hỗ trợ cán bộ xử lý công việc nhanh chóng, chính xác.',
      features: ['Top 1 chuyển đổi số Ô Chợ Dừa', 'Tra cứu TTHC & văn bản tự động', 'Giảm 70% thời gian hỏi đáp trực tiếp'],
      link: 'https://www.adtgroup.net/bo-doi-tro-ly-ai-phuong-xa-dat-giai-nhi-ha-noi-2025',
      ctaText: 'Xem đề tài đạt giải'
    },
    {
      name: 'Orion — Nền Tảng AI Agent Quản Trị Doanh Nghiệp',
      badge: 'Hệ Điều Hành AI Doanh Nghiệp',
      badgeTone: 'gold',
      desc: 'Hệ sinh thái AI toàn diện cho doanh nghiệp: AI Sales chăm sóc khách hàng, Auto Marketing đa kênh, AI Center quản trị tri thức và AI Management hỗ trợ điều hành.',
      features: ['Multi-Model AI & AI Agent tự hành', 'Bớt việc lặp lại, chăm sóc nhất quán', 'Khai thác tối đa tri thức doanh nghiệp'],
      link: 'https://www.adtgroup.net/orion-nen-tang-ai-agent-quan-tri-doanh-nghiep',
      ctaText: 'Khám phá Orion AI'
    },
    {
      name: 'TODAY — Nền Tảng Kết Nối, Giao Thương & Cộng Đồng',
      badge: 'Nền Tảng Kết Nối Số Đa Ngôn Ngữ',
      badgeTone: 'emerald',
      desc: 'Nền tảng all-in-one dành cho các hội doanh nhân, hiệp hội ngành nghề và địa phương: Tích hợp website đa ngôn ngữ, Mobile App, Trợ lý AI, Quản lý hội viên và Sự kiện.',
      features: ['Website đa ngôn ngữ & Mobile App', 'Sàn giao thương B2B & Vé sự kiện QR', 'Quản trị hội viên & Đào tạo trực tuyến'],
      link: 'https://www.adtgroup.net/today',
      ctaText: 'Khám phá Nền tảng TODAY'
    }
  ]
};

// ==============================================================================
// 0.3. DOANH NGHIỆP NỔI BẬT: SÂM NGỌC LINH NGHỊ GIA (SAMNGHIGIA.COM)
// ==============================================================================
const SAM_NGHI_GIA_DATA = {
  name: 'Sâm Ngọc Linh Nghị Gia — Công ty TNHH Sâm Nghị Gia Ngọc Linh',
  shortName: 'Sâm Ngọc Linh Nghị Gia',
  slogan: '"Sâm Thật – Giá Trị Thật" • Tinh Hoa Đất Trời Núi Rừng Nguyên Sinh',
  taxCode: '0109256592',
  founder: 'TS. Lê Văn Nghị — Chủ tịch Thương hiệu Sâm Ngọc Linh Nghị Gia',
  website: 'https://samnghigia.com/',
  logo: 'https://samnghigia.com/wp-content/uploads/2024/06/logo-sam-ngoc-linh-nghi-gia-2-965x250-1.webp',
  hotline1: '0938.933.777',
  hotline2: '0936.105.588',
  gallery: [
    {
      id: 'forest',
      tabLabel: 'Vườn Rừng Ngọc Linh',
      icon: 'ti-trees',
      tag: 'Vùng Trồng Bảo Hộ >1.500m',
      title: 'Vườn Rừng Sâm Ngọc Linh Nghị Gia Tại Nam Trà My, Quảng Nam',
      desc: 'Canh tác hoàn toàn tự nhiên dưới tán rừng nguyên sinh ở độ cao 1.500m – 1.700m tại xã Trà Cang, huyện Nam Trà My; giữ trọn vẹn hàm lượng hoạt chất Saponin MR2 quý hiếm.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/12/Vuon-Rung-Sam-Ngoc-Linh-Nghi-Gia.webp'
    },
    {
      id: 'founder',
      tabLabel: 'Chủ tịch TS. Lê Văn Nghị',
      icon: 'ti-award',
      tag: 'Nhà Sáng Lập & Chủ Tịch',
      title: 'TS. Lê Văn Nghị — Chủ tịch Thương hiệu Sâm Ngọc Linh Nghị Gia',
      desc: 'Tiên phong xây dựng chuỗi giá trị khép kín bảo tồn và phát triển Quốc bảo Sâm Ngọc Linh với triết lý "Sâm thật – Giá trị thật" phục vụ sức khỏe cộng đồng.',
      image: 'https://samnghigia.com/wp-content/uploads/2025/06/Ts-le-van-nghi-chu-tich-thuong-hieu-sam-ngoc-linh-nghi-gia-4.webp'
    },
    {
      id: 'showroom',
      tabLabel: 'Tòa Nhà & Showroom',
      icon: 'ti-building-skyscraper',
      tag: 'Trụ Sở Chính Hà Nội',
      title: 'Tòa Nhà Nghị Gia — Số 168 Hồng Tiến, Long Biên, Hà Nội',
      desc: 'Không gian trưng bày, thưởng trà Sâm Ngọc Linh và đón tiếp các đoàn doanh nhân, đối tác trong nước và quốc tế đến giao lưu, kết nối giao thương.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/06/Showroom-Sam-Ngoc-Linh-Nghi-Gia-Long-Bien-Ha-Noi.webp'
    },
    {
      id: 'cert',
      tabLabel: 'Chứng Nhận & Giải Thưởng',
      icon: 'ti-certificate',
      tag: 'ISO 22000:2018 & VCCI',
      title: 'Chứng Nhận Quốc Tế ISO 22000:2018 & Bằng Khen Liên Đoàn VCCI',
      desc: 'Được kiểm định chất lượng nghiêm ngặt, vinh dự nhận Bằng khen của Liên đoàn Thương mại và Công nghiệp Việt Nam (VCCI) cùng sự chứng thực từ người đầu tiên tìm ra Sâm Ngọc Linh.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/06/Chung-nhan-ISSO-22000-Sam-ngoc-Linh-Nghi-Gia.webp'
    }
  ],
  highlights: [
    {
      icon: 'ti-mountain',
      title: 'Vườn Rừng Nguyên Sinh 1.500m – 1.700m',
      desc: 'Sở hữu vườn sâm tại tiểu khu bảo hộ xã Trà Cang, Nam Trà My, Quảng Nam; canh tác thuận tự nhiên 100% dưới tán rừng già.'
    },
    {
      icon: 'ti-shield-check',
      title: 'Chuỗi Giá Trị Khép Kín • ISO 22000:2018',
      desc: 'Từ vùng trồng, nghiên cứu chiết xuất đến chế phẩm bảo vệ sức khỏe được kiểm định chất lượng minh bạch.'
    },
    {
      icon: 'ti-award',
      title: 'Bằng Khen VCCI & Trách Nhiệm Xã Hội',
      desc: 'Đồng hành cùng Quỹ Học bổng SNG, Caravan "Mạch Nguồn Thịnh Vượng" và các hoạt động vì sức khỏe cộng đồng.'
    },
    {
      icon: 'ti-affiliate',
      title: 'Hợp Tác Đại Lý & Quà Biếu Doanh Nghiệp',
      desc: 'Cung cấp giải pháp quà tặng ngoại giao cao cấp (SNG1–SNG7) và mở rộng đại lý phân phối cùng hội viên.'
    }
  ],
  products: [
    {
      name: 'Sâm Ngọc Linh Tươi Nghị Gia (Loại 1 – Loại 6)',
      badge: 'Quốc Bảo Nguyên Bản',
      desc: 'Củ sâm tươi khai thác trực tiếp từ vườn rừng nguyên sinh, giàu hoạt chất Saponin MR2 bồi bổ thể lực toàn diện.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/09/Sam-Ngoc-Linh-Tuoi-Nghi-Gia.webp',
      link: 'https://samnghigia.com/'
    },
    {
      name: 'Chế Phẩm Tinh Chế: Ngũ Ngọc Đan & Ngân Huyền Đan',
      badge: 'Chăm Sóc Sức Khỏe',
      desc: 'Tinh Bảo Khang, Cao Sâm, Sâm Ngâm Mật Ong Rừng, Tam Sâm Quốc Bảo Trà hỗ trợ phòng ngừa & phục hồi sức khỏe.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/09/Ngu-Ngoc-Dan-Che-Pham-Sam-Ngoc-Linh-Phong-Ngua-Phuc-Hoi-Dot-Quy-Anh-2.webp',
      link: 'https://samnghigia.com/'
    },
    {
      name: 'Rượu Sâm Ngọc Linh Đỉnh 36 & Vảy Vàng Japonica',
      badge: 'Thượng Hạng',
      desc: 'Dòng rượu ngâm ủ từ củ Sâm Ngọc Linh tuổi đời cao (Đỉnh 36, 24, 18, 12), kiểm định và cấp phép lưu hành chuẩn mực.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/06/Ruou-Sam-Ngoc-Linh-anh-ngang.webp',
      link: 'https://samnghigia.com/'
    },
    {
      name: 'Bộ Quà Biếu Sâm Ngọc Linh & Tổ Yến (Set SNG1 – SNG7)',
      badge: 'Quà Tặng Ngoại Giao',
      desc: 'Thiết kế sang trọng kết hợp Sâm Ngọc Linh và Tổ Yến thượng hạng — lựa chọn xứng tầm biếu tặng đối tác doanh nghiệp.',
      image: 'https://samnghigia.com/wp-content/uploads/2024/06/Qua-tang-Sam-Ngoc-Linh-Nghi-Gia-1-scaled.webp',
      link: 'https://samnghigia.com/'
    }
  ],
  branches: [
    'Trụ sở Hà Nội: Tòa nhà Nghị Gia, 168 Hồng Tiến, Long Biên, Hà Nội',
    'Chi nhánh Hải Phòng: 173 Cầu Đất / 46A Thiên Lôi, Hải Phòng',
    'Nhà phân phối Phía Nam: 324 Nguyễn Đình Chiểu, TP. Hồ Chí Minh'
  ]
};

// ==============================================================================
// 1. DỮ LIỆU ĐẶC SẮC: BA KHÔNG GIAN HỘI TỤ (TRI-ZONE PANORAMA)
// ==============================================================================
const TOP_TRI_ZONES = [
  {
    id: 'zone-phutho',
    name: 'Không Gian Đất Tổ & Cội Nguồn',
    nameEn: 'Ancestral Land & Cultural Heritage',
    subTitle: 'Phú Thọ Trước Sắp Xếp • Di Sản UNESCO & Đồi Chè Trung Du',
    tag: 'ĐẤT TỔ HÙNG VƯƠNG',
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=85',
    desc: 'Cội nguồn thiêng liêng của dân tộc Việt Nam với Di sản Tín ngưỡng Thờ cúng Hùng Vương và Hát Xoan Phú Thọ được UNESCO vinh danh; vẻ đẹp kỳ vĩ của "ốc đảo" đồi chè hình bát úp Long Cốc, Vườn Quốc gia Xuân Sơn và suối khoáng nóng Thanh Thủy.',
    keyPoints: [
      {
        icon: 'ti-building-monument',
        title: 'Di Sản Văn Hóa & Tâm Linh UNESCO',
        desc: 'Quần thể Khu di tích Lịch sử Đền Hùng trên núi Nghĩa Lĩnh, làn điệu Hát Xoan làng cổ và hệ thống đền chùa nghìn năm tuổi.'
      },
      {
        icon: 'ti-mountain',
        title: 'Cảnh Quan Sinh Thái & Khoáng Nóng Onsen',
        desc: 'Đồi chè Long Cốc (mệnh danh vịnh Hạ Long vùng trung du), Rừng nguyên sinh Xuân Sơn và tổ hợp khoáng nóng Thanh Thủy Onsen.'
      },
      {
        icon: 'ti-building-factory',
        title: 'Công Nghiệp & Đặc Sản Vang Danh',
        desc: 'KCN Phú Hà, KCN Cẩm Khê, hóa chất Lâm Thao cùng đặc sản Bưởi Đoan Hùng, Chè đinh Long Cốc, Thịt chua Thanh Sơn.'
      }
    ],
    categoryLink: '/posts?category=Khám%20phá%20Phú%20Thọ'
  },
  {
    id: 'zone-vinhphuc',
    name: 'Thủ Phủ Công Nghiệp & Nghỉ Dưỡng Mây Ngàn',
    nameEn: 'High-Tech Industry & Misty Cloud Retreats',
    subTitle: 'Vĩnh Phúc Trước Sắp Xếp • Cực Tăng Trưởng FDI & Tam Đảo Mù Sương',
    tag: 'CÔNG NGHIỆP CÔNG NGHỆ CAO',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=85',
    desc: 'Vùng đất giao thoa hoàn hảo giữa cực tăng trưởng sản xuất ô tô, xe máy, linh kiện điện tử hàng đầu miền Bắc (Toyota, Honda, Sumitomo) với thiên đường nghỉ dưỡng 4 mùa Tam Đảo, cội nguồn Phật giáo Tây Thiên và hồ sinh thái Đại Lải.',
    keyPoints: [
      {
        icon: 'ti-cloud-fog',
        title: 'Khu Du Lịch Quốc Gia Tam Đảo & Tây Thiên',
        desc: 'Thị trấn sương mây Tam Đảo ở độ cao 900m, Quần thể Danh thắng & Thiền viện Trúc Lâm Tây Thiên, Đại bảo tháp Mandala thiêng liêng.'
      },
      {
        icon: 'ti-cpu',
        title: 'Hệ Sinh Thái FDI & Công Nghệ Cao Hàng Đầu',
        desc: 'KCN Thăng Long Vĩnh Phúc, KCN Bá Thiện 1-2, KCN Khai Quang - nơi quy tụ chuỗi cung ứng chính xác của Toyota, Honda, Compal, Piaggio.'
      },
      {
        icon: 'ti-leaf',
        title: 'Nghỉ Dưỡng Sinh Thái & Nông Sản Sạch Núi Cao',
        desc: 'Tổ hợp nghỉ dưỡng 5 sao Flamingo Đại Lải cùng đặc sản ngọn Su su Tam Đảo, mật ong hoa rừng và rượu dừa Tiên Tửu.'
      }
    ],
    categoryLink: '/posts?category=Đầu%20tư%20%26%20Hợp%20tác'
  },
  {
    id: 'zone-hoabinh',
    name: 'Không Gian Văn Hóa Mường & Kỳ Quan Hồ Sông Đà',
    nameEn: 'Muong Culture & Lake Wonderland',
    subTitle: 'Hòa Bình Trước Sắp Xếp • Năng Lượng Thủy Điện & Thung Lũng Mai Châu',
    tag: 'BẢN SẮC MƯỜNG & HỒ SINH THÁI',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=85',
    desc: 'Bản hùng ca trên dòng sông Đà với Công trình Thủy điện thế kỷ; vùng lòng hồ Hòa Bình mệnh danh "vịnh Hạ Long trên núi" với 47 hòn đảo xanh kỳ vĩ; thung lũng lúa Mai Châu mộc mạc và suối khoáng nóng thiên nhiên Kim Bôi.',
    keyPoints: [
      {
        icon: 'ti-sail-boat',
        title: 'Kỳ Quan Hồ Hòa Bình & Thủy Điện Lịch Sử',
        desc: 'Khu Du lịch Quốc gia Hồ Hòa Bình với 47 hòn đảo lớn nhỏ, trải nghiệm du thuyền trên vịnh hồ và chiêm bái đền Thác Bờ linh thiêng.'
      },
      {
        icon: 'ti-home-heart',
        title: 'Văn Hóa Mường Đậm Đà & Thung Lũng Mai Châu',
        desc: 'Không gian Mo Mường, cồng chiêng Mường, khám phá bản Lác - Pà Cò, nghề dệt thổ cẩm cổ truyền và nhà sàn người Thái bên ruộng lúa.'
      },
      {
        icon: 'ti-brand-appstore',
        title: 'Nông Sản Chỉ Dẫn Địa Lý & Suối Khoáng Kim Bôi',
        desc: 'Cam lòng vàng Cao Phong nức tiếng, Rượu cần Mường Động, cá lăng sông Đà cùng nguồn khoáng nóng trị liệu Kim Bôi.'
      }
    ],
    categoryLink: '/posts?category=Du%20lịch%20%26%20Trải%20nghiệm'
  }
];

// ==============================================================================
// 2. BỐN HÀNH LANG PHÁT TRIỂN CHIẾN LƯỢC
// ==============================================================================
const STRATEGIC_CORRIDORS = [
  {
    id: 'corridor-1',
    number: 'HÀNH LANG 01',
    title: 'Đô Thị - Công Nghiệp Công Nghệ Cao (Vĩnh Phúc – Việt Trì)',
    desc: 'Trục động lực bứt phá gắn liền tuyến cao tốc Nội Bài – Lào Cai. Hạt nhân thu hút vốn FDI thế hệ mới cho sản xuất ô tô, xe máy, cơ khí chính xác và chất bán dẫn.',
    tags: ['KCN Thăng Long', 'Bá Thiện', 'Phú Hà', 'FDI Công nghệ cao']
  },
  {
    id: 'corridor-2',
    number: 'HÀNH LANG 02',
    title: 'Văn Hóa Di Sản & Nghỉ Dưỡng Sinh Thái Sông Hồng – Sông Lô',
    desc: 'Trục kết nối tâm linh cội nguồn Đền Hùng – Tây Thiên – Tam Đảo – Onsen Thanh Thủy. Tôn vinh di sản UNESCO và phát triển du lịch chăm sóc sức khỏe.',
    tags: ['Đền Hùng', 'Tây Thiên', 'Tam Đảo', 'Onsen Thanh Thủy']
  },
  {
    id: 'corridor-3',
    number: 'HÀNH LANG 03',
    title: 'Kinh Tế Xanh Hồ Hòa Bình – Thung Lũng Mai Châu',
    desc: 'Khai thác tối đa nguồn năng lượng sạch sông Đà, chuỗi du thuyền khám phá 47 hòn đảo xanh và mô hình du lịch cộng đồng bản địa gắn với văn hóa Mường - Thái.',
    tags: ['Hồ Hòa Bình', 'Thủy điện Sông Đà', 'Mai Châu', 'Văn hóa Mường']
  },
  {
    id: 'corridor-4',
    number: 'HÀNH LANG 04',
    title: 'Nông Sản Chế Biến Sâu & Dược Liệu Trung Du - Núi Cao',
    desc: 'Tập trung vùng bưởi đặc sản Đoan Hùng, vùng chè Shan Tuyết Long Cốc, cam Cao Phong và chuỗi nông nghiệp sạch công nghệ cao đáp ứng tiêu chuẩn xuất khẩu.',
    tags: ['Bưởi Đoan Hùng', 'Chè Long Cốc', 'Cam Cao Phong', 'OCOP 5 Sao']
  }
];

// ==============================================================================
// 3. HỆ SINH THÁI CÔNG NGHIỆP TRỌNG ĐIỂM (KHÔNG DÙNG PODIUM CÀ PHÊ DAKLAK)
// ==============================================================================
const KEY_INDUSTRIAL_PARKS = [
  {
    name: 'KCN Thăng Long Vĩnh Phúc',
    sub: 'Tập đoàn Sumitomo Corporation (Nhật Bản)',
    area: '213 Hécta',
    location: 'Bình Xuyên, Tỉnh Phú Thọ',
    sectors: 'Linh kiện điện tử, cơ khí chính xác, thiết bị quang học & công nghệ cao',
    status: 'Đã lấp đầy >85% • Hạ tầng chuẩn sinh thái'
  },
  {
    name: 'KCN Bá Thiện I & II',
    sub: 'Tổ hợp Công nghệ Cao & Phụ trợ',
    area: '500+ Hécta',
    location: 'Bình Xuyên, Tỉnh Phú Thọ',
    sectors: 'Linh kiện bán dẫn, màn hình thông minh, phụ tùng ô tô & xe máy',
    status: 'Thu hút hàng loạt tập đoàn FDI Hàn Quốc, Nhật Bản'
  },
  {
    name: 'KCN Phú Hà (Viglacera)',
    sub: 'Tổng Công ty Viglacera - CTCP',
    area: '350 Hécta',
    location: 'Thị xã Phú Thọ, Tỉnh Phú Thọ',
    sectors: 'Thiết bị điện tử viễn thông, phụ tùng ô tô, công nghiệp lắp ráp',
    status: 'Giao thông thuận tiện, sát Cao tốc Nội Bài – Lào Cai'
  },
  {
    name: 'KCN Khai Quang',
    sub: 'Trung tâm Công nghiệp Vĩnh Yên',
    area: '221 Hécta',
    location: 'TP. Vĩnh Yên, Tỉnh Phú Thọ',
    sectors: 'Sản xuất phụ tùng ô tô, xe máy, cơ khí chế tạo, may mặc cao cấp',
    status: 'Vị trí đô thị trung tâm, nguồn nhân lực dồi dào'
  },
  {
    name: 'KCN Cẩm Khê',
    sub: 'KCN Đa Ngành Quy Mô Lớn',
    area: '450 Hécta',
    location: 'Huyện Cẩm Khê, Tỉnh Phú Thọ',
    sectors: 'Chế biến nông lâm sản, sản xuất cơ khí, vật liệu xây dựng mới',
    status: 'Sẵn sàng quỹ đất sạch quy mô lớn thu hút đầu tư'
  },
  {
    name: 'KCN Lương Sơn & Nhuận Trạch',
    sub: 'Vùng Đệm Công Nghiệp Cửa Ngõ Tây Hà Nội',
    area: '440 Hécta',
    location: 'Lương Sơn, Tỉnh Phú Thọ',
    sectors: 'Cơ khí chính xác, điện tử, dược phẩm, kho bãi logistics',
    status: 'Cách trung tâm Hà Nội chỉ 35km theo QL6 & Đại lộ Thăng Long'
  }
];

// ==============================================================================
// 4. BỐN LỊCH TRÌNH TRẢI NGHIỆM ĐẶC SẮC (CURATED ITINERARIES)
// ==============================================================================
const CURATED_ITINERARIES = [
  {
    id: 'tour-1',
    label: 'Về Nguồn Đất Tổ & Onsen (2N1Đ)',
    badge: 'DI SẢN TÂM LINH & KHOÁNG NÓNG NGHỈ DƯỠNG',
    title: 'Hành Trình Về Cội Nguồn Đất Tổ – Đồi Chè Long Cốc – Onsen Thanh Thủy',
    summary: 'Dâng hương chiêm bái Đền Hùng linh thiêng, thưởng thức làn điệu Hát Xoan làng cổ An Thái, đón bình minh mờ ảo trên đồi chè bát úp Long Cốc và ngâm mình trong nguồn khoáng nóng Thanh Thủy tự nhiên.',
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=85',
    duration: '2 Ngày 1 Đêm',
    suitability: 'Gia đình, Đoàn cơ quan, Nghỉ dưỡng chữa lành',
    steps: [
      { time: 'Ngày 1 - Sáng', title: 'Dâng hương tại Đền Hùng & Đền Mẫu Âu Cơ', desc: 'Leo núi Nghĩa Lĩnh, viếng Đền Hạ, Đền Trung, Đền Thượng và Lăng Hùng Vương; chiêm ngưỡng Bảo tàng Hùng Vương.' },
      { time: 'Ngày 1 - Chiều', title: 'Thưởng thức Hát Xoan làng cổ & Check-in Việt Trì', desc: 'Trải nghiệm không gian Di sản văn hóa phi vật thể tại miếu Lãi Lèn, dạo quanh công viên Văn Lang và cầu đi bộ ánh sáng.' },
      { time: 'Ngày 2 - Sáng', title: 'Săn sương sớm tại Đồi chè hình bát úp Long Cốc', desc: 'Khám phá đồi chè đẹp bậc nhất Việt Nam trong màn sương sớm bồng bềnh, thưởng thức chè đinh hữu cơ hảo hạng.' },
      { time: 'Ngày 2 - Chiều', title: 'Tắm khoáng nóng thiên nhiên Onsen Thanh Thủy', desc: 'Thư giãn trong nguồn khoáng radon quý hiếm theo phong cách Onsen Nhật Bản trước khi khởi hành về Hà Nội.' }
    ]
  },
  {
    id: 'tour-2',
    label: 'Chạm Vào Biển Mây Tam Đảo (2N1Đ)',
    badge: 'NGHỈ DƯỠNG 4 MÙA & KHÔNG GIAN THIỀN TỰ',
    title: 'Hành Trình Chạm Vào Biển Mây Tam Đảo – Quần Thể Tây Thiên – Flamingo Đại Lải',
    summary: 'Tận hưởng trọn vẹn 4 mùa trong một ngày tại thị trấn mây Tam Đảo, chiêm bái cội nguồn Phật giáo Trúc Lâm Tây Thiên và hòa mình vào không gian nghệ thuật sinh thái Flamingo Đại Lải Resort.',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=85',
    duration: '2 Ngày 1 Đêm',
    suitability: 'Cặp đôi, Giới trẻ, Nghỉ dưỡng cao cấp',
    steps: [
      { time: 'Ngày 1 - Sáng', title: 'Cáp treo Tây Thiên & Thiền viện Trúc Lâm', desc: 'Đi cáp treo ngắm rừng nguyên sinh Tam Đảo, dâng hương Đền Thờ Quốc Mẫu Tây Thiên và tĩnh tâm tại Thiền viện Trúc Lâm.' },
      { time: 'Ngày 1 - Chiều & Tối', title: 'Thị trấn Tam Đảo & Săn mây Cầu Mây', desc: 'Check-in Nhà thờ đá cổ, tháp truyền hình, ngắm hoàng hôn buông xuống thị trấn mây và thưởng thức đồ nướng, ngọn su su.' },
      { time: 'Ngày 2 - Sáng', title: 'Khám phá Thác Bạc & Quán Gió Tam Đảo', desc: 'Nhâm nhi tách cà phê view trọn thung lũng sương mù, dạo bước qua các nẻo đường rợp bóng cây xanh mát lành.' },
      { time: 'Ngày 2 - Chiều', title: 'Nghỉ dưỡng & Check-in Hồ Đại Lải (Flamingo)', desc: 'Tham quan Không gian nghệ thuật Art in the Forest giữa rừng thông ngút ngàn và du thuyền dạo quanh mặt hồ biếc.' }
    ]
  },
  {
    id: 'tour-3',
    label: 'Bản Hùng Ca Sông Đà & Mai Châu (3N2Đ)',
    badge: 'KỲ QUAN HỒ SINH THÁI & VĂN HÓA MƯỜNG - THÁI',
    title: 'Hành Trình Khám Phá Kỳ Quan Hồ Hòa Bình – Bản Lác Mai Châu – Suối Khoáng Kim Bôi',
    summary: 'Du thuyền thưởng ngoạn 47 hòn đảo xanh trên lòng hồ Hòa Bình, hòa mình vào không gian văn hóa bản Lác mộc mạc và thư giãn với suối khoáng nóng tự nhiên Kim Bôi.',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=85',
    duration: '3 Ngày 2 Đêm',
    suitability: 'Du khách quốc tế, Khám phá văn hóa, Nhiếp ảnh',
    steps: [
      { time: 'Ngày 1', title: 'Nhà máy Thủy điện Hòa Bình & Du thuyền Hồ Thác Bờ', desc: 'Thăm công trình thế kỷ Thủy điện Hòa Bình, du thuyền lướt trên vịnh hồ ngọc bích, viếng Đền Chúa Thác Bờ và động Thác Bờ.' },
      { time: 'Ngày 2', title: 'Đèo Thung Khe & Thung lũng Mai Châu thanh bình', desc: 'Check-in Đèo Đá Trắng mờ ảo trong mây, xuống thung lũng Mai Châu đạp xe ngắm ruộng lúa, xem múa xòe và nghỉ đêm homestay bản Lác.' },
      { time: 'Ngày 3', title: 'Suối khoáng nóng Kim Bôi & Mua sắm Cam Cao Phong', desc: 'Ngâm bồn khoáng ấm tự nhiên Kim Bôi giải tỏa mệt mỏi, ghé vườn cam Cao Phong trĩu quả mua đặc sản OCOP mang về.' }
    ]
  },
  {
    id: 'tour-4',
    label: 'Khảo Sát Đầu Tư & FDI B2B (2N1Đ)',
    badge: 'DÀNH RIÊNG CHO NHÀ ĐẦU TƯ & TẬP ĐOÀN CÔNG NGHIỆP',
    title: 'Chương Trình Khảo Sát KCN Thăng Long Vĩnh Phúc – KCN Phú Hà & Quỹ Đất Sạch',
    summary: 'Chuyến khảo sát thực địa dành cho các đoàn doanh nghiệp FDI, đối tác cơ khí chính xác, điện tử muốn tìm hiểu quỹ đất sạch công nghiệp và chính sách ưu đãi của tỉnh Phú Thọ mới.',
    image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=85',
    duration: '2 Ngày 1 Đêm (B2B)',
    suitability: 'Doanh nghiệp FDI, Quỹ đầu tư, Hiệp hội sản xuất',
    steps: [
      { time: 'Phiên 1', title: 'Làm việc tại KCN Thăng Long Vĩnh Phúc & KCN Bá Thiện', desc: 'Khảo sát hạ tầng trạm điện 110kV, nhà máy xử lý nước thải, hệ sinh thái cấp phép một cửa và chuỗi cung ứng linh kiện phụ trợ.' },
      { time: 'Phiên 2', title: 'Khảo sát KCN Phú Hà (Viglacera) & Nút giao Cao tốc', desc: 'Đánh giá quỹ đất sạch 350ha sẵn sàng bàn giao, thời gian logistics về Cảng biển Hải Phòng và Cảng Hàng không Quốc tế Nội Bài.' },
      { time: 'Phiên 3', title: 'Tọa đàm Xúc tiến Đầu tư & Cơ chế Ưu đãi Thuế', desc: 'Gặp gỡ trực tiếp Ban Quản lý các KCN tỉnh Phú Thọ, tiếp cận Data Room dự án và chính sách ưu đãi thuế TNDN.' }
    ]
  }
];

// ==============================================================================
// 5. TINH HOA OCOP 3 VÙNG MIỀN (REGIONAL OCOP SHOWCASE)
// ==============================================================================
const REGIONAL_OCOP_PRODUCTS = [
  {
    name: 'Bưởi Đặc Sản Đoan Hùng',
    origin: 'Đoan Hùng, Tỉnh Phú Thọ',
    star: 'OCOP 5 SAO',
    desc: 'Hương thơm nồng nàn đặc trưng, múi bưởi dày ráo nước, tép mọng vàng óng, vị ngọt mát thanh tao không nơi nào sánh bằng.',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Chè Đinh Bát Tiên Long Cốc',
    origin: 'Tân Sơn, Tỉnh Phú Thọ',
    star: 'OCOP 4 SAO',
    desc: 'Búp chè một tôm hái trên những quả đồi bát úp Long Cốc sương sớm, nước xanh trong sánh vàng, hương cốm non ngọt sâu lắng.',
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Cam Lòng Vàng Cao Phong',
    origin: 'Cao Phong, Tỉnh Phú Thọ',
    star: 'OCOP 4 SAO',
    desc: 'Chỉ dẫn địa lý nức tiếng Tây Bắc, vỏ mỏng mọng nước, tép vàng ươm, vị ngọt đậm đà bổ dưỡng được người tiêu dùng cả nước ưa chuộng.',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Rau Su Su Sạch Tam Đảo',
    origin: 'Tam Đảo, Tỉnh Phú Thọ',
    star: 'OCOP 4 SAO',
    desc: 'Trồng ở độ cao gần 1.000m quanh năm mù sương mát rượi, ngọn su su giòn ngọt tự nhiên, không hóa chất bảo quản, chuẩn vị rau vùng cao.',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Thịt Chua Thanh Sơn',
    origin: 'Thanh Sơn, Tỉnh Phú Thọ',
    star: 'OCOP 4 SAO',
    desc: 'Đặc sản truyền thống của người Mường: thịt lợn lửng lên men tự nhiên với thính ngô rang thơm nức, ăn kèm lá sung lá ổi tuyệt hảo.',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Rượu Cần Mường Động',
    origin: 'Kim Bôi, Tỉnh Phú Thọ',
    star: 'OCOP 3 SAO',
    desc: 'Rượu nếp nương men lá rừng ủ trong ché sành cổ truyền, vị ngọt nồng ấm, biểu tượng của sự hiếu khách và tình thân cộng đồng.',
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Mật Ong Hoa Rừng Tây Thiên',
    origin: 'Tam Đảo, Tỉnh Phú Thọ',
    star: 'OCOP 4 SAO',
    desc: 'Khai thác từ các loài hoa rừng tự nhiên trong Vườn Quốc gia Tam Đảo, mật đặc sánh màu hổ phách, giàu dinh dưỡng và enzyme kháng khuẩn.',
    image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=600&q=80'
  },
  {
    name: 'Gạo Nếp Nương Mai Châu',
    origin: 'Mai Châu, Tỉnh Phú Thọ',
    star: 'OCOP 3 SAO',
    desc: 'Hạt gạo nếp tròn mẩy dẻo thơm trứ danh được bà con người Thái trồng trên nương cao, nguyên liệu tinh túy làm nên món xôi ngũ sắc.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80'
  }
];

// ==============================================================================
// 6. CÂU HỎI THƯỜNG GẶP & HƯỚNG DẪN TRA CỨU ĐỊA CHỈ SAU SÁP NHẬP (FAQ)
// ==============================================================================
const FAQ_ITEMS = [
  {
    q: 'Tỉnh Phú Thọ mới sau sáp nhập gồm những đơn vị hành chính nào theo Nghị quyết 202/2025/QH15?',
    a: 'Theo Nghị quyết số 202/2025/QH15 của Quốc hội, tỉnh Phú Thọ mới được xác lập trên cơ sở sắp xếp toàn bộ diện tích và dân số của ba tỉnh Vĩnh Phúc, Hòa Bình và Phú Thọ trước đây. Tỉnh mới có diện tích 9.361,38 km², dân số trên 4,02 triệu người, gồm 148 đơn vị hành chính cấp xã (133 xã và 15 phường). Nền tảng Phutho.today giữ nguyên chiều sâu lịch sử của cả ba không gian để phục vụ tìm kiếm và giao thương liên vùng.'
  },
  {
    q: 'Làm thế nào để tra cứu địa chỉ hành chính cũ sang 148 xã/phường mới trên Phutho.today?',
    a: 'Người dùng có thể nhập tên xã, huyện hoặc tỉnh cũ (ví dụ: "Tam Đảo", "Mai Châu", "Lâm Thao", "Vĩnh Tường", "Lương Sơn") vào thanh tìm kiếm thông minh hoặc hỏi trực tiếp Trợ lý AI Phutho.today. Hệ thống đã nạp bảng đối chiếu địa danh chính thức để hiển thị địa chỉ hành chính hiện hành kèm liên kết di sản cũ tương ứng.'
  },
  {
    q: 'Chính sách ưu đãi thu hút đầu tư tại các Khu công nghiệp tỉnh Phú Thọ mới ra sao?',
    a: 'Tỉnh Phú Thọ mới áp dụng cơ chế một cửa liên thông tại Ban Quản lý các Khu công nghiệp; ưu đãi thuế Thu nhập Doanh nghiệp theo quy định của Chính phủ đối với các KCN tại địa bàn kinh tế khó khăn; hỗ trợ giải phóng mặt bằng, cấp điện - nước - cáp quang đồng bộ tận chân hàng rào dự án; và kết nối tuyển dụng nguồn nhân lực kỹ thuật cao từ các trường đại học, cao đẳng liên vùng.'
  },
  {
    q: 'Doanh nghiệp đăng ký Hội viên trên Phutho.today nhận được những quyền lợi gì?',
    a: 'Hội viên gói Silver được duyệt tự động ngay lập tức để có trang hồ sơ số chuẩn SEO, đăng bài viết cơ hội kinh doanh, giới thiệu sản phẩm OCOP và nhận vé tham dự sự kiện. Hội viên Gold và Platinum được tiếp cận mạng lưới B2B liên vùng, hỗ trợ kết nối trực tiếp với các tập đoàn FDI trong chuỗi cung ứng ô tô - điện tử và ưu tiên tư vấn từ đối tác công nghệ ADT Quốc tế.'
  },
  {
    q: 'Trợ lý Trí tuệ Nhân tạo AI Phú Thọ Assistant có thể giúp tôi những gì?',
    a: 'AI Phú Thọ Assistant hoạt động 24/7 theo mô hình RAG nạp dữ liệu địa phương. Trợ lý có thể gợi ý chi tiết các lịch trình du lịch (1N, 2N1Đ, 3N2Đ), tra cứu thông số kỹ thuật và chính sách KCN, tìm kiếm doanh nghiệp cung ứng, báo giá vé sự kiện và tiếp nhận trực tiếp nhu cầu hợp tác đầu tư để chuyển đến bộ phận chuyên trách xử lý.'
  }
];

export const Home = () => {
  const { role, user } = useAuth();
  const { currentLang, t } = useTranslation();
  const navigate = useNavigate();

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Gallery State cho 2 Block Doanh Nghiệp Nổi Bật (ADT GROUP & Sâm Ngọc Linh Nghị Gia)
  const [adtGalleryIdx, setAdtGalleryIdx] = useState(0);
  const activeAdtSlide = ADT_GROUP_DATA.gallery[adtGalleryIdx] || ADT_GROUP_DATA.gallery[0];

  const [samGalleryIdx, setSamGalleryIdx] = useState(0);
  const activeSamSlide = SAM_NGHI_GIA_DATA.gallery[samGalleryIdx] || SAM_NGHI_GIA_DATA.gallery[0];

  // Active Tab State cho 3 Không gian Hội tụ
  const [activeZoneId, setActiveZoneId] = useState('zone-phutho');
  const activeZone = useMemo(() => {
    return TOP_TRI_ZONES.find(z => z.id === activeZoneId) || TOP_TRI_ZONES[0];
  }, [activeZoneId]);

  // Active Tab State cho Lịch trình
  const [activeTourId, setActiveTourId] = useState('tour-1');
  const activeTour = useMemo(() => {
    return CURATED_ITINERARIES.find(item => item.id === activeTourId) || CURATED_ITINERARIES[0];
  }, [activeTourId]);

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState(0);

  // Form Tư vấn / Tiếp nhận đầu tư (POST /api/leads)
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    city: 'Phú Thọ',
    serviceNeed: 'Tư vấn Du lịch, Lịch trình & Trải nghiệm 3 Vùng',
    companyName: '',
    notes: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  // Dynamic Live Posts, Events, Members
  const [latestPosts, setLatestPosts] = useState(FALLBACK_POSTS);
  const [eventsList, setEventsList] = useState(FALLBACK_EVENTS);
  const [featuredMembers, setFeaturedMembers] = useState(FALLBACK_MEMBERS);


  // Bài viết nổi bật nhất (hoặc bài mới nhất) & danh sách bài viết tiếp theo
  const featuredPost = useMemo(() => {
    if (!latestPosts || latestPosts.length === 0) return null;
    return latestPosts.find((p) => p.is_featured) || latestPosts[0];
  }, [latestPosts]);

  const remainingPosts = useMemo(() => {
    if (!latestPosts || latestPosts.length <= 1) return [];
    const featuredId = featuredPost?.id;
    return latestPosts.filter((p) => p.id !== featuredId).slice(0, 4);
  }, [latestPosts, featuredPost]);

  // Sự kiện nổi bật nhất (gần nhất) & danh sách sự kiện tiếp theo
  const featuredEvent = useMemo(() => {
    if (!eventsList || eventsList.length === 0) return null;
    return eventsList[0];
  }, [eventsList]);

  const remainingEvents = useMemo(() => {
    if (!eventsList || eventsList.length <= 1) return [];
    return eventsList.slice(1, 4);
  }, [eventsList]);

  // Quick Event Registration Modal State
  const [registerModalEvent, setRegisterModalEvent] = useState(null);
  const [regForm, setRegForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    company: '',
    quantity: 1
  });
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regSuccessData, setRegSuccessData] = useState(null);

  // Tải dữ liệu song song từ API (Promise.allSettled) có Timeout 8s
  useEffect(() => {
    let isMounted = true;
    const fetchHomeData = async () => {
      try {
        const [postsRes, eventsRes, membersRes] = await Promise.allSettled([
          fetchJsonWithTimeout('/api/posts?limit=6', {}, 8000),
          fetchJsonWithTimeout('/api/events?limit=4', {}, 8000),
          fetchJsonWithTimeout('/api/members?limit=4', {}, 8000)
        ]);

        if (isMounted) {
          if (postsRes.status === 'fulfilled' && postsRes.value?.success && Array.isArray(postsRes.value.data) && postsRes.value.data.length > 0) {
            setLatestPosts(postsRes.value.data);
          }
          if (eventsRes.status === 'fulfilled' && eventsRes.value?.success && Array.isArray(eventsRes.value.data) && eventsRes.value.data.length > 0) {
            setEventsList(eventsRes.value.data);
          }
          if (membersRes.status === 'fulfilled' && membersRes.value?.success && Array.isArray(membersRes.value.data) && membersRes.value.data.length > 0) {
            setFeaturedMembers(membersRes.value.data);
          }
        }
      } catch (err) {
        console.warn('Lỗi tải dữ liệu động trang chủ:', err);
      }
    };
    fetchHomeData();
    return () => { isMounted = false; };
  }, []);

  // Xử lý Tìm kiếm toàn hệ thống
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Cuộn mượt xuống Form Tư vấn
  const scrollToConsult = (serviceName = '') => {
    if (serviceName) {
      setFormData(prev => ({ ...prev, serviceNeed: serviceName }));
    }
    const el = document.getElementById('tu-van');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Gửi Form Tư vấn chuẩn endpoint /api/leads
  const handleConsultSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone || !formData.companyName) {
      alert(currentLang === 'en' ? 'Please fill in Name, Phone, and Company (*)' : 'Vui lòng điền Họ tên, Số điện thoại và Tên tổ chức/doanh nghiệp (*)');
      return;
    }
    setFormLoading(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email,
          city: formData.city,
          companyName: formData.companyName,
          memberType: formData.serviceNeed,
          notes: `Lĩnh vực quan tâm: ${formData.serviceNeed}. Ghi chú: ${formData.notes || 'Không có'}`
        })
      });
      if (res.ok) {
        setFormSubmitted(true);
      } else {
        const errData = await res.json();
        alert(errData.error || 'Có lỗi xảy ra khi gửi thông tin');
      }
    } catch (err) {
      console.error('Submit error:', err);
      alert('Không thể kết nối đến máy chủ, vui lòng thử lại.');
    } finally {
      setFormLoading(false);
    }
  };

  // Xử lý mở Modal đăng ký vé sự kiện
  const handleOpenRegisterModal = (evt) => {
    if (!evt) return;
    setRegisterModalEvent(evt);
    setRegSuccessData(null);
    setRegForm({
      fullName: user?.contact_name || user?.name || '',
      phone: user?.phone || '',
      email: user?.email || '',
      company: user?.name || '',
      quantity: 1
    });
  };

  const handleCloseModal = () => {
    setRegisterModalEvent(null);
    setRegSuccessData(null);
  };

  const handleRegisterEventSubmit = async (e) => {
    e.preventDefault();
    if (!registerModalEvent || !regForm.fullName || !regForm.phone) {
      alert('Vui lòng điền đầy đủ Họ tên và Số điện thoại!');
      return;
    }
    setSubmittingReg(true);
    try {
      const res = await fetch(`/api/events/${registerModalEvent.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regForm.fullName,
          phone: regForm.phone,
          email: regForm.email,
          company: regForm.company,
          quantity: regForm.quantity || 1
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRegSuccessData(data.data || data);
      } else {
        alert(data.error || 'Có lỗi khi đăng ký vé sự kiện');
      }
    } catch (err) {
      alert('Không thể kết nối máy chủ để đăng ký vé');
    } finally {
      setSubmittingReg(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F4F7F5' }}>
      <SEOHead 
        title={`${brandConfig.brandName} — ${brandConfig.slogan}`}
        description={brandConfig.description}
      />
      <Navbar />

      <main style={{ flex: 1 }}>
        {/* ========================================================
            1. HERO SECTION & SMART METRICS BAR
            ======================================================== */}
        <section className="pt-hero-section">
          <div className="pt-hero-glow-orb-1" />
          <div className="pt-hero-glow-orb-2" />
          <div className="pt-section-container" style={{ width: '100%' }}>
            <div className="pt-hero-content">
              <div className="pt-hero-badge">
                <i className="ti ti-crown"></i>
                <span>Nền tảng số đa ngôn ngữ • Tỉnh Phú Thọ Mới</span>
              </div>
              <h1 className="pt-hero-title">
                Phú Thọ Mới — Kết Nối Di Sản, <br />
                <span className="pt-gold-text">Du Lịch & Hội Tụ Đầu Tư</span>
              </h1>
              <p className="pt-hero-subtitle">
                Hợp nhất ba không gian phát triển <strong>Phú Thọ • Vĩnh Phúc • Hòa Bình</strong> theo Nghị quyết 202/2025/QH15. 
                Cội nguồn Đất Tổ Hùng Vương, Cực tăng trưởng công nghiệp công nghệ cao và Kỳ quan sinh thái Tây Bắc.
              </p>

              {/* Single Pure Search Input Bar */}
              <form onSubmit={handleSearchSubmit} className="pt-hero-search-box">
                <div className="pt-hero-search-icon-wrap">
                  <i className="ti ti-search"></i>
                </div>
                <input 
                  type="text"
                  className="pt-hero-search-input"
                  placeholder={currentLang === 'en' ? 'Search destinations, events, OCOP products, 148 wards...' : 'Nhập từ khóa tìm kiếm điểm đến, sự kiện, sản phẩm OCOP, 148 xã/phường mới...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    type="button" 
                    className="pt-hero-search-clear-btn"
                    onClick={() => setSearchQuery('')}
                    title="Xóa"
                  >
                    <i className="ti ti-x"></i>
                  </button>
                )}
                <button type="submit" className="pt-hero-search-btn">
                  <span>{currentLang === 'en' ? 'Search' : 'Tìm kiếm'}</span>
                  <i className="ti ti-arrow-right"></i>
                </button>
              </form>

              {/* Quick Tags Suggestions */}
              <div className="pt-hero-quick-tags">
                <span style={{ fontWeight: '600' }}>Gợi ý nhanh:</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('Đền Hùng'); navigate('/search?q=Đền%20Hùng'); }}>🏛️ Đền Hùng</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('Tam Đảo'); navigate('/search?q=Tam%20Đảo'); }}>☁️ Tam Đảo</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('Hồ Hòa Bình'); navigate('/search?q=Hồ%20Hòa%20Bình'); }}>🌊 Hồ Hòa Bình</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('KCN Thăng Long Vĩnh Phúc'); navigate('/search?q=Thăng%20Long'); }}>⚙️ KCN Thăng Long</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('Bưởi Đoan Hùng'); navigate('/search?q=Đoan%20Hùng'); }}>🌿 Bưởi Đoan Hùng</span>
                <span className="pt-hero-tag-chip" onClick={() => { setSearchQuery('148 xã phường mới'); navigate('/search?q=148%20xã%20phường'); }}>📍 148 Xã/Phường</span>
              </div>
            </div>
          </div>
        </section>

        {/* Vital Metrics Bar Under Hero */}
        <div className="pt-section-container pt-metrics-bar-wrapper">
          <div className="pt-metrics-bar">
            <div className="pt-metric-col">
              <div className="pt-metric-icon"><i className="ti ti-map-2"></i></div>
              <div className="pt-metric-number notranslate" translate="no">9.361 km²</div>
              <div className="pt-metric-label">Diện tích hợp nhất</div>
            </div>
            <div className="pt-metric-col">
              <div className="pt-metric-icon"><i className="ti ti-users"></i></div>
              <div className="pt-metric-number notranslate" translate="no">4,02+ Triệu</div>
              <div className="pt-metric-label">Dân số toàn tỉnh</div>
            </div>
            <div className="pt-metric-col">
              <div className="pt-metric-icon"><i className="ti ti-building-community"></i></div>
              <div className="pt-metric-number notranslate" translate="no">148</div>
              <div className="pt-metric-label">Đơn vị hành chính cấp xã</div>
            </div>
            <div className="pt-metric-col">
              <div className="pt-metric-icon"><i className="ti ti-compass"></i></div>
              <div className="pt-metric-number notranslate" translate="no">03 Vùng</div>
              <div className="pt-metric-label">Không gian hội tụ</div>
            </div>
            <div className="pt-metric-col">
              <div className="pt-metric-icon"><i className="ti ti-cpu"></i></div>
              <div className="pt-metric-number notranslate" translate="no">Top 1</div>
              <div className="pt-metric-label">Hệ sinh thái Ô tô & Bán dẫn</div>
            </div>
          </div>
        </div>

        {/* ========================================================
            1.5. DOANH NGHIỆP NỔI BẬT (FEATURED ENTERPRISE - CNCTECH GROUP)
            ======================================================== */}
        <section className="pt-featured-biz-section" id="doanh-nghiep-noi-bat">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-award"></i>
                <span>Doanh Nghiệp Nổi Bật</span>
              </div>
              <h2 className="pt-section-title">
                Tiêu Điểm Doanh Nghiệp — <span className="pt-highlight">Tập đoàn CNCTech</span>
              </h2>
              <p className="pt-section-desc">
                Biểu tượng năng lực công nghệ sản xuất tích hợp, hạ tầng khu công nghiệp xanh và logistics thông minh đặt trụ sở chính tại tỉnh Phú Thọ mới.
              </p>
            </div>

            <div className="pt-featured-biz-card">
              {/* CỘT TRÁI: HÌNH ẢNH NHÀ MÁY & NHẬN DIỆN THƯƠNG HIỆU */}
              <div
                className="pt-featured-biz-visual"
                style={{ backgroundImage: `url(${FEATURED_ENTERPRISE.image})` }}
              >
                <div className="pt-featured-biz-visual-overlay">
                  <div className="pt-featured-biz-top-bar">
                    <div className="pt-featured-biz-logo-box">
                      <img
                        src={FEATURED_ENTERPRISE.logo}
                        alt={FEATURED_ENTERPRISE.name}
                        className="pt-featured-biz-logo"
                        loading="lazy"
                      />
                    </div>
                    <div className="pt-featured-biz-ribbon">
                      <i className="ti ti-star-filled"></i>
                      <span>{FEATURED_ENTERPRISE.badge}</span>
                    </div>
                  </div>

                  <div className="pt-featured-biz-visual-bottom">
                    <div className="pt-featured-biz-values">
                      {FEATURED_ENTERPRISE.values.map((val, idx) => (
                        <span key={idx} className="pt-featured-biz-value-chip">
                          <i className="ti ti-circle-check-filled"></i> {val}
                        </span>
                      ))}
                    </div>
                    <h3 className="pt-featured-biz-visual-title">{FEATURED_ENTERPRISE.name}</h3>
                    <p className="pt-featured-biz-visual-tagline">{FEATURED_ENTERPRISE.tagline}</p>

                    <div className="pt-featured-biz-contact-strip">
                      <div className="pt-featured-biz-contact-item">
                        <i className="ti ti-map-pin"></i>
                        <span>{FEATURED_ENTERPRISE.address}</span>
                      </div>
                      <div className="pt-featured-biz-contact-item">
                        <i className="ti ti-phone-call"></i>
                        <span className="notranslate" translate="no">{FEATURED_ENTERPRISE.phone}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI: THÔNG TIN CHÍNH, QUY MÔ, LĨNH VỰC & CHỨNG NHẬN */}
              <div className="pt-featured-biz-body">
                <p className="pt-featured-biz-summary">
                  {FEATURED_ENTERPRISE.summary}
                </p>

                {/* 4 CHỈ SỐ QUY MÔ NỔI BẬT */}
                <div className="pt-featured-biz-stats">
                  {FEATURED_ENTERPRISE.stats.map((st, idx) => (
                    <div key={idx} className="pt-featured-biz-stat-box">
                      <div className="pt-featured-biz-stat-icon">
                        <i className={`ti ${st.icon}`}></i>
                      </div>
                      <div className="pt-featured-biz-stat-value notranslate" translate="no">{st.value}</div>
                      <div className="pt-featured-biz-stat-label">{st.label}</div>
                    </div>
                  ))}
                </div>

                {/* 3 TRỤ CỘT LĨNH VỰC KINH DOANH */}
                <div className="pt-featured-biz-pillars-title">
                  <i className="ti ti-layers-intersect"></i>
                  <span>Ba trụ cột lĩnh vực hoạt động cốt lõi</span>
                </div>
                <div className="pt-featured-biz-pillars">
                  {FEATURED_ENTERPRISE.pillars.map((pillar, idx) => (
                    <div key={idx} className="pt-featured-biz-pillar-item">
                      <div className="pt-featured-biz-pillar-head">
                        <span className="pt-featured-biz-pillar-icon">
                          <i className={`ti ${pillar.icon}`}></i>
                        </span>
                        <h4>{pillar.title}</h4>
                      </div>
                      <p>{pillar.desc}</p>
                    </div>
                  ))}
                </div>

                {/* CHỨNG NHẬN QUỐC TẾ */}
                <div className="pt-featured-biz-certs-wrap">
                  <span className="pt-featured-biz-certs-label">
                    <i className="ti ti-shield-check"></i> Chứng nhận quốc tế:
                  </span>
                  <div className="pt-featured-biz-certs-list">
                    {FEATURED_ENTERPRISE.certifications.map((cert, idx) => (
                      <span key={idx} className="pt-featured-biz-cert-pill" title={cert.note}>
                        <strong className="notranslate" translate="no">{cert.code}</strong>
                        <small>• {cert.note}</small>
                      </span>
                    ))}
                  </div>
                </div>

                {/* NÚT HÀNH ĐỘNG */}
                <div className="pt-featured-biz-actions">
                  <a
                    href={FEATURED_ENTERPRISE.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pt-btn-primary"
                  >
                    <i className="ti ti-world"></i>
                    <span>Khám phá cnctech.com.vn</span>
                    <i className="ti ti-external-link"></i>
                  </a>
                  <button
                    type="button"
                    onClick={() => scrollToConsult('Kết nối hợp tác B2B cùng Tập đoàn CNCTech')}
                    className="pt-btn-outline"
                  >
                    <i className="ti ti-handshake"></i>
                    <span>Kết nối hợp tác B2B</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            1.6. DOANH NGHIỆP NỔI BẬT 02: CÔNG TY CỔ PHẦN ADT QUỐC TẾ (ADT GROUP)
            ======================================================== */}
        <section className="pt-adt-spotlight-section" id="doanh-nghiep-adt">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge pt-badge-adt">
                <i className="ti ti-cpu"></i>
                <span>Doanh Nghiệp Nổi Bật • Đối Tác Công Nghệ Đổi Mới Sáng Tạo</span>
              </div>
              <h2 className="pt-section-title">
                ADT GROUP — <span className="pt-highlight">"Một Trợ Lý AI Làm Việc Bằng Cả 1 Đội Quân"</span>
              </h2>
              <p className="pt-section-desc">
                Đơn vị tiên phong chuyển đổi số và phát triển giải pháp trí tuệ nhân tạo thực chiến tại Việt Nam: sở hữu <strong>Bộ đôi Trợ lý AI chính quyền</strong> đạt Giải Nhì TP. Hà Nội 2025, nền tảng <strong>Orion AI Agent</strong> quản trị doanh nghiệp và hệ sinh thái cổng thông tin kết nối <strong>TODAY</strong>.
              </p>
            </div>

            <div className="pt-adt-shell">
              {/* Top Identity Bar */}
              <div className="pt-adt-top-bar">
                <div className="pt-adt-brand-identity">
                  <a
                    href={ADT_GROUP_DATA.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pt-adt-logo-box"
                    title="Truy cập adtgroup.net"
                  >
                    <img
                      src={ADT_GROUP_DATA.logo}
                      alt={ADT_GROUP_DATA.shortName}
                      className="pt-adt-logo-img"
                      loading="lazy"
                    />
                  </a>
                  <div className="pt-adt-title-group">
                    <div className="pt-adt-verified-row">
                      <span className="pt-adt-pill-crimson">
                        <i className="ti ti-shield-check"></i> Doanh Nghiệp Công Nghệ • MST: {ADT_GROUP_DATA.taxCode}
                      </span>
                      <span className="pt-adt-pill-award">
                        <i className="ti ti-trophy"></i> Giải Nhì Cải Cách Hành Chính TP. Hà Nội 2025
                      </span>
                    </div>
                    <h3 className="pt-adt-company-name">{ADT_GROUP_DATA.name}</h3>
                    <div className="pt-adt-slogan">{ADT_GROUP_DATA.slogan} • {ADT_GROUP_DATA.tagline}</div>
                  </div>
                </div>

                <div className="pt-adt-cta-top">
                  <a
                    href={ADT_GROUP_DATA.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pt-adt-btn-primary"
                  >
                    <i className="ti ti-world"></i>
                    <span>Khám phá adtgroup.net</span>
                    <i className="ti ti-external-link"></i>
                  </a>
                  <button
                    type="button"
                    onClick={() => scrollToConsult('Kết nối tư vấn giải pháp AI (Trợ lý Chính quyền, Orion AI, Nền tảng TODAY) cùng ADT GROUP')}
                    className="pt-adt-btn-ghost"
                  >
                    <i className="ti ti-send"></i>
                    <span>Nhận Tư Vấn Chuyển Đổi Số AI</span>
                  </button>
                </div>
              </div>

              {/* 2-Column Showcase */}
              <div className="pt-adt-main-grid">
                {/* Cột Trái: Gallery tương tác 3 giải pháp + 4 Điểm sáng công nghệ */}
                <div className="pt-adt-left-col">
                  <div>
                    <div className="pt-adt-gallery-stage">
                      <img
                        src={activeAdtSlide.image}
                        alt={activeAdtSlide.title}
                        className="pt-adt-gallery-img"
                        loading="lazy"
                      />
                      <div className="pt-adt-gallery-caption">
                        <span className="pt-adt-gallery-tag">{activeAdtSlide.tag}</span>
                        <h4 className="pt-adt-gallery-title">{activeAdtSlide.title}</h4>
                        <p className="pt-adt-gallery-desc">{activeAdtSlide.desc}</p>
                      </div>
                    </div>

                    <div className="pt-adt-gallery-tabs">
                      {ADT_GROUP_DATA.gallery.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`pt-adt-gallery-tab ${adtGalleryIdx === idx ? 'active' : ''}`}
                          onClick={() => setAdtGalleryIdx(idx)}
                        >
                          <i className={`ti ${item.icon}`}></i>
                          <span>{item.tabLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-adt-highlights-grid">
                    {ADT_GROUP_DATA.highlights.map((hl, idx) => (
                      <div key={idx} className="pt-adt-hl-box">
                        <div className="pt-adt-hl-icon">
                          <i className={`ti ${hl.icon}`}></i>
                        </div>
                        <div>
                          <div className="pt-adt-hl-title">{hl.title}</div>
                          <div className="pt-adt-hl-desc">{hl.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cột Phải: Bộ 3 Sản Phẩm AI & Nền Tảng Số Chủ Đạo */}
                <div className="pt-adt-right-col">
                  <div className="pt-adt-products-header">
                    <h4 className="pt-adt-products-heading">
                      <i className="ti ti-sparkles"></i>
                      <span>Bộ 3 Sản Phẩm AI & Nền Tảng Số Chủ Đạo Của ADT</span>
                    </h4>
                    <a
                      href={ADT_GROUP_DATA.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pt-adt-more-link"
                    >
                      Hệ sinh thái ADT →
                    </a>
                  </div>

                  <div className="pt-adt-products-stack">
                    {ADT_GROUP_DATA.flagshipProducts.map((prod, idx) => (
                      <div key={idx} className="pt-adt-product-card">
                        <div className="pt-adt-card-top">
                          <div className="pt-adt-title-wrap">
                            <span className={`pt-adt-badge pt-adt-tone-${prod.badgeTone}`}>
                              {prod.badge}
                            </span>
                            <h5 className="pt-adt-prod-title">{prod.name}</h5>
                          </div>
                          <a
                            href={prod.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="pt-adt-btn-link"
                          >
                            <span>{prod.ctaText}</span>
                            <i className="ti ti-arrow-up-right"></i>
                          </a>
                        </div>

                        <p className="pt-adt-prod-desc">{prod.desc}</p>

                        <div className="pt-adt-features-row">
                          {prod.features.map((feat, fIdx) => (
                            <span key={fIdx} className="pt-adt-feat-pill">
                              <i className="ti ti-check"></i>
                              <span>{feat}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer Contact Strip */}
              <div className="pt-adt-footer-strip">
                <div className="pt-adt-branches">
                  <span className="pt-adt-branch-item">
                    <i className="ti ti-map-pin"></i>
                    <span>{ADT_GROUP_DATA.address}</span>
                  </span>
                  <span className="pt-adt-branch-item">
                    <i className="ti ti-mail"></i>
                    <span>Email: {ADT_GROUP_DATA.email}</span>
                  </span>
                </div>
                <div className="pt-adt-hotlines">
                  <a href={`tel:${ADT_GROUP_DATA.hotline.replace(/\s+/g, '')}`} className="pt-adt-hotline-pill">
                    <i className="ti ti-phone-call"></i>
                    <span className="notranslate" translate="no">Hotline: {ADT_GROUP_DATA.hotline}</span>
                  </a>
                  <a href={ADT_GROUP_DATA.website} target="_blank" rel="noopener noreferrer" className="pt-adt-web-pill">
                    <i className="ti ti-world"></i>
                    <span>www.adtgroup.net</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            1.7. DOANH NGHIỆP NỔI BẬT 03: SÂM NGỌC LINH NGHỊ GIA (SAMNGHIGIA.COM)
            ======================================================== */}
        <section className="pt-sam-spotlight-section" id="doanh-nghiep-sam-ngoc-linh">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-crown"></i>
                <span>Doanh Nghiệp Nổi Bật • Điển Hình Chuỗi Giá Trị Khép Kín</span>
              </div>
              <h2 className="pt-section-title">
                Sâm Ngọc Linh Nghị Gia — <span className="pt-highlight">"Sâm Thật, Giá Trị Thật"</span>
              </h2>
              <p className="pt-section-desc">
                Doanh nghiệp tiêu biểu do <strong>TS. Lê Văn Nghị</strong> sáng lập và điều hành — sở hữu vườn rừng Sâm Ngọc Linh nguyên sinh tại độ cao 1.500m – 1.700m (Nam Trà My, Quảng Nam) cùng hệ sinh thái chế phẩm chăm sóc sức khỏe đạt chuẩn quốc tế ISO 22000:2018.
              </p>
            </div>

            <div className="pt-sam-shell">
              {/* Top Forest-Green Imperial Header Band */}
              <div className="pt-sam-header-band">
                <div className="pt-sam-brand-identity">
                  <a
                    href={SAM_NGHI_GIA_DATA.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pt-sam-logo-box"
                    title="Truy cập samnghigia.com"
                  >
                    <img
                      src={SAM_NGHI_GIA_DATA.logo}
                      alt={SAM_NGHI_GIA_DATA.shortName}
                      className="pt-sam-logo-img"
                      loading="lazy"
                    />
                  </a>
                  <div className="pt-sam-title-group">
                    <div className="pt-sam-verified-row">
                      <span className="pt-sam-pill-gold">
                        <i className="ti ti-shield-check"></i> Doanh Nghiệp Nổi Bật • MST: {SAM_NGHI_GIA_DATA.taxCode}
                      </span>
                      <span className="pt-sam-pill-iso">
                        <i className="ti ti-certificate"></i> ISO 22000:2018 & Bằng Khen VCCI
                      </span>
                    </div>
                    <h3 className="pt-sam-company-name">{SAM_NGHI_GIA_DATA.name}</h3>
                    <div className="pt-sam-slogan">{SAM_NGHI_GIA_DATA.slogan} • {SAM_NGHI_GIA_DATA.founder}</div>
                  </div>
                </div>

                <div className="pt-sam-cta-top">
                  <a
                    href={SAM_NGHI_GIA_DATA.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pt-sam-btn-gold"
                  >
                    <i className="ti ti-world"></i>
                    <span>Khám phá samnghigia.com</span>
                    <i className="ti ti-external-link"></i>
                  </a>
                  <button
                    type="button"
                    onClick={() => scrollToConsult('Kết nối hợp tác Đại lý / Quà biếu Doanh nghiệp cùng Sâm Ngọc Linh Nghị Gia (samnghigia.com)')}
                    className="pt-sam-btn-outline"
                  >
                    <i className="ti ti-handshake"></i>
                    <span>Kết nối Giao thương & Quà tặng B2B</span>
                  </button>
                </div>
              </div>

              {/* Body Split (Nhịp đảo chiều: Trái 4 Sản phẩm chủ lực • Phải Gallery & 4 Giá trị cốt lõi) */}
              <div className="pt-sam-body-grid">
                {/* Cột Trái: 4 Dòng Sản Phẩm Chủ Lực */}
                <div className="pt-sam-products-col">
                  <div className="pt-sam-products-header">
                    <h4 className="pt-sam-products-heading">
                      <i className="ti ti-sparkles"></i>
                      <span>Hệ Sinh Thái Sản Phẩm Chủ Lực Sâm Ngọc Linh Nghị Gia</span>
                    </h4>
                    <a
                      href={SAM_NGHI_GIA_DATA.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pt-sam-more-link"
                    >
                      Xem trọn bộ sản phẩm →
                    </a>
                  </div>

                  <div className="pt-sam-products-grid">
                    {SAM_NGHI_GIA_DATA.products.map((prod, idx) => (
                      <a
                        key={idx}
                        href={prod.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pt-sam-prod-card"
                      >
                        <div className="pt-sam-prod-thumb">
                          <img src={prod.image} alt={prod.name} loading="lazy" />
                          <span className="pt-sam-prod-badge">{prod.badge}</span>
                        </div>
                        <div className="pt-sam-prod-body">
                          <div>
                            <h5 className="pt-sam-prod-title">{prod.name}</h5>
                            <p className="pt-sam-prod-desc">{prod.desc}</p>
                          </div>
                          <span className="pt-sam-prod-link">
                            <span>Tìm hiểu trên samnghigia.com</span>
                            <i className="ti ti-arrow-up-right"></i>
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>

                {/* Cột Phải: Interactive Story Gallery + 4 Điểm Nổi Bật */}
                <div className="pt-sam-story-col">
                  <div>
                    <div className="pt-sam-gallery-stage">
                      <img
                        src={activeSamSlide.image}
                        alt={activeSamSlide.title}
                        className="pt-sam-gallery-img"
                        loading="lazy"
                      />
                      <div className="pt-sam-gallery-caption">
                        <span className="pt-sam-gallery-tag">{activeSamSlide.tag}</span>
                        <h4 className="pt-sam-gallery-title">{activeSamSlide.title}</h4>
                        <p className="pt-sam-gallery-desc">{activeSamSlide.desc}</p>
                      </div>
                    </div>

                    <div className="pt-sam-gallery-tabs">
                      {SAM_NGHI_GIA_DATA.gallery.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`pt-sam-gallery-tab ${samGalleryIdx === idx ? 'active' : ''}`}
                          onClick={() => setSamGalleryIdx(idx)}
                        >
                          <i className={`ti ${item.icon}`}></i>
                          <span>{item.tabLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-sam-highlights-grid">
                    {SAM_NGHI_GIA_DATA.highlights.map((hl, idx) => (
                      <div key={idx} className="pt-sam-hl-box">
                        <div className="pt-sam-hl-icon">
                          <i className={`ti ${hl.icon}`}></i>
                        </div>
                        <div>
                          <div className="pt-sam-hl-title">{hl.title}</div>
                          <div className="pt-sam-hl-desc">{hl.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer Showroom & Hotlines */}
              <div className="pt-sam-footer-strip">
                <div className="pt-sam-branches">
                  {SAM_NGHI_GIA_DATA.branches.map((br, idx) => (
                    <span key={idx} className="pt-sam-branch-item">
                      <i className="ti ti-map-pin"></i>
                      <span>{br}</span>
                    </span>
                  ))}
                </div>
                <div className="pt-sam-hotlines">
                  <a href={`tel:${SAM_NGHI_GIA_DATA.hotline1.replace(/\./g, '')}`} className="pt-sam-hotline-pill">
                    <i className="ti ti-phone-call"></i>
                    <span className="notranslate" translate="no">Hotline: {SAM_NGHI_GIA_DATA.hotline1}</span>
                  </a>
                  <a href={`tel:${SAM_NGHI_GIA_DATA.hotline2.replace(/\./g, '')}`} className="pt-sam-hotline-pill">
                    <i className="ti ti-phone-call"></i>
                    <span className="notranslate" translate="no">{SAM_NGHI_GIA_DATA.hotline2}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            2. INTERACTIVE TRI-ZONE PANORAMA HUB (KHÔNG GIAN BA VÙNG HỘI TỤ)
            ======================================================== */}
        <section className="pt-trizone-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-layout-grid"></i>
                <span>Không Gian Phát Triển Sau Sắp Xếp</span>
              </div>
              <h2 className="pt-section-title">
                Ba Không Gian Hội Tụ — <span className="pt-highlight">Chiều Sâu Di Sản & Động Lực Kinh Tế</span>
              </h2>
              <p className="pt-section-desc">
                Phutho.today giữ nguyên bản sắc văn hóa và thế mạnh kinh tế đặc trưng của cả ba khu vực trước sắp xếp, 
                giúp người dân và đối tác dễ dàng tra cứu, trải nghiệm và hợp tác đầu tư.
              </p>
            </div>

            {/* Tri-Zone Selector Tabs */}
            <div className="pt-trizone-tabs">
              {TOP_TRI_ZONES.map((zone) => (
                <button
                  key={zone.id}
                  className={`pt-trizone-tab-btn ${activeZoneId === zone.id ? 'active' : ''}`}
                  onClick={() => setActiveZoneId(zone.id)}
                >
                  <i className={zone.id === 'zone-phutho' ? 'ti ti-building-monument' : zone.id === 'zone-vinhphuc' ? 'ti ti-cpu' : 'ti ti-sail-boat'}></i>
                  <span>{zone.name}</span>
                </button>
              ))}
            </div>

            {/* Active Tri-Zone Showcase Card */}
            <div className="pt-trizone-card">
              <div className="pt-trizone-visual" style={{ backgroundImage: `url(${activeZone.image})` }}>
                <div className="pt-trizone-visual-overlay">
                  <div className="pt-trizone-visual-badge">{activeZone.tag}</div>
                  <h3 className="pt-trizone-visual-title">{activeZone.name}</h3>
                  <p className="pt-trizone-visual-desc">{activeZone.desc}</p>
                </div>
              </div>

              <div className="pt-trizone-details">
                <div className="pt-trizone-keypoints">
                  {activeZone.keyPoints.map((kp, idx) => (
                    <div key={idx} className="pt-trizone-point">
                      <div className="pt-trizone-point-icon">
                        <i className={`ti ${kp.icon}`}></i>
                      </div>
                      <div>
                        <div className="pt-trizone-point-title">{kp.title}</div>
                        <div className="pt-trizone-point-desc">{kp.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-trizone-action-row">
                  <Link to={activeZone.categoryLink} className="pt-btn-primary">
                    <i className="ti ti-arrow-right"></i>
                    <span>Khám phá điểm đến & dự án</span>
                  </Link>
                  <button 
                    onClick={() => scrollToConsult(activeZone.name)}
                    className="pt-btn-outline"
                  >
                    <i className="ti ti-mail"></i>
                    <span>Kết nối giao thương vùng</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            3. ARTICLES & REGIONAL RESEARCH (BÀI VIẾT & TIN TỨC TIÊU ĐIỂM)
            ======================================================== */}
        <section className="pt-news-section">
          <div className="pt-section-container">
            <div className="pt-section-header-row">
              <div className="pt-section-header-left">
                <div className="pt-section-badge">
                  <i className="ti ti-news"></i>
                  <span>Dữ Liệu & Tin Tức Kinh Tế</span>
                </div>
                <h2 className="pt-section-title">
                  Tin Tức & Báo Cáo Nghiên Cứu — <span className="pt-highlight">Tiêu Điểm Phú Thọ Mới</span>
                </h2>
                <p className="pt-section-desc">
                  Thông tin quy hoạch, dữ liệu đầu tư liên vùng và bài viết khám phá du lịch 3 vùng Đất Tổ — Vĩnh Phúc — Hòa Bình.
                </p>
              </div>
              <div className="pt-section-header-right">
                <Link to="/posts" className="pt-btn-header-more">
                  <span>Xem toàn bộ bài viết</span>
                  <i className="ti ti-arrow-right"></i>
                </Link>
              </div>
            </div>

            <div className="pt-articles-layout">
              {/* CỘT TRÁI: BÀI VIẾT NỔI BẬT NHẤT (HOẶC MỚI NHẤT) */}
              {featuredPost && (
                <div className="pt-post-featured-card">
                  <Link to={`/posts/${featuredPost.slug || featuredPost.id}`} className="pt-post-featured-thumb-wrap">
                    <img 
                      src={featuredPost.image_url || 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=85'} 
                      alt={featuredPost.title} 
                      className="pt-post-featured-img"
                      loading="lazy"
                    />
                    <div className="pt-post-featured-badge">
                      <i className="ti ti-flame"></i>
                      <span>Tiêu Điểm Nổi Bật</span>
                    </div>
                    <div className="pt-post-category-pill">
                      {featuredPost.category || 'Tin tức Phú Thọ'}
                    </div>
                  </Link>

                  <div className="pt-post-featured-body">
                    <div>
                      <div className="pt-post-date-tag">
                        <i className="ti ti-calendar"></i>
                        <span>{formatPostDate(featuredPost.created_at)}</span>
                        {featuredPost.views && (
                          <>
                            <span className="pt-dot-separator">•</span>
                            <span><i className="ti ti-eye"></i> {featuredPost.views.toLocaleString()} lượt đọc</span>
                          </>
                        )}
                      </div>

                      <h3 className="pt-post-featured-title">
                        <Link to={`/posts/${featuredPost.slug || featuredPost.id}`}>
                          {featuredPost.title}
                        </Link>
                      </h3>

                      <p className="pt-post-featured-excerpt">
                        {featuredPost.summary || featuredPost.excerpt}
                      </p>
                    </div>

                    <div className="pt-post-featured-meta">
                      <div className="pt-post-author-box">
                        <i className="ti ti-user-check"></i>
                        <span>{featuredPost.author_name || brandConfig.brandName}</span>
                      </div>
                      <Link to={`/posts/${featuredPost.slug || featuredPost.id}`} className="pt-btn-read-post">
                        <span>Đọc toàn văn bài viết</span>
                        <i className="ti ti-arrow-right"></i>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* CỘT PHẢI: CÁC BÀI VIẾT TIẾP THEO (TÊN, ẢNH, TÓM TẮT, XEM CHI TIẾT) */}
              <div className="pt-compact-posts-list">
                {remainingPosts.map((post) => (
                  <div key={post.id} className="pt-compact-post-item">
                    <Link 
                      to={`/posts/${post.slug || post.id}`} 
                      className="pt-compact-post-thumb"
                      style={{ backgroundImage: `url(${post.image_url || 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80'})` }}
                    />
                    <div className="pt-compact-post-content">
                      <div className="pt-compact-post-meta">
                        <span className="pt-compact-cat-badge">{post.category || 'Tin tức'}</span>
                        <span className="pt-compact-date">{formatPostDate(post.created_at)}</span>
                      </div>
                      <h4 className="pt-compact-post-title">
                        <Link to={`/posts/${post.slug || post.id}`}>
                          {post.title}
                        </Link>
                      </h4>
                      <p className="pt-compact-post-excerpt">
                        {post.summary || post.excerpt}
                      </p>
                      <div className="pt-compact-post-footer">
                        <Link to={`/posts/${post.slug || post.id}`} className="pt-compact-btn-link">
                          <span>Xem chi tiết</span>
                          <i className="ti ti-arrow-right"></i>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>


          </div>
        </section>

        {/* ========================================================
            4. KEY EVENTS & FORUMS (SỰ KIỆN & LỄ HỘI)
            ======================================================== */}
        <section className="pt-events-section">
          <div className="pt-section-container">
            <div className="pt-section-header-row">
              <div className="pt-section-header-left">
                <div className="pt-section-badge">
                  <i className="ti ti-calendar"></i>
                  <span>Lễ Hội & Diễn Đàn Trọng Điểm</span>
                </div>
                <h2 className="pt-section-title">
                  Sự Kiện Đang & Sắp Diễn Ra — <span className="pt-highlight">Đăng Ký Vé QR</span>
                </h2>
                <p className="pt-section-desc">
                  Cập nhật các đại lễ truyền thống, tuần lễ văn hóa du lịch và hội nghị xúc tiến kinh tế tỉnh Phú Thọ mới.
                </p>
              </div>
              <div className="pt-section-header-right">
                <Link to="/events" className="pt-btn-header-more">
                  <span>Xem toàn bộ sự kiện</span>
                  <i className="ti ti-arrow-right"></i>
                </Link>
              </div>
            </div>

            {/* BỐ CỤC SỰ KIỆN RIÊNG BIỆT: BANNER TIÊU ĐIỂM Ở TRÊN + LƯỚI 3 CỘT Ở DƯỚI */}
            {featuredEvent && (
              <div className="pt-event-hero-banner">
                <div className="pt-event-hero-visual">
                  <img 
                    src={featuredEvent.image_url || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1000&q=85'} 
                    alt={featuredEvent.title} 
                    className="pt-event-hero-img"
                    loading="lazy"
                  />
                  <div className="pt-event-hero-badge">
                    <span className="pt-pulse-dot" />
                    <span>Sự Kiện Gần Nhất</span>
                  </div>
                  <div className="pt-event-hero-price">
                    {formatEventPrice(featuredEvent)}
                  </div>
                </div>

                <div className="pt-event-hero-info">
                  <div>
                    <div className="pt-event-meta-chips">
                      <div className="pt-event-chip-date">
                        <i className="ti ti-calendar-event"></i>
                        <span>{formatEventDateTime(featuredEvent.start_date)}</span>
                      </div>
                      <div className="pt-event-chip-loc">
                        <i className="ti ti-map-pin"></i>
                        <span>{featuredEvent.location}</span>
                      </div>
                    </div>

                    <h3 className="pt-event-hero-title">
                      <Link to={`/events/${featuredEvent.slug || featuredEvent.id}`}>
                        {featuredEvent.title}
                      </Link>
                    </h3>

                    <p className="pt-event-hero-desc">
                      {featuredEvent.description || 'Sự kiện quy tụ cộng đồng doanh nghiệp, nhân dân và du khách trải nghiệm các hoạt động di sản, du lịch và giao thương nổi bật của tỉnh Phú Thọ mới.'}
                    </p>

                    {/* Khối đếm ngược sự kiện gần nhất */}
                    <div className="pt-event-hero-timer-box">
                      <div className="pt-timer-label">
                        <i className="ti ti-clock"></i>
                        <span>Thời gian đếm ngược đến ngày khai mạc:</span>
                      </div>
                      <HomeEventCountdown eventDate={featuredEvent.start_date} />
                    </div>
                  </div>

                  <div className="pt-event-hero-actions">
                    <button 
                      className="pt-btn-ticket-primary"
                      onClick={() => handleOpenRegisterModal(featuredEvent)}
                    >
                      <i className="ti ti-ticket"></i>
                      <span>Đăng ký vé QR ngay</span>
                    </button>
                    <Link 
                      to={`/events/${featuredEvent.slug || featuredEvent.id}`} 
                      className="pt-btn-event-detail"
                    >
                      <span>Xem chi tiết sự kiện</span>
                      <i className="ti ti-arrow-right"></i>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* HÀNG DƯỚI: CÁC SỰ KIỆN SAU HIỂN THỊ DẠNG LƯỚI 3 CỘT (CHỈ TÊN, ẢNH, TÓM TẮT, CHI TIẾT) */}
            <div className="pt-upcoming-events-grid">
              {remainingEvents.map((evt) => (
                <div key={evt.id} className="pt-upcoming-card">
                  <div className="pt-upcoming-visual">
                    <img 
                      src={evt.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80'} 
                      alt={evt.title} 
                      className="pt-upcoming-img"
                      loading="lazy"
                    />
                    <div className="pt-upcoming-price-tag">
                      {formatEventPrice(evt)}
                    </div>
                    <div className="pt-upcoming-date-pill">
                      <i className="ti ti-calendar"></i>
                      <span>{formatEventDateTime(evt.start_date).split(',')[0]}</span>
                    </div>
                  </div>

                  <div className="pt-upcoming-body">
                    <div className="pt-upcoming-loc">
                      <i className="ti ti-map-pin"></i>
                      <span>{evt.location}</span>
                    </div>

                    <h4 className="pt-upcoming-title">
                      <Link to={`/events/${evt.slug || evt.id}`}>
                        {evt.title}
                      </Link>
                    </h4>

                    <p className="pt-upcoming-desc">
                      {evt.description || `Địa điểm tổ chức: ${evt.location}`}
                    </p>

                    <div className="pt-upcoming-footer">
                      <button 
                        className="pt-btn-ticket-subtle"
                        onClick={() => handleOpenRegisterModal(evt)}
                      >
                        <i className="ti ti-ticket"></i>
                        <span>Vé QR</span>
                      </button>
                      <Link to={`/events/${evt.slug || evt.id}`} className="pt-upcoming-link">
                        <span>Xem chi tiết</span>
                        <i className="ti ti-arrow-right"></i>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>


        {/* ========================================================
            3. FOUR STRATEGIC GROWTH CORRIDORS (4 HÀNH LANG PHÁT TRIỂN)
            ======================================================== */}
        <section className="pt-corridors-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-map-route"></i>
                <span>Trục Động Lực Phát Triển</span>
              </div>
              <h2 className="pt-section-title">
                Bốn Hành Lang Kinh Tế — <span className="pt-highlight">Kết Nối Liên Vùng & Toàn Cầu</span>
              </h2>
              <p className="pt-section-desc">
                Cửa ngõ kết nối Vùng Thủ đô Hà Nội với Tây Bắc và Hành lang kinh tế xuyên biên giới Côn Minh – Lào Cai – Hà Nội – Hải Phòng.
              </p>
            </div>

            <div className="pt-corridors-grid">
              {STRATEGIC_CORRIDORS.map((c) => (
                <div key={c.id} className="pt-corridor-card">
                  <div className="pt-corridor-num">{c.number}</div>
                  <h3 className="pt-corridor-title">{c.title}</h3>
                  <p className="pt-corridor-desc">{c.desc}</p>
                  <div className="pt-corridor-tags">
                    {c.tags.map((t, idx) => (
                      <span key={idx} className="pt-corridor-tag">{t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================
            5. CURATED HERITAGE & WELLNESS ITINERARIES (HÀNH TRÌNH KHÁM PHÁ)
            ======================================================== */}
        <section className="pt-itineraries-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-compass"></i>
                <span>Gợi Ý Hành Trình Khám Phá</span>
              </div>
              <h2 className="pt-section-title">
                Hành Trình Trải Nghiệm — <span className="pt-highlight">Ở Lại Lâu Hơn, Trải Nghiệm Sâu Hơn</span>
              </h2>
              <p className="pt-section-desc">
                Các tuyến tour thiết kế chuyên sâu kết nối Đất Tổ linh thiêng, mù sương Tam Đảo và kỳ quan Hồ Hòa Bình.
              </p>
            </div>

            {/* Itinerary Tabs */}
            <div className="pt-itinerary-tabs">
              {CURATED_ITINERARIES.map((item) => (
                <button
                  key={item.id}
                  className={`pt-itinerary-tab-btn ${activeTourId === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTourId(item.id)}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Active Itinerary Card */}
            <div className="pt-itinerary-active-card">
              <div className="pt-itinerary-hero-img" style={{ backgroundImage: `url(${activeTour.image})` }}>
                <div className="pt-itinerary-hero-overlay" />
                <div className="pt-itinerary-hero-content">
                  <span className="pt-itinerary-badge">{activeTour.badge}</span>
                  <h3 className="pt-itinerary-title">{activeTour.title}</h3>
                  <div className="pt-itinerary-meta-chips">
                    <span><i className="ti ti-clock"></i> {activeTour.duration}</span>
                    <span><i className="ti ti-user-check"></i> {activeTour.suitability}</span>
                  </div>
                </div>
              </div>

              <div className="pt-itinerary-steps-panel">
                <div>
                  <div style={{ fontSize: '13.5px', color: '#556E63', marginBottom: '20px', lineHeight: '1.6' }}>
                    {activeTour.summary}
                  </div>
                  <div className="pt-itinerary-steps-list">
                    {activeTour.steps.map((st, idx) => (
                      <div key={idx} className="pt-itinerary-step-item">
                        <div className="pt-itinerary-step-time">{st.time}</div>
                        <div className="pt-itinerary-step-body">
                          <h4>{st.title}</h4>
                          <p>{st.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(14, 56, 43, 0.08)' }}>
                  <Link 
                    to={`/ai-chat?q=${encodeURIComponent(`Hãy gợi ý chi tiết cho tôi về lịch trình: ${activeTour.title}`)}`}
                    className="pt-btn-primary"
                  >
                    <i className="ti ti-sparkles"></i>
                    <span>Hỏi Trợ lý AI chi tiết tour</span>
                  </Link>
                  <button 
                    onClick={() => scrollToConsult(activeTour.title)}
                    className="pt-btn-outline"
                  >
                    <i className="ti ti-calendar-event"></i>
                    <span>Tư vấn đặt tour đoàn</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            6. REGIONAL OCOP & LOCAL PRODUCE (SẢN PHẨM BẢN ĐỊA)
            ======================================================== */}
        <section className="pt-ocop-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-award"></i>
                <span>Nông Sản & Đặc Sản Bản Địa</span>
              </div>
              <h2 className="pt-section-title">
                Tinh Hoa OCOP 3 Vùng Miền — <span className="pt-highlight">Đậm Đà Hương Vị Quê Hương</span>
              </h2>
              <p className="pt-section-desc">
                Các sản phẩm đạt chứng nhận OCOP 3 đến 5 sao có nguồn gốc kiểm chứng, kết nối trực tiếp với các HTX uy tín.
              </p>
            </div>

            <div className="pt-ocop-grid">
              {REGIONAL_OCOP_PRODUCTS.map((p, idx) => (
                <div key={idx} className="pt-ocop-card">
                  <div className="pt-ocop-img-wrap" style={{ backgroundImage: `url(${p.image})` }}>
                    <div className="pt-ocop-star-badge">{p.star}</div>
                    <div className="pt-ocop-origin-tag">{p.origin}</div>
                  </div>
                  <div className="pt-ocop-body">
                    <div>
                      <h3 className="pt-ocop-name">{p.name}</h3>
                      <p className="pt-ocop-desc">{p.desc}</p>
                    </div>
                    <div className="pt-ocop-footer">
                      <Link to="/posts?category=Sản%20phẩm%20địa%20phương%20%26%20OCOP" style={{ color: 'inherit', textDecoration: 'none' }}>
                        Xem chi tiết →
                      </Link>
                      <button 
                        onClick={() => scrollToConsult(`Tìm nguồn cung cấp ${p.name}`)}
                        style={{ background: 'none', border: 'none', color: 'var(--pt-gold)', fontWeight: '700', cursor: 'pointer', fontSize: '12px' }}
                      >
                        Kết nối HTX
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        

        {/* ========================================================
            8. FEATURED ENTERPRISES & B2B DIRECTORY (DOANH NGHIỆP)
            ======================================================== */}
        <section className="pt-enterprises-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-building"></i>
                <span>Mạng Lưới Hội Viên Tiên Phong</span>
              </div>
              <h2 className="pt-section-title">
                Doanh Nghiệp Tiêu Biểu — <span className="pt-highlight">Kết Nối Chuỗi Giá Trị</span>
              </h2>
              <p className="pt-section-desc">
                Các doanh nghiệp FDI, tập đoàn sản xuất và đơn vị dịch vụ uy tín đã được xác thực hồ sơ trên Phutho.today.
              </p>
            </div>

            <div className="pt-enterprises-slider">
              {featuredMembers.map((m) => (
                <div key={m.id} className="pt-enterprise-card">
                  <div>
                    <span className={`pt-enterprise-tier-badge pt-tier-${(m.tier || 'silver').toLowerCase()}`}>
                      HỘI VIÊN {String(m.tier || 'SILVER').toUpperCase()}
                    </span>
                    <h3 className="pt-enterprise-name">{m.name}</h3>
                    <div className="pt-enterprise-ind">{m.industry}</div>
                    <div style={{ fontSize: '12px', color: '#556E63', lineHeight: '1.5', marginBottom: '12px' }}>
                      {m.description}
                    </div>
                  </div>
                  <Link to="/members" className="pt-enterprise-link">
                    <span>Xem hồ sơ năng lực</span>
                    <i className="ti ti-arrow-narrow-right"></i>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        

        {/* ========================================================
            10. STRATEGIC LEAD CAPTURE FORM (TIẾP NHẬN ĐẦU TƯ)
            ======================================================== */}
        <section id="tu-van" className="pt-consult-section">
          <div className="pt-section-container">
            <div className="pt-consult-wrapper">
              <div className="pt-consult-header">
                <h2>Kết Nối Giao Thương & Xúc Tiến Đầu Tư</h2>
                <p>
                  Gửi yêu cầu hợp tác để được Tổ Công tác Xúc tiến Đầu tư tỉnh Phú Thọ mới liên hệ hỗ trợ trực tiếp trong vòng 24 giờ làm việc.
                </p>
              </div>

              {formSubmitted ? (
                <div style={{ textAlign: 'center', padding: '30px', background: 'rgba(34, 197, 94, 0.15)', borderRadius: '16px', border: '1px solid rgba(34, 197, 94, 0.4)' }}>
                  <i className="ti ti-circle-check" style={{ fontSize: '48px', color: '#4ADE80', marginBottom: '12px' }}></i>
                  <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>Gửi Thông Tin Thành Công!</h3>
                  <p style={{ color: '#D1E5DA', fontSize: '14.5px' }}>
                    Cảm ơn Quý vị đã quan tâm đến tỉnh Phú Thọ mới. Ban Biên tập & Bộ phận Xúc tiến Đầu tư Phutho.today sẽ phản hồi qua Số điện thoại / Email đã cung cấp.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleConsultSubmit}>
                  <div className="pt-consult-grid-inputs">
                    <div className="pt-form-group">
                      <label>Họ và tên người liên hệ (*)</label>
                      <input 
                        type="text" 
                        className="pt-form-control" 
                        placeholder="Nguyễn Văn A" 
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        required 
                      />
                    </div>
                    <div className="pt-form-group">
                      <label>Số điện thoại liên hệ (*)</label>
                      <input 
                        type="tel" 
                        className="pt-form-control" 
                        placeholder="0912 345 678" 
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        required 
                      />
                    </div>
                    <div className="pt-form-group">
                      <label>Email liên hệ</label>
                      <input 
                        type="email" 
                        className="pt-form-control" 
                        placeholder="contact@company.com" 
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>
                    <div className="pt-form-group">
                      <label>Tên Doanh nghiệp / Đơn vị (*)</label>
                      <input 
                        type="text" 
                        className="pt-form-control" 
                        placeholder="Công ty Cổ phần / Hợp tác xã..." 
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        required 
                      />
                    </div>
                    <div className="pt-form-group full-width">
                      <label>Lĩnh vực quan tâm kết nối</label>
                      <select 
                        className="pt-form-control"
                        value={formData.serviceNeed}
                        onChange={(e) => setFormData({ ...formData, serviceNeed: e.target.value })}
                      >
                        <option value="Tư vấn Du lịch, Lịch trình & Trải nghiệm 3 Vùng">Tư vấn Du lịch, Lịch trình & Trải nghiệm 3 Vùng</option>
                        <option value="Khảo sát Địa điểm Đầu tư KCN & Thuê Đất Công nghiệp">Khảo sát Địa điểm Đầu tư KCN & Thuê Đất Công nghiệp</option>
                        <option value="Kết nối Cung ứng & Mua hàng Nông sản OCOP B2B">Kết nối Cung ứng & Mua hàng Nông sản OCOP B2B</option>
                        <option value="Đăng ký Gia nhập Hội viên Doanh nghiệp Phutho.today">Đăng ký Gia nhập Hội viên Doanh nghiệp Phutho.today</option>
                        <option value="Hợp tác Tổ chức Sự kiện & Diễn đàn Xúc tiến">Hợp tác Tổ chức Sự kiện & Diễn đàn Xúc tiến</option>
                      </select>
                    </div>
                    <div className="pt-form-group full-width">
                      <label>Nội dung chi tiết nhu cầu</label>
                      <textarea 
                        className="pt-form-control" 
                        rows="3" 
                        placeholder="Mô tả cụ thể quy mô dự án, mặt hàng cần tìm nguồn cung, số lượng khách du lịch..."
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      />
                    </div>
                  </div>
                  <button 
                    type="submit" 
                    className="pt-btn-submit-consult"
                    disabled={formLoading}
                  >
                    {formLoading ? 'Đang gửi thông tin...' : 'Gửi Đăng Ký Kết Nối Đầu Tư'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================
            11. FAQ ACCORDION (HỎI ĐÁP & TRA CỨU ĐỊA CHỈ SAU SÁP NHẬP)
            ======================================================== */}
        <section className="pt-faq-section">
          <div className="pt-section-container">
            <div className="pt-section-header">
              <div className="pt-section-badge">
                <i className="ti ti-help"></i>
                <span>Giải Đáp & Hướng Dẫn</span>
              </div>
              <h2 className="pt-section-title">
                Câu Hỏi Thường Gặp — <span className="pt-highlight">Tra Cứu Sau Sắp Xếp</span>
              </h2>
              <p className="pt-section-desc">
                Cung cấp câu trả lời chuẩn xác cho các thắc mắc về đơn vị hành chính mới, quy hoạch và thủ tục kết nối.
              </p>
            </div>

            <div className="pt-faq-list">
              {FAQ_ITEMS.map((item, idx) => (
                <div 
                  key={idx} 
                  className={`pt-faq-item ${activeFaq === idx ? 'active' : ''}`}
                >
                  <div 
                    className="pt-faq-question"
                    onClick={() => setActiveFaq(activeFaq === idx ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <i className="ti ti-chevron-down"></i>
                  </div>
                  {activeFaq === idx && (
                    <div className="pt-faq-answer">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ========================================================
          MODAL ĐĂNG KÝ VÉ SỰ KIỆN NHANH (QR TICKET MODAL)
          ======================================================== */}
      {registerModalEvent && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '16px'
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: '20px',
            maxWidth: '560px',
            width: '100%',
            overflow: 'hidden',
            boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
            animation: 'ptFadeIn 0.25s ease'
          }}>
            <div style={{ background: '#0E382B', color: '#FFFFFF', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#FFE082', fontWeight: '750', textTransform: 'uppercase' }}>Đăng Ký Vé Sự Kiện Trực Tuyến</div>
                <h3 style={{ fontSize: '17px', fontWeight: '800', marginTop: '2px' }}>{registerModalEvent.title}</h3>
              </div>
              <button 
                onClick={handleCloseModal}
                style={{ background: 'none', border: 'none', color: '#FFFFFF', fontSize: '20px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '24px' }}>
              {regSuccessData ? (
                <div style={{ textAlign: 'center' }}>
                  <i className="ti ti-circle-check" style={{ fontSize: '48px', color: '#22C55E', marginBottom: '12px' }}></i>
                  <h4 style={{ fontSize: '18px', fontWeight: '800', color: '#0E382B', marginBottom: '8px' }}>Đăng Ký Thành Công!</h4>
                  <p style={{ fontSize: '13.5px', color: '#4D6359', marginBottom: '16px' }}>
                    Mã vé điện tử của Quý vị: <strong style={{ color: '#C59325', fontSize: '16px' }}>{regSuccessData.ticketCode || regSuccessData.ticket_code || 'PT-2026-TICKET'}</strong>
                  </p>
                  <div style={{ background: '#F4F7F5', padding: '16px', borderRadius: '12px', marginBottom: '20px', fontSize: '13px', color: '#334D41' }}>
                    Quý vị vui lòng lưu lại mã vé hoặc ảnh chụp màn hình để xuất trình tại bàn check-in sự kiện.
                  </div>
                  <button 
                    onClick={handleCloseModal}
                    className="pt-btn-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    Đóng cửa sổ
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegisterEventSubmit}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '5px', color: '#12241D' }}>Họ và tên đại biểu (*)</label>
                      <input 
                        type="text" 
                        required 
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                        value={regForm.fullName}
                        onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '5px', color: '#12241D' }}>Số điện thoại nhận vé SMS (*)</label>
                      <input 
                        type="tel" 
                        required 
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="0912 345 678"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '5px', color: '#12241D' }}>Email nhận vé điện tử</label>
                      <input 
                        type="email" 
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '5px', color: '#12241D' }}>Đơn vị / Doanh nghiệp</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', outline: 'none' }}
                        value={regForm.company}
                        onChange={(e) => setRegForm({ ...regForm, company: e.target.value })}
                        placeholder="Công ty TNHH..."
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button 
                      type="button" 
                      onClick={handleCloseModal}
                      style={{ flex: 1, padding: '11px', background: '#F1F5F9', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Hủy bỏ
                    </button>
                    <button 
                      type="submit" 
                      className="pt-btn-primary"
                      disabled={submittingReg}
                      style={{ flex: 2, justifyContent: 'center' }}
                    >
                      {submittingReg ? 'Đang xuất vé...' : 'Xác Nhận Đăng Ký'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
      <FloatingAIBot />
    </div>
  );
};

export default Home;
